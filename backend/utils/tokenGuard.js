const CHARS_PER_TOKEN = 4;
const DEFAULT_MAX_INPUT_TOKENS = Number(process.env.MAX_INPUT_TOKENS) || 12000;
const TRIM_NOTICE = '\n\n[...trimmed to fit context window budget]';

/**
 * Rough pre-flight token estimator for English-heavy text.
 * Real LLM tokenizers (like BPE/SentencePiece) vary per model,
 * but ~4 characters per token is a reliable guardrail estimate.
 */
export function estimateTokens(text = '') {
  const normalized = String(text).replace(/\s+/g, ' ').trim();
  if (!normalized) return 0;
  return Math.ceil(normalized.length / CHARS_PER_TOKEN);
}

/**
 * Trims text down to fit within a target token budget without slicing
 * straight through the middle of a word whenever possible.
 */
export function trimToTokenBudget(text = '', maxTokens = 0) {
  const normalized = String(text).trim();
  if (!normalized || maxTokens <= 0) return '';

  const maxChars = maxTokens * CHARS_PER_TOKEN;
  if (normalized.length <= maxChars) return normalized;

  const includeNotice = maxChars > TRIM_NOTICE.length + 20;
  const contentLimit = includeNotice ? maxChars - TRIM_NOTICE.length : maxChars;

  const sliced = normalized.slice(0, contentLimit);
  const lastSpaceIndex = sliced.lastIndexOf(' ');

  // Only snap back to the last space if it keeps at least 80% of the slice
  const cleanCut =
    lastSpaceIndex > contentLimit * 0.8
      ? sliced.slice(0, lastSpaceIndex)
      : sliced;

  return includeNotice ? `${cleanCut.trimEnd()}${TRIM_NOTICE}` : cleanCut.trimEnd();
}

/**
 * Ensures combined resume + JD text fits inside the configured token budget.
 * Allocates spare budget from whichever input is shorter before trimming.
 */
export function applyContextGuardrail({
  resumeText,
  jdText,
  maxTokens = DEFAULT_MAX_INPUT_TOKENS,
}) {
  const cleanResume = String(resumeText || '').trim();
  const cleanJd = String(jdText || '').trim();

  const initialResumeTokens = estimateTokens(cleanResume);
  const initialJdTokens = estimateTokens(cleanJd);
  const initialTotalTokens = initialResumeTokens + initialJdTokens;

  if (initialTotalTokens <= maxTokens) {
    return {
      resumeText: cleanResume,
      jdText: cleanJd,
      tokenStats: {
        resumeTokens: initialResumeTokens,
        jdTokens: initialJdTokens,
        totalTokens: initialTotalTokens,
        maxTokenBudget: maxTokens,
        wasTrimmed: false,
        warning: null,
      },
    };
  }

  // Give resume 60% and JD 40% initially, then recycle unused tokens
  let resumeBudget = Math.floor(maxTokens * 0.6);
  let jdBudget = maxTokens - resumeBudget;

  if (initialResumeTokens < resumeBudget) {
    jdBudget += resumeBudget - initialResumeTokens;
    resumeBudget = initialResumeTokens;
  } else if (initialJdTokens < jdBudget) {
    resumeBudget += jdBudget - initialJdTokens;
    jdBudget = initialJdTokens;
  }

  const trimmedResume = trimToTokenBudget(cleanResume, resumeBudget);
  const trimmedJd = trimToTokenBudget(cleanJd, jdBudget);

  const finalResumeTokens = estimateTokens(trimmedResume);
  const finalJdTokens = estimateTokens(trimmedJd);
  const finalTotalTokens = finalResumeTokens + finalJdTokens;

  const warning =
    `Combined input (${initialTotalTokens} est. tokens) exceeded the ` +
    `${maxTokens}-token budget and was trimmed to ${finalTotalTokens} est. tokens.`;

  return {
    resumeText: trimmedResume,
    jdText: trimmedJd,
    tokenStats: {
      resumeTokens: finalResumeTokens,
      jdTokens: finalJdTokens,
      totalTokens: finalTotalTokens,
      maxTokenBudget: maxTokens,
      wasTrimmed: true,
      warning,
    },
  };
}
