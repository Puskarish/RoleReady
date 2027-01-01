const API_ORIGIN = (import.meta.env.VITE_API_URL || '').replace(/\/$/, '');
const API_BASE = `${API_ORIGIN}/api`;

async function parseApiResponse(response) {
  let data = null;
  try {
    data = await response.json();
  } catch {
    data = null;
  }

  if (!response.ok) {
    const message =
      data?.error || `Request failed with status ${response.status}`;
    const error = new Error(message);
    error.status = response.status;
    error.data = data;
    throw error;
  }

  return data;
}

export async function fetchSessions() {
  const response = await fetch(`${API_BASE}/sessions`);
  return parseApiResponse(response);
}

export async function fetchSessionById(sessionId) {
  const response = await fetch(`${API_BASE}/sessions/${sessionId}`);
  return parseApiResponse(response);
}

export async function fetchMemory({ status } = {}) {
  const params = new URLSearchParams();
  if (status) params.set('status', status);
  const query = params.toString();
  const response = await fetch(`${API_BASE}/memory${query ? `?${query}` : ''}`);
  return parseApiResponse(response);
}

export async function uploadResumeSession({
  file,
  companyRole,
  jdText,
  experienceLevel = '',
}) {
  const formData = new FormData();
  formData.append('resume', file);
  formData.append('companyRole', companyRole);
  formData.append('jdText', jdText);
  if (experienceLevel) {
    formData.append('experienceLevel', experienceLevel);
  }

  const response = await fetch(`${API_BASE}/sessions/upload`, {
    method: 'POST',
    body: formData,
  });
  return parseApiResponse(response);
}

export async function generateSessionQuestions(sessionId, options = {}) {
  const response = await fetch(
    `${API_BASE}/sessions/${sessionId}/generate-questions`,
    {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(options),
    }
  );
  return parseApiResponse(response);
}

export async function endInterviewSession(sessionId, options = {}) {
  const response = await fetch(`${API_BASE}/sessions/${sessionId}/end`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(options),
  });
  return parseApiResponse(response);
}

export async function fetchHealth() {
  const response = await fetch(`${API_BASE}/health`);
  return parseApiResponse(response);
}

export async function submitSupportTicket({ name, email, category, message }) {
  const response = await fetch(`${API_BASE}/support`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ name, email, category, message }),
  });
  return parseApiResponse(response);
}

/**
 * Parses a single raw SSE event block (lines like "event: status" and "data: {...}").
 * Supports multi-line "data:" payloads per the SSE specification.
 */
function parseSseBlock(rawBlock) {
  const lines = rawBlock.split('\n');
  let eventName = 'message';
  const dataLines = [];

  for (const line of lines) {
    if (!line || line.startsWith(':')) continue; // skip comments / keep-alive pings
    if (line.startsWith('event:')) {
      eventName = line.slice(6).trim();
    } else if (line.startsWith('data:')) {
      dataLines.push(line.slice(5).trimStart());
    }
  }

  if (dataLines.length === 0) return null;

  const rawData = dataLines.join('\n');
  try {
    return { event: eventName, data: JSON.parse(rawData) };
  } catch {
    return { event: eventName, data: { raw: rawData } };
  }
}

/**
 * Streams a live mock interview turn over POST /api/sessions/:sessionId/chat-stream
 * using fetch() + ReadableStream (native EventSource only supports GET requests).
 */
export async function streamInterviewChat(
  sessionId,
  { userAnswer },
  { onEvent, signal } = {}
) {
  const response = await fetch(`${API_BASE}/sessions/${sessionId}/chat-stream`, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      Accept: 'text/event-stream',
    },
    body: JSON.stringify({ userAnswer }),
    signal,
  });

  // Backend sends normal JSON error statuses (400/404/429/503) before starting SSE
  if (!response.ok) {
    return parseApiResponse(response);
  }

  if (!response.body) {
    throw new Error('Streaming response body is unavailable in this browser.');
  }

  const reader = response.body.getReader();
  const decoder = new TextDecoder('utf-8');
  let buffer = '';
  let finalPayload = null;

  try {
    while (true) {
      const { value, done } = await reader.read();

      if (value) {
        // stream: true prevents corrupting multi-byte UTF-8 characters split across chunks
        buffer += decoder.decode(value, { stream: true }).replace(/\r\n/g, '\n');

        let boundaryIdx = buffer.indexOf('\n\n');
        while (boundaryIdx !== -1) {
          const rawBlock = buffer.slice(0, boundaryIdx);
          buffer = buffer.slice(boundaryIdx + 2);

          const parsed = parseSseBlock(rawBlock);
          if (parsed) {
            onEvent?.(parsed);
            if (parsed.event === 'error') {
              const err = new Error(
                parsed.data?.error || 'Live interview stream failed.'
              );
              err.status = parsed.data?.statusCode || 500;
              throw err;
            }
            if (parsed.event === 'final') {
              finalPayload = parsed.data;
            }
          }

          boundaryIdx = buffer.indexOf('\n\n');
        }
      }

      if (done) break;
    }

    // Flush any remaining decoder bytes and parse a trailing block if present
    buffer += decoder.decode().replace(/\r\n/g, '\n');
    const trailing = buffer.trim();
    if (trailing) {
      const parsed = parseSseBlock(trailing);
      if (parsed) {
        onEvent?.(parsed);
        if (parsed.event === 'error') {
          const err = new Error(
            parsed.data?.error || 'Live interview stream failed.'
          );
          err.status = parsed.data?.statusCode || 500;
          throw err;
        }
        if (parsed.event === 'final') {
          finalPayload = parsed.data;
        }
      }
    }
  } finally {
    reader.releaseLock?.();
  }

  if (!finalPayload) {
    throw new Error('Stream ended unexpectedly before receiving a final reply.');
  }

  return finalPayload;
}
