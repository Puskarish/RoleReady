import {
  HumanMessage,
  SystemMessage,
  ToolMessage,
} from "@langchain/core/messages";
import { ChatGoogleGenerativeAI } from "@langchain/google-genai";
import { z } from "zod";
import { getUserMemoryTool } from "../tools/getUserMemoryTool.js";
import { webSearchTool } from "../tools/webSearchTool.js";

const DEFAULT_MODEL = "gemini-2.5-flash";
const MAX_TOOL_ITERATIONS = 4;
const MAX_RETRY_ATTEMPTS = 1;

export const questionItemSchema = z.object({
  question: z
    .string()
    .describe("Clear, realistic technical interview question tailored to the candidate."),
  topic: z
    .string()
    .describe("Primary technical topic (e.g., Redis Caching, MongoDB Indexing)."),
  difficulty: z
    .enum(["easy", "medium", "hard"])
    .describe("Question difficulty level matched to target role."),
  expectedConcepts: z
    .array(z.string())
    .describe("Core technical keywords or concepts expected in a strong answer."),
  expectedRubric: z.object({
    keyConcepts: z
      .array(z.string())
      .describe("Must-cover technical concepts for full marks."),
    evaluationCriteria: z
      .string()
      .describe("Clear criteria distinguishing an average answer from a strong one."),
    commonPitfalls: z
      .array(z.string())
      .describe("Common candidate mistakes or shallow answers to watch out for."),
  }),
});

export const questionsOutputSchema = z.object({
  questions: z
    .array(questionItemSchema)
    .length(5)
    .describe("Exactly 5 tailored technical interview questions with rubrics."),
});

const tools = [webSearchTool, getUserMemoryTool];
const toolByName = Object.fromEntries(tools.map((t) => [t.name, t]));

function createBaseModel() {
  const apiKey = process.env.GEMINI_API_KEY;
  if (!apiKey || apiKey === "your_gemini_api_key_here") {
    const error = new Error(
      "GEMINI_API_KEY is missing or unconfigured in backend/.env."
    );
    error.statusCode = 500;
    throw error;
  }

  return new ChatGoogleGenerativeAI({
    model: process.env.GEMINI_MODEL || DEFAULT_MODEL,
    apiKey,
    temperature: 0.4,
  });
}

function isNonRetryableError(error) {
  const msg = (error?.message || "").toLowerCase();
  return (
    msg.includes("api_key") ||
    msg.includes("api key") ||
    msg.includes("permission_denied") ||
    msg.includes("unauthenticated")
  );
}

/**
 * Executes the ReAct tool-calling loop so the LLM can gather recent
 * company interview patterns and candidate weak-topic memories.
 */
async function runToolGatheringLoop(toolRunner, initialMessages) {
  const conversation = [...initialMessages];
  const toolTrace = [];

  for (let step = 1; step <= MAX_TOOL_ITERATIONS; step++) {
    const aiMessage = await toolRunner.invoke(conversation);
    conversation.push(aiMessage);

    const toolCalls = aiMessage?.tool_calls || [];
    if (toolCalls.length === 0) {
      break;
    }

    for (const call of toolCalls) {
      const selectedTool = toolByName[call.name];
      let toolResultContent;

      if (!selectedTool) {
        toolResultContent = JSON.stringify({
          error: `Unknown tool requested: ${call.name}`,
        });
      } else {
        const rawResult = await selectedTool.invoke(call.args || {});
        toolResultContent =
          typeof rawResult === "string" ? rawResult : JSON.stringify(rawResult);
      }

      toolTrace.push({
        step,
        tool: call.name,
        args: call.args || {},
      });

      conversation.push(
        new ToolMessage({
          tool_call_id: call.id || `${call.name}_${step}`,
          name: call.name,
          content: toolResultContent,
        })
      );
    }
  }

  return { conversation, toolTrace };
}

/**
 * Generates 5 tailored technical interview questions + expectedRubric using
 * Agent 2 (ReAct tool-calling loop + structured output guardrail).
 *
 * @param {object} input
 * @param {string} input.companyRole
 * @param {object} input.skillGap
 * @param {string|null} [input.userId]
 * @param {object} [deps] - Optional runner overrides for testing.
 */
export async function generateInterviewQuestions(
  { companyRole, skillGap, userId = null },
  deps = {}
) {
  const baseModel = deps.toolRunner || deps.structuredRunner ? null : createBaseModel();
  const toolRunner = deps.toolRunner || baseModel.bindTools(tools);
  const structuredRunner =
    deps.structuredRunner || baseModel.withStructuredOutput(questionsOutputSchema);

  const systemMessage = new SystemMessage(
    [
      "You are Agent 2 (Technical Interview Architect) for RoleReady.",
      "Your job is to prepare 5 high-signal technical interview questions tailored to the candidate's skillGap and target companyRole.",
      "Available tools:",
      "1. web_search_interview_questions: ALWAYS call this to check recent interview trends/questions for the target company and role.",
      "2. get_user_weak_memories: Call this when userId is provided to inspect past weak topics from MongoDB UserMemory.",
      "Gather insights using the tools first, then stop calling tools once you have enough context.",
    ].join("\n")
  );

  const humanMessage = new HumanMessage(
    [
      `Target Company & Role: ${companyRole}`,
      `Candidate userId: ${userId || "anonymous (no userId)"}`,
      "",
      "Skill Gap Analysis (from Agent 1):",
      JSON.stringify(skillGap, null, 2),
      "",
      "First gather relevant context using the available tools.",
    ].join("\n")
  );

  const { conversation, toolTrace } = await runToolGatheringLoop(toolRunner, [
    systemMessage,
    humanMessage,
  ]);

  const totalAttempts = 1 + MAX_RETRY_ATTEMPTS;
  let lastError = null;

  for (let attempt = 1; attempt <= totalAttempts; attempt++) {
    const retryNote =
      attempt > 1
        ? " IMPORTANT: Previous output failed schema validation. Ensure there are EXACTLY 5 questions, each with valid difficulty ('easy'|'medium'|'hard') and complete expectedRubric."
        : "";

    const finalInstruction = new HumanMessage(
      [
        "Now synthesize all gathered context (skillGap, web search insights, and any weak memories) into EXACTLY 5 tailored technical interview questions.",
        "Mix questions across:",
        "- Missing skills & prioritized focusAreas from skillGap",
        "- Deep-dive follow-ups on the candidate's resumeProjects",
        "- Any past weak topics from UserMemory (if found)",
        "- Recent role-specific interview patterns from web search",
        "Each question MUST include a structured expectedRubric (keyConcepts, evaluationCriteria, commonPitfalls)." +
          retryNote,
      ].join("\n")
    );

    try {
      const rawOutput = await structuredRunner.invoke([
        ...conversation,
        finalInstruction,
      ]);
      const validated = questionsOutputSchema.parse(rawOutput);
      return {
        questions: validated.questions,
        toolTrace,
      };
    } catch (error) {
      lastError = error;

      if (isNonRetryableError(error) || attempt === totalAttempts) {
        break;
      }

      console.warn(
        `[QuestionGeneratorAgent] Attempt ${attempt} failed (${error.message}). Retrying once...`
      );
    }
  }

  const finalError = new Error(
    `Question-Generator Agent failed after ${totalAttempts} attempts: ${lastError?.message}`
  );
  finalError.statusCode = lastError?.statusCode || 502;
  throw finalError;
}
