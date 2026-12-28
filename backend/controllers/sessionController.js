import mongoose from 'mongoose';
import InterviewSession from '../models/InterviewSession.js';
import { extractTextFromPdf } from '../utils/pdfExtractor.js';
import { applyContextGuardrail } from '../utils/tokenGuard.js';
import { analyzeSkillGap } from '../agents/gapAnalysisAgent.js';
import { generateInterviewQuestions } from '../agents/questionGeneratorAgent.js';
import {
  DEFAULT_RECURSION_LIMIT,
  interviewGraph,
} from '../graph/interviewGraph.js';

const MAX_ANSWER_CHARS = 4000;

export async function uploadSession(req, res) {
  if (!req.file) {
    return res.status(400).json({
      error: 'Resume PDF file is required (form field name: "resume").',
    });
  }

  const companyRole = (req.body.companyRole || req.body.targetCompany || '').trim();
  const jdText = (req.body.jdText || '').trim();
  const userId = req.body.userId || null;

  if (!companyRole) {
    return res.status(400).json({
      error: 'Target company or role ("companyRole") is required.',
    });
  }

  if (!jdText) {
    return res.status(400).json({
      error: 'Job description text ("jdText") is required.',
    });
  }

  if (userId && !mongoose.Types.ObjectId.isValid(userId)) {
    return res.status(400).json({
      error: 'Invalid userId format.',
    });
  }

  const { text: rawResumeText, pageCount } = await extractTextFromPdf(
    req.file.buffer
  );

  const { resumeText, jdText: guardedJdText, tokenStats } =
    applyContextGuardrail({
      resumeText: rawResumeText,
      jdText,
    });

  if (tokenStats.wasTrimmed) {
    console.warn(`[TokenGuard] ${tokenStats.warning}`);
  }

  // Fail fast before calling Gemini so we never waste API quota when DB is down
  if (mongoose.connection.readyState !== 1) {
    return res.status(503).json({
      error:
        'Database is not connected. Add MONGO_URI to backend/.env and restart the server.',
      tokenStats,
      pageCount,
    });
  }

  const skillGap = await analyzeSkillGap({
    resumeText,
    jdText: guardedJdText,
    companyRole,
  });

  const session = await InterviewSession.create({
    userId,
    companyRole,
    resumeText,
    jdText: guardedJdText,
    skillGap,
    tokenStats,
  });

  return res.status(201).json({
    sessionId: session._id,
    companyRole: session.companyRole,
    pageCount,
    tokenStats: session.tokenStats,
    skillGap: session.skillGap,
    warning: session.tokenStats.warning,
  });
}

export async function generateSessionQuestions(req, res) {
  const { sessionId } = req.params;

  if (!mongoose.Types.ObjectId.isValid(sessionId)) {
    return res.status(400).json({
      error: 'Invalid sessionId format.',
    });
  }

  // Fail fast before calling Gemini/Tavily when DB is disconnected
  if (mongoose.connection.readyState !== 1) {
    return res.status(503).json({
      error: 'Database is not connected. Cannot load session or save generated questions.',
    });
  }

  const session = await InterviewSession.findById(sessionId);
  if (!session) {
    return res.status(404).json({
      error: 'Interview session not found.',
    });
  }

  if (!session.skillGap) {
    return res.status(400).json({
      error: 'Session is missing skillGap analysis. Upload the resume first.',
    });
  }

  const result = await generateInterviewQuestions({
    companyRole: session.companyRole,
    skillGap: session.skillGap,
    userId: session.userId ? session.userId.toString() : null,
  });

  session.questions = result.questions;
  session.currentQuestionIndex = 0;
  session.followUpCount = 0;
  session.isSessionComplete = false;
  await session.save();

  return res.status(200).json({
    sessionId: session._id,
    companyRole: session.companyRole,
    questionCount: session.questions.length,
    researchSummary: result.researchSummary,
    toolCallsExecuted: result.toolCallsExecuted,
    questions: session.questions,
  });
}

export async function chatInterviewSession(req, res) {
  const { sessionId } = req.params;

  if (!mongoose.Types.ObjectId.isValid(sessionId)) {
    return res.status(400).json({
      error: 'Invalid sessionId format.',
    });
  }

  const rawAnswer =
    req.body?.userAnswer !== undefined ? req.body.userAnswer : req.body?.message;

  if (typeof rawAnswer !== 'string') {
    return res.status(400).json({
      error: 'A string "userAnswer" (or "message") field is required.',
    });
  }

  if (rawAnswer.length > MAX_ANSWER_CHARS) {
    return res.status(400).json({
      error: `Answer exceeds the ${MAX_ANSWER_CHARS}-character limit. Please keep your response concise.`,
    });
  }

  const userAnswer = rawAnswer.trim();

  // Fail fast before running LangGraph/Gemini when DB is disconnected
  if (mongoose.connection.readyState !== 1) {
    return res.status(503).json({
      error: 'Database is not connected. Cannot load session or save transcript.',
    });
  }

  const session = await InterviewSession.findById(sessionId);
  if (!session) {
    return res.status(404).json({
      error: 'Interview session not found.',
    });
  }

  if (!Array.isArray(session.questions) || session.questions.length === 0) {
    return res.status(400).json({
      error: 'No interview questions found for this session. Generate questions first.',
    });
  }

  if (session.isSessionComplete) {
    return res.status(400).json({
      error: 'This interview session is already complete.',
      isSessionComplete: true,
    });
  }

  const activeIndex = Math.min(
    session.currentQuestionIndex || 0,
    session.questions.length - 1
  );
  const activeQuestion = session.questions[activeIndex];

  const graphResult = await interviewGraph.invoke(
    {
      sessionId: session._id.toString(),
      userId: session.userId ? session.userId.toString() : null,
      questions: session.questions,
      currentQuestionIndex: activeIndex,
      currentQuestion: activeQuestion?.question || '',
      rubric: activeQuestion?.expectedRubric || null,
      chatHistory: (session.transcript || []).map((entry) => ({
        role: entry.role,
        content: entry.content,
      })),
      userAnswer,
      followUpCount: session.followUpCount || 0,
    },
    { recursionLimit: DEFAULT_RECURSION_LIMIT }
  );

  session.transcript.push(
    { role: 'user', content: userAnswer || '(skipped answer)' },
    { role: 'assistant', content: graphResult.reply }
  );
  session.currentQuestionIndex = graphResult.currentQuestionIndex;
  session.followUpCount = graphResult.followUpCount;
  session.isSessionComplete = graphResult.isSessionComplete;

  await session.save();

  const nextQuestion =
    graphResult.isSessionComplete || graphResult.agentDecision !== 'next_question'
      ? null
      : session.questions[graphResult.currentQuestionIndex] || null;

  return res.status(200).json({
    sessionId: session._id,
    reply: graphResult.reply,
    agentDecision: graphResult.agentDecision,
    detectedWeakTopic: graphResult.detectedWeakTopic,
    memoryLogged: graphResult.memoryLogged,
    followUpCount: graphResult.followUpCount,
    currentQuestionIndex: graphResult.currentQuestionIndex,
    nextQuestion,
    isSessionComplete: graphResult.isSessionComplete,
    traceSteps: graphResult.traceSteps,
  });
}
