import { ChatPromptTemplate } from "@langchain/core/prompts";
import { ChatGoogleGenerativeAI } from "@langchain/google-genai";
import { z } from "zod";

const DEFAULT_MODEL = "gemini-2.5-flash";
const MAX_RETRY_ATTEMPTS = 1;

/**
 * Strict output contract for Agent 1 (Gap-Analysis Agent).
 */
export const gapAnalysisSchema = z.object({
  matchedSkills: z
    .array(z.string())
    .describe(
      "Technical skills explicitly present in BOTH the candidate resume and the job description."
    ),
  missingSkills: z
    .array(z.string())
    .describe(
      "Required or preferred skills from the job description that are missing or weak in the resume."
    ),
  resumeProjects: z
    .array(
      z.object({
        name: z.string().describe("Project title from the resume."),
        techStack: z
          .array(z.string())
          .describe("Technologies, frameworks, and tools used in this project."),
        keyHighlight: z
          .string()
          .describe("One concise summary of impact, scale, or engineering highlight."),
      })
    )
    .describe("Key technical projects extracted from the candidate resume."),
  focusAreas: z
    .array(z.string())
    .describe(
      "Top prioritized interview topics to probe based on missing skills and resume project depth."
    ),
});

const gapAnalysisPrompt = ChatPromptTemplate.fromMessages([
  [
    "system",
    [
      "You are an expert Senior Technical Recruiter and Engineering Hiring Manager.",
      "Your task is to perform a grounded, objective Skill Gap Analysis comparing a candidate's resume against a target job description.",
      "Rules:",
      "1. Only mark a skill in matchedSkills if there is clear evidence in the resume.",
      "2. List important JD requirements absent from the resume under missingSkills.",
      "3. Extract projects strictly from the resume text — never invent or fabricate project details.",
      "4. Keep focusAreas actionable and prioritized for a technical interview.",
      "{retryInstruction}",
    ].join("\n"),
  ],
  [
    "human",
    [
      "Target Company & Role: {companyRole}",
      "",
      "--- CANDIDATE RESUME ---",
      "{resumeText}",
      "",
      "--- JOB DESCRIPTION ---",
      "{jdText}",
    ].join("\n"),
  ],
]);

/**
 * Creates the Gemini chat model bound to the strict Zod output schema.
 */
function createStructuredGapModel() {
  const apiKey = process.env.GEMINI_API_KEY;
  if (!apiKey || apiKey === "your_gemini_api_key_here") {
    const error = new Error(
      "GEMINI_API_KEY is missing or unconfigured in backend/.env."
    );
    error.statusCode = 500;
    throw error;
  }

  const model = new ChatGoogleGenerativeAI({
    model: process.env.GEMINI_MODEL || DEFAULT_MODEL,
    apiKey,
    temperature: 0.2,
  });

  return model.withStructuredOutput(gapAnalysisSchema);
}

/**
 * Checks whether an error is a non-retryable configuration/auth failure.
 */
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
 * Runs Agent 1 (Gap-Analysis Agent) with 1 automatic retry guardrail if
 * structured output generation or Zod validation fails.
 *
 * @param {object} input
 * @param {string} input.companyRole
 * @param {string} input.resumeText
 * @param {string} input.jdText
 * @param {object} [structuredRunner] - Optional runner override for testing.
 * @returns {Promise<z.infer<typeof gapAnalysisSchema>>}
 */
export async function analyzeSkillGap(
  { companyRole, resumeText, jdText },
  structuredRunner
) {
  const runner = structuredRunner || createStructuredGapModel();
  const totalAttempts = 1 + MAX_RETRY_ATTEMPTS;
  let lastError = null;

  for (let attempt = 1; attempt <= totalAttempts; attempt++) {
    const retryInstruction =
      attempt > 1
        ? "IMPORTANT: Your previous output failed strict schema validation. Return ONLY valid JSON strictly matching all required fields and types."
        : "";

    try {
      const messages = await gapAnalysisPrompt.formatMessages({
        companyRole,
        resumeText,
        jdText,
        retryInstruction,
      });

      const rawOutput = await runner.invoke(messages);
      const validated = gapAnalysisSchema.parse(rawOutput);
      return validated;
    } catch (error) {
      lastError = error;

      if (isNonRetryableError(error) || attempt === totalAttempts) {
        break;
      }

      console.warn(
        `[GapAnalysisAgent] Attempt ${attempt} failed (${error.message}). Retrying once...`
      );
    }
  }

  const finalError = new Error(
    `Gap-Analysis Agent failed after ${totalAttempts} attempts: ${lastError?.message}`
  );
  finalError.statusCode = lastError?.statusCode || 502;
  throw finalError;
}
