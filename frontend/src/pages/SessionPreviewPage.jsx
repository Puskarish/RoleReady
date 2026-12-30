import { useEffect, useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import {
  AlertCircle,
  ArrowLeft,
  CheckCircle2,
  Compass,
  Loader2,
  MessageSquareCode,
  Tag,
} from 'lucide-react';
import AppShell from '../components/AppShell.jsx';
import { fetchSessionById } from '../lib/api.js';

const DIFFICULTY_STYLES = {
  easy:
    'border-emerald-200 bg-emerald-50 text-emerald-700 dark:border-emerald-500/25 dark:bg-emerald-500/15 dark:text-emerald-300',
  medium:
    'border-amber-200 bg-amber-50 text-amber-700 dark:border-amber-500/25 dark:bg-amber-500/15 dark:text-amber-300',
  hard:
    'border-rose-200 bg-rose-50 text-rose-700 dark:border-rose-500/25 dark:bg-rose-500/15 dark:text-rose-300',
};

export default function SessionPreviewPage() {
  const { sessionId } = useParams();
  const [session, setSession] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);

  useEffect(() => {
    let active = true;
    setLoading(true);
    setError(null);

    fetchSessionById(sessionId)
      .then((res) => {
        if (active) setSession(res.session);
      })
      .catch((err) => {
        if (active) setError(err.message || 'Unable to load interview session.');
      })
      .finally(() => {
        if (active) setLoading(false);
      });

    return () => {
      active = false;
    };
  }, [sessionId]);

  const questions = Array.isArray(session?.questions) ? session.questions : [];
  const totalQuestions = questions.length;
  const activeQuestionNumber =
    totalQuestions > 0
      ? Math.min((session?.currentQuestionIndex || 0) + 1, totalQuestions)
      : 0;
  const activeQuestion =
    totalQuestions > 0 ? questions[activeQuestionNumber - 1] : null;
  const roleTrack =
    session?.roleTrack || session?.skillGap?.detectedRoleTrack || null;
  const experienceLevel =
    session?.experienceLevel || session?.skillGap?.inferredExperienceLevel || null;

  return (
    <AppShell>
      <div className="space-y-5">
        <Link
          to="/dashboard"
          className="inline-flex items-center gap-1.5 text-xs font-medium text-zinc-600 hover:text-zinc-900 dark:text-zinc-400 dark:hover:text-white transition-colors"
        >
          <ArrowLeft className="h-3.5 w-3.5" />
          Back to Dashboard
        </Link>

        {loading && (
          <div className="rounded-2xl border border-zinc-200 bg-white dark:border-zinc-800 dark:bg-zinc-900/50 p-10 flex items-center justify-center gap-3 text-sm text-zinc-600 dark:text-zinc-400">
            <Loader2 className="h-4 w-4 animate-spin text-indigo-600 dark:text-indigo-400" />
            Loading interview session...
          </div>
        )}

        {error && (
          <div className="rounded-xl border border-rose-200 bg-rose-50 dark:border-rose-500/30 dark:bg-rose-500/10 p-4 flex items-center gap-3 text-sm text-rose-800 dark:text-rose-200">
            <AlertCircle className="h-5 w-5 text-rose-600 dark:text-rose-400 shrink-0" />
            <span>{error}</span>
          </div>
        )}

        {!loading && session && (
          <div className="space-y-5">
            <div className="rounded-2xl border border-indigo-200 bg-indigo-50 dark:border-indigo-500/25 dark:bg-indigo-500/10 p-5 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
              <div className="space-y-1.5">
                <div className="flex flex-wrap items-center gap-2">
                  <p className="text-xs font-medium uppercase tracking-wider text-indigo-700 dark:text-indigo-300">
                    {session.status.replace('_', ' ')}
                  </p>
                  {totalQuestions > 0 && (
                    <span className="rounded-full border border-indigo-300 bg-white px-2.5 py-0.5 text-[11px] font-semibold text-indigo-700 dark:border-indigo-400/35 dark:bg-zinc-950/70 dark:text-indigo-300 tabular-nums">
                      Question {activeQuestionNumber} of {totalQuestions}
                    </span>
                  )}
                </div>
                <h2 className="text-xl font-bold text-zinc-900 dark:text-white">
                  {session.companyRole}
                </h2>
                <div className="flex flex-wrap items-center gap-2 text-xs text-indigo-800/80 dark:text-indigo-200/80">
                  {roleTrack && (
                    <span className="inline-flex items-center gap-1 rounded-md bg-white/80 dark:bg-zinc-950/50 px-2 py-0.5 font-medium">
                      <Compass className="h-3 w-3 text-indigo-600 dark:text-indigo-400" />
                      {roleTrack}
                    </span>
                  )}
                  {experienceLevel && (
                    <span className="rounded-md bg-white/80 dark:bg-zinc-950/50 px-2 py-0.5 font-medium">
                      {experienceLevel}
                    </span>
                  )}
                  <span>
                    {totalQuestions} calibrated{' '}
                    {totalQuestions === 1 ? 'question' : 'questions'} ready
                  </span>
                </div>
              </div>
              <div className="inline-flex items-center gap-2 rounded-lg border border-indigo-200 bg-white px-3.5 py-2 text-xs text-indigo-800 dark:border-indigo-400/30 dark:bg-zinc-950/60 dark:text-indigo-200 shrink-0">
                <MessageSquareCode className="h-4 w-4 text-emerald-600 dark:text-emerald-400" />
                <span>Ready to practice</span>
              </div>
            </div>

            {activeQuestion && (
              <div className="rounded-2xl border border-zinc-200 bg-white shadow-xs dark:border-zinc-800/90 dark:bg-zinc-900/50 p-5 space-y-2.5">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <span className="text-xs font-semibold uppercase tracking-wider text-zinc-500 dark:text-zinc-400 tabular-nums">
                    Current: Question {activeQuestionNumber} of {totalQuestions}
                  </span>
                  <div className="flex flex-wrap items-center gap-1.5">
                    {(activeQuestion.subTopic || activeQuestion.topic) && (
                      <span className="inline-flex items-center gap-1 rounded-full border border-indigo-200 bg-indigo-50 px-2.5 py-0.5 text-[11px] font-medium text-indigo-700 dark:border-indigo-500/25 dark:bg-indigo-500/15 dark:text-indigo-300">
                        <Tag className="h-3 w-3" />
                        {activeQuestion.subTopic || activeQuestion.topic}
                      </span>
                    )}
                    <span
                      className={`rounded-full border px-2.5 py-0.5 text-[11px] font-semibold capitalize ${
                        DIFFICULTY_STYLES[activeQuestion.difficulty] ||
                        DIFFICULTY_STYLES.medium
                      }`}
                    >
                      {activeQuestion.difficulty || 'medium'}
                    </span>
                  </div>
                </div>
                <p className="text-sm sm:text-base font-medium text-zinc-900 dark:text-white leading-relaxed">
                  {activeQuestion.questionText || activeQuestion.question}
                </p>
              </div>
            )}

            {totalQuestions > 0 && (
              <div className="rounded-2xl border border-zinc-200 bg-white shadow-xs dark:border-zinc-800/90 dark:bg-zinc-900/50 p-5 space-y-3">
                <div className="flex items-center justify-between gap-2">
                  <h3 className="text-sm font-semibold text-zinc-900 dark:text-white">
                    Generated Interview Questions ({totalQuestions})
                  </h3>
                  <span className="text-xs text-zinc-500">
                    Step-wise difficulty progression
                  </span>
                </div>
                {questions.map((q, idx) => {
                  const subTopicLabel = q.subTopic || q.topic;
                  const diffKey = String(q.difficulty || 'medium').toLowerCase();
                  return (
                    <div
                      key={q.id || idx}
                      className="rounded-xl border border-zinc-200 bg-zinc-50 dark:border-zinc-800 dark:bg-zinc-950/60 p-4"
                    >
                      <div className="flex flex-wrap items-center justify-between gap-2 mb-2">
                        <div className="flex flex-wrap items-center gap-2">
                          <span className="text-xs font-semibold text-zinc-700 dark:text-zinc-300 tabular-nums">
                            Question {q.id || idx + 1} of {totalQuestions}
                          </span>
                          {subTopicLabel && (
                            <span className="inline-flex items-center gap-1 rounded-full border border-indigo-200 bg-indigo-50 px-2.5 py-0.5 text-[10px] font-medium text-indigo-700 dark:border-indigo-500/25 dark:bg-indigo-500/10 dark:text-indigo-300">
                              <Tag className="h-2.5 w-2.5" />
                              {subTopicLabel}
                            </span>
                          )}
                          {q.category && (
                            <span className="rounded-full bg-zinc-200/80 text-zinc-600 dark:bg-zinc-800 dark:text-zinc-400 px-2 py-0.5 text-[10px] font-medium capitalize">
                              {q.category.replace('_', ' ')}
                            </span>
                          )}
                        </div>
                        <span
                          className={`rounded-full border px-2.5 py-0.5 text-[10px] font-semibold capitalize ${
                            DIFFICULTY_STYLES[diffKey] || DIFFICULTY_STYLES.medium
                          }`}
                        >
                          {diffKey}
                        </span>
                      </div>
                      <p className="text-sm text-zinc-900 dark:text-zinc-100 leading-relaxed">
                        {q.questionText || q.question}
                      </p>
                      {q.rationale && (
                        <p className="mt-2 flex items-start gap-1.5 text-xs text-zinc-600 dark:text-zinc-400">
                          <CheckCircle2 className="h-3.5 w-3.5 text-emerald-600 dark:text-emerald-400 shrink-0 mt-0.5" />
                          <span>{q.rationale}</span>
                        </p>
                      )}
                    </div>
                  );
                })}
              </div>
            )}
          </div>
        )}
      </div>
    </AppShell>
  );
}
