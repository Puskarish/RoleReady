import { useState } from 'react';
import { Link } from 'react-router-dom';
import {
  CheckCircle2,
  Clock,
  HelpCircle,
  Loader2,
  Mail,
  MessageSquare,
  Send,
} from 'lucide-react';
import AppShell from '../components/AppShell.jsx';
import { useToast } from '../components/ToastProvider.jsx';
import { submitSupportTicket } from '../lib/api.js';

const CATEGORIES = [
  { value: 'feedback', label: 'General Feedback' },
  { value: 'bug', label: 'Report a Bug' },
  { value: 'feature_request', label: 'Feature Request' },
  { value: 'account', label: 'Sessions & Data' },
  { value: 'other', label: 'Other' },
];

const MAX_MESSAGE_CHARS = 2000;

export default function ContactPage() {
  const { showToast } = useToast();
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [category, setCategory] = useState('feedback');
  const [message, setMessage] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState(null);
  const [ticket, setTicket] = useState(null);

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError(null);

    if (name.trim().length < 2) {
      setError('Please enter your name.');
      return;
    }
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email.trim())) {
      setError('Please enter a valid email address.');
      return;
    }
    if (message.trim().length < 10) {
      setError('Please write at least 10 characters.');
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
      setTicket(res);
      setName('');
      setEmail('');
      setCategory('feedback');
      setMessage('');
      showToast({
        type: 'success',
        title: `Message sent (${res.ticketId})`,
        description: 'Thanks for reaching out — we saved your message.',
      });
    } catch (err) {
      const msg = err.message || 'Could not send your message. Please try again.';
      setError(msg);
      showToast({ type: 'error', title: 'Could not send', description: msg });
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <AppShell>
      <div className="max-w-4xl mx-auto grid grid-cols-1 lg:grid-cols-5 gap-6">
        {/* Left Info */}
        <div className="lg:col-span-2 space-y-4">
          <div>
            <h2 className="text-2xl font-bold text-zinc-900 dark:text-white tracking-tight">
              Get in touch
            </h2>
            <p className="mt-1.5 text-sm text-zinc-600 dark:text-zinc-400 leading-relaxed">
              Questions, feature ideas, or feedback on RoleReady? Drop a note and we&apos;ll track it right away.
            </p>
          </div>

          <div className="space-y-3 pt-2">
            <div className="rounded-xl border border-zinc-200 bg-white dark:border-zinc-800/90 dark:bg-zinc-900/50 p-4 flex items-start gap-3">
              <Mail className="h-4 w-4 text-indigo-600 dark:text-indigo-400 mt-0.5 shrink-0" />
              <div>
                <p className="text-xs font-semibold text-zinc-900 dark:text-white">
                  Direct Inbox
                </p>
                <p className="mt-0.5 text-xs text-zinc-500 dark:text-zinc-400">
                  Every submission receives a trackable reference ID.
                </p>
              </div>
            </div>

            <div className="rounded-xl border border-zinc-200 bg-white dark:border-zinc-800/90 dark:bg-zinc-900/50 p-4 flex items-start gap-3">
              <Clock className="h-4 w-4 text-emerald-600 dark:text-emerald-400 mt-0.5 shrink-0" />
              <div>
                <p className="text-xs font-semibold text-zinc-900 dark:text-white">
                  Typical Response
                </p>
                <p className="mt-0.5 text-xs text-zinc-500 dark:text-zinc-400">
                  Within 1–2 business days for bugs and feedback.
                </p>
              </div>
            </div>

            <Link
              to="/support"
              className="rounded-xl border border-zinc-200 bg-zinc-50 hover:bg-zinc-100 dark:border-zinc-800 dark:bg-zinc-900/40 dark:hover:bg-zinc-900 p-4 flex items-center gap-3 transition-colors"
            >
              <HelpCircle className="h-4 w-4 text-amber-600 dark:text-amber-400 shrink-0" />
              <div className="text-xs">
                <p className="font-semibold text-zinc-900 dark:text-white">
                  Check Help &amp; FAQ first
                </p>
                <p className="text-zinc-500 dark:text-zinc-400">
                  Quick answers on calibration, privacy, and reports.
                </p>
              </div>
            </Link>
          </div>
        </div>

        {/* Right Form */}
        <section className="lg:col-span-3 rounded-2xl border border-zinc-200 bg-white dark:border-zinc-800/90 dark:bg-zinc-900/50 p-6 shadow-xs">
          <div className="flex items-center gap-2 mb-4">
            <MessageSquare className="h-4 w-4 text-indigo-600 dark:text-indigo-400" />
            <h3 className="text-sm font-semibold text-zinc-900 dark:text-white">
              Send us a message
            </h3>
          </div>

          {ticket ? (
            <div className="rounded-xl border border-emerald-200 bg-emerald-50 dark:border-emerald-500/25 dark:bg-emerald-500/10 p-6 text-center space-y-3">
              <div className="mx-auto h-11 w-11 rounded-2xl bg-emerald-100 text-emerald-700 dark:bg-emerald-500/20 dark:text-emerald-300 flex items-center justify-center">
                <CheckCircle2 className="h-5 w-5" />
              </div>
              <h4 className="text-sm font-semibold text-emerald-900 dark:text-emerald-200">
                Message Received!
              </h4>
              <p className="text-xs text-emerald-800/80 dark:text-emerald-300/80">
                Your reference ID:
              </p>
              <p className="inline-block rounded-lg border border-emerald-300 bg-white px-3 py-1.5 font-mono text-sm font-bold text-emerald-800 dark:border-emerald-500/30 dark:bg-zinc-950/60 dark:text-emerald-300">
                {ticket.ticketId}
              </p>
              <div>
                <button
                  type="button"
                  onClick={() => setTicket(null)}
                  className="mt-2 rounded-lg border border-emerald-300 bg-white px-4 py-1.5 text-xs font-medium text-emerald-800 hover:bg-emerald-100 dark:border-emerald-500/30 dark:bg-zinc-900 dark:text-emerald-200"
                >
                  Send Another Message
                </button>
              </div>
            </div>
          ) : (
            <form onSubmit={handleSubmit} className="space-y-4">
              {error && (
                <div className="rounded-lg border border-rose-200 bg-rose-50 dark:border-rose-500/30 dark:bg-rose-500/10 p-2.5 text-xs text-rose-700 dark:text-rose-300">
                  {error}
                </div>
              )}

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label htmlFor="contact-name" className="block text-xs font-medium text-zinc-700 dark:text-zinc-300 mb-1">
                    Name
                  </label>
                  <input
                    id="contact-name"
                    type="text"
                    value={name}
                    onChange={(e) => setName(e.target.value)}
                    placeholder="Your name"
                    disabled={submitting}
                    className="w-full rounded-xl border border-zinc-200 bg-zinc-50 px-3.5 py-2.5 text-sm text-zinc-900 placeholder:text-zinc-400 focus:border-indigo-500 focus:bg-white focus:outline-none focus:ring-2 focus:ring-indigo-500/20 dark:border-zinc-800 dark:bg-zinc-950 dark:text-white dark:placeholder:text-zinc-500 dark:focus:bg-zinc-950"
                  />
                </div>
                <div>
                  <label htmlFor="contact-email" className="block text-xs font-medium text-zinc-700 dark:text-zinc-300 mb-1">
                    Email
                  </label>
                  <input
                    id="contact-email"
                    type="email"
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    placeholder="you@example.com"
                    disabled={submitting}
                    className="w-full rounded-xl border border-zinc-200 bg-zinc-50 px-3.5 py-2.5 text-sm text-zinc-900 placeholder:text-zinc-400 focus:border-indigo-500 focus:bg-white focus:outline-none focus:ring-2 focus:ring-indigo-500/20 dark:border-zinc-800 dark:bg-zinc-950 dark:text-white dark:placeholder:text-zinc-500 dark:focus:bg-zinc-950"
                  />
                </div>
              </div>

              <div>
                <label htmlFor="contact-category" className="block text-xs font-medium text-zinc-700 dark:text-zinc-300 mb-1">
                  Topic
                </label>
                <select
                  id="contact-category"
                  value={category}
                  onChange={(e) => setCategory(e.target.value)}
                  disabled={submitting}
                  className="w-full rounded-xl border border-zinc-200 bg-zinc-50 px-3.5 py-2.5 text-sm text-zinc-900 focus:border-indigo-500 focus:bg-white focus:outline-none focus:ring-2 focus:ring-indigo-500/20 dark:border-zinc-800 dark:bg-zinc-950 dark:text-zinc-100 dark:focus:bg-zinc-950"
                >
                  {CATEGORIES.map((c) => (
                    <option
                      key={c.value}
                      value={c.value}
                      className="bg-white text-zinc-900 dark:bg-zinc-950 dark:text-zinc-100"
                    >
                      {c.label}
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <div className="flex items-center justify-between mb-1">
                  <label htmlFor="contact-message" className="block text-xs font-medium text-zinc-700 dark:text-zinc-300">
                    Message
                  </label>
                  <span className="text-[10px] text-zinc-500 tabular-nums">
                    {message.length}/{MAX_MESSAGE_CHARS}
                  </span>
                </div>
                <textarea
                  id="contact-message"
                  rows={5}
                  maxLength={MAX_MESSAGE_CHARS}
                  value={message}
                  onChange={(e) => setMessage(e.target.value)}
                  placeholder="How can we help?"
                  disabled={submitting}
                  className="w-full rounded-xl border border-zinc-200 bg-zinc-50 px-3.5 py-2.5 text-sm text-zinc-900 placeholder:text-zinc-400 focus:border-indigo-500 focus:bg-white focus:outline-none focus:ring-2 focus:ring-indigo-500/20 dark:border-zinc-800 dark:bg-zinc-950 dark:text-white dark:placeholder:text-zinc-500 dark:focus:bg-zinc-950 resize-y"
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
                    Send Message
                  </>
                )}
              </button>
            </form>
          )}
        </section>
      </div>
    </AppShell>
  );
}
