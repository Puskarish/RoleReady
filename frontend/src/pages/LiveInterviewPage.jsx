import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import {
  Activity,
  AlertCircle,
  ArrowLeft,
  ArrowRight,
  Bot,
  Brain,
  CheckCircle2,
  Compass,
  Flag,
  Loader2,
  MessageSquare,
  RotateCcw,
  Send,
  ShieldCheck,
  Sparkles,
  Tag,
  User,
  X,
} from 'lucide-react';
import RoleReadyLogo from '../components/RoleReadyLogo.jsx';
import ThemeToggle from '../components/ThemeToggle.jsx';
import {
  endInterviewSession,
  fetchSessionById,
  generateSessionQuestions,
  streamInterviewChat,
} from '../lib/api.js';

const MAX_ANSWER_CHARS = 4000;
const STREAM_TIMEOUT_MS = 45000;

const DIFFICULTY_STYLES = {
  easy:
    'border-emerald-200 bg-emerald-50 text-emerald-700 dark:border-emerald-500/25 dark:bg-emerald-500/15 dark:text-emerald-300',
  medium:
    'border-amber-200 bg-amber-50 text-amber-700 dark:border-amber-500/25 dark:bg-amber-500/15 dark:text-amber-300',
  hard:
    'border-rose-200 bg-rose-50 text-rose-700 dark:border-rose-500/25 dark:bg-rose-500/15 dark:text-rose-300',
};

const TRACE_KIND_STYLES = {
  running: {
    dot: 'border-indigo-300 bg-indigo-50 text-indigo-600 dark:border-indigo-500/40 dark:bg-indigo-500/15 dark:text-indigo-300',
    badge: 'bg-indigo-50 text-indigo-700 dark:bg-indigo-500/15 dark:text-indigo-300',
  },
  coach: {
    dot: 'border-emerald-300 bg-emerald-50 text-emerald-600 dark:border-emerald-500/40 dark:bg-emerald-500/15 dark:text-emerald-300',
    badge: 'bg-emerald-50 text-emerald-700 dark:bg-emerald-500/15 dark:text-emerald-300',
  },
  guardrail: {
    dot: 'border-amber-300 bg-amber-50 text-amber-600 dark:border-amber-500/40 dark:bg-amber-500/15 dark:text-amber-300',
    badge: 'bg-amber-50 text-amber-700 dark:bg-amber-500/15 dark:text-amber-300',
  },
  memory: {
    dot: 'border-violet-300 bg-violet-50 text-violet-600 dark:border-violet-500/40 dark:bg-violet-500/15 dark:text-violet-300',
    badge: 'bg-violet-50 text-violet-700 dark:bg-violet-500/15 dark:text-violet-300',
  },
  advance: {
    dot: 'border-sky-300 bg-sky-50 text-sky-600 dark:border-sky-500/40 dark:bg-sky-500/15 dark:text-sky-300',
    badge: 'bg-sky-50 text-sky-700 dark:bg-sky-500/15 dark:text-sky-300',
  },
  error: {
    dot: 'border-rose-300 bg-rose-50 text-rose-600 dark:border-rose-500/40 dark:bg-rose-500/15 dark:text-rose-300',
    badge: 'bg-rose-50 text-rose-700 dark:bg-rose-500/15 dark:text-rose-300',
  },
};

function getMaxFollowUpsForQuestion(question) {
  const diff = String(question?.difficulty || 'medium').toLowerCase();
  if (diff === 'easy') return 1;
  if (diff === 'hard') return 3;
  return 2;
}

function getQuestionText(question) {
  return question?.questionText || question?.question || '';
}

function getQuestionSubTopic(question) {
  return question?.subTopic || question?.topic || null;
}

function formatClock(isoOrDate) {
  try {
    const date = isoOrDate ? new Date(isoOrDate) : new Date();
    return date.toLocaleTimeString('en-IN', {
      hour: '2-digit',
      minute: '2-digit',
      second: '2-digit',
      hour12: false,
    });
  } catch {
    return '';
  }
}

function formatCategoryLabel(category) {
  if (!category) return '';
  return String(category).replace(/_/g, ' ');
}

function TraceIcon({ kind, isRunning }) {
  if (isRunning) return <Loader2 className="h-3.5 w-3.5 animate-spin" />;
  if (kind === 'guardrail') return <ShieldCheck className="h-3.5 w-3.5" />;
  if (kind === 'memory') return <Brain className="h-3.5 w-3.5" />;
  if (kind === 'advance') return <ArrowRight className="h-3.5 w-3.5" />;
  if (kind === 'error') return <AlertCircle className="h-3.5 w-3.5" />;
  return <Sparkles className="h-3.5 w-3.5" />;
}

export default function LiveInterviewPage() {
  const { sessionId } = useParams();
  const navigate = useNavigate();

  const [session, setSession] = useState(null);
  const [messages, setMessages] = useState([]);
  const [currentQuestionIndex, setCurrentQuestionIndex] = useState(0);
  const [followUpCount, setFollowUpCount] = useState(0);
  const [isSessionComplete, setIsSessionComplete] = useState(false);

  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState(null);
  const [generatingQuestions, setGeneratingQuestions] = useState(false);

  const [answer, setAnswer] = useState('');
  const [streaming, setStreaming] = useState(false);
  const [streamError, setStreamError] = useState(null);
  const [failedAnswer, setFailedAnswer] = useState(null);

  const [traceGroups, setTraceGroups] = useState([]);
  const [sessionMemoriesLogged, setSessionMemoriesLogged] = useState([]);
  const [mobileTab, setMobileTab] = useState('chat'); // 'chat' | 'trace'
  const [showTracePanel, setShowTracePanel] = useState(false);
  const [endModalOpen, setEndModalOpen] = useState(false);
  const [endingSession, setEndingSession] = useState(false);
  const [endError, setEndError] = useState(null);

  const chatEndRef = useRef(null);
  const traceEndRef = useRef(null);
  const textareaRef = useRef(null);
  const activeAbortRef = useRef(null);

  const loadSession = useCallback(async () => {
    setLoading(true);
    setLoadError(null);
    try {
      const res = await fetchSessionById(sessionId);
      const loaded = res.session;
      setSession(loaded);
      setMessages(
        Array.isArray(loaded.transcript)
          ? loaded.transcript.map((m, idx) => ({
              id: `saved-${idx}`,
              role: m.role,
              content: m.content,
              createdAt: m.createdAt || loaded.updatedAt,
            }))
          : []
      );
      setCurrentQuestionIndex(loaded.currentQuestionIndex || 0);
      setFollowUpCount(loaded.followUpCount || 0);
      setIsSessionComplete(Boolean(loaded.isSessionComplete));
    } catch (err) {
      setLoadError(err.message || 'Unable to load interview session.');
    } finally {
      setLoading(false);
    }
  }, [sessionId]);

  useEffect(() => {
    loadSession();
    return () => {
      activeAbortRef.current?.abort();
    };
  }, [loadSession]);

  // Auto-scroll chat pane when new messages arrive or streaming status changes
  useEffect(() => {
    chatEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [messages.length, streaming]);

  // Auto-scroll trace pane on live updates
  useEffect(() => {
    traceEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [traceGroups]);

  // Close confirmation modal on Escape
  useEffect(() => {
    if (!endModalOpen) return;
    const onKeyDown = (e) => {
      if (e.key === 'Escape') setEndModalOpen(false);
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [endModalOpen]);

  const questions = useMemo(
    () => (Array.isArray(session?.questions) ? session.questions : []),
    [session]
  );
  const totalQuestions = questions.length;
  const activeIndex =
    totalQuestions > 0 ? Math.min(currentQuestionIndex, totalQuestions - 1) : 0;
  const activeQuestion = totalQuestions > 0 ? questions[activeIndex] : null;
  const activeQuestionNumber = totalQuestions > 0 ? activeIndex + 1 : 0;
  const activeMaxFollowUps = getMaxFollowUpsForQuestion(activeQuestion);
  const progressPct =
    totalQuestions > 0
      ? isSessionComplete
        ? 100
        : Math.round((activeQuestionNumber / totalQuestions) * 100)
      : 0;

  const roleTrack =
    session?.roleTrack || session?.skillGap?.detectedRoleTrack || null;
  const experienceLevel =
    session?.experienceLevel || session?.skillGap?.inferredExperienceLevel || null;

  const appendTraceEvent = useCallback((groupId, eventItem) => {
    setTraceGroups((prev) =>
      prev.map((group) => {
        if (group.id !== groupId) return group;
        // Replace an active "evaluating" spinner step when coach completes
        const updatedEvents = eventItem.replacesRunning
          ? group.events.map((ev) =>
              ev.id === 'coach-start'
                ? { ...ev, isRunning: false, status: 'done' }
                : ev
            )
          : group.events;
        return {
          ...group,
          events: [...updatedEvents, eventItem],
        };
      })
    );
  }, []);

  const handleGenerateMissingQuestions = async () => {
    setGeneratingQuestions(true);
    setLoadError(null);
    try {
      await generateSessionQuestions(sessionId);
      await loadSession();
    } catch (err) {
      setLoadError(err.message || 'Failed to generate interview questions.');
    } finally {
      setGeneratingQuestions(false);
    }
  };

  const sendAnswer = useCallback(
    async (rawText, { isRetry = false } = {}) => {
      const trimmed = String(rawText ?? '').trim();
      if (streaming || isSessionComplete || !activeQuestion) return;
      if (!trimmed && !isRetry) return;
      if (trimmed.length > MAX_ANSWER_CHARS) {
        setStreamError(
          `Answer exceeds the ${MAX_ANSWER_CHARS}-character limit. Please shorten it.`
        );
        return;
      }

      setStreamError(null);
      setFailedAnswer(null);
      setStreaming(true);

      const snapshotQuestionNum = activeQuestionNumber;
      const snapshotSubTopic = getQuestionSubTopic(activeQuestion) || 'General';
      const snapshotDiff = String(activeQuestion.difficulty || 'medium').toLowerCase();
      const snapshotMaxFollowUps = activeMaxFollowUps;
      const turnGroupId = `turn-${Date.now()}`;
      const optimisticUserMsgId = `user-${Date.now()}`;

      if (!isRetry) {
        setAnswer('');
        setMessages((prev) => [
          ...prev,
          {
            id: optimisticUserMsgId,
            role: 'user',
            content: trimmed,
            createdAt: new Date().toISOString(),
          },
        ]);
      }

      setTraceGroups((prev) => [
        ...prev,
        {
          id: turnGroupId,
          turnNumber: prev.length + 1,
          questionNumber: snapshotQuestionNum,
          subTopic: snapshotSubTopic,
          difficulty: snapshotDiff,
          status: 'running',
          events: [],
        },
      ]);

      const controller = new AbortController();
      activeAbortRef.current = controller;
      let timedOut = false;
      const timeoutId = setTimeout(() => {
        timedOut = true;
        controller.abort();
      }, STREAM_TIMEOUT_MS);

      try {
        const finalPayload = await streamInterviewChat(
          sessionId,
          { userAnswer: trimmed },
          {
            signal: controller.signal,
            onEvent: ({ event, data }) => {
              const timestamp = formatClock();

              if (event === 'status') {
                const { node, phase, detail } = data || {};

                if (node === 'coach' && phase === 'started') {
                  appendTraceEvent(turnGroupId, {
                    id: 'coach-start',
                    kind: 'running',
                    isRunning: true,
                    title: 'Coach Agent evaluating answer...',
                    subtitle: `Rubric check for Q${snapshotQuestionNum} (${snapshotSubTopic})`,
                    timestamp,
                  });
                  return;
                }

                if (node === 'coach' && phase === 'completed') {
                  const decision = detail?.decision || 'evaluated';
                  const usedFollowUps =
                    typeof detail?.followUpCount === 'number'
                      ? detail.followUpCount
                      : followUpCount;

                  appendTraceEvent(turnGroupId, {
                    id: `coach-done-${Date.now()}`,
                    kind: 'coach',
                    isRunning: false,
                    replacesRunning: true,
                    title:
                      decision === 'next_question'
                        ? 'Answer evaluated — solid response'
                        : decision === 'stuck'
                          ? 'Answer evaluated — gap identified'
                          : 'Answer evaluated — drafting Socratic hint',
                    subtitle: `Decision: ${decision.replace('_', ' ')}`,
                    timestamp,
                  });

                  // Explicit Guardrail Trace Step matching difficulty cap (1/1 Easy or 1/2 Medium/Hard)
                  const cappedDisplay = `${Math.min(usedFollowUps, snapshotMaxFollowUps)}/${snapshotMaxFollowUps}`;
                  appendTraceEvent(turnGroupId, {
                    id: `guardrail-${Date.now()}`,
                    kind: 'guardrail',
                    isRunning: false,
                    title: `Guardrail check (Follow-up ${cappedDisplay} for ${
                      snapshotDiff.charAt(0).toUpperCase() + snapshotDiff.slice(1)
                    })`,
                    subtitle:
                      decision !== 'follow_up' && usedFollowUps >= snapshotMaxFollowUps
                        ? 'Follow-up round completed — moving to the next question'
                        : `Within ${snapshotDiff}-difficulty follow-up cap`,
                    timestamp,
                  });
                  return;
                }

                if (node === 'log_memory' && phase === 'completed') {
                  const savedTopic = detail?.topic || snapshotSubTopic;
                  const saved = detail?.status === 'saved';
                  if (saved) {
                    setSessionMemoriesLogged((prev) =>
                      prev.includes(savedTopic) ? prev : [...prev, savedTopic]
                    );
                  }
                  appendTraceEvent(turnGroupId, {
                    id: `memory-${Date.now()}`,
                    kind: 'memory',
                    isRunning: false,
                    title: saved
                      ? `Memory Updated: ${savedTopic}`
                      : `Memory check: ${savedTopic}`,
                    subtitle: saved
                      ? 'Logged weak topic to long-term Memory Bank'
                      : detail?.status === 'skipped_anonymous_user'
                        ? 'Anonymous session (link a user account to persist memory)'
                        : data?.message || 'Checked long-term memory',
                    timestamp,
                  });
                  return;
                }

                if (node === 'advance_question' && phase === 'completed') {
                  appendTraceEvent(turnGroupId, {
                    id: `advance-${Date.now()}`,
                    kind: 'advance',
                    isRunning: false,
                    title: detail?.isSessionComplete
                      ? `Interview Complete (${totalQuestions}/${totalQuestions})`
                      : detail?.forcedByLoopGuard
                        ? 'Bounded loop forced next question'
                        : `Advanced to Question ${(detail?.nextQuestionIndex ?? activeIndex) + 1} of ${totalQuestions}`,
                    subtitle: data?.message || '',
                    timestamp,
                  });
                }
              }
            },
          }
        );

        setTraceGroups((prev) =>
          prev.map((g) => (g.id === turnGroupId ? { ...g, status: 'completed' } : g))
        );

        setMessages((prev) => [
          ...prev,
          {
            id: `assistant-${Date.now()}`,
            role: 'assistant',
            content: finalPayload.reply,
            decision: finalPayload.agentDecision,
            createdAt: new Date().toISOString(),
          },
        ]);

        setCurrentQuestionIndex(finalPayload.currentQuestionIndex ?? activeIndex);
        setFollowUpCount(finalPayload.followUpCount ?? 0);
        setIsSessionComplete(Boolean(finalPayload.isSessionComplete));

        if (finalPayload.memoryLogged && finalPayload.detectedWeakTopic) {
          setSessionMemoriesLogged((prev) =>
            prev.includes(finalPayload.detectedWeakTopic)
              ? prev
              : [...prev, finalPayload.detectedWeakTopic]
          );
        }
      } catch (err) {
        const message = timedOut
          ? 'The coach took too long to respond (timeout). Please retry your answer.'
          : err.name === 'AbortError'
            ? 'Request was cancelled. You can retry whenever ready.'
            : err.message || 'Network connection lost while streaming response.';

        setStreamError(message);
        setFailedAnswer(trimmed);
        setTraceGroups((prev) =>
          prev.map((g) =>
            g.id === turnGroupId
              ? {
                  ...g,
                  status: 'error',
                  events: [
                    ...g.events.map((ev) => ({ ...ev, isRunning: false })),
                    {
                      id: `err-${Date.now()}`,
                      kind: 'error',
                      isRunning: false,
                      title: timedOut ? 'Stream timed out' : 'Stream interrupted',
                      subtitle: message,
                      timestamp: formatClock(),
                    },
                  ],
                }
              : g
          )
        );
      } finally {
        clearTimeout(timeoutId);
        activeAbortRef.current = null;
        setStreaming(false);
        textareaRef.current?.focus();
      }
    },
    [
      activeIndex,
      activeMaxFollowUps,
      activeQuestion,
      activeQuestionNumber,
      appendTraceEvent,
      followUpCount,
      isSessionComplete,
      sessionId,
      streaming,
      totalQuestions,
    ]
  );

  const handleFormSubmit = (e) => {
    e.preventDefault();
    sendAnswer(answer);
  };

  const handleKeyDown = (e) => {
    // Enter submits, Shift+Enter inserts newline
    if (e.key === 'Enter' && !e.shiftKey) {
      e.preventDefault();
      if (answer.trim() && !streaming && !isSessionComplete) {
        sendAnswer(answer);
      }
    }
  };

  const handleRetry = () => {
    if (!failedAnswer) return;
    sendAnswer(failedAnswer, { isRetry: true });
  };

  const handleEndAndEvaluate = async () => {
    setEndingSession(true);
    setEndError(null);
    activeAbortRef.current?.abort();

    try {
      await endInterviewSession(sessionId);
      navigate(`/interview/${sessionId}/report`);
    } catch (err) {
      setEndError(
        err.message || 'Could not generate your final scorecard. Please try again.'
      );
      setEndModalOpen(true);
    } finally {
      setEndingSession(false);
    }
  };

  const answeredCount = messages.filter((m) => m.role === 'user').length;
  const latestTraceRunning = traceGroups.some((g) => g.status === 'running');

  if (loading) {
    return (
      <div className="min-h-screen bg-zinc-50 dark:bg-zinc-950 text-zinc-900 dark:text-zinc-100 flex items-center justify-center p-6">
        <div className="flex flex-col items-center gap-3 text-sm text-zinc-600 dark:text-zinc-400">
          <Loader2 className="h-6 w-6 animate-spin text-indigo-600 dark:text-indigo-400" />
          <span>Loading interview workspace...</span>
        </div>
      </div>
    );
  }

  if (loadError || !session) {
    return (
      <div className="min-h-screen bg-zinc-50 dark:bg-zinc-950 text-zinc-900 dark:text-zinc-100 flex items-center justify-center p-6">
        <div className="max-w-md w-full rounded-2xl border border-zinc-200 bg-white dark:border-zinc-800 dark:bg-zinc-900/70 p-6 text-center space-y-4">
          <div className="mx-auto h-11 w-11 rounded-2xl border border-rose-200 bg-rose-50 dark:border-rose-500/30 dark:bg-rose-500/10 flex items-center justify-center text-rose-600 dark:text-rose-400">
            <AlertCircle className="h-5 w-5" />
          </div>
          <div>
            <h2 className="text-base font-semibold text-zinc-900 dark:text-white">
              Could not open interview session
            </h2>
            <p className="mt-1 text-xs text-zinc-600 dark:text-zinc-400">
              {loadError || 'Session not found.'}
            </p>
          </div>
          <div className="flex items-center justify-center gap-2.5">
            <Link
              to="/dashboard"
              className="rounded-lg border border-zinc-200 bg-white px-4 py-2 text-xs font-medium text-zinc-700 hover:bg-zinc-100 dark:border-zinc-700 dark:bg-zinc-800 dark:text-zinc-200 dark:hover:bg-zinc-700"
            >
              Back to Dashboard
            </Link>
            <button
              type="button"
              onClick={loadSession}
              className="inline-flex items-center gap-1.5 rounded-lg bg-indigo-600 px-4 py-2 text-xs font-semibold text-white hover:bg-indigo-500"
            >
              <RotateCcw className="h-3.5 w-3.5" />
              Retry
            </button>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="h-screen overflow-hidden flex flex-col bg-zinc-50 text-zinc-900 dark:bg-zinc-950 dark:text-zinc-100 transition-colors duration-200">
      {/* Distraction-free Top Bar */}
      <header className="shrink-0 border-b border-zinc-200 bg-white/90 dark:border-zinc-800/80 dark:bg-zinc-950/90 backdrop-blur-xl px-4 sm:px-6 py-3">
        <div className="flex items-center justify-between gap-3">
          {/* Left: Back + Brand + Session Title */}
          <div className="flex items-center gap-3 min-w-0">
            <Link
              to="/dashboard"
              className="inline-flex items-center justify-center rounded-lg border border-zinc-200 bg-white p-2 text-zinc-600 hover:text-zinc-900 hover:bg-zinc-100 dark:border-zinc-800 dark:bg-zinc-900 dark:text-zinc-400 dark:hover:text-white dark:hover:bg-zinc-800 transition-colors shrink-0"
              aria-label="Back to Dashboard"
              title="Back to Dashboard"
            >
              <ArrowLeft className="h-4 w-4" />
            </Link>

            <div className="hidden md:block shrink-0">
              <RoleReadyLogo />
            </div>

            <div className="hidden md:block h-6 w-px bg-zinc-200 dark:bg-zinc-800 shrink-0" />

            <div className="min-w-0">
              <div className="flex items-center gap-2 min-w-0">
                <h1 className="text-sm sm:text-base font-semibold text-zinc-900 dark:text-white truncate">
                  {session.companyRole}
                </h1>
                {roleTrack && (
                  <span className="hidden sm:inline-flex items-center gap-1 rounded-full border border-indigo-200 bg-indigo-50 px-2.5 py-0.5 text-[11px] font-medium text-indigo-700 dark:border-indigo-500/25 dark:bg-indigo-500/15 dark:text-indigo-300 shrink-0">
                    <Compass className="h-3 w-3" />
                    {roleTrack}
                  </span>
                )}
                {experienceLevel && (
                  <span className="hidden lg:inline-flex items-center rounded-full border border-zinc-200 bg-zinc-100 px-2.5 py-0.5 text-[11px] font-medium text-zinc-700 dark:border-zinc-700 dark:bg-zinc-800 dark:text-zinc-300 shrink-0">
                    {experienceLevel}
                  </span>
                )}
              </div>

              {totalQuestions > 0 && (
                <div className="mt-1 flex items-center gap-2.5">
                  <span className="text-[11px] font-medium text-zinc-600 dark:text-zinc-400 tabular-nums shrink-0">
                    {isSessionComplete
                      ? `Completed all ${totalQuestions} questions`
                      : `Question ${activeQuestionNumber} of ${totalQuestions}`}
                  </span>
                  <div className="h-1.5 w-24 sm:w-36 rounded-full bg-zinc-200 dark:bg-zinc-800 overflow-hidden">
                    <div
                      className={`h-full rounded-full transition-all duration-300 ${
                        isSessionComplete ? 'bg-emerald-500' : 'bg-indigo-500'
                      }`}
                      style={{ width: `${progressPct}%` }}
                    />
                  </div>
                </div>
              )}
            </div>
          </div>

          {/* Right: Optional Coach Steps Toggle + Theme + End Interview */}
          <div className="flex items-center gap-2 shrink-0">
            {totalQuestions > 0 && (
              <button
                type="button"
                onClick={() => setShowTracePanel((prev) => !prev)}
                className={`hidden lg:inline-flex items-center gap-1.5 whitespace-nowrap shrink-0 rounded-lg border px-3 py-1.5 text-xs font-medium transition-colors ${
                  showTracePanel
                    ? 'border-indigo-300 bg-indigo-50 text-indigo-700 dark:border-indigo-500/40 dark:bg-indigo-500/15 dark:text-indigo-300'
                    : 'border-zinc-200 bg-white text-zinc-600 hover:bg-zinc-100 hover:text-zinc-900 dark:border-zinc-800 dark:bg-zinc-900 dark:text-zinc-400 dark:hover:bg-zinc-800 dark:hover:text-white'
                }`}
              >
                <Activity
                  className={`h-3.5 w-3.5 ${latestTraceRunning ? 'text-indigo-500 animate-pulse' : ''}`}
                />
                <span>{showTracePanel ? 'Hide Steps' : 'Coach Steps'}</span>
              </button>
            )}
            <ThemeToggle />
            <button
              type="button"
              onClick={() => setEndModalOpen(true)}
              className="inline-flex items-center gap-1.5 whitespace-nowrap shrink-0 rounded-lg border border-rose-200 bg-rose-50 px-3 py-1.5 text-xs font-semibold text-rose-700 hover:bg-rose-100 dark:border-rose-500/30 dark:bg-rose-500/10 dark:text-rose-300 dark:hover:bg-rose-500/20 transition-colors"
            >
              <Flag className="h-3.5 w-3.5 shrink-0" />
              <span className="hidden sm:inline">End Interview</span>
            </button>
          </div>
        </div>

        {/* Mobile Tab Switcher (Chat | Agent Trace) */}
        <div className="mt-3 grid grid-cols-2 gap-1.5 lg:hidden rounded-xl bg-zinc-100 dark:bg-zinc-900 p-1">
          <button
            type="button"
            onClick={() => setMobileTab('chat')}
            className={`inline-flex items-center justify-center gap-1.5 rounded-lg py-1.5 text-xs font-medium transition-colors ${
              mobileTab === 'chat'
                ? 'bg-white text-zinc-900 shadow-xs dark:bg-zinc-800 dark:text-white'
                : 'text-zinc-600 dark:text-zinc-400'
            }`}
          >
            <MessageSquare className="h-3.5 w-3.5" />
            <span>Interview Chat</span>
          </button>
          <button
            type="button"
            onClick={() => setMobileTab('trace')}
            className={`inline-flex items-center justify-center gap-1.5 rounded-lg py-1.5 text-xs font-medium transition-colors ${
              mobileTab === 'trace'
                ? 'bg-white text-zinc-900 shadow-xs dark:bg-zinc-800 dark:text-white'
                : 'text-zinc-600 dark:text-zinc-400'
            }`}
          >
            <Activity
              className={`h-3.5 w-3.5 ${latestTraceRunning ? 'text-indigo-500 animate-pulse' : ''}`}
            />
            <span>Agent Trace</span>
            {traceGroups.length > 0 && (
              <span className="rounded-full bg-indigo-100 text-indigo-700 dark:bg-indigo-500/20 dark:text-indigo-300 px-1.5 py-0.5 text-[10px] tabular-nums">
                {traceGroups.length}
              </span>
            )}
          </button>
        </div>
      </header>

      {/* No questions yet state */}
      {totalQuestions === 0 ? (
        <div className="flex-1 flex items-center justify-center p-6">
          <div className="max-w-md w-full rounded-2xl border border-zinc-200 bg-white dark:border-zinc-800 dark:bg-zinc-900/60 p-6 text-center space-y-4">
            <div className="mx-auto h-12 w-12 rounded-2xl border border-indigo-200 bg-indigo-50 dark:border-indigo-500/30 dark:bg-indigo-500/10 flex items-center justify-center text-indigo-600 dark:text-indigo-400">
              <Sparkles className="h-5 w-5" />
            </div>
            <div>
              <h2 className="text-base font-semibold text-zinc-900 dark:text-white">
                Questions haven&apos;t been generated yet
              </h2>
              <p className="mt-1 text-xs text-zinc-600 dark:text-zinc-400">
                Generate 10 role-adaptive, calibrated interview questions to start practicing.
              </p>
            </div>
            <button
              type="button"
              disabled={generatingQuestions}
              onClick={handleGenerateMissingQuestions}
              className="inline-flex items-center gap-2 rounded-xl bg-indigo-600 px-5 py-2.5 text-sm font-semibold text-white hover:bg-indigo-500 disabled:opacity-60"
            >
              {generatingQuestions ? (
                <>
                  <Loader2 className="h-4 w-4 animate-spin" />
                  Generating 10 Questions...
                </>
              ) : (
                <>
                  <Sparkles className="h-4 w-4" />
                  Generate Questions &amp; Begin
                </>
              )}
            </button>
          </div>
        </div>
      ) : (
        /* Split-Screen Workspace (Trace panel collapsible on desktop, off by default) */
        <div
          className={`flex-1 min-h-0 grid grid-cols-1 overflow-hidden ${
            showTracePanel ? 'lg:grid-cols-[minmax(0,1fr)_380px]' : 'lg:grid-cols-1'
          }`}
        >
          {/* LEFT / MAIN PANE: Interview Chat */}
          <section
            className={`min-h-0 flex flex-col ${
              showTracePanel ? 'lg:border-r lg:border-zinc-200 lg:dark:border-zinc-800/80' : ''
            } ${mobileTab === 'chat' ? 'flex' : 'hidden lg:flex'}`}
          >
            {/* Current Question Highlight Card */}
            {activeQuestion && !isSessionComplete && (
              <div className="shrink-0 px-4 sm:px-6 pt-4 pb-3 border-b border-zinc-200/80 bg-white/70 dark:border-zinc-800/70 dark:bg-zinc-900/40">
                <div className="max-w-3xl mx-auto rounded-2xl border border-indigo-200/80 bg-indigo-50/50 dark:border-indigo-500/25 dark:bg-indigo-500/10 p-4 space-y-2.5">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <div className="flex flex-wrap items-center gap-1.5">
                      <span className="text-[11px] font-bold uppercase tracking-wider text-indigo-700 dark:text-indigo-300 tabular-nums">
                        Q{activeQuestionNumber} of {totalQuestions}
                      </span>
                      <span
                        className={`rounded-full border px-2 py-0.5 text-[10px] font-semibold capitalize ${
                          DIFFICULTY_STYLES[activeQuestion.difficulty] ||
                          DIFFICULTY_STYLES.medium
                        }`}
                      >
                        {activeQuestion.difficulty || 'medium'}
                      </span>
                      {activeQuestion.category && (
                        <span className="rounded-full bg-white/90 text-zinc-700 border border-zinc-200 dark:bg-zinc-950/60 dark:text-zinc-300 dark:border-zinc-700 px-2 py-0.5 text-[10px] font-medium capitalize">
                          {formatCategoryLabel(activeQuestion.category)}
                        </span>
                      )}
                      {getQuestionSubTopic(activeQuestion) && (
                        <span className="inline-flex items-center gap-1 rounded-full border border-indigo-200 bg-white/90 px-2 py-0.5 text-[10px] font-medium text-indigo-700 dark:border-indigo-500/30 dark:bg-zinc-950/60 dark:text-indigo-300">
                          <Tag className="h-2.5 w-2.5" />
                          {getQuestionSubTopic(activeQuestion)}
                        </span>
                      )}
                    </div>

                    <span className="text-[10px] font-medium text-zinc-600 dark:text-zinc-400 tabular-nums">
                      Follow-up {Math.min(followUpCount, activeMaxFollowUps)}/{activeMaxFollowUps}
                    </span>
                  </div>

                  <p className="text-sm sm:text-[15px] font-medium text-zinc-900 dark:text-zinc-50 leading-relaxed">
                    {getQuestionText(activeQuestion)}
                  </p>
                </div>
              </div>
            )}

            {isSessionComplete && (
              <div className="shrink-0 px-4 sm:px-6 pt-4 pb-3 border-b border-emerald-200 bg-emerald-50/70 dark:border-emerald-500/25 dark:bg-emerald-500/10">
                <div className="max-w-3xl mx-auto flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
                  <div className="flex items-start gap-2.5">
                    <CheckCircle2 className="h-5 w-5 text-emerald-600 dark:text-emerald-400 shrink-0 mt-0.5" />
                    <div>
                      <p className="text-sm font-semibold text-emerald-900 dark:text-emerald-200">
                        Interview Complete — All {totalQuestions} questions covered!
                      </p>
                      <p className="text-xs text-emerald-800/80 dark:text-emerald-300/80">
                        Your interview is wrapped up. Generate your personalized scorecard and 7-day study plan.
                      </p>
                    </div>
                  </div>
                  <div className="flex items-center gap-2 shrink-0">
                    <button
                      type="button"
                      onClick={handleEndAndEvaluate}
                      disabled={endingSession}
                      className="inline-flex items-center gap-1.5 whitespace-nowrap rounded-lg bg-emerald-600 px-4 py-2 text-xs font-semibold text-white hover:bg-emerald-500 disabled:opacity-60 shadow-sm shadow-emerald-500/20"
                    >
                      {endingSession ? (
                        <>
                          <Loader2 className="h-3.5 w-3.5 animate-spin" />
                          Evaluating...
                        </>
                      ) : (
                        <span>Evaluate Score</span>
                      )}
                    </button>
                  </div>
                </div>
              </div>
            )}

            {/* Chat Timeline */}
            <div className="flex-1 overflow-y-auto px-4 sm:px-6 py-5">
              <div className="max-w-3xl mx-auto space-y-4">
                {messages.length === 0 && (
                  <div className="flex items-start gap-3">
                    <div className="h-8 w-8 rounded-xl bg-indigo-100 border border-indigo-200 text-indigo-700 dark:bg-indigo-500/15 dark:border-indigo-500/30 dark:text-indigo-300 flex items-center justify-center shrink-0 mt-0.5">
                      <Bot className="h-4 w-4" />
                    </div>
                    <div className="max-w-[85%] rounded-2xl rounded-tl-sm border border-zinc-200 bg-white dark:border-zinc-800 dark:bg-zinc-900/70 px-4 py-3 shadow-xs">
                      <p className="text-[11px] font-semibold text-indigo-600 dark:text-indigo-400 mb-1">
                        Socratic Coach
                      </p>
                      <p className="text-sm text-zinc-700 dark:text-zinc-200 leading-relaxed">
                        Welcome! We&apos;ll walk through {totalQuestions} calibrated questions
                        {roleTrack ? ` tailored for ${roleTrack}` : ''}. Share your reasoning clearly for{' '}
                        <span className="font-semibold">Question 1</span> above — if you miss a detail,
                        I&apos;ll nudge you with a hint instead of giving the answer away.
                      </p>
                    </div>
                  </div>
                )}

                {messages.map((msg) => {
                  const isUser = msg.role === 'user';
                  return (
                    <div
                      key={msg.id}
                      className={`flex items-start gap-3 ${isUser ? 'justify-end' : 'justify-start'}`}
                    >
                      {!isUser && (
                        <div className="h-8 w-8 rounded-xl bg-indigo-100 border border-indigo-200 text-indigo-700 dark:bg-indigo-500/15 dark:border-indigo-500/30 dark:text-indigo-300 flex items-center justify-center shrink-0 mt-0.5">
                          <Bot className="h-4 w-4" />
                        </div>
                      )}

                      <div
                        className={`max-w-[85%] rounded-2xl px-4 py-3 text-sm leading-relaxed whitespace-pre-wrap ${
                          isUser
                            ? 'rounded-tr-sm bg-indigo-600 text-white shadow-sm shadow-indigo-500/20'
                            : 'rounded-tl-sm border border-zinc-200 bg-white text-zinc-800 dark:border-zinc-800 dark:bg-zinc-900/75 dark:text-zinc-100 shadow-xs'
                        }`}
                      >
                        {!isUser && (
                          <div className="flex items-center gap-2 mb-1">
                            <span className="text-[11px] font-semibold text-indigo-600 dark:text-indigo-400">
                              Socratic Coach
                            </span>
                            {msg.decision && (
                              <span className="rounded-full bg-zinc-100 text-zinc-600 dark:bg-zinc-800 dark:text-zinc-400 px-2 py-0.5 text-[10px] font-medium capitalize">
                                {msg.decision.replace('_', ' ')}
                              </span>
                            )}
                          </div>
                        )}
                        {msg.content}
                      </div>

                      {isUser && (
                        <div className="h-8 w-8 rounded-xl bg-zinc-200 border border-zinc-300 text-zinc-700 dark:bg-zinc-800 dark:border-zinc-700 dark:text-zinc-200 flex items-center justify-center shrink-0 mt-0.5">
                          <User className="h-4 w-4" />
                        </div>
                      )}
                    </div>
                  );
                })}

                {streaming && (
                  <div className="flex items-start gap-3">
                    <div className="h-8 w-8 rounded-xl bg-indigo-100 border border-indigo-200 text-indigo-700 dark:bg-indigo-500/15 dark:border-indigo-500/30 dark:text-indigo-300 flex items-center justify-center shrink-0 mt-0.5">
                      <Bot className="h-4 w-4" />
                    </div>
                    <div className="rounded-2xl rounded-tl-sm border border-zinc-200 bg-white dark:border-zinc-800 dark:bg-zinc-900/75 px-4 py-3 flex items-center gap-2 text-xs text-zinc-600 dark:text-zinc-400">
                      <Loader2 className="h-3.5 w-3.5 animate-spin text-indigo-500" />
                      <span>Coach is evaluating your answer...</span>
                    </div>
                  </div>
                )}

                <div ref={chatEndRef} />
              </div>
            </div>

            {/* Error Banner with Retry */}
            {streamError && (
              <div className="shrink-0 px-4 sm:px-6 pb-2">
                <div className="max-w-3xl mx-auto rounded-xl border border-rose-200 bg-rose-50 dark:border-rose-500/30 dark:bg-rose-500/10 p-3 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-2.5">
                  <div className="flex items-start gap-2.5">
                    <AlertCircle className="h-4 w-4 text-rose-600 dark:text-rose-400 shrink-0 mt-0.5" />
                    <p className="text-xs text-rose-800 dark:text-rose-200">{streamError}</p>
                  </div>
                  {failedAnswer && (
                    <button
                      type="button"
                      onClick={handleRetry}
                      disabled={streaming}
                      className="inline-flex items-center justify-center gap-1.5 rounded-lg border border-rose-300 bg-white px-3 py-1.5 text-xs font-semibold text-rose-700 hover:bg-rose-100 dark:border-rose-500/40 dark:bg-zinc-950/60 dark:text-rose-200 shrink-0"
                    >
                      <RotateCcw className="h-3 w-3" />
                      Retry Answer
                    </button>
                  )}
                </div>
              </div>
            )}

            {/* Answer Composer */}
            <form
              onSubmit={handleFormSubmit}
              className="shrink-0 border-t border-zinc-200 bg-white/90 dark:border-zinc-800/80 dark:bg-zinc-950/90 px-4 sm:px-6 py-3"
            >
              <div className="max-w-3xl mx-auto space-y-1.5">
                <div className="flex items-end gap-2.5">
                  <textarea
                    ref={textareaRef}
                    rows={2}
                    value={answer}
                    onChange={(e) => setAnswer(e.target.value)}
                    onKeyDown={handleKeyDown}
                    disabled={streaming || isSessionComplete}
                    placeholder={
                      isSessionComplete
                        ? 'This interview session is complete.'
                        : 'Type your answer... (Enter to send, Shift+Enter for new line)'
                    }
                    className="flex-1 rounded-xl border border-zinc-200 bg-zinc-50 px-3.5 py-2.5 text-sm text-zinc-900 placeholder:text-zinc-400 focus:border-indigo-500 focus:bg-white focus:outline-none focus:ring-2 focus:ring-indigo-500/20 dark:border-zinc-800 dark:bg-zinc-900/70 dark:text-white dark:placeholder:text-zinc-500 dark:focus:bg-zinc-900 resize-none max-h-40 disabled:opacity-50"
                  />
                  <button
                    type="submit"
                    disabled={streaming || isSessionComplete || !answer.trim()}
                    className="inline-flex h-11 w-11 sm:w-auto sm:px-4 items-center justify-center gap-2 rounded-xl bg-indigo-600 text-sm font-semibold text-white hover:bg-indigo-500 transition-colors disabled:opacity-50 shadow-sm shadow-indigo-500/20 shrink-0"
                    aria-label="Send answer"
                  >
                    {streaming ? (
                      <Loader2 className="h-4 w-4 animate-spin" />
                    ) : (
                      <Send className="h-4 w-4" />
                    )}
                    <span className="hidden sm:inline">Send</span>
                  </button>
                </div>
                <div className="flex items-center justify-between text-[10px] text-zinc-500">
                  <span>Enter to send · Shift + Enter for new line</span>
                  <span
                    className={`tabular-nums ${
                      answer.length > MAX_ANSWER_CHARS ? 'text-rose-500 font-semibold' : ''
                    }`}
                  >
                    {answer.length}/{MAX_ANSWER_CHARS}
                  </span>
                </div>
              </div>
            </form>
          </section>

          {/* RIGHT PANE: Optional Live Coach Steps (Trace) Panel */}
          <aside
            className={`min-h-0 flex flex-col bg-zinc-100/60 dark:bg-zinc-950 ${
              mobileTab === 'trace'
                ? 'flex'
                : showTracePanel
                  ? 'hidden lg:flex'
                  : 'hidden'
            }`}
          >
            <div className="shrink-0 px-4 py-3.5 border-b border-zinc-200 bg-white/80 dark:border-zinc-800/80 dark:bg-zinc-900/50 flex items-center justify-between gap-2">
              <div className="flex items-center gap-2">
                <Activity
                  className={`h-4 w-4 ${
                    latestTraceRunning
                      ? 'text-indigo-500 animate-pulse'
                      : 'text-emerald-600 dark:text-emerald-400'
                  }`}
                />
                <h2 className="text-xs font-semibold uppercase tracking-wider text-zinc-800 dark:text-zinc-200">
                  Live Agent Trace
                </h2>
              </div>
              <span
                className={`inline-flex items-center gap-1.5 rounded-full px-2 py-0.5 text-[10px] font-medium ${
                  latestTraceRunning
                    ? 'bg-indigo-100 text-indigo-700 dark:bg-indigo-500/20 dark:text-indigo-300'
                    : 'bg-zinc-200/80 text-zinc-600 dark:bg-zinc-800 dark:text-zinc-400'
                }`}
              >
                <span
                  className={`h-1.5 w-1.5 rounded-full ${
                    latestTraceRunning ? 'bg-indigo-500 animate-pulse' : 'bg-emerald-500'
                  }`}
                />
                {latestTraceRunning ? 'Streaming' : 'Ready'}
              </span>
            </div>

            <div className="flex-1 overflow-y-auto p-4 space-y-4">
              {traceGroups.length === 0 ? (
                <div className="rounded-2xl border border-dashed border-zinc-300 bg-white/60 dark:border-zinc-800 dark:bg-zinc-900/40 p-5 space-y-3">
                  <p className="text-xs font-semibold text-zinc-800 dark:text-zinc-200">
                    Waiting for your first answer
                  </p>
                  <p className="text-[11px] leading-relaxed text-zinc-600 dark:text-zinc-400">
                    Every turn streams live execution events from the backend right here:
                  </p>
                  <ul className="space-y-2 text-[11px] text-zinc-600 dark:text-zinc-400">
                    <li className="flex items-center gap-2">
                      <Sparkles className="h-3.5 w-3.5 text-emerald-500 shrink-0" />
                      <span>Coach Agent evaluates answer vs rubric</span>
                    </li>
                    <li className="flex items-center gap-2">
                      <ShieldCheck className="h-3.5 w-3.5 text-amber-500 shrink-0" />
                      <span>Follow-up pacing (1 Easy, 2 Med, 3 Hard)</span>
                    </li>
                    <li className="flex items-center gap-2">
                      <Brain className="h-3.5 w-3.5 text-violet-500 shrink-0" />
                      <span>Weak-topic update in Memory Bank</span>
                    </li>
                  </ul>
                </div>
              ) : (
                traceGroups.map((group) => (
                  <div
                    key={group.id}
                    className="rounded-2xl border border-zinc-200 bg-white dark:border-zinc-800/90 dark:bg-zinc-900/60 overflow-hidden shadow-xs"
                  >
                    <div className="px-3.5 py-2.5 border-b border-zinc-200/80 dark:border-zinc-800/80 flex items-center justify-between gap-2 bg-zinc-50/70 dark:bg-zinc-950/40">
                      <div className="min-w-0">
                        <p className="text-[11px] font-semibold text-zinc-800 dark:text-zinc-200 truncate">
                          Turn {group.turnNumber} · Q{group.questionNumber} ({group.subTopic})
                        </p>
                      </div>
                      <span
                        className={`rounded-full border px-1.5 py-0.5 text-[9px] font-semibold capitalize shrink-0 ${
                          DIFFICULTY_STYLES[group.difficulty] || DIFFICULTY_STYLES.medium
                        }`}
                      >
                        {group.difficulty}
                      </span>
                    </div>

                    <div className="p-3.5 space-y-3">
                      {group.events.map((ev, idx) => {
                        const style =
                          TRACE_KIND_STYLES[ev.kind] || TRACE_KIND_STYLES.coach;
                        const isLast = idx === group.events.length - 1;
                        return (
                          <div key={ev.id} className="relative flex items-start gap-2.5">
                            {!isLast && (
                              <span
                                aria-hidden="true"
                                className="absolute left-3 top-6 bottom-[-14px] w-px bg-zinc-200 dark:bg-zinc-800"
                              />
                            )}
                            <div
                              className={`relative z-10 h-6 w-6 rounded-full border flex items-center justify-center shrink-0 ${style.dot}`}
                            >
                              <TraceIcon kind={ev.kind} isRunning={ev.isRunning} />
                            </div>
                            <div className="min-w-0 flex-1 pt-0.5">
                              <div className="flex items-start justify-between gap-2">
                                <p className="text-[11px] font-semibold text-zinc-900 dark:text-zinc-100 leading-snug">
                                  {ev.title}
                                </p>
                                {ev.timestamp && (
                                  <span className="text-[9px] text-zinc-400 tabular-nums shrink-0">
                                    {ev.timestamp}
                                  </span>
                                )}
                              </div>
                              {ev.subtitle && (
                                <p className="mt-0.5 text-[10px] text-zinc-500 dark:text-zinc-400 leading-relaxed">
                                  {ev.subtitle}
                                </p>
                              )}
                            </div>
                          </div>
                        );
                      })}
                    </div>
                  </div>
                ))
              )}

              {sessionMemoriesLogged.length > 0 && (
                <div className="rounded-xl border border-violet-200 bg-violet-50/70 dark:border-violet-500/25 dark:bg-violet-500/10 p-3.5 space-y-2">
                  <div className="flex items-center justify-between gap-2">
                    <span className="inline-flex items-center gap-1.5 text-[11px] font-semibold text-violet-800 dark:text-violet-200">
                      <Brain className="h-3.5 w-3.5" />
                      Logged This Session
                    </span>
                    <Link
                      to="/memory"
                      className="text-[10px] font-medium text-violet-700 hover:underline dark:text-violet-300"
                    >
                      Open Memory Bank
                    </Link>
                  </div>
                  <div className="flex flex-wrap gap-1.5">
                    {sessionMemoriesLogged.map((topic) => (
                      <span
                        key={topic}
                        className="rounded-full bg-white dark:bg-zinc-950/60 border border-violet-200 dark:border-violet-500/30 px-2 py-0.5 text-[10px] font-medium text-violet-800 dark:text-violet-200"
                      >
                        {topic}
                      </span>
                    ))}
                  </div>
                </div>
              )}

              <div ref={traceEndRef} />
            </div>
          </aside>
        </div>
      )}

      {/* End Interview Confirmation Modal */}
      {endModalOpen && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 backdrop-blur-xs p-4"
          role="dialog"
          aria-modal="true"
          aria-labelledby="end-interview-title"
        >
          <div className="w-full max-w-md rounded-2xl border border-zinc-200 bg-white dark:border-zinc-800 dark:bg-zinc-900 p-6 shadow-2xl space-y-4">
            <div className="flex items-start justify-between gap-3">
              <div className="flex items-center gap-2.5">
                <div className="h-9 w-9 rounded-xl border border-rose-200 bg-rose-50 dark:border-rose-500/30 dark:bg-rose-500/10 flex items-center justify-center text-rose-600 dark:text-rose-400">
                  <Flag className="h-4 w-4" />
                </div>
                <div>
                  <h3
                    id="end-interview-title"
                    className="text-sm font-semibold text-zinc-900 dark:text-white"
                  >
                    End this interview session?
                  </h3>
                  <p className="text-xs text-zinc-500 dark:text-zinc-400">
                    Your conversation transcript is already saved.
                  </p>
                </div>
              </div>
              <button
                type="button"
                onClick={() => setEndModalOpen(false)}
                className="rounded-lg p-1 text-zinc-400 hover:bg-zinc-100 hover:text-zinc-700 dark:hover:bg-zinc-800 dark:hover:text-zinc-200"
                aria-label="Close modal"
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            <div className="grid grid-cols-2 gap-3">
              <div className="rounded-xl border border-zinc-200 bg-zinc-50 dark:border-zinc-800 dark:bg-zinc-950/60 p-3">
                <p className="text-[10px] uppercase tracking-wider text-zinc-500">
                  Progress
                </p>
                <p className="mt-1 text-sm font-semibold text-zinc-900 dark:text-white tabular-nums">
                  {totalQuestions > 0
                    ? `Q${activeQuestionNumber} of ${totalQuestions}`
                    : '—'}
                </p>
              </div>
              <div className="rounded-xl border border-zinc-200 bg-zinc-50 dark:border-zinc-800 dark:bg-zinc-950/60 p-3">
                <p className="text-[10px] uppercase tracking-wider text-zinc-500">
                  Answers Sent
                </p>
                <p className="mt-1 text-sm font-semibold text-zinc-900 dark:text-white tabular-nums">
                  {answeredCount}
                </p>
              </div>
            </div>

            <p className="text-[11px] text-zinc-500 dark:text-zinc-400 leading-relaxed">
              Ending now evaluates your answers so far and opens your personalized scorecard and 7-day study plan.
            </p>

            {endError && (
              <div className="rounded-lg border border-rose-200 bg-rose-50 dark:border-rose-500/30 dark:bg-rose-500/10 p-2.5 text-xs text-rose-700 dark:text-rose-300">
                {endError}
              </div>
            )}

            <div className="flex flex-col-reverse sm:flex-row sm:justify-end gap-2 pt-1">
              <button
                type="button"
                disabled={endingSession}
                onClick={() => setEndModalOpen(false)}
                className="rounded-xl border border-zinc-200 bg-white px-4 py-2 text-xs font-medium text-zinc-700 hover:bg-zinc-100 dark:border-zinc-700 dark:bg-zinc-800 dark:text-zinc-200 dark:hover:bg-zinc-700 disabled:opacity-50"
              >
                Continue Interview
              </button>
              <button
                type="button"
                disabled={endingSession}
                onClick={handleEndAndEvaluate}
                className="inline-flex items-center justify-center gap-1.5 rounded-xl bg-rose-600 px-4 py-2 text-xs font-semibold text-white hover:bg-rose-500 disabled:opacity-60"
              >
                {endingSession ? (
                  <>
                    <Loader2 className="h-3.5 w-3.5 animate-spin" />
                    Generating Scorecard...
                  </>
                ) : (
                  <span>End &amp; View Scorecard</span>
                )}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
