import { tool } from '@langchain/core/tools';
import { z } from 'zod';

const TAVILY_SEARCH_URL = 'https://api.tavily.com/search';
const DEFAULT_TAVILY_TIMEOUT_MS = 10000;
const MAX_RESULTS_CAP = 5;
const MAX_SNIPPET_CHARS = 350;

const webSearchInputSchema = z.object({
  company: z
    .string()
    .trim()
    .min(1)
    .describe('Target company name, e.g. "Google", "Razorpay", or "Stripe".'),
  role: z
    .string()
    .trim()
    .min(1)
    .describe('Target job role, e.g. "Backend Engineer" or "Full-Stack Developer".'),
  focusArea: z
    .string()
    .trim()
    .optional()
    .describe('Optional interview focus such as "system design", "DSA", or "Node.js".'),
  maxResults: z
    .number()
    .int()
    .min(1)
    .max(MAX_RESULTS_CAP)
    .default(3)
    .describe(`Number of search results to return (1 to ${MAX_RESULTS_CAP}).`),
});

function hasConfiguredTavilyKey(apiKey) {
  if (!apiKey) return false;
  const trimmed = apiKey.trim();
  if (!trimmed) return false;
  return !trimmed.toLowerCase().includes('your_tavily_api_key');
}

function truncateSnippet(text = '', maxChars = MAX_SNIPPET_CHARS) {
  const cleaned = String(text).replace(/\s+/g, ' ').trim();
  if (cleaned.length <= maxChars) return cleaned;
  return `${cleaned.slice(0, maxChars).trimEnd()}...`;
}

function buildMockFallback({ company, role, focusArea, maxResults }) {
  const topicSuffix = focusArea ? ` with emphasis on ${focusArea}` : '';

  const fallbackTopics = [
    {
      title: `${company} — ${role} Core Technical Round Patterns`,
      url: 'mock://roleready/fallback/core-technical',
      snippet: `Commonly reported ${role} interview topics for ${company}${topicSuffix}: API design, debugging trade-offs, data modeling, and explaining production decisions from past projects.`,
    },
    {
      title: `${company} — ${role} Architecture & Reliability Questions`,
      url: 'mock://roleready/fallback/architecture',
      snippet: `Expect questions on caching, rate limiting, latency bottlenecks, error handling, and scaling strategies relevant to ${company}'s ${role} interviews.`,
    },
    {
      title: `${company} — ${role} Behavioral & Project Deep-Dive`,
      url: 'mock://roleready/fallback/behavioral',
      snippet: `Interviewers frequently probe ownership, trade-off reasoning, handling outages, and measurable impact on the candidate's resume projects.`,
    },
    {
      title: `${company} — ${role} Problem Solving & Code Quality`,
      url: 'mock://roleready/fallback/problem-solving',
      snippet: `Focus on clean modular code, edge cases, time/space complexity analysis, and testing strategy.`,
    },
    {
      title: `${company} — ${role} Security & Production Readiness`,
      url: 'mock://roleready/fallback/security',
      snippet: `Typical follow-ups cover authentication, input validation, database indexing, observability, and graceful failure recovery.`,
    },
  ];

  return JSON.stringify({
    ok: true,
    source: 'mock_fallback',
    note: 'TAVILY_API_KEY is not configured; returning mock interview topics.',
    query: `${company} ${role} recent interview questions topics${focusArea ? ` ${focusArea}` : ''}`,
    results: fallbackTopics.slice(0, maxResults),
  });
}

async function fetchWithTimeout(url, options, timeoutMs) {
  const controller = new AbortController();
  const timerId = setTimeout(() => controller.abort(), timeoutMs);

  try {
    return await fetch(url, { ...options, signal: controller.signal });
  } finally {
    clearTimeout(timerId);
  }
}

/**
 * LangChain tool that searches recent interview topics for a target company + role
 * using Tavily Search API, with clean mock fallback and non-crashing error handling.
 */
export const webSearchTool = tool(
  async ({ company, role, focusArea, maxResults = 3 }) => {
    const apiKey = process.env.TAVILY_API_KEY;
    const cappedResults = Math.min(Math.max(maxResults, 1), MAX_RESULTS_CAP);

    if (!hasConfiguredTavilyKey(apiKey)) {
      return buildMockFallback({
        company,
        role,
        focusArea,
        maxResults: cappedResults,
      });
    }

    const queryParts = [company, role, 'recent interview questions topics'];
    if (focusArea) queryParts.push(focusArea);
    const query = queryParts.join(' ');
    const timeoutMs = Number(process.env.TAVILY_TIMEOUT_MS) || DEFAULT_TAVILY_TIMEOUT_MS;

    try {
      const response = await fetchWithTimeout(
        TAVILY_SEARCH_URL,
        {
          method: 'POST',
          headers: {
            'Content-Type': 'application/json',
          },
          body: JSON.stringify({
            api_key: apiKey.trim(),
            query,
            search_depth: 'basic',
            max_results: cappedResults,
            include_answer: false,
          }),
        },
        timeoutMs
      );

      if (!response.ok) {
        return JSON.stringify({
          ok: false,
          source: 'tavily_api',
          query,
          error: `Tavily API returned HTTP ${response.status} ${response.statusText}.`,
          recoveryHint:
            'Proceed by generating interview questions from the candidate resume, JD, and skill gap instead.',
        });
      }

      const data = await response.json();
      const rawResults = Array.isArray(data.results) ? data.results : [];

      const results = rawResults.slice(0, cappedResults).map((item) => ({
        title: item.title || 'Untitled result',
        url: item.url || '',
        snippet: truncateSnippet(item.content || ''),
      }));

      return JSON.stringify({
        ok: true,
        source: 'tavily_api',
        query,
        results,
      });
    } catch (error) {
      const isTimeout = error.name === 'AbortError';
      const errorMessage = isTimeout
        ? `Tavily search timed out after ${timeoutMs}ms.`
        : `Tavily search failed: ${error.message}`;

      return JSON.stringify({
        ok: false,
        source: 'tavily_api',
        query,
        error: errorMessage,
        recoveryHint:
          'Web search is temporarily unavailable. Continue the interview using resume, JD, and skill gap context.',
      });
    }
  },
  {
    name: 'search_company_interview_topics',
    description:
      'Search the web for recent interview topics, rounds, and commonly asked questions for a specific company and job role. Call this when preparing tailored interview questions. Returns a JSON string with results or a recoverable error message.',
    schema: webSearchInputSchema,
  }
);
