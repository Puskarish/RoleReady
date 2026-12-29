import { useCallback, useEffect, useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  AlertCircle,
  ArrowRight,
  Brain,
  Briefcase,
  CheckCircle2,
  Clock,
  PlusCircle,
  RefreshCw,
  TrendingUp,
} from 'lucide-react';
import AppShell from '../components/AppShell.jsx';
import { fetchMemory, fetchSessions } from '../lib/api.js';

const STATUS_STYLES = {
  completed: 'bg-emerald-500/15 text-emerald-300 border-emerald-500/25',
  in_progress: 'bg-sky-500/15 text-sky-300 border-sky-500/25',
  ready: 'bg-indigo-500/15 text-indigo-300 border-indigo-500/25',
  analyzed: 'bg-amber-500/15 text-amber-300 border-amber-500/25',
  draft: 'bg-zinc-800 text-zinc-400 border-zinc-700',
};

const MEMORY_STYLES = {
  weak: 'bg-rose-500/15 text-rose-300 border-rose-500/25',
  improving: 'bg-amber-500/15 text-amber-300 border-amber-500/25',
  strong: 'bg-emerald-500/15 text-emerald-300 border-emerald-500/25',
  needs_review: 'bg-indigo-500/15 text-indigo-300 border-indigo-500/25',
};

function formatDate(dateString) {
  if (!dateString) return '—';
  return new Date(dateString).toLocaleDateString('en-IN', {
    day: 'numeric',
    month: 'short',
    year: 'numeric',
  });
}

function DashboardSkeleton() {
  return (
    <div className="space-y-6 animate-pulse">
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
        {[1, 2, 3].map((i) => (
          <div
            key={i}
            className="h-28 rounded-2xl border border-zinc-800/80 bg-zinc-900/50 p-5"
          >
            <div className="h-3 w-24 rounded bg-zinc-800" />
            <div className="mt-4 h-8 w-16 rounded bg-zinc-800" />
          </div>
        ))}
      </div>
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        <div className="lg:col-span-2 h-72 rounded-2xl border border-zinc-800/80 bg-zinc-900/50 p-5 space-y-4">
          <div className="h-4 w-40 rounded bg-zinc-800" />
          {[1, 2, 3, 4].map((row) => (
            <div key={row} className="h-10 w-full rounded-lg bg-zinc-800/60" />
          ))}
        </div>
        <div className="h-72 rounded-2xl border border-zinc-800/80 bg-zinc-900/50 p-5 space-y-3">
          <div className="h-4 w-32 rounded bg-zinc-800" />
          {[1, 2, 3].map((item) => (
            <div key={item} className="h-14 w-full rounded-xl bg-zinc-800/60" />
          ))}
        </div>
      </div>
    </div>
  );
}

export default function DashboardPage() {
  const [sessions, setSessions] = useState([]);
  const [memories, setMemories] = useState([]);
  const [memoryCounts, setMemoryCounts] = useState({
    total: 0,
    weak: 0,
    improving: 0,
    strong: 0,
    needs_review: 0,
  });
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);

  const loadDashboard = useCallback(async () => {
    setLoading(true);
    setError(null);

    try {
      const [sessionsRes, memoryRes] = await Promise.all([
        fetchSessions(),
        fetchMemory(),
      ]);
      setSessions(sessionsRes.sessions || []);
      setMemories(memoryRes.memories || []);
      setMemoryCounts(
        memoryRes.counts || {
          total: 0,
          weak: 0,
          improving: 0,
          strong: 0,
          needs_review: 0,
        }
      );
    } catch (err) {
      setError(err.message || 'Unable to load dashboard data.');
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    loadDashboard();
  }, [loadDashboard]);

  const avgScore = useMemo(() => {
    const scored = sessions.filter((s) => typeof s.score === 'number');
    if (scored.length === 0) return null;
    const sum = scored.reduce((acc, s) => acc + s.score, 0);
    return Math.round(sum / scored.length);
  }, [sessions]);

  const weakTopicsPreview = useMemo(() => {
    const weakFirst = [...memories].sort((a, b) => {
      if (a.status === 'weak' && b.status !== 'weak') return -1;
      if (b.status === 'weak' && a.status !== 'weak') return 1;
      return 0;
    });
    return weakFirst.slice(0, 6);
  }, [memories]);

  return (
    <AppShell>
      <div className="space-y-6">
        {/* Welcome bar */}
        <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
          <div>
            <h2 className="text-2xl font-bold text-white tracking-tight">
              Welcome back
            </h2>
            <p className="mt-1 text-sm text-zinc-400">
              Track your interview readiness, past sessions, and weak topics.
            </p>
          </div>
          <div className="flex items-center gap-2.5">
            <button
              type="button"
              onClick={loadDashboard}
              disabled={loading}
              className="inline-flex items-center gap-2 rounded-lg border border-zinc-800 bg-zinc-900 px-3 py-2 text-xs font-medium text-zinc-300 hover:bg-zinc-800 hover:text-white transition-colors disabled:opacity-50"
            >
              <RefreshCw className={`h-3.5 w-3.5 ${loading ? 'animate-spin' : ''}`} />
              Refresh
            </button>
            <Link
              to="/interview/new"
              className="inline-flex items-center gap-2 rounded-lg bg-indigo-500 px-4 py-2 text-xs font-semibold text-white hover:bg-indigo-400 transition-colors"
            >
              <PlusCircle className="h-3.5 w-3.5" />
              New Interview
            </Link>
          </div>
        </div>

        {/* Error banner */}
        {error && (
          <div className="rounded-xl border border-rose-500/30 bg-rose-500/10 p-4 flex items-start justify-between gap-4">
            <div className="flex items-start gap-3">
              <AlertCircle className="h-5 w-5 text-rose-400 shrink-0 mt-0.5" />
              <div>
                <p className="text-sm font-medium text-rose-200">
                  Could not load live data
                </p>
                <p className="mt-0.5 text-xs text-rose-300/80">{error}</p>
              </div>
            </div>
            <button
              type="button"
              onClick={loadDashboard}
              className="rounded-lg border border-rose-500/30 bg-rose-500/10 px-3 py-1.5 text-xs font-medium text-rose-200 hover:bg-rose-500/20"
            >
              Retry
            </button>
          </div>
        )}

        {loading ? (
          <DashboardSkeleton />
        ) : (
          <>
            {/* KPI Cards */}
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
              <div className="rounded-2xl border border-zinc-800/90 bg-zinc-900/50 p-5">
                <div className="flex items-center justify-between text-zinc-400">
                  <span className="text-xs font-medium uppercase tracking-wider">
                    Total Interviews
                  </span>
                  <Briefcase className="h-4 w-4 text-indigo-400" />
                </div>
                <p className="mt-3 text-3xl font-bold text-white tabular-nums">
                  {sessions.length}
                </p>
                <p className="mt-1 text-xs text-zinc-500">
                  {sessions.filter((s) => s.status === 'completed').length} completed
                </p>
              </div>

              <div className="rounded-2xl border border-zinc-800/90 bg-zinc-900/50 p-5">
                <div className="flex items-center justify-between text-zinc-400">
                  <span className="text-xs font-medium uppercase tracking-wider">
                    Avg Score
                  </span>
                  <TrendingUp className="h-4 w-4 text-emerald-400" />
                </div>
                <p className="mt-3 text-3xl font-bold text-white tabular-nums">
                  {avgScore !== null ? `${avgScore}%` : '—'}
                </p>
                <p className="mt-1 text-xs text-zinc-500">
                  {avgScore !== null
                    ? 'Across scored interviews'
                    : 'Complete a report to see average'}
                </p>
              </div>

              <div className="rounded-2xl border border-zinc-800/90 bg-zinc-900/50 p-5">
                <div className="flex items-center justify-between text-zinc-400">
                  <span className="text-xs font-medium uppercase tracking-wider">
                    Weak Topics
                  </span>
                  <Brain className="h-4 w-4 text-amber-400" />
                </div>
                <p className="mt-3 text-3xl font-bold text-white tabular-nums">
                  {memoryCounts.weak}
                </p>
                <p className="mt-1 text-xs text-zinc-500">
                  {memoryCounts.strong} strong · {memoryCounts.improving} improving
                </p>
              </div>
            </div>

            {/* Main Grid */}
            <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
              {/* Recent Sessions */}
              <div className="lg:col-span-2 rounded-2xl border border-zinc-800/90 bg-zinc-900/50 overflow-hidden">
                <div className="px-5 py-4 border-b border-zinc-800/80 flex items-center justify-between">
                  <h3 className="text-sm font-semibold text-white">
                    Recent Interview Sessions
                  </h3>
                  <span className="text-xs text-zinc-500">
                    {sessions.length} total
                  </span>
                </div>

                {sessions.length === 0 ? (
                  <div className="px-6 py-14 text-center">
                    <div className="mx-auto h-12 w-12 rounded-2xl border border-zinc-800 bg-zinc-900 flex items-center justify-center text-zinc-500">
                      <Briefcase className="h-5 w-5" />
                    </div>
                    <h4 className="mt-4 text-sm font-semibold text-white">
                      No interviews yet
                    </h4>
                    <p className="mt-1 text-xs text-zinc-400 max-w-xs mx-auto">
                      Upload your resume and a job description to generate your first skill-gap report and mock interview.
                    </p>
                    <Link
                      to="/interview/new"
                      className="mt-5 inline-flex items-center gap-2 rounded-lg bg-indigo-500 px-4 py-2 text-xs font-semibold text-white hover:bg-indigo-400 transition-colors"
                    >
                      <PlusCircle className="h-3.5 w-3.5" />
                      Start First Interview
                    </Link>
                  </div>
                ) : (
                  <div className="overflow-x-auto">
                    <table className="w-full text-left text-sm">
                      <thead className="border-b border-zinc-800/70 bg-zinc-950/40 text-xs text-zinc-400 uppercase tracking-wider">
                        <tr>
                          <th className="px-5 py-3 font-medium">Company / Role</th>
                          <th className="px-4 py-3 font-medium hidden sm:table-cell">Date</th>
                          <th className="px-4 py-3 font-medium">Status</th>
                          <th className="px-4 py-3 font-medium text-right">Score</th>
                          <th className="px-4 py-3 font-medium w-10" />
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-zinc-800/60">
                        {sessions.map((session) => (
                          <tr
                            key={session.sessionId}
                            className="group hover:bg-zinc-800/40 transition-colors"
                          >
                            <td className="px-5 py-3.5">
                              <Link
                                to={`/interview/${session.sessionId}`}
                                className="font-medium text-white group-hover:text-indigo-300 transition-colors block"
                              >
                                {session.companyRole}
                              </Link>
                              <span className="text-xs text-zinc-500 sm:hidden">
                                {formatDate(session.date)}
                              </span>
                            </td>
                            <td className="px-4 py-3.5 text-xs text-zinc-400 hidden sm:table-cell whitespace-nowrap">
                              <span className="inline-flex items-center gap-1.5">
                                <Clock className="h-3.5 w-3.5 text-zinc-500" />
                                {formatDate(session.date)}
                              </span>
                            </td>
                            <td className="px-4 py-3.5">
                              <span
                                className={`inline-flex items-center rounded-full border px-2.5 py-0.5 text-[11px] font-medium capitalize ${
                                  STATUS_STYLES[session.status] || STATUS_STYLES.draft
                                }`}
                              >
                                {session.status.replace('_', ' ')}
                              </span>
                            </td>
                            <td className="px-4 py-3.5 text-right text-xs font-medium text-zinc-300 tabular-nums">
                              {typeof session.score === 'number'
                                ? `${session.score}%`
                                : '—'}
                            </td>
                            <td className="px-4 py-3.5 text-right">
                              <Link
                                to={`/interview/${session.sessionId}`}
                                aria-label={`Open ${session.companyRole}`}
                                className="inline-flex rounded-md p-1 text-zinc-500 group-hover:text-indigo-300 transition-colors"
                              >
                                <ArrowRight className="h-4 w-4" />
                              </Link>
                            </td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                )}
              </div>

              {/* Weak Topics Memory Preview */}
              <div className="rounded-2xl border border-zinc-800/90 bg-zinc-900/50 p-5 flex flex-col">
                <div className="flex items-center justify-between mb-4">
                  <h3 className="text-sm font-semibold text-white">
                    Memory & Weak Topics
                  </h3>
                  <span className="text-xs text-zinc-500">
                    {memoryCounts.total} tracked
                  </span>
                </div>

                {weakTopicsPreview.length === 0 ? (
                  <div className="flex-1 flex flex-col items-center justify-center text-center py-8">
                    <div className="h-11 w-11 rounded-2xl border border-emerald-500/20 bg-emerald-500/10 flex items-center justify-center text-emerald-400">
                      <CheckCircle2 className="h-5 w-5" />
                    </div>
                    <p className="mt-3 text-sm font-medium text-white">
                      Clean slate
                    </p>
                    <p className="mt-1 text-xs text-zinc-400 max-w-[210px]">
                      Weak concepts detected by your Socratic Coach will automatically appear here.
                    </p>
                  </div>
                ) : (
                  <div className="space-y-2.5">
                    {weakTopicsPreview.map((item) => (
                      <div
                        key={item._id || item.topic}
                        className="rounded-xl border border-zinc-800 bg-zinc-950/60 p-3"
                      >
                        <div className="flex items-center justify-between gap-2">
                          <span className="text-xs font-semibold text-zinc-100 truncate">
                            {item.topic}
                          </span>
                          <span
                            className={`shrink-0 rounded-full border px-2 py-0.5 text-[10px] font-medium capitalize ${
                              MEMORY_STYLES[item.status] || MEMORY_STYLES.needs_review
                            }`}
                          >
                            {item.status.replace('_', ' ')}
                          </span>
                        </div>
                        {item.notes && (
                          <p className="mt-1.5 text-[11px] text-zinc-400 line-clamp-2 leading-relaxed">
                            {item.notes}
                          </p>
                        )}
                      </div>
                    ))}
                  </div>
                )}
              </div>
            </div>
          </>
        )}
      </div>
    </AppShell>
  );
}
