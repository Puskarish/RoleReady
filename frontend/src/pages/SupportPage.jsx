import { useCallback, useEffect, useState } from 'react';
import {
  Activity,
  CheckCircle2,
  ChevronDown,
  HelpCircle,
  Loader2,
  MailCheck,
  RefreshCw,
  Send,
  ShieldCheck,
} from 'lucide-react';
import AppShell from '../components/AppShell.jsx';
import { useToast } from '../components/ToastProvider.jsx';
import { fetchHealth, submitSupportTicket } from '../lib/api.js';

const FAQS = [
  {
    q: 'How does RoleReady prepare me for a specific interview?',
    a: 'RoleReady follows a 4-step guided flow: first it compares your resume against the target job description to map strengths and skill gaps, then it prepares 10 tailored questions, coaches you interactively with smart hints during practice, and finally delivers a detailed scorecard with a 7-day study plan.',
  },
  {
    q: 'How are the 10 questions calibrated so freshers are graded fairly?',
    a: 'Every interview scales smoothly from Easy warm-ups (Q1–Q3) to Medium core concepts (Q4–Q7) and Hard realistic scenarios (Q8–Q10). Difficulty and final scoring are calibrated to your detected role track and experience level (Fresher / Intern, 0–2 yrs, or 2+ yrs) — so even big-brand roles never unfairly judge a fresher against senior expectations.',
  },
  {
    q: 'Is my resume PDF safe and private?',
    a: 'Yes. Your resume PDF is read strictly in memory to extract plain text and is never stored as a public file. Only the extracted text needed to run your personal mock session is saved inside your session record.',
  },
  {
    q: 'How does the Memory Bank track weak and strong topics?',
    a: 'Whenever you struggle on a concept or get stuck during a session, RoleReady saves that topic in your Memory Bank. When you finish an interview, topics are updated to Weak, Improving, or Strong based on your answers so future mock sessions automatically target recurring gaps.',
  },
  {
    q: 'Can I save or print my final interview scorecard?',
    a: 'Yes! Open any completed interview report and click "Print / Save as PDF". The layout automatically switches to a clean, ink-friendly white report ideal for saving or sharing.',
  },
  {
    q: 'What happens if I upload a very long resume or end an interview early?',
    a: 'Very long resumes or transcripts are gently trimmed to keep analysis fast and focused. You can also end a session anytime — attempted difficulty tiers are scored fairly while untouched tiers are clearly marked as not attempted.',
  },
];

const AGENT_LABELS = [
  { key: 'gap_analyst', label: 'Skill Gap Analyst', desc: 'Resume & JD matching' },
  { key: 'question_strategist', label: 'Question Strategist', desc: '10-question calibration' },
  { key: 'socratic_coach', label: 'Guided Coach', desc: 'Live hints & pacing' },
  { key: 'evaluator', label: 'Scorecard Evaluator', desc: 'Fair grading & study plan' },
];

const CATEGORIES = [
  { value: 'bug', label: 'Bug Report' },
  { value: 'feedback', label: 'Product Feedback' },
  { value: 'feature_request', label: 'Feature Request' },
  { value: 'account', label: 'Account & Sessions' },
  { value: 'other', label: 'Other' },
];

const MAX_MESSAGE_CHARS = 2000;

export default function SupportPage() {
  const { showToast } = useToast();

  const [openFaq, setOpenFaq] = useState(0);

  // Live system health
  const [health, setHealth] = useState(null);
  const [healthLoading, setHealthLoading] = useState(true);
  const [healthError, setHealthError] = useState(false);

  // Form state
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [category, setCategory] = useState('bug');
  const [message, setMessage] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [formError, setFormError] = useState(null);
  const [submittedTicket, setSubmittedTicket] = useState(null);

  const loadHealth = useCallback(async () => {
    setHealthLoading(true);
    setHealthError(false);
    try {
      const data = await fetchHealth();
      setHealth(data);
    } catch {
      setHealthError(true);
      setHealth(null);
    } finally {
      setHealthLoading(false);
    }
  }, []);

  useEffect(() => {
    loadHealth();
  }, [loadHealth]);

  const handleSubmit = async (e) => {
    e.preventDefault();
    setFormError(null);

    if (name.trim().length < 2) {
      setFormError('Please enter your name.');
      return;
    }
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email.trim())) {
      setFormError('Please enter a valid email address.');
      return;
    }
    if (message.trim().length < 10) {
      setFormError('Please share at least 10 characters describing your issue or feedback.');
      return;
    }

    setSubmitting(true);
    try {
      const res = await submitSupportTicket({
        name: name.trim(),
        email: email.trim(),
        category,
        message: message.trim(),
      });
      setSubmittedTicket(res);
      setName('');
      setEmail('');
      setCategory('bug');
      setMessage('');
      showToast({
        type: 'success',
        title: `Ticket ${res.ticketId} created`,
        description: 'We received your message and saved it safely.',
      });
    } catch (err) {
      const msg = err.message || 'Could not submit your request. Please try again.';
      setFormError(msg);
      showToast({
        type: 'error',
        title: 'Submission failed',
        description: msg,
      });
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <AppShell>
      <div className="space-y-8 max-w-5xl mx-auto">
        {/* Intro */}
        <div>
          <h2 className="text-2xl font-bold text-zinc-900 dark:text-white tracking-tight">
            Help & Support Center
          </h2>
          <p className="mt-1 text-sm text-zinc-600 dark:text-zinc-400">
            Find quick answers, check live service health, or report an issue directly.
          </p>
        </div>

        {/* System & Services Overview */}
        <section className="rounded-2xl border border-zinc-200 bg-white dark:border-zinc-800/90 dark:bg-zinc-900/50 p-5 sm:p-6 shadow-xs space-y-5">
          <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
            <div className="flex items-center gap-2.5">
              <div className="h-9 w-9 rounded-xl border border-emerald-200 bg-emerald-50 text-emerald-600 dark:border-emerald-500/25 dark:bg-emerald-500/10 dark:text-emerald-400 flex items-center justify-center">
                <Activity className="h-4 w-4" />
              </div>
              <div>
                <h3 className="text-sm font-semibold text-zinc-900 dark:text-white">
                  System &amp; Coach Overview
                </h3>
                <p className="text-xs text-zinc-500 dark:text-zinc-400">
                  Live status from the RoleReady backend service.
                </p>
              </div>
            </div>

            <button
              type="button"
              onClick={loadHealth}
              disabled={healthLoading}
              className="inline-flex items-center gap-1.5 self-start sm:self-auto rounded-lg border border-zinc-200 bg-zinc-50 px-3 py-1.5 text-xs font-medium text-zinc-700 hover:bg-zinc-100 dark:border-zinc-700 dark:bg-zinc-900 dark:text-zinc-300 dark:hover:bg-zinc-800 disabled:opacity-50"
            >
              <RefreshCw className={`h-3.5 w-3.5 ${healthLoading ? 'animate-spin' : ''}`} />
              Refresh Status
            </button>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
            {[
              {
                label: 'API Service',
                ok: !healthLoading && !healthError && health?.status === 'ok',
                text: healthLoading
                  ? 'Checking...'
                  : healthError
                    ? 'Offline'
                    : 'Operational',
              },
              {
                label: 'Database',
                ok: Boolean(health?.database?.connected),
                text: healthLoading
                  ? 'Checking...'
                  : health?.database?.connected
                    ? 'Connected'
                    : 'Unavailable',
              },
              {
                label: 'AI Coaching Engine',
                ok: Boolean(health?.ai?.configured),
                text: healthLoading
                  ? 'Checking...'
                  : health?.ai?.configured
                    ? 'Ready'
                    : 'Not Configured',
              },
            ].map((item) => (
              <div
                key={item.label}
                className="rounded-xl border border-zinc-200 bg-zinc-50 dark:border-zinc-800 dark:bg-zinc-950/60 p-3.5 flex items-center justify-between gap-2"
              >
                <span className="text-xs font-medium text-zinc-700 dark:text-zinc-300">
                  {item.label}
                </span>
                <span
                  className={`inline-flex items-center gap-1.5 rounded-full border px-2.5 py-0.5 text-[11px] font-medium ${
                    healthLoading
                      ? 'border-zinc-200 bg-zinc-100 text-zinc-500 dark:border-zinc-700 dark:bg-zinc-800 dark:text-zinc-400'
                      : item.ok
                        ? 'border-emerald-200 bg-emerald-50 text-emerald-700 dark:border-emerald-500/25 dark:bg-emerald-500/15 dark:text-emerald-300'
                        : 'border-amber-200 bg-amber-50 text-amber-700 dark:border-amber-500/25 dark:bg-amber-500/15 dark:text-amber-300'
                  }`}
                >
                  <span
                    className={`h-1.5 w-1.5 rounded-full ${
                      healthLoading
                        ? 'bg-zinc-400 animate-pulse'
                        : item.ok
                          ? 'bg-emerald-500'
                          : 'bg-amber-500'
                    }`}
                  />
                  {item.text}
                </span>
              </div>
            ))}
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3 pt-1">
            {AGENT_LABELS.map((agent) => {
              const active =
                !healthError &&
                Array.isArray(health?.agents) &&
                health.agents.includes(agent.key);
              return (
                <div
                  key={agent.key}
                  className="rounded-xl border border-zinc-200/80 bg-zinc-50/70 dark:border-zinc-800/80 dark:bg-zinc-950/40 p-3 space-y-1"
                >
                  <div className="flex items-center justify-between gap-2">
                    <span className="text-xs font-semibold text-zinc-900 dark:text-zinc-100">
                      {agent.label}
                    </span>
                    <ShieldCheck
                      className={`h-3.5 w-3.5 shrink-0 ${
                        active
                          ? 'text-emerald-600 dark:text-emerald-400'
                          : 'text-zinc-400'
                      }`}
                    />
                  </div>
                  <p className="text-[11px] text-zinc-500 dark:text-zinc-400">
                    {agent.desc}
                  </p>
                </div>
              );
            })}
          </div>
        </section>

        {/* Main Grid: FAQ + Contact Form */}
        <div className="grid grid-cols-1 lg:grid-cols-5 gap-6">
          {/* FAQ Accordion */}
          <section className="lg:col-span-3 rounded-2xl border border-zinc-200 bg-white dark:border-zinc-800/90 dark:bg-zinc-900/50 p-5 sm:p-6 shadow-xs space-y-4">
            <div className="flex items-center gap-2">
              <HelpCircle className="h-5 w-5 text-indigo-600 dark:text-indigo-400" />
              <h3 className="text-base font-semibold text-zinc-900 dark:text-white">
                Frequently Asked Questions
              </h3>
            </div>

            <div className="divide-y divide-zinc-200 dark:divide-zinc-800">
              {FAQS.map((item, idx) => {
                const isOpen = openFaq === idx;
                return (
                  <div key={item.q} className="py-3.5 first:pt-1 last:pb-1">
                    <button
                      type="button"
                      onClick={() => setOpenFaq(isOpen ? -1 : idx)}
                      aria-expanded={isOpen}
                      className="w-full flex items-center justify-between gap-3 text-left group"
                    >
                      <span className="text-sm font-medium text-zinc-900 group-hover:text-indigo-600 dark:text-zinc-100 dark:group-hover:text-indigo-300 transition-colors">
                        {item.q}
                      </span>
                      <ChevronDown
                        className={`h-4 w-4 shrink-0 text-zinc-400 transition-transform duration-200 ${
                          isOpen ? 'rotate-180 text-indigo-500' : ''
                        }`}
                      />
                    </button>
                    {isOpen && (
                      <p className="mt-2.5 text-xs sm:text-sm text-zinc-600 dark:text-zinc-400 leading-relaxed pr-6">
                        {item.a}
                      </p>
                    )}
                  </div>
                );
              })}
            </div>
          </section>

          {/* Contact / Issue Report Form */}
          <section className="lg:col-span-2 rounded-2xl border border-zinc-200 bg-white dark:border-zinc-800/90 dark:bg-zinc-900/50 p-5 sm:p-6 shadow-xs space-y-4">
            <div className="flex items-center gap-2">
              <MailCheck className="h-5 w-5 text-emerald-600 dark:text-emerald-400" />
              <h3 className="text-base font-semibold text-zinc-900 dark:text-white">
                Report an Issue or Feedback
              </h3>
            </div>

            {submittedTicket ? (
              <div className="rounded-xl border border-emerald-200 bg-emerald-50 dark:border-emerald-500/25 dark:bg-emerald-500/10 p-5 text-center space-y-3">
                <div className="mx-auto h-11 w-11 rounded-2xl bg-emerald-100 text-emerald-700 dark:bg-emerald-500/20 dark:text-emerald-300 flex items-center justify-center">
                  <CheckCircle2 className="h-5 w-5" />
                </div>
                <div>
                  <h4 className="text-sm font-semibold text-emerald-900 dark:text-emerald-200">
                    Request Submitted!
                  </h4>
                  <p className="mt-1 text-xs text-emerald-800/80 dark:text-emerald-300/80">
                    Save this reference ID for tracking:
                  </p>
                  <p className="mt-2 inline-block rounded-lg border border-emerald-300 bg-white px-3 py-1.5 font-mono text-sm font-bold text-emerald-800 dark:border-emerald-500/30 dark:bg-zinc-950/60 dark:text-emerald-300">
                    {submittedTicket.ticketId}
                  </p>
                </div>
                <button
                  type="button"
                  onClick={() => setSubmittedTicket(null)}
                  className="rounded-lg border border-emerald-300 bg-white px-4 py-1.5 text-xs font-medium text-emerald-800 hover:bg-emerald-100 dark:border-emerald-500/30 dark:bg-zinc-900 dark:text-emerald-200"
                >
                  Send Another Message
                </button>
              </div>
            ) : (
              <form onSubmit={handleSubmit} className="space-y-3.5">
                {formError && (
                  <div className="rounded-lg border border-rose-200 bg-rose-50 dark:border-rose-500/30 dark:bg-rose-500/10 p-2.5 text-xs text-rose-700 dark:text-rose-300">
                    {formError}
                  </div>
                )}

                <div>
                  <label
                    htmlFor="support-name"
                    className="block text-xs font-medium text-zinc-700 dark:text-zinc-300 mb-1"
                  >
                    Name
                  </label>
                  <input
                    id="support-name"
                    type="text"
                    value={name}
                    onChange={(e) => setName(e.target.value)}
                    placeholder="Your name"
                    disabled={submitting}
                    className="w-full rounded-xl border border-zinc-200 bg-zinc-50 px-3.5 py-2.5 text-sm text-zinc-900 placeholder:text-zinc-400 focus:border-indigo-500 focus:bg-white focus:outline-none focus:ring-2 focus:ring-indigo-500/20 dark:border-zinc-800 dark:bg-zinc-950/70 dark:text-white dark:placeholder:text-zinc-500"
                  />
                </div>

                <div>
                  <label
                    htmlFor="support-email"
                    className="block text-xs font-medium text-zinc-700 dark:text-zinc-300 mb-1"
                  >
                    Email
                  </label>
                  <input
                    id="support-email"
                    type="email"
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    placeholder="you@example.com"
                    disabled={submitting}
                    className="w-full rounded-xl border border-zinc-200 bg-zinc-50 px-3.5 py-2.5 text-sm text-zinc-900 placeholder:text-zinc-400 focus:border-indigo-500 focus:bg-white focus:outline-none focus:ring-2 focus:ring-indigo-500/20 dark:border-zinc-800 dark:bg-zinc-950/70 dark:text-white dark:placeholder:text-zinc-500"
                  />
                </div>

                <div>
                  <label
                    htmlFor="support-category"
                    className="block text-xs font-medium text-zinc-700 dark:text-zinc-300 mb-1"
                  >
                    Category
                  </label>
                  <select
                    id="support-category"
                    value={category}
                    onChange={(e) => setCategory(e.target.value)}
                    disabled={submitting}
                    className="w-full rounded-xl border border-zinc-200 bg-zinc-50 px-3.5 py-2.5 text-sm text-zinc-900 focus:border-indigo-500 focus:bg-white focus:outline-none focus:ring-2 focus:ring-indigo-500/20 dark:border-zinc-800 dark:bg-zinc-950/70 dark:text-white"
                  >
                    {CATEGORIES.map((c) => (
                      <option key={c.value} value={c.value}>
                        {c.label}
                      </option>
                    ))}
                  </select>
                </div>

                <div>
                  <div className="flex items-center justify-between mb-1">
                    <label
                      htmlFor="support-message"
                      className="block text-xs font-medium text-zinc-700 dark:text-zinc-300"
                    >
                      Message
                    </label>
                    <span className="text-[10px] text-zinc-500 tabular-nums">
                      {message.length}/{MAX_MESSAGE_CHARS}
                    </span>
                  </div>
                  <textarea
                    id="support-message"
                    rows={4}
                    maxLength={MAX_MESSAGE_CHARS}
                    value={message}
                    onChange={(e) => setMessage(e.target.value)}
                    placeholder="Tell us what happened or what would make RoleReady better..."
                    disabled={submitting}
                    className="w-full rounded-xl border border-zinc-200 bg-zinc-50 px-3.5 py-2.5 text-sm text-zinc-900 placeholder:text-zinc-400 focus:border-indigo-500 focus:bg-white focus:outline-none focus:ring-2 focus:ring-indigo-500/20 dark:border-zinc-800 dark:bg-zinc-950/70 dark:text-white dark:placeholder:text-zinc-500 resize-y"
                  />
                </div>

                <button
                  type="submit"
                  disabled={submitting}
                  className="w-full inline-flex items-center justify-center gap-2 rounded-xl bg-indigo-600 px-4 py-2.5 text-sm font-semibold text-white hover:bg-indigo-500 transition-colors disabled:opacity-60 shadow-sm shadow-indigo-500/20"
                >
                  {submitting ? (
                    <>
                      <Loader2 className="h-4 w-4 animate-spin" />
                      Sending...
                    </>
                  ) : (
                    <>
                      <Send className="h-4 w-4" />
                      Submit Request
                    </>
                  )}
                </button>
              </form>
            )}
          </section>
        </div>
      </div>
    </AppShell>
  );
}
