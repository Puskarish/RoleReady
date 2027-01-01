import mongoose from 'mongoose';
import InterviewSession from '../models/InterviewSession.js';
import UserMemory from '../models/UserMemory.js';
import { extractTextFromPdf } from '../utils/pdfExtractor.js';
import { applyContextGuardrail } from '../utils/tokenGuard.js';
import { getOrCreateDefaultUserId } from '../utils/defaultUser.js';
import {
  analyzeSkillGap,
  normalizeExperienceLevel,
} from '../agents/gapAnalysisAgent.js';
import { generateInterviewQuestions } from '../agents/questionGeneratorAgent.js';
import { evaluateInterviewSession } from '../agents/evaluatorAgent.js';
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
  const rawExperienceLevel = (req.body.experienceLevel || '').trim();
  const normalizedUserExperienceLevel =
    normalizeExperienceLevel(rawExperienceLevel);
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
    experienceLevel: normalizedUserExperienceLevel,
  });

  const resolvedRoleTrack = skillGap.detectedRoleTrack || null;
  const resolvedExperienceLevel =
    normalizedUserExperienceLevel ||
    skillGap.inferredExperienceLevel ||
    'Fresher / Intern';
  const resolvedCorePillars = Array.isArray(skillGap.recommendedPillars)
    ? skillGap.recommendedPillars
    : [];

  const resolvedUserId = userId || (await getOrCreateDefaultUserId());

  const session = await InterviewSession.create({
    userId: resolvedUserId,
    companyRole,
    roleTrack: resolvedRoleTrack,
    experienceLevel: resolvedExperienceLevel,
    corePillars: resolvedCorePillars,
    resumeText,
    jdText: guardedJdText,
    skillGap,
    tokenStats,
  });

  return res.status(201).json({
    sessionId: session._id,
    companyRole: session.companyRole,
    roleTrack: session.roleTrack,
    experienceLevel: session.experienceLevel,
    corePillars: session.corePillars,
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

  const overrideExperienceLevel = normalizeExperienceLevel(
    req.body?.experienceLevel || ''
  );
  const resolvedRoleTrack =
    (req.body?.roleTrack || '').trim() ||
    session.roleTrack ||
    session.skillGap?.detectedRoleTrack ||
    null;
  const resolvedExperienceLevel =
    overrideExperienceLevel ||
    session.experienceLevel ||
    session.skillGap?.inferredExperienceLevel ||
    'Fresher / Intern';
  const resolvedCorePillars =
    Array.isArray(session.corePillars) && session.corePillars.length > 0
      ? session.corePillars
      : Array.isArray(session.skillGap?.recommendedPillars)
        ? session.skillGap.recommendedPillars
        : [];

  const result = await generateInterviewQuestions({
    companyRole: session.companyRole,
    jdText: session.jdText,
    roleTrack: resolvedRoleTrack,
    experienceLevel: resolvedExperienceLevel,
    corePillars: resolvedCorePillars,
    skillGap: session.skillGap,
    userId: session.userId ? session.userId.toString() : null,
  });

  session.roleTrack = result.roleTrack || resolvedRoleTrack;
  session.experienceLevel = result.experienceLevel || resolvedExperienceLevel;
  session.corePillars =
    Array.isArray(result.corePillars) && result.corePillars.length > 0
      ? result.corePillars
      : resolvedCorePillars;
  session.questions = result.questions;
  session.currentQuestionIndex = 0;
  session.followUpCount = 0;
  session.isSessionComplete = false;
  await session.save();

  return res.status(200).json({
    sessionId: session._id,
    companyRole: session.companyRole,
    roleTrack: session.roleTrack,
    experienceLevel: session.experienceLevel,
    corePillars: session.corePillars,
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

  // Auto-attach default workspace user when no auth user is linked yet (so Memory Bank populates)
  if (!session.userId) {
    session.userId = await getOrCreateDefaultUserId();
  }

  // Scope chat history strictly to the current question so Q1 answers never leak into Q2 grading
  const currentQuestionHistory = (session.transcript || [])
    .filter((entry) => entry.questionIndex === activeIndex)
    .map((entry) => ({
      role: entry.role,
      content: entry.content,
    }));

  const graphResult = await interviewGraph.invoke(
    {
      sessionId: session._id.toString(),
      userId: session.userId ? session.userId.toString() : null,
      questions: session.questions,
      currentQuestionIndex: activeIndex,
      currentQuestion: activeQuestion?.questionText || activeQuestion?.question || '',
      rubric: activeQuestion?.expectedRubric || null,
      chatHistory: currentQuestionHistory,
      userAnswer,
      followUpCount: session.followUpCount || 0,
    },
    { recursionLimit: DEFAULT_RECURSION_LIMIT }
  );

  session.transcript.push(
    {
      role: 'user',
      content: userAnswer || '(skipped answer)',
      questionIndex: activeIndex,
    },
    {
      role: 'assistant',
      content: graphResult.reply,
      questionIndex: activeIndex,
    }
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

function deriveSessionStatus(session) {
  if (session.isSessionComplete) return 'completed';
  if ((session.transcriptCount || 0) > 0) return 'in_progress';
  if ((session.questionCount || 0) > 0) return 'ready';
  if (session.hasSkillGap) return 'analyzed';
  return 'draft';
}

function extractSessionScore(finalReport) {
  if (!finalReport || typeof finalReport !== 'object') return null;
  const candidate =
    typeof finalReport.overallScore === 'number'
      ? finalReport.overallScore
      : typeof finalReport.score === 'number'
        ? finalReport.score
        : null;
  return candidate;
}

function sendSseEvent(res, eventName, payload) {
  if (res.writableEnded || res.destroyed) return;
  res.write(`event: ${eventName}\ndata: ${JSON.stringify(payload)}\n\n`);
}

function describeNodeStatus(nodeName, nodeUpdate = {}) {
  if (nodeName === 'coach') {
    const decision = nodeUpdate.agentDecision || 'evaluated';
    if (decision === 'next_question') {
      return 'Solid answer! Preparing to move forward.';
    }
    if (decision === 'stuck') {
      return 'Identified a gap. Preparing a short explanation.';
    }
    return 'Answer evaluated. Drafting a Socratic follow-up hint.';
  }

  if (nodeName === 'log_memory') {
    const step = Array.isArray(nodeUpdate.traceSteps)
      ? nodeUpdate.traceSteps[0]
      : null;
    if (step?.status === 'saved') {
      return `Saved weak topic "${step.topic}" to long-term memory.`;
    }
    return 'Checked long-term memory update.';
  }

  if (nodeName === 'advance_question') {
    const step = Array.isArray(nodeUpdate.traceSteps)
      ? nodeUpdate.traceSteps[0]
      : null;
    if (step?.isSessionComplete) {
      return 'All interview questions completed!';
    }
    if (step?.forcedByLoopGuard) {
      return 'Follow-up limit reached. Moving to the next question.';
    }
    return 'Loaded the next interview question.';
  }

  return `Completed step: ${nodeName}`;
}

export async function listSessions(req, res) {
  const { userId } = req.query;

  if (userId && !mongoose.Types.ObjectId.isValid(String(userId))) {
    return res.status(400).json({ error: 'Invalid userId format.' });
  }

  if (mongoose.connection.readyState !== 1) {
    return res.status(503).json({
      error: 'Database is not connected. Cannot load interview sessions.',
    });
  }

  const matchStage = userId
    ? [{ $match: { userId: new mongoose.Types.ObjectId(String(userId)) } }]
    : [];

  // Projection avoids sending bulky resumeText/jdText/transcript payloads to the dashboard
  const rawSessions = await InterviewSession.aggregate([
    ...matchStage,
    { $sort: { createdAt: -1 } },
    { $limit: 50 },
    {
      $project: {
        userId: 1,
        companyRole: 1,
        roleTrack: 1,
        experienceLevel: 1,
        currentQuestionIndex: 1,
        followUpCount: 1,
        isSessionComplete: 1,
        finalReport: 1,
        createdAt: 1,
        updatedAt: 1,
        hasSkillGap: { $cond: [{ $ifNull: ['$skillGap', false] }, true, false] },
        questionCount: { $size: { $ifNull: ['$questions', []] } },
        transcriptCount: { $size: { $ifNull: ['$transcript', []] } },
      },
    },
  ]);

  const sessions = rawSessions.map((item) => ({
    sessionId: item._id,
    userId: item.userId || null,
    companyRole: item.companyRole,
    roleTrack: item.roleTrack || null,
    experienceLevel: item.experienceLevel || 'Fresher / Intern',
    date: item.createdAt,
    updatedAt: item.updatedAt,
    status: deriveSessionStatus(item),
    score: extractSessionScore(item.finalReport),
    questionCount: item.questionCount,
    currentQuestionIndex: item.currentQuestionIndex || 0,
    isSessionComplete: Boolean(item.isSessionComplete),
    hasSkillGap: Boolean(item.hasSkillGap),
    hasReport: Boolean(item.finalReport),
  }));

  return res.status(200).json({ sessions });
}

export async function getSessionById(req, res) {
  const { sessionId } = req.params;

  if (!mongoose.Types.ObjectId.isValid(sessionId)) {
    return res.status(400).json({ error: 'Invalid sessionId format.' });
  }

  if (mongoose.connection.readyState !== 1) {
    return res.status(503).json({
      error: 'Database is not connected. Cannot load interview session.',
    });
  }

  const session = await InterviewSession.findById(sessionId).lean();
  if (!session) {
    return res.status(404).json({ error: 'Interview session not found.' });
  }

  return res.status(200).json({
    session: {
      ...session,
      sessionId: session._id,
      status: deriveSessionStatus({
        isSessionComplete: session.isSessionComplete,
        transcriptCount: session.transcript?.length || 0,
        questionCount: session.questions?.length || 0,
        hasSkillGap: Boolean(session.skillGap),
      }),
      score: extractSessionScore(session.finalReport),
    },
  });
}

export async function chatInterviewSessionStream(req, res) {
  const { sessionId } = req.params;

  // All HTTP validations run BEFORE flushing SSE 200 headers
  if (!mongoose.Types.ObjectId.isValid(sessionId)) {
    return res.status(400).json({ error: 'Invalid sessionId format.' });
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

  if (mongoose.connection.readyState !== 1) {
    return res.status(503).json({
      error: 'Database is not connected. Cannot load session or save transcript.',
    });
  }

  const session = await InterviewSession.findById(sessionId);
  if (!session) {
    return res.status(404).json({ error: 'Interview session not found.' });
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

  // Auto-attach default workspace user when no auth user is linked yet (so Memory Bank populates)
  if (!session.userId) {
    session.userId = await getOrCreateDefaultUserId();
  }

  // Scope chat history strictly to the current question so Q1 answers never leak into Q2 grading
  const currentQuestionHistory = (session.transcript || [])
    .filter((entry) => entry.questionIndex === activeIndex)
    .map((entry) => ({
      role: entry.role,
      content: entry.content,
    }));

  // Configure Server-Sent Events (SSE) stream
  res.setHeader('Content-Type', 'text/event-stream; charset=utf-8');
  res.setHeader('Cache-Control', 'no-cache, no-transform');
  res.setHeader('Connection', 'keep-alive');
  res.setHeader('X-Accel-Buffering', 'no');
  res.flushHeaders?.();

  let clientClosed = false;
  req.on('close', () => {
    clientClosed = true;
  });

  const graphInput = {
    sessionId: session._id.toString(),
    userId: session.userId ? session.userId.toString() : null,
    questions: session.questions,
    currentQuestionIndex: activeIndex,
    currentQuestion: activeQuestion?.questionText || activeQuestion?.question || '',
    rubric: activeQuestion?.expectedRubric || null,
    chatHistory: currentQuestionHistory,
    userAnswer,
    followUpCount: session.followUpCount || 0,
  };

  // Track merged graph state across node-by-node stream updates
  const mergedState = {
    agentDecision: 'follow_up',
    reply: '',
    detectedWeakTopic: null,
    memoryLogged: false,
    followUpCount: graphInput.followUpCount,
    currentQuestionIndex: activeIndex,
    isSessionComplete: false,
    traceSteps: [],
  };

  try {
    if (!clientClosed) {
      sendSseEvent(res, 'status', {
        node: 'coach',
        phase: 'started',
        message: 'Evaluating your answer against the rubric...',
      });
    }

    const stream = await interviewGraph.stream(graphInput, {
      streamMode: 'updates',
      recursionLimit: DEFAULT_RECURSION_LIMIT,
    });

    for await (const chunk of stream) {
      for (const [nodeName, nodeUpdate] of Object.entries(chunk || {})) {
        if (!nodeUpdate || typeof nodeUpdate !== 'object') continue;

        if (Array.isArray(nodeUpdate.traceSteps)) {
          mergedState.traceSteps.push(...nodeUpdate.traceSteps);
        }

        for (const [key, value] of Object.entries(nodeUpdate)) {
          if (key === 'traceSteps' || key === 'chatHistory') continue;
          mergedState[key] = value;
        }

        if (!clientClosed) {
          sendSseEvent(res, 'status', {
            node: nodeName,
            phase: 'completed',
            message: describeNodeStatus(nodeName, nodeUpdate),
            detail: Array.isArray(nodeUpdate.traceSteps)
              ? nodeUpdate.traceSteps[0] || null
              : null,
          });
        }
      }
    }

    // Persist turn even if browser disconnects right after generation finishes
    session.transcript.push(
      {
        role: 'user',
        content: userAnswer || '(skipped answer)',
        questionIndex: activeIndex,
      },
      {
        role: 'assistant',
        content: mergedState.reply,
        questionIndex: activeIndex,
      }
    );
    session.currentQuestionIndex = mergedState.currentQuestionIndex;
    session.followUpCount = mergedState.followUpCount;
    session.isSessionComplete = mergedState.isSessionComplete;
    await session.save();

    if (!clientClosed) {
      const nextQuestion =
        mergedState.isSessionComplete ||
        mergedState.agentDecision !== 'next_question'
          ? null
          : session.questions[mergedState.currentQuestionIndex] || null;

      sendSseEvent(res, 'final', {
        sessionId: session._id,
        reply: mergedState.reply,
        agentDecision: mergedState.agentDecision,
        detectedWeakTopic: mergedState.detectedWeakTopic,
        memoryLogged: mergedState.memoryLogged,
        followUpCount: mergedState.followUpCount,
        currentQuestionIndex: mergedState.currentQuestionIndex,
        nextQuestion,
        isSessionComplete: mergedState.isSessionComplete,
        traceSteps: mergedState.traceSteps,
      });
      res.end();
    }
  } catch (error) {
    console.error('[ChatStream] SSE execution error:', error.message);
    if (!clientClosed) {
      sendSseEvent(res, 'error', {
        error: error.message || 'Streaming interview turn failed.',
        statusCode: error.statusCode || 500,
      });
      res.end();
    }
  }
}

export async function endInterviewSession(req, res) {
  const { sessionId } = req.params;

  if (!mongoose.Types.ObjectId.isValid(sessionId)) {
    return res.status(400).json({ error: 'Invalid sessionId format.' });
  }

  if (mongoose.connection.readyState !== 1) {
    return res.status(503).json({
      error: 'Database is not connected. Cannot evaluate or finalize session.',
    });
  }

  const session = await InterviewSession.findById(sessionId);
  if (!session) {
    return res.status(404).json({ error: 'Interview session not found.' });
  }

  if (!Array.isArray(session.questions) || session.questions.length === 0) {
    return res.status(400).json({
      error: 'No interview questions found for this session. Cannot generate a report.',
    });
  }

  const forceRegenerate = Boolean(req.body?.forceRegenerate);

  // Return cached report immediately unless caller explicitly asks to regenerate
  if (session.finalReport && !forceRegenerate) {
    return res.status(200).json({
      sessionId: session._id,
      companyRole: session.companyRole,
      roleTrack: session.roleTrack || null,
      experienceLevel: session.experienceLevel || 'Fresher / Intern',
      status: 'completed',
      finalReport: session.finalReport,
      cached: true,
    });
  }

  const { report, tokenStats } = await evaluateInterviewSession({
    companyRole: session.companyRole,
    roleTrack: session.roleTrack || session.skillGap?.detectedRoleTrack || null,
    experienceLevel:
      session.experienceLevel ||
      session.skillGap?.inferredExperienceLevel ||
      'Fresher / Intern',
    corePillars: session.corePillars || [],
    questions: session.questions,
    transcript: session.transcript || [],
  });

  const { memoryUpdates = [], ...reportCore } = report;
  const finalReport = {
    ...reportCore,
    tokenStats,
    evaluatedAt: new Date().toISOString(),
  };

  if (!session.userId) {
    session.userId = await getOrCreateDefaultUserId();
  }

  session.finalReport = finalReport;
  session.isSessionComplete = true;
  await session.save();

  // Fail-soft update of UserMemory mastery states for authenticated sessions
  let memoryUpdatesApplied = 0;
  if (
    session.userId &&
    mongoose.Types.ObjectId.isValid(session.userId.toString()) &&
    memoryUpdates.length > 0
  ) {
    for (const item of memoryUpdates) {
      const topic = String(item?.topic || '').trim();
      if (!topic) continue;

      try {
        await UserMemory.findOneAndUpdate(
          { userId: session.userId, topic },
          {
            $set: {
              status: item.status,
              notes: `Session ${session._id}: ${item.note}`,
              lastTestedAt: new Date(),
            },
          },
          { upsert: true, new: true, setDefaultsOnInsert: true }
        );
        memoryUpdatesApplied++;
      } catch (err) {
        console.warn(
          `[EndSession] Failed to update UserMemory for "${topic}": ${err.message}`
        );
      }
    }
  }

  return res.status(200).json({
    sessionId: session._id,
    companyRole: session.companyRole,
    roleTrack: session.roleTrack || null,
    experienceLevel: session.experienceLevel || 'Fresher / Intern',
    status: 'completed',
    finalReport,
    memoryUpdatesApplied,
    cached: false,
  });
}
