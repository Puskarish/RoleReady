import { tool } from '@langchain/core/tools';
import { z } from 'zod';
import mongoose from 'mongoose';
import UserMemory from '../models/UserMemory.js';

const MAX_MEMORY_LIMIT = 20;

const getUserMemoryInputSchema = z.object({
  userId: z
    .string()
    .trim()
    .min(1)
    .describe('MongoDB ObjectId string of the candidate whose weak topics should be retrieved.'),
  limit: z
    .number()
    .int()
    .min(1)
    .max(MAX_MEMORY_LIMIT)
    .default(10)
    .describe(`Maximum number of most recently tested weak topics to return (1 to ${MAX_MEMORY_LIMIT}).`),
});

/**
 * LangChain tool that fetches a candidate's past "weak" topics from MongoDB UserMemory.
 * Always returns a JSON string so the LLM can read results or recover gracefully on errors.
 */
export const getUserMemoryTool = tool(
  async ({ userId, limit = 10 }) => {
    if (!mongoose.Types.ObjectId.isValid(userId)) {
      return JSON.stringify({
        ok: false,
        error: `Invalid userId format: "${userId}". Expected a 24-character MongoDB ObjectId.`,
        recoveryHint:
          'Skip user memory personalization for this turn and focus on the resume, JD, and skill gap.',
      });
    }

    // Fail fast instead of waiting on Mongoose buffering when DB is disconnected
    if (mongoose.connection.readyState !== 1) {
      return JSON.stringify({
        ok: false,
        error: 'Database is not connected, so user weak-topic memory could not be queried.',
        recoveryHint:
          'Continue without historical weak-topic memory and base questions on the current session context.',
      });
    }

    const cappedLimit = Math.min(Math.max(limit, 1), MAX_MEMORY_LIMIT);

    try {
      const weakTopics = await UserMemory.find({
        userId,
        status: 'weak',
      })
        .sort({ lastTestedAt: -1 })
        .limit(cappedLimit)
        .select('topic status notes lastTestedAt -_id')
        .lean();

      if (weakTopics.length === 0) {
        return JSON.stringify({
          ok: true,
          userId,
          count: 0,
          weakTopics: [],
          note: 'No previously recorded weak topics found for this user.',
        });
      }

      return JSON.stringify({
        ok: true,
        userId,
        count: weakTopics.length,
        weakTopics: weakTopics.map((item) => ({
          topic: item.topic,
          status: item.status,
          notes: item.notes || '',
          lastTestedAt: item.lastTestedAt
            ? new Date(item.lastTestedAt).toISOString()
            : null,
        })),
      });
    } catch (error) {
      return JSON.stringify({
        ok: false,
        error: `Failed to fetch user memory from database: ${error.message}`,
        recoveryHint:
          'Proceed with the interview using only the resume, JD, and current transcript.',
      });
    }
  },
  {
    name: 'get_user_weak_memory',
    description:
      'Retrieve a candidate’s previously recorded "weak" interview topics from MongoDB long-term memory using their userId. Call this before choosing follow-up or revision questions so the interview targets recurring gaps. Returns a JSON string with weakTopics or a recoverable error message.',
    schema: getUserMemoryInputSchema,
  }
);
