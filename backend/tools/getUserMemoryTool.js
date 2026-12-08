import { tool } from "@langchain/core/tools";
import mongoose from "mongoose";
import { z } from "zod";
import UserMemory from "../models/UserMemory.js";

/**
 * Tool 2: Retrieves a candidate's past "weak" topics from MongoDB UserMemory
 * so the Question-Generator Agent can revisit and test weak areas.
 */
export const getUserMemoryTool = tool(
  async ({ userId }) => {
    if (!userId || !mongoose.Types.ObjectId.isValid(userId)) {
      return JSON.stringify({
        found: false,
        weakTopics: [],
        message:
          "No valid userId provided for this session. Proceed without prior UserMemory.",
      });
    }

    try {
      const weakTopics = await UserMemory.find({
        userId,
        status: "weak",
      })
        .sort({ lastTestedAt: -1 })
        .limit(10)
        .select("topic status notes lastTestedAt -_id")
        .lean();

      return JSON.stringify({
        found: weakTopics.length > 0,
        count: weakTopics.length,
        weakTopics,
      });
    } catch (error) {
      console.warn(`[getUserMemoryTool] Query error: ${error.message}`);
      return JSON.stringify({
        found: false,
        weakTopics: [],
        error: "Failed to query UserMemory.",
      });
    }
  },
  {
    name: "get_user_weak_memories",
    description:
      "Fetch the candidate's past weak technical topics and notes from MongoDB UserMemory using their userId.",
    schema: z.object({
      userId: z
        .string()
        .optional()
        .describe("Candidate MongoDB ObjectId string, if available."),
    }),
  }
);
