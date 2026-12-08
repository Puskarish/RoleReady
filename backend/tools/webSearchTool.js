import { tool } from "@langchain/core/tools";
import { z } from "zod";

const TAVILY_SEARCH_URL = "https://api.tavily.com/search";
const REQUEST_TIMEOUT_MS = 8000;

/**
 * Provides realistic fallback interview trends when TAVILY_API_KEY
 * is not configured or the search request fails.
 */
function buildMockSearchResults(query, reason = "TAVILY_API_KEY not configured") {
  return {
    source: "mock_fallback",
    reason,
    query,
    answer: `Common recent technical interview themes for "${query}" emphasize problem-solving under constraints, system scalability, database indexing/transactions, API reliability, and deep-dives into candidate project architecture.`,
    results: [
      {
        title: `Recent Backend & Systems Interview Patterns — ${query}`,
        snippet:
          "Interviewers frequently probe asynchronous processing, caching invalidation, database query optimization, and fault-tolerant REST API design.",
      },
      {
        title: `DSA & Production Debugging Round — ${query}`,
        snippet:
          "Expect follow-ups on time/space complexity trade-offs, concurrency/race conditions, and handling edge cases in real services.",
      },
      {
        title: `Project Deep-Dive & Architecture Trade-offs — ${query}`,
        snippet:
          "Candidates are asked why they chose specific databases, how they benchmarked bottlenecks, and how they would scale 10x.",
      },
    ],
  };
}

/**
 * Tool 1: Fetches recent company/role interview questions using Tavily Search API,
 * falling back cleanly to curated mock insights if no API key is configured.
 */
export const webSearchTool = tool(
  async ({ query }) => {
    const apiKey = process.env.TAVILY_API_KEY;

    if (!apiKey || apiKey === "your_tavily_api_key_here") {
      return JSON.stringify(buildMockSearchResults(query));
    }

    try {
      const response = await fetch(TAVILY_SEARCH_URL, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          api_key: apiKey,
          query,
          search_depth: "basic",
          max_results: 5,
          include_answer: true,
        }),
        signal: AbortSignal.timeout(REQUEST_TIMEOUT_MS),
      });

      if (!response.ok) {
        const errorBody = await response.text();
        console.warn(
          `[webSearchTool] Tavily returned ${response.status}: ${errorBody}. Using mock fallback.`
        );
        return JSON.stringify(
          buildMockSearchResults(query, `Tavily HTTP ${response.status}`)
        );
      }

      const data = await response.json();
      const results = (data.results || []).map((item) => ({
        title: item.title,
        url: item.url,
        snippet: item.content,
      }));

      return JSON.stringify({
        source: "tavily",
        query,
        answer: data.answer || "",
        results,
      });
    } catch (error) {
      console.warn(
        `[webSearchTool] Tavily request failed (${error.message}). Using mock fallback.`
      );
      return JSON.stringify(buildMockSearchResults(query, error.message));
    }
  },
  {
    name: "web_search_interview_questions",
    description:
      "Search the web for recent real-world technical interview questions, patterns, and focus areas for a target company and role.",
    schema: z.object({
      query: z
        .string()
        .describe(
          "Focused search query, e.g. 'Google SDE-1 backend recent technical interview questions'"
        ),
    }),
  }
);
