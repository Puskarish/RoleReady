const DEFAULT_TRANSIENT_RETRIES = 2;
const BASE_BACKOFF_MS = 800;

function sleep(ms) {
  return new Promise((resolve) => setTimeout(resolve, ms));
}

/**
 * Returns true only for temporary upstream/network glitches (503, 429, resets).
 * Never retries invalid inputs, auth errors (401/403), or Zod/parse failures.
 */
export function isTransientInfraError(error) {
  if (!error) return false;
  if (error.statusCode === 504 || error.name === 'AbortError') return false;

  const name = error.name || '';
  if (name === 'ZodError' || name === 'OutputParserException') return false;

  const status = Number(error.status || error.statusCode || 0);
  if (status === 400 || status === 401 || status === 403) return false;
  if (status === 429 || status === 500 || status === 502 || status === 503) {
    return true;
  }

  const msg = String(error.message || '').toLowerCase();
  return (
    msg.includes('503') ||
    msg.includes('502') ||
    msg.includes('429') ||
    msg.includes('service unavailable') ||
    msg.includes('high demand') ||
    msg.includes('overloaded') ||
    msg.includes('temporarily unavailable') ||
    msg.includes('try again later') ||
    msg.includes('rate limit') ||
    msg.includes('econnreset') ||
    msg.includes('etimedout') ||
    msg.includes('fetch failed')
  );
}

async function runSingleAttemptWithTimeout(taskFn, timeoutMs, label) {
  const controller = new AbortController();
  let timerId;

  const timeoutPromise = new Promise((_, reject) => {
    timerId = setTimeout(() => {
      controller.abort();
      const err = new Error(`${label} timed out after ${timeoutMs}ms.`);
      err.statusCode = 504;
      reject(err);
    }, timeoutMs);
  });

  try {
    return await Promise.race([taskFn(controller.signal), timeoutPromise]);
  } finally {
    clearTimeout(timerId);
  }
}

/**
 * Runs an LLM call with per-attempt timeout and short exponential backoff retries
 * for transient upstream spikes (e.g., Gemini 503 Service Unavailable).
 */
export async function invokeWithResilience(
  taskFn,
  {
    timeoutMs = 30000,
    label = 'AI step',
    maxTransientRetries = DEFAULT_TRANSIENT_RETRIES,
  } = {}
) {
  for (let attempt = 0; attempt <= maxTransientRetries; attempt++) {
    try {
      return await runSingleAttemptWithTimeout(taskFn, timeoutMs, label);
    } catch (error) {
      const shouldRetry =
        attempt < maxTransientRetries && isTransientInfraError(error);

      if (!shouldRetry) {
        throw error;
      }

      const jitter = Math.floor(Math.random() * 250);
      const delayMs = BASE_BACKOFF_MS * (attempt + 1) + jitter;
      console.warn(
        `[${label}] Transient AI error on attempt ${attempt + 1}. Retrying in ${delayMs}ms...`
      );
      await sleep(delayMs);
    }
  }
}

/**
 * Logs raw provider details on the server and returns a clean, user-facing Error
 * without leaking internal URLs, model IDs, or SDK stack messages.
 */
export function toUserFriendlyLlmError(error, label = 'AI step') {
  console.error(`[${label}] Provider error:`, error?.message || error);

  const msg = String(error?.message || '').toLowerCase();
  const status = Number(error?.status || error?.statusCode || 0);

  if (status === 504 || msg.includes('timed out')) {
    const err = new Error('This step took longer than expected. Please try again.');
    err.statusCode = 504;
    return err;
  }

  if (
    status === 503 ||
    msg.includes('503') ||
    msg.includes('high demand') ||
    msg.includes('overloaded') ||
    msg.includes('service unavailable')
  ) {
    const err = new Error(
      'Our AI service is briefly busy right now. Please try again in a few seconds.'
    );
    err.statusCode = 503;
    return err;
  }

  if (status === 429 || msg.includes('429') || msg.includes('quota') || msg.includes('rate limit')) {
    const err = new Error(
      'We hit a temporary request limit. Please wait a moment and try again.'
    );
    err.statusCode = 429;
    return err;
  }

  if (status === 401 || status === 403 || msg.includes('api key')) {
    const err = new Error(
      'The AI service configuration needs attention. Please try again later.'
    );
    err.statusCode = 500;
    return err;
  }

  const err = new Error(
    'Something went wrong while generating your response. Please try again.'
  );
  err.statusCode = 502;
  return err;
}
