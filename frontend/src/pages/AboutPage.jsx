import { Link } from 'react-router-dom';
import { ArrowRight, Compass, ShieldCheck, Sparkles, Target } from 'lucide-react';
import AppShell from '../components/AppShell.jsx';

const VALUES = [
  {
    icon: Target,
    title: 'Personalized over generic',
    description:
      'Every practice round starts from your actual resume and target job description — never recycled question lists.',
  },
  {
    icon: Compass,
    title: 'Fair, calibrated coaching',
    description:
      'Questions and scores reflect your real experience level, from freshers and interns to experienced engineers and analysts.',
  },
  {
    icon: ShieldCheck,
    title: 'Built with focus and privacy',
    description:
      'Your resume text stays scoped to your personal interview sessions with zero public file exposure.',
  },
];

export default function AboutPage() {
  return (
    <AppShell>
      <div className="max-w-4xl mx-auto space-y-8">
        <section className="rounded-3xl border border-zinc-200 bg-white dark:border-zinc-800/90 dark:bg-zinc-900/50 p-6 sm:p-10 shadow-xs space-y-4">
          <span className="inline-flex items-center gap-1.5 rounded-full border border-indigo-200 bg-indigo-50 px-3 py-1 text-xs font-medium text-indigo-700 dark:border-indigo-500/25 dark:bg-indigo-500/10 dark:text-indigo-300">
            <Sparkles className="h-3.5 w-3.5" />
            Our Mission
          </span>
          <h2 className="text-2xl sm:text-3xl font-bold text-zinc-900 dark:text-white tracking-tight">
            Helping candidates walk into interviews with calm clarity.
          </h2>
          <p className="text-sm sm:text-base text-zinc-600 dark:text-zinc-400 leading-relaxed">
            Preparing for modern technical and analytical interviews often feels chaotic — endless blogs, mismatched difficulty, and zero personalized feedback. RoleReady brings structure back to prep by pairing your resume with guided mock interviews, smart follow-up coaching, and actionable study plans.
          </p>
          <div className="pt-2 flex flex-wrap gap-3">
            <Link
              to="/interview/new"
              className="inline-flex items-center gap-2 rounded-xl bg-indigo-600 px-5 py-2.5 text-sm font-semibold text-white hover:bg-indigo-500 transition-colors"
            >
              Start a Mock Interview
              <ArrowRight className="h-4 w-4" />
            </Link>
            <Link
              to="/contact"
              className="inline-flex items-center gap-2 rounded-xl border border-zinc-200 bg-zinc-50 px-5 py-2.5 text-sm font-medium text-zinc-700 hover:bg-zinc-100 dark:border-zinc-700 dark:bg-zinc-900 dark:text-zinc-200 dark:hover:bg-zinc-800 transition-colors"
            >
              Contact Us
            </Link>
          </div>
        </section>

        <section className="grid grid-cols-1 md:grid-cols-3 gap-4">
          {VALUES.map(({ icon: Icon, title, description }) => (
            <div
              key={title}
              className="rounded-2xl border border-zinc-200 bg-white dark:border-zinc-800/90 dark:bg-zinc-900/50 p-5 shadow-xs space-y-2.5"
            >
              <div className="h-9 w-9 rounded-xl border border-indigo-200 bg-indigo-50 text-indigo-600 dark:border-indigo-500/25 dark:bg-indigo-500/10 dark:text-indigo-300 flex items-center justify-center">
                <Icon className="h-4 w-4" />
              </div>
              <h3 className="text-sm font-semibold text-zinc-900 dark:text-white">
                {title}
              </h3>
              <p className="text-xs text-zinc-600 dark:text-zinc-400 leading-relaxed">
                {description}
              </p>
            </div>
          ))}
        </section>
      </div>
    </AppShell>
  );
}
