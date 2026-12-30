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

const DEFAULT_MAX_TRANSCRIPT_TOKENS =
  Number(process.env.MAX_TRANSCRIPT_TOKENS) || 14000;

/**
 * Guards long (e.g., 10-question) interview transcripts before sending them to
 * the final Evaluator Agent so the prompt never overflows the context window.
 * Keeps the most recent turns when trimming is necessary because later
 * questions (medium/hard scenarios) carry high evaluation signal.
 */
export function applyTranscriptGuardrail({
  transcript = [],
  maxTokens = DEFAULT_MAX_TRANSCRIPT_TOKENS,
}) {
  const formattedLines = (Array.isArray(transcript) ? transcript : []).map(
    (entry) => {
      const role = String(entry?.role || 'user').toUpperCase();
      const content = String(entry?.content || '').trim();
      return `${role}: ${content}`;
    }
  );

  const fullText = formattedLines.join('\n');
  const initialTokens = estimateTokens(fullText);

  if (initialTokens <= maxTokens) {
    return {
      transcriptText: fullText,
      tokenStats: {
        initialTokens,
        finalTokens: initialTokens,
        maxTokenBudget: maxTokens,
        wasTrimmed: false,
        droppedMessages: 0,
        warning: null,
      },
    };
  }

  // Reserve space for a brief trim notice, then preserve an opening slice + latest turns
  const headerNotice =
    '[...earlier transcript turns trimmed to fit context window budget...]\n';
  const reserveTokens = estimateTokens(headerNotice);
  const targetBudget = Math.max(maxTokens - reserveTokens, 200);

  const keptLines = [];
  let runningTokens = 0;

  for (let i = formattedLines.length - 1; i >= 0; i--) {
    const line = formattedLines[i];
    const lineTokens = estimateTokens(line) + 1;
    if (runningTokens + lineTokens > targetBudget) {
      break;
    }
    keptLines.unshift(line);
    runningTokens += lineTokens;
  }

  const droppedMessages = formattedLines.length - keptLines.length;
  const transcriptText =
    keptLines.length > 0
      ? `${headerNotice}${keptLines.join('\n')}`
      : trimToTokenBudget(fullText, maxTokens);
  const finalTokens = estimateTokens(transcriptText);

  return {
    transcriptText,
    tokenStats: {
      initialTokens,
      finalTokens,
      maxTokenBudget: maxTokens,
      wasTrimmed: true,
      droppedMessages,
      warning: `Transcript (${initialTokens} est. tokens) exceeded the ${maxTokens}-token budget; trimmed ${droppedMessages} earlier messages to ${finalTokens} est. tokens.`,
    },
  };
}
