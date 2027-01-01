import { useCallback, useEffect, useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  AlertCircle,
  Brain,
  Calendar,
  CheckCircle2,
  PlusCircle,
  RefreshCw,
  Search,
  Sparkles,
  TrendingUp,
} from 'lucide-react';
import AppShell from '../components/AppShell.jsx';
import { fetchMemory } from '../lib/api.js';

const FILTER_TABS = [
  { key: 'all', label: 'All' },
  { key: 'weak', label: 'Weak' },
  { key: 'improving', label: 'Improving' },
  { key: 'strong', label: 'Strong' },
];

const STATUS_STYLES = {
  weak: {
    badge:
      'border-rose-200 bg-rose-50 text-rose-700 dark:border-rose-500/25 dark:bg-rose-500/15 dark:text-rose-300',
    accent: 'border-l-rose-500',
  },
  improving: {
    badge:
      'border-amber-200 bg-amber-50 text-amber-700 dark:border-amber-500/25 dark:bg-amber-500/15 dark:text-amber-300',
    accent: 'border-l-amber-500',
  },
  strong: {
    badge:
      'border-emerald-200 bg-emerald-50 text-emerald-700 dark:border-emerald-500/25 dark:bg-emerald-500/15 dark:text-emerald-300',
    accent: 'border-l-emerald-500',
  },
  needs_review: {
    badge:
      'border-indigo-200 bg-indigo-50 text-indigo-700 dark:border-indigo-500/25 dark:bg-indigo-500/15 dark:text-indigo-300',
    accent: 'border-l-indigo-500',
  },
};

function formatDate(dateString) {
  if (!dateString) return 'Not tested yet';
  return new Date(dateString).toLocaleDateString('en-IN', {
    day: 'numeric',
    month: 'short',
    year: 'numeric',
  });
}

function MemorySkeleton() {
  return (
    <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4 animate-pulse">
      {[1, 2, 3, 4, 5, 6].map((idx) => (
        <div
          key={idx}
          className="h-40 rounded-2xl border border-zinc-200 bg-white dark:border-zinc-800/80 dark:bg-zinc-900/50 p-5 space-y-3"
        >
          <div className="flex items-center justify-between gap-2">
            <div className="h-4 w-32 rounded bg-zinc-200 dark:bg-zinc-800" />
            <div className="h-5 w-16 rounded-full bg-zinc-200 dark:bg-zinc-800" />
          </div>
          <div className="h-3 w-full rounded bg-zinc-100 dark:bg-zinc-800/70" />
          <div className="h-3 w-4/5 rounded bg-zinc-100 dark:bg-zinc-800/70" />
          <div className="pt-4 h-3 w-28 rounded bg-zinc-100 dark:bg-zinc-800/70" />
        </div>
      ))}
    </div>
  );
}

export default function MemoryBankPage() {
  const [activeTab, setActiveTab] = useState('all');
  const [searchQuery, setSearchQuery] = useState('');
  const [memories, setMemories] = useState([]);
  const [counts, setCounts] = useState({
    total: 0,
    weak: 0,
    improving: 0,
    strong: 0,
    needs_review: 0,
  });
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);

  const loadMemories = useCallback(async (tabKey) => {
    setLoading(true);
    setError(null);
    try {
      const statusParam = tabKey === 'all' ? undefined : tabKey;
      const res = await fetchMemory({ status: statusParam });
      setMemories(Array.isArray(res.memories) ? res.memories : []);
      setCounts(
        res.counts || {
          total: 0,
          weak: 0,
          improving: 0,
          strong: 0,
          needs_review: 0,
        }
      );
    } catch (err) {
      setError(err.message || 'Unable to fetch memory bank topics.');
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    loadMemories(activeTab);
  }, [activeTab, loadMemories]);

  const filteredMemories = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    if (!q) return memories;
    return memories.filter(
      (item) =>
        String(item.topic || '').toLowerCase().includes(q) ||
        String(item.notes || '').toLowerCase().includes(q)
    );
  }, [memories, searchQuery]);

  function getTabCount(key) {
    if (key === 'all') return counts.total || 0;
    return counts[key] || 0;
  }

  return (
    <AppShell>
      <div className="space-y-6">
        {/* Header */}
        <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
          <div>
            <h2 className="text-2xl font-bold text-zinc-900 dark:text-white tracking-tight">
              Weak Topics &amp; Memory Bank
            </h2>
            <p className="mt-1 text-sm text-zinc-600 dark:text-zinc-400">
              Your persistent cross-session memory — topics tracked here automatically guide future mock interviews.
            </p>
          </div>
          <div className="flex items-center gap-2.5 shrink-0">
            <button
              type="button"
              onClick={() => loadMemories(activeTab)}
              disabled={loading}
              className="inline-flex items-center gap-2 whitespace-nowrap shrink-0 rounded-lg border border-zinc-200 bg-white px-3 py-2 text-xs font-medium text-zinc-700 hover:bg-zinc-100 hover:text-zinc-900 dark:border-zinc-800 dark:bg-zinc-900 dark:text-zinc-300 dark:hover:bg-zinc-800 dark:hover:text-white transition-colors disabled:opacity-50"
            >
              <RefreshCw className={`h-3.5 w-3.5 shrink-0 ${loading ? 'animate-spin' : ''}`} />
              Refresh
            </button>
            <Link
              to="/interview/new"
              className="inline-flex items-center gap-2 whitespace-nowrap shrink-0 rounded-lg bg-indigo-600 px-4 py-2 text-xs font-semibold text-white hover:bg-indigo-500 transition-colors"
            >
              <PlusCircle className="h-3.5 w-3.5 shrink-0" />
              New Interview
            </Link>
          </div>
        </div>

        {/* KPI Summary Strip */}
        <div className="grid grid-cols-2 lg:grid-cols-4 gap-3 sm:gap-4">
          {[
            {
              label: 'Total Tracked',
              value: counts.total,
              icon: Brain,
              color: 'text-indigo-600 dark:text-indigo-400',
            },
            {
              label: 'Weak Topics',
              value: counts.weak,
              icon: AlertCircle,
              color: 'text-rose-600 dark:text-rose-400',
            },
            {
              label: 'Improving',
              value: counts.improving,
              icon: TrendingUp,
              color: 'text-amber-600 dark:text-amber-400',
            },
            {
              label: 'Strong',
              value: counts.strong,
              icon: CheckCircle2,
              color: 'text-emerald-600 dark:text-emerald-400',
            },
          ].map(({ label, value, icon: Icon, color }) => (
            <div
              key={label}
              className="rounded-2xl border border-zinc-200 bg-white p-4 sm:p-5 shadow-xs dark:border-zinc-800/90 dark:bg-zinc-900/50"
            >
              <div className="flex items-center justify-between text-zinc-500 dark:text-zinc-400">
                <span className="text-[11px] font-medium uppercase tracking-wider">
                  {label}
                </span>
                <Icon className={`h-4 w-4 ${color}`} />
              </div>
              <p className="mt-2.5 text-2xl sm:text-3xl font-bold text-zinc-900 dark:text-white tabular-nums">
                {value}
              </p>
            </div>
          ))}
        </div>

        {/* Filter Tabs + Search */}
        <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
          <div className="flex flex-wrap items-center gap-1.5 rounded-xl border border-zinc-200 bg-white p-1 dark:border-zinc-800 dark:bg-zinc-900/60 w-fit">
            {FILTER_TABS.map((tab) => {
              const isActive = activeTab === tab.key;
              return (
                <button
                  key={tab.key}
                  type="button"
                  onClick={() => setActiveTab(tab.key)}
                  className={`inline-flex items-center gap-1.5 rounded-lg px-3 py-1.5 text-xs font-medium transition-colors ${
                    isActive
                      ? 'bg-indigo-600 text-white shadow-xs'
                      : 'text-zinc-600 hover:bg-zinc-100 hover:text-zinc-900 dark:text-zinc-400 dark:hover:bg-zinc-800 dark:hover:text-zinc-100'
                  }`}
                >
                  <span>{tab.label}</span>
                  <span
                    className={`rounded-full px-1.5 py-0.5 text-[10px] tabular-nums ${
                      isActive
                        ? 'bg-white/20 text-white'
                        : 'bg-zinc-100 text-zinc-600 dark:bg-zinc-800 dark:text-zinc-400'
                    }`}
                  >
                    {getTabCount(tab.key)}
                  </span>
                </button>
              );
            })}
          </div>

          <div className="relative w-full sm:w-64">
            <Search className="pointer-events-none h-3.5 w-3.5 text-zinc-400 absolute left-3 top-1/2 -translate-y-1/2" />
            <input
              type="text"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Search topics or notes..."
              className="w-full rounded-xl border border-zinc-200 bg-white pl-9 pr-3.5 py-2 text-xs text-zinc-900 placeholder:text-zinc-400 focus:border-indigo-500 focus:outline-none focus:ring-2 focus:ring-indigo-500/20 dark:border-zinc-800 dark:bg-zinc-900/60 dark:text-white dark:placeholder:text-zinc-500"
            />
          </div>
        </div>

        {/* Error Banner */}
        {error && (
          <div className="rounded-xl border border-rose-200 bg-rose-50 dark:border-rose-500/30 dark:bg-rose-500/10 p-4 flex items-start justify-between gap-4">
            <div className="flex items-start gap-3">
              <AlertCircle className="h-5 w-5 text-rose-600 dark:text-rose-400 shrink-0 mt-0.5" />
              <div>
                <p className="text-sm font-medium text-rose-800 dark:text-rose-200">
                  Could not load memory bank
                </p>
                <p className="mt-0.5 text-xs text-rose-700/80 dark:text-rose-300/80">
                  {error}
                </p>
              </div>
            </div>
            <button
              type="button"
              onClick={() => loadMemories(activeTab)}
              className="rounded-lg border border-rose-300 bg-white px-3 py-1.5 text-xs font-medium text-rose-700 hover:bg-rose-100 dark:border-rose-500/30 dark:bg-rose-500/10 dark:text-rose-200"
            >
              Retry
            </button>
          </div>
        )}

        {/* Content */}
        {loading ? (
          <MemorySkeleton />
        ) : filteredMemories.length === 0 ? (
          <div className="rounded-2xl border border-dashed border-zinc-300 bg-white/70 dark:border-zinc-800 dark:bg-zinc-900/40 px-6 py-16 text-center">
            <div className="mx-auto h-12 w-12 rounded-2xl border border-indigo-200 bg-indigo-50 dark:border-indigo-500/25 dark:bg-indigo-500/10 flex items-center justify-center text-indigo-600 dark:text-indigo-400">
              <Sparkles className="h-5 w-5" />
            </div>
            <h3 className="mt-4 text-sm font-semibold text-zinc-900 dark:text-white">
              {searchQuery.trim()
                ? 'No matching topics found'
                : activeTab === 'all'
                  ? 'Your Memory Bank is empty'
                  : `No "${activeTab}" topics recorded yet`}
            </h3>
            <p className="mt-1.5 text-xs text-zinc-600 dark:text-zinc-400 max-w-sm mx-auto leading-relaxed">
              {searchQuery.trim()
                ? 'Try clearing your search or switching to another status tab.'
                : 'Whenever you struggle on a concept during a mock interview, RoleReady logs it here so your next session revisits it automatically.'}
            </p>
            {!searchQuery.trim() && (
              <Link
                to="/interview/new"
                className="mt-5 inline-flex items-center gap-2 rounded-lg bg-indigo-600 px-4 py-2 text-xs font-semibold text-white hover:bg-indigo-500 transition-colors"
              >
                <PlusCircle className="h-3.5 w-3.5" />
                Start a Mock Interview
              </Link>
            )}
          </div>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
            {filteredMemories.map((item) => {
              const statusKey = item.status || 'needs_review';
              const style = STATUS_STYLES[statusKey] || STATUS_STYLES.needs_review;
              return (
                <article
                  key={item._id || item.topic}
                  className={`rounded-2xl border border-zinc-200 border-l-4 ${style.accent} bg-white dark:border-zinc-800/90 dark:bg-zinc-900/55 p-5 shadow-xs flex flex-col justify-between gap-4 hover:shadow-sm transition-shadow`}
                >
                  <div className="space-y-2.5">
                    <div className="flex items-start justify-between gap-2">
                      <h3 className="text-sm font-semibold text-zinc-900 dark:text-white leading-snug">
                        {item.topic}
                      </h3>
                      <span
                        className={`shrink-0 rounded-full border px-2.5 py-0.5 text-[10px] font-semibold capitalize ${style.badge}`}
                      >
                        {statusKey.replace('_', ' ')}
                      </span>
                    </div>

                    <p className="text-xs text-zinc-600 dark:text-zinc-400 leading-relaxed">
                      {item.notes || 'No agent notes recorded for this topic yet.'}
                    </p>
                  </div>

                  <div className="pt-3 border-t border-zinc-100 dark:border-zinc-800/70 flex items-center justify-between text-[11px] text-zinc-500 dark:text-zinc-400">
                    <span className="inline-flex items-center gap-1.5">
                      <Calendar className="h-3.5 w-3.5" />
                      Last tested: {formatDate(item.lastTestedAt || item.updatedAt)}
                    </span>
                  </div>
                </article>
              );
            })}
          </div>
        )}
      </div>
    </AppShell>
  );
}
