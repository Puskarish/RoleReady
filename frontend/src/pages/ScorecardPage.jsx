import { useCallback, useEffect, useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import {
  AlertCircle,
  ArrowLeft,
  Calendar,
  Check,
  CheckCircle2,
  Compass,
  LayoutDashboard,
  Loader2,
  Printer,
  Sparkles,
  Target,
  TrendingUp,
} from 'lucide-react';
import RoleReadyLogo from '../components/RoleReadyLogo.jsx';
import ThemeToggle from '../components/ThemeToggle.jsx';
import { useToast } from '../components/ToastProvider.jsx';
import { endInterviewSession, fetchSessionById } from '../lib/api.js';

function getScoreTone(score) {
  if (score === null || score === undefined) {
    return {
      stroke: 'stroke-zinc-300 dark:stroke-zinc-700',
      text: 'text-zinc-500 dark:text-zinc-400',
      bar: 'bg-zinc-300 dark:bg-zinc-700',
      badge:
        'border-zinc-200 bg-zinc-100 text-zinc-600 dark:border-zinc-700 dark:bg-zinc-800 dark:text-zinc-400',
      label: 'Not Attempted',
    };
  }
  if (score >= 75) {
    return {
      stroke: 'stroke-emerald-500',
      text: 'text-emerald-600 dark:text-emerald-400',
      bar: 'bg-emerald-500',
      badge:
        'border-emerald-200 bg-emerald-50 text-emerald-700 dark:border-emerald-500/25 dark:bg-emerald-500/15 dark:text-emerald-300',
      label: 'Interview Ready',
    };
  }
  if (score >= 50) {
    return {
      stroke: 'stroke-amber-500',
      text: 'text-amber-600 dark:text-amber-400',
      bar: 'bg-amber-500',
      badge:
        'border-amber-200 bg-amber-50 text-amber-700 dark:border-amber-500/25 dark:bg-amber-500/15 dark:text-amber-300',
      label: 'Solid Foundation',
    };
  }
  return {
    stroke: 'stroke-rose-500',
    text: 'text-rose-600 dark:text-rose-400',
    bar: 'bg-rose-500',
    badge:
      'border-rose-200 bg-rose-50 text-rose-700 dark:border-rose-500/25 dark:bg-rose-500/15 dark:text-rose-300',
    label: 'Needs Practice',
  };
}

function ScoreRing({ score }) {
  const safeScore = typeof score === 'number' ? Math.max(0, Math.min(100, score)) : 0;
  const radius = 54;
  const circumference = 2 * Math.PI * radius;
  const dashOffset = circumference - (safeScore / 100) * circumference;
  const tone = getScoreTone(score);

  return (
    <div className="relative h-36 w-36 shrink-0 flex items-center justify-center">
      <svg className="h-36 w-36 -rotate-90" viewBox="0 0 128 128">
        <circle
          cx="64"
          cy="64"
          r={radius}
          fill="none"
          strokeWidth="10"
          className="stroke-zinc-200 dark:stroke-zinc-800"
        />
        <circle
          cx="64"
          cy="64"
          r={radius}
          fill="none"
          strokeWidth="10"
          strokeLinecap="round"
          strokeDasharray={circumference}
          strokeDashoffset={dashOffset}
          className={`${tone.stroke} transition-all duration-700 ease-out`}
        />
      </svg>
      <div className="absolute inset-0 flex flex-col items-center justify-center">
        <span className="text-3xl font-extrabold text-zinc-900 dark:text-white tabular-nums print-ink">
          {typeof score === 'number' ? score : '—'}
        </span>
        <span className="text-[11px] font-medium text-zinc-500 dark:text-zinc-400 print-muted">
          out of 100
        </span>
      </div>
    </div>
  );
}

function MetricBar({ label, score }) {
  const tone = getScoreTone(score);
  const widthPct = typeof score === 'number' ? Math.max(0, Math.min(100, score)) : 0;

  return (
    <div className="space-y-1.5">
      <div className="flex items-center justify-between text-xs">
        <span className="font-medium text-zinc-700 dark:text-zinc-300 print-ink">
          {label}
        </span>
        <span className={`font-bold tabular-nums ${tone.text}`}>
          {typeof score === 'number' ? `${score}/100` : '—'}
        </span>
      </div>
      <div className="h-2.5 w-full rounded-full bg-zinc-200 dark:bg-zinc-800 overflow-hidden">
        <div
          className={`h-full rounded-full transition-all duration-700 ease-out ${tone.bar}`}
          style={{ width: `${widthPct}%` }}
        />
      </div>
    </div>
  );
}

const TIER_META = [
  { key: 'easy', label: 'Easy', accent: 'text-emerald-600 dark:text-emerald-400' },
  { key: 'medium', label: 'Medium', accent: 'text-amber-600 dark:text-amber-400' },
  { key: 'hard', label: 'Hard', accent: 'text-rose-600 dark:text-rose-400' },
];

export default function ScorecardPage() {
  const { sessionId } = useParams();
  const { showToast } = useToast();
  const [session, setSession] = useState(null);
  const [report, setReport] = useState(null);
  const [loading, setLoading] = useState(true);
  const [generating, setGenerating] = useState(false);
  const [error, setError] = useState(null);
  const [checkedDays, setCheckedDays] = useState({});

  const loadSessionReport = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const res = await fetchSessionById(sessionId);
      setSession(res.session);
      setReport(res.session?.finalReport || null);
    } catch (err) {
      setError(err.message || 'Unable to load interview scorecard.');
    } finally {
      setLoading(false);
    }
  }, [sessionId]);

  useEffect(() => {
    loadSessionReport();
  }, [loadSessionReport]);

  const handleGenerateReport = async () => {
    setGenerating(true);
    setError(null);
    try {
      const res = await endInterviewSession(sessionId);
      setReport(res.finalReport);
      setSession((prev) =>
        prev
          ? { ...prev, status: 'completed', isSessionComplete: true, finalReport: res.finalReport }
          : prev
      );
      showToast({
        type: 'success',
        title: 'Scorecard ready',
        description: 'Your personalized 7-day study plan has been generated.',
      });
    } catch (err) {
      const msg = err.message || 'Unable to generate your scorecard.';
      setError(msg);
      showToast({ type: 'error', title: 'Could not generate scorecard', description: msg });
    } finally {
      setGenerating(false);
    }
  };

  const toggleDay = (day) => {
    setCheckedDays((prev) => ({ ...prev, [day]: !prev[day] }));
  };

  const overallTone = getScoreTone(report?.overallScore ?? null);
  const roleTrack = session?.roleTrack || session?.skillGap?.detectedRoleTrack || null;
  const experienceLevel =
    session?.experienceLevel || session?.skillGap?.inferredExperienceLevel || null;

  return (
    <div className="print-surface min-h-screen bg-zinc-50 text-zinc-900 dark:bg-zinc-950 dark:text-zinc-100 transition-colors duration-200">
      {/* Top Navbar (hidden when printing) */}
      <header className="print:hidden sticky top-0 z-20 border-b border-zinc-200 bg-white/85 dark:border-zinc-800/80 dark:bg-zinc-950/85 backdrop-blur-xl">
        <div className="max-w-5xl mx-auto h-16 px-4 sm:px-6 flex items-center justify-between gap-3">
          <div className="flex items-center gap-3 min-w-0">
            <Link
              to="/dashboard"
              className="inline-flex items-center justify-center rounded-lg border border-zinc-200 bg-white p-2 text-zinc-600 hover:text-zinc-900 hover:bg-zinc-100 dark:border-zinc-800 dark:bg-zinc-900 dark:text-zinc-400 dark:hover:text-white dark:hover:bg-zinc-800"
              aria-label="Back to Dashboard"
            >
              <ArrowLeft className="h-4 w-4" />
            </Link>
            <RoleReadyLogo />
          </div>

          <div className="flex items-center gap-2 shrink-0">
            <ThemeToggle />
            {report && (
              <button
                type="button"
                onClick={() => window.print()}
                className="inline-flex items-center gap-1.5 rounded-lg border border-zinc-200 bg-white px-3 py-2 text-xs font-medium text-zinc-700 hover:bg-zinc-100 dark:border-zinc-700 dark:bg-zinc-900 dark:text-zinc-200 dark:hover:bg-zinc-800 transition-colors"
              >
                <Printer className="h-3.5 w-3.5" />
                <span className="hidden sm:inline">Print / Save as PDF</span>
              </button>
            )}
            <Link
              to="/dashboard"
              className="inline-flex items-center gap-1.5 rounded-lg bg-indigo-600 px-3.5 py-2 text-xs font-semibold text-white hover:bg-indigo-500 transition-colors"
            >
              <LayoutDashboard className="h-3.5 w-3.5" />
              <span className="hidden sm:inline">Back to Dashboard</span>
            </Link>
          </div>
        </div>
      </header>

      <main className="max-w-5xl mx-auto px-4 sm:px-6 py-8 print:py-2 print:px-0 space-y-6 print:space-y-4">
        {loading && (
          <div className="rounded-2xl border border-zinc-200 bg-white dark:border-zinc-800 dark:bg-zinc-900/50 p-14 flex flex-col items-center gap-3 text-sm text-zinc-600 dark:text-zinc-400">
            <Loader2 className="h-6 w-6 animate-spin text-indigo-600 dark:text-indigo-400" />
            <span>Loading your scorecard...</span>
          </div>
        )}

        {error && (
          <div className="print:hidden rounded-xl border border-rose-200 bg-rose-50 dark:border-rose-500/30 dark:bg-rose-500/10 p-4 flex items-center gap-3 text-sm text-rose-800 dark:text-rose-200">
            <AlertCircle className="h-5 w-5 text-rose-600 dark:text-rose-400 shrink-0" />
            <span>{error}</span>
          </div>
        )}

        {!loading && session && !report && (
          <div className="rounded-2xl border border-zinc-200 bg-white dark:border-zinc-800 dark:bg-zinc-900/60 p-10 text-center space-y-4">
            <div className="mx-auto h-12 w-12 rounded-2xl border border-indigo-200 bg-indigo-50 dark:border-indigo-500/25 dark:bg-indigo-500/10 flex items-center justify-center text-indigo-600 dark:text-indigo-400">
              <Sparkles className="h-5 w-5" />
            </div>
            <div>
              <h2 className="text-lg font-semibold text-zinc-900 dark:text-white">
                Ready to generate your scorecard
              </h2>
              <p className="mt-1 text-sm text-zinc-600 dark:text-zinc-400 max-w-md mx-auto">
                Wrap up your interview for <span className="font-medium text-zinc-900 dark:text-white">{session.companyRole}</span> to receive detailed scores, strengths, areas to improve, and a personalized 7-day study plan.
              </p>
            </div>
            <button
              type="button"
              onClick={handleGenerateReport}
              disabled={generating}
              className="inline-flex items-center gap-2 rounded-xl bg-indigo-600 px-5 py-2.5 text-sm font-semibold text-white hover:bg-indigo-500 disabled:opacity-60 shadow-lg shadow-indigo-500/20"
            >
              {generating ? (
                <>
                  <Loader2 className="h-4 w-4 animate-spin" />
                  Evaluating Your Interview...
                </>
              ) : (
                <>
                  <Sparkles className="h-4 w-4" />
                  Generate Final Scorecard
                </>
              )}
            </button>
          </div>
        )}

        {!loading && session && report && (
          <>
            {/* Executive Header */}
            <section className="print-card rounded-3xl border border-zinc-200 bg-white dark:border-zinc-800/90 dark:bg-zinc-900/60 p-6 sm:p-8 shadow-xs">
              <div className="flex flex-col md:flex-row md:items-center md:justify-between gap-6">
                <div className="space-y-3 min-w-0">
                  <div className="flex flex-wrap items-center gap-2">
                    <span
                      className={`inline-flex items-center gap-1 rounded-full border px-2.5 py-0.5 text-[11px] font-semibold ${overallTone.badge}`}
                    >
                      <TrendingUp className="h-3 w-3" />
                      {overallTone.label}
                    </span>
                    {roleTrack && (
                      <span className="inline-flex items-center gap-1 rounded-full border border-indigo-200 bg-indigo-50 px-2.5 py-0.5 text-[11px] font-medium text-indigo-700 dark:border-indigo-500/25 dark:bg-indigo-500/15 dark:text-indigo-300">
                        <Compass className="h-3 w-3" />
                        {roleTrack}
                      </span>
                    )}
                    {experienceLevel && (
                      <span className="inline-flex items-center rounded-full border border-zinc-200 bg-zinc-100 px-2.5 py-0.5 text-[11px] font-medium text-zinc-700 dark:border-zinc-700 dark:bg-zinc-800 dark:text-zinc-300">
                        {experienceLevel}
                      </span>
                    )}
                  </div>

                  <div>
                    <p className="text-xs font-medium uppercase tracking-wider text-zinc-500 print-muted">
                      Interview Scorecard
                    </p>
                    <h1 className="mt-1 text-2xl sm:text-3xl font-bold text-zinc-900 dark:text-white tracking-tight print-ink">
                      {session.companyRole}
                    </h1>
                    {report.evaluatedAt && (
                      <p className="mt-1.5 inline-flex items-center gap-1.5 text-xs text-zinc-500 dark:text-zinc-400 print-muted">
                        <Calendar className="h-3.5 w-3.5" />
                        Evaluated on{' '}
                        {new Date(report.evaluatedAt).toLocaleDateString('en-IN', {
                          day: 'numeric',
                          month: 'short',
                          year: 'numeric',
                        })}
                      </p>
                    )}
                  </div>
                </div>

                {/* Circular Overall Ring + Sub-scores */}
                <div className="flex flex-col sm:flex-row items-center gap-6 shrink-0">
                  <ScoreRing score={report.overallScore} />
                  <div className="w-full sm:w-52 space-y-4">
                    <MetricBar
                      label="Overall Readiness"
                      score={report.overallScore}
                    />
                    <MetricBar
                      label="Technical Depth"
                      score={report.technicalDepth}
                    />
                    <MetricBar
                      label="Communication"
                      score={report.communicationScore}
                    />
                  </div>
                </div>
              </div>
            </section>

            {/* Difficulty Breakdown Strip */}
            <section className="grid grid-cols-1 md:grid-cols-3 print:grid-cols-3 gap-4 print:gap-3">
              {TIER_META.map(({ key, label, accent }) => {
                const tier = report.difficultyBreakdown?.[key] || {
                  score: null,
                  summary: 'No data recorded for this tier.',
                };
                const tone = getScoreTone(tier.score);
                return (
                  <div
                    key={key}
                    className="print-card rounded-2xl border border-zinc-200 bg-white dark:border-zinc-800/90 dark:bg-zinc-900/50 p-5 shadow-xs space-y-3"
                  >
                    <div className="flex items-center justify-between">
                      <span className={`text-xs font-bold uppercase tracking-wider ${accent}`}>
                        {label} Questions
                      </span>
                      <span className={`text-sm font-bold tabular-nums ${tone.text}`}>
                        {typeof tier.score === 'number' ? `${tier.score}%` : '—'}
                      </span>
                    </div>
                    <div className="h-1.5 w-full rounded-full bg-zinc-200 dark:bg-zinc-800 overflow-hidden">
                      <div
                        className={`h-full rounded-full ${tone.bar}`}
                        style={{
                          width: `${typeof tier.score === 'number' ? Math.max(0, Math.min(100, tier.score)) : 0}%`,
                        }}
                      />
                    </div>
                    <p className="text-xs text-zinc-600 dark:text-zinc-400 leading-relaxed print-muted">
                      {tier.summary}
                    </p>
                  </div>
                );
              })}
            </section>

            {/* Strengths & Areas to Improve */}
            <section className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <div className="print-card rounded-2xl border border-zinc-200 bg-white dark:border-zinc-800/90 dark:bg-zinc-900/50 p-6 shadow-xs space-y-4">
                <div className="flex items-center gap-2">
                  <CheckCircle2 className="h-5 w-5 text-emerald-600 dark:text-emerald-400" />
                  <h2 className="text-base font-semibold text-zinc-900 dark:text-white print-ink">
                    Strengths
                  </h2>
                </div>
                <ul className="space-y-2.5">
                  {(report.strengths || []).map((item, idx) => (
                    <li
                      key={`${idx}-${item.slice(0, 12)}`}
                      className="flex items-start gap-2.5 text-sm text-zinc-700 dark:text-zinc-300 leading-relaxed print-ink"
                    >
                      <span className="mt-1.5 h-1.5 w-1.5 shrink-0 rounded-full bg-emerald-500" />
                      <span>{item}</span>
                    </li>
                  ))}
                </ul>
              </div>

              <div className="print-card rounded-2xl border border-zinc-200 bg-white dark:border-zinc-800/90 dark:bg-zinc-900/50 p-6 shadow-xs space-y-4">
                <div className="flex items-center gap-2">
                  <Target className="h-5 w-5 text-amber-600 dark:text-amber-400" />
                  <h2 className="text-base font-semibold text-zinc-900 dark:text-white print-ink">
                    Areas to Improve
                  </h2>
                </div>
                <ul className="space-y-2.5">
                  {(report.weaknesses || []).map((item, idx) => (
                    <li
                      key={`${idx}-${item.slice(0, 12)}`}
                      className="flex items-start gap-2.5 text-sm text-zinc-700 dark:text-zinc-300 leading-relaxed print-ink"
                    >
                      <span className="mt-1.5 h-1.5 w-1.5 shrink-0 rounded-full bg-amber-500" />
                      <span>{item}</span>
                    </li>
                  ))}
                </ul>
              </div>
            </section>

            {/* 7-Day Study Plan Timeline / Checklist */}
            <section className="print-card rounded-2xl border border-zinc-200 bg-white dark:border-zinc-800/90 dark:bg-zinc-900/50 p-6 shadow-xs space-y-5">
              <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-2">
                <div>
                  <h2 className="text-base font-semibold text-zinc-900 dark:text-white print-ink">
                    Your Personalized 7-Day Study Plan
                  </h2>
                  <p className="mt-0.5 text-xs text-zinc-500 dark:text-zinc-400 print-muted">
                    Focused daily actions built directly around the concepts you missed.
                  </p>
                </div>
                <span className="print:hidden text-xs font-medium text-indigo-600 dark:text-indigo-400 tabular-nums">
                  {Object.values(checkedDays).filter(Boolean).length}/7 completed
                </span>
              </div>

              <div className="space-y-3">
                {(report.studyPlan || []).map((planItem) => {
                  const checked = Boolean(checkedDays[planItem.day]);
                  return (
                    <button
                      key={planItem.day}
                      type="button"
                      onClick={() => toggleDay(planItem.day)}
                      className={`w-full text-left rounded-xl border p-4 flex items-start gap-3.5 transition-all print-card ${
                        checked
                          ? 'border-emerald-300 bg-emerald-50/70 dark:border-emerald-500/30 dark:bg-emerald-500/10'
                          : 'border-zinc-200 bg-zinc-50 hover:border-zinc-300 dark:border-zinc-800 dark:bg-zinc-950/60 dark:hover:border-zinc-700'
                      }`}
                    >
                      <span
                        className={`mt-0.5 h-5 w-5 shrink-0 rounded-md border flex items-center justify-center transition-colors ${
                          checked
                            ? 'border-emerald-500 bg-emerald-500 text-white'
                            : 'print-checkbox border-zinc-300 bg-white dark:border-zinc-600 dark:bg-zinc-900'
                        }`}
                      >
                        {checked && <Check className="h-3.5 w-3.5" />}
                      </span>

                      <div className="min-w-0 flex-1">
                        <div className="flex flex-wrap items-center gap-2">
                          <span className="rounded-md bg-indigo-100 text-indigo-700 dark:bg-indigo-500/20 dark:text-indigo-300 px-2 py-0.5 text-[10px] font-bold uppercase tracking-wider">
                            Day {planItem.day}
                          </span>
                          <span
                            className={`text-sm font-semibold print-ink ${
                              checked
                                ? 'line-through text-zinc-500 dark:text-zinc-400'
                                : 'text-zinc-900 dark:text-white'
                            }`}
                          >
                            {planItem.topic}
                          </span>
                        </div>
                        <p className="mt-1.5 text-xs sm:text-sm text-zinc-600 dark:text-zinc-400 leading-relaxed print-muted">
                          {planItem.actionItem}
                        </p>
                      </div>
                    </button>
                  );
                })}
              </div>
            </section>

            {/* Bottom Actions (hidden when printing) */}
            <div className="print:hidden flex flex-col sm:flex-row items-center justify-between gap-3 pt-1">
              <button
                type="button"
                onClick={() => window.print()}
                className="w-full sm:w-auto inline-flex items-center justify-center gap-2 rounded-xl border border-zinc-200 bg-white px-5 py-2.5 text-sm font-medium text-zinc-700 hover:bg-zinc-100 dark:border-zinc-800 dark:bg-zinc-900 dark:text-zinc-200 dark:hover:bg-zinc-800 transition-colors"
              >
                <Printer className="h-4 w-4" />
                Print / Save as PDF
              </button>
              <div className="w-full sm:w-auto flex flex-col sm:flex-row items-center gap-2.5">
                <Link
                  to="/memory"
                  className="w-full sm:w-auto inline-flex items-center justify-center gap-2 rounded-xl border border-zinc-200 bg-white px-5 py-2.5 text-sm font-medium text-zinc-700 hover:bg-zinc-100 dark:border-zinc-800 dark:bg-zinc-900 dark:text-zinc-200 dark:hover:bg-zinc-800 transition-colors"
                >
                  Topics to Review
                </Link>
                <Link
                  to="/dashboard"
                  className="w-full sm:w-auto inline-flex items-center justify-center gap-2 rounded-xl bg-indigo-600 px-6 py-2.5 text-sm font-semibold text-white hover:bg-indigo-500 transition-colors shadow-lg shadow-indigo-500/20"
                >
                  <LayoutDashboard className="h-4 w-4" />
                  Back to Dashboard
                </Link>
              </div>
            </div>
          </>
        )}
      </main>
    </div>
  );
}
