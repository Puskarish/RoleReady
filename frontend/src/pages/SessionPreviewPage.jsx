import { useEffect, useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import {
  AlertCircle,
  ArrowLeft,
  CheckCircle2,
  Loader2,
  MessageSquareCode,
} from 'lucide-react';
import AppShell from '../components/AppShell.jsx';
import { fetchSessionById } from '../lib/api.js';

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
              <div>
                <p className="text-xs font-medium uppercase tracking-wider text-indigo-700 dark:text-indigo-300">
                  {session.status.replace('_', ' ')}
                </p>
                <h2 className="mt-1 text-xl font-bold text-zinc-900 dark:text-white">
                  {session.companyRole}
                </h2>
                <p className="mt-1 text-xs text-indigo-800/80 dark:text-indigo-200/80">
                  {session.questions?.length || 0} tailored questions are ready for your practice session.
                </p>
              </div>
              <div className="inline-flex items-center gap-2 rounded-lg border border-indigo-200 bg-white px-3.5 py-2 text-xs text-indigo-800 dark:border-indigo-400/30 dark:bg-zinc-950/60 dark:text-indigo-200">
                <MessageSquareCode className="h-4 w-4 text-emerald-600 dark:text-emerald-400" />
                <span>Ready to practice</span>
              </div>
            </div>

            {session.questions?.length > 0 && (
              <div className="rounded-2xl border border-zinc-200 bg-white shadow-xs dark:border-zinc-800/90 dark:bg-zinc-900/50 p-5 space-y-3">
                <h3 className="text-sm font-semibold text-zinc-900 dark:text-white">
                  Generated Interview Questions
                </h3>
                {session.questions.map((q, idx) => (
                  <div
                    key={q.id || idx}
                    className="rounded-xl border border-zinc-200 bg-zinc-50 dark:border-zinc-800 dark:bg-zinc-950/60 p-4"
                  >
                    <div className="flex items-center justify-between gap-2 mb-1.5">
                      <span className="text-xs font-semibold text-indigo-700 dark:text-indigo-300">
                        Q{q.id || idx + 1} · {q.topic}
                      </span>
                      <span className="rounded-full bg-zinc-200 text-zinc-700 dark:bg-zinc-800 dark:text-zinc-300 px-2 py-0.5 text-[10px] font-medium capitalize">
                        {q.difficulty}
                      </span>
                    </div>
                    <p className="text-sm text-zinc-900 dark:text-zinc-100 leading-relaxed">
                      {q.question}
                    </p>
                    {q.rationale && (
                      <p className="mt-2 flex items-start gap-1.5 text-xs text-zinc-600 dark:text-zinc-400">
                        <CheckCircle2 className="h-3.5 w-3.5 text-emerald-600 dark:text-emerald-400 shrink-0 mt-0.5" />
                        <span>{q.rationale}</span>
                      </p>
                    )}
                  </div>
                ))}
              </div>
            )}
          </div>
        )}
      </div>
    </AppShell>
  );
}
