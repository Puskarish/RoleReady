import mongoose from 'mongoose';
import InterviewSession from '../models/InterviewSession.js';
import { extractTextFromPdf } from '../utils/pdfExtractor.js';
import { applyContextGuardrail } from '../utils/tokenGuard.js';
import { analyzeSkillGap } from '../agents/gapAnalysisAgent.js';
import { generateInterviewQuestions } from '../agents/questionGeneratorAgent.js';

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
