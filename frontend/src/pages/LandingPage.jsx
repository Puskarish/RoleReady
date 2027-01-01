import { Link } from 'react-router-dom';
import {
  ArrowRight,
  Brain,
  Check,
  FileSearch,
  MessageSquareCode,
  Search,
  ShieldCheck,
  Sparkles,
  Zap,
  Activity,
  Database,
  GitBranch,
} from 'lucide-react';
import RoleReadyLogo from '../components/RoleReadyLogo.jsx';
import ThemeToggle from '../components/ThemeToggle.jsx';

const HERO_HIGHLIGHTS = [
  'Personalized to your resume',
  'Smart guided hints',
  'Tracks topics to revisit',
];

const STEPS = [
  {
    step: '01',
    title: 'Skill Gap Analysis',
    subtitle: 'Instant Clarity',
    description:
      'Compare your resume against the target role to highlight your strongest matches, key gaps, and top focus areas.',
    icon: FileSearch,
    accent:
      'from-indigo-500/15 to-indigo-500/5 border-indigo-200 text-indigo-600 dark:border-indigo-500/25 dark:text-indigo-300',
  },
  {
    step: '02',
    title: 'Tailored Questions',
    subtitle: 'Role-Specific Prep',
    description:
      'Practice realistic questions shaped around your target company, your actual projects, and the topics that matter most.',
    icon: Search,
    accent:
      'from-sky-500/15 to-sky-500/5 border-sky-200 text-sky-600 dark:border-sky-500/25 dark:text-sky-300',
  },
  {
    step: '03',
    title: 'Guided Coaching',
    subtitle: 'Interactive Feedback',
    description:
      'Answer naturally and get smart hints when you miss a detail, clear explanations when stuck, and steady pacing throughout.',
    icon: MessageSquareCode,
    accent:
      'from-emerald-500/15 to-emerald-500/5 border-emerald-200 text-emerald-600 dark:border-emerald-500/25 dark:text-emerald-300',
  },
  {
    step: '04',
    title: 'Progress Memory',
    subtitle: 'Continuous Growth',
    description:
      'Every session tracks topics you nailed and concepts to revisit, so your next mock interview picks up right where you left off.',
    icon: Brain,
    accent:
      'from-amber-500/15 to-amber-500/5 border-amber-200 text-amber-600 dark:border-amber-500/25 dark:text-amber-300',
  },
];

const FEATURES = [
  {
    icon: Activity,
    title: 'Real-Time Feedback',
    description:
      'Get clear, step-by-step guidance after every answer without awkward waiting or vague advice.',
  },
  {
    icon: ShieldCheck,
    title: 'Private & Focused',
    description:
      'Your resume stays grounded to your session, keeping every evaluation fair, relevant, and distraction-free.',
  },
  {
    icon: GitBranch,
    title: 'Smart Pacing',
    description:
      'Helpful follow-ups dig deeper when needed and move smoothly forward so practice stays productive.',
  },
  {
    icon: Database,
    title: 'Remembers Your Gaps',
    description:
      'Difficult concepts stay on your radar across sessions until you feel genuinely confident explaining them.',
  },
  {
    icon: Zap,
    title: 'Actionable Evaluations',
    description:
      'Know exactly what you explained well, what you missed, and what strong interviewers listen for.',
  },
  {
    icon: Sparkles,
    title: 'Built Around Your Resume',
    description:
      'Skip generic question banks — every mock interview reflects your projects, stack, and target role.',
  },
];

export default function LandingPage() {
  return (
    <div className="min-h-screen bg-zinc-50 text-zinc-900 dark:bg-zinc-950 dark:text-zinc-100 relative overflow-hidden transition-colors duration-200">
      {/* Ambient background glow */}
      <div className="pointer-events-none fixed inset-0 -z-10">
        <div className="absolute -top-36 left-1/2 -translate-x-1/2 h-[420px] w-[720px] rounded-full bg-indigo-500/12 dark:bg-indigo-600/15 blur-3xl" />
        <div className="absolute top-60 right-0 h-[320px] w-[400px] rounded-full bg-emerald-500/10 blur-3xl" />
      </div>

      {/* Navbar */}
      <header className="border-b border-zinc-200/80 bg-white/75 dark:border-zinc-800/70 dark:bg-zinc-950/70 backdrop-blur-xl sticky top-0 z-20">
        <div className="max-w-6xl mx-auto h-16 px-4 sm:px-6 lg:px-8 flex items-center justify-between gap-3">
          <Link to="/">
            <RoleReadyLogo />
          </Link>

          <div className="flex items-center gap-2 sm:gap-3">
            <ThemeToggle />
            <Link
              to="/dashboard"
              className="hidden sm:inline-flex rounded-lg px-3.5 py-2 text-sm font-medium text-zinc-600 hover:text-zinc-900 hover:bg-zinc-100 dark:text-zinc-300 dark:hover:text-white dark:hover:bg-zinc-900 transition-colors"
            >
              Dashboard
            </Link>
            <Link
              to="/interview/new"
              className="inline-flex items-center gap-1.5 rounded-lg bg-indigo-600 px-3.5 py-2 text-sm font-medium text-white hover:bg-indigo-500 transition-colors shadow-sm shadow-indigo-500/20"
            >
              <span>Start Mock</span>
              <ArrowRight className="h-4 w-4" />
            </Link>
          </div>
        </div>
      </header>

      {/* Hero — tighter vertical rhythm to eliminate dead space */}
      <section className="max-w-6xl mx-auto px-4 sm:px-6 lg:px-8 pt-12 sm:pt-14 pb-8 text-center">
        <span className="inline-flex items-center gap-2 rounded-full border border-indigo-200 bg-indigo-50 px-3.5 py-1 text-xs font-medium text-indigo-700 dark:border-indigo-500/25 dark:bg-indigo-500/10 dark:text-indigo-300">
          <Sparkles className="h-3.5 w-3.5" />
          Your AI Interview Coach
        </span>

        <h1 className="mt-5 text-4xl sm:text-5xl lg:text-6xl font-extrabold tracking-tight text-zinc-900 dark:text-white leading-[1.08] max-w-4xl mx-auto">
          Master Your Next Tech Interview with{' '}
          <span className="bg-gradient-to-r from-indigo-600 via-sky-500 to-emerald-500 dark:from-indigo-400 dark:via-sky-300 dark:to-emerald-400 bg-clip-text text-transparent">
            Multi-Agent AI
          </span>
        </h1>

        <p className="mt-4 text-base sm:text-lg text-zinc-600 dark:text-zinc-400 max-w-2xl mx-auto leading-relaxed">
          Upload your resume and target role to spot skill gaps, practice realistic questions, and track every concept you need to improve.
        </p>

        <div className="mt-7 flex flex-col sm:flex-row items-center justify-center gap-3">
          <Link
            to="/interview/new"
            className="w-full sm:w-auto inline-flex items-center justify-center gap-2 rounded-xl bg-indigo-600 px-6 py-3 text-sm font-semibold text-white hover:bg-indigo-500 transition-all shadow-lg shadow-indigo-500/25"
          >
            <span>Start Mock Interview</span>
            <ArrowRight className="h-4 w-4" />
          </Link>
          <Link
            to="/dashboard"
            className="w-full sm:w-auto inline-flex items-center justify-center gap-2 rounded-xl border border-zinc-200 bg-white px-6 py-3 text-sm font-semibold text-zinc-800 hover:bg-zinc-100 hover:border-zinc-300 dark:border-zinc-800 dark:bg-zinc-900/70 dark:text-zinc-200 dark:hover:bg-zinc-800 dark:hover:border-zinc-700 transition-all"
          >
            <span>Go to Dashboard</span>
          </Link>
        </div>

        {/* Compact value strip fills hero-to-steps transition naturally */}
        <div className="mt-7 flex flex-wrap items-center justify-center gap-x-6 gap-y-2 text-xs font-medium text-zinc-600 dark:text-zinc-400">
          {HERO_HIGHLIGHTS.map((item) => (
            <span key={item} className="inline-flex items-center gap-1.5">
              <Check className="h-3.5 w-3.5 text-emerald-600 dark:text-emerald-400" />
              {item}
            </span>
          ))}
        </div>
      </section>

      {/* Subtle divider */}
      <div className="max-w-5xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="h-px bg-gradient-to-r from-transparent via-zinc-200 dark:via-zinc-800 to-transparent" />
      </div>

      {/* 4-Step Cards */}
      <section id="how-it-works" className="scroll-mt-20 max-w-6xl mx-auto px-4 sm:px-6 lg:px-8 py-10 sm:py-12">
        <div className="text-center mb-8">
          <h2 className="text-2xl sm:text-3xl font-bold text-zinc-900 dark:text-white tracking-tight">
            How RoleReady prepares you
          </h2>
          <p className="mt-2 text-sm text-zinc-600 dark:text-zinc-400">
            Four simple steps designed to turn your resume into interview confidence.
          </p>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-5">
          {STEPS.map((agent) => {
            const Icon = agent.icon;
            return (
              <div
                key={agent.step}
                className="group relative flex flex-col h-full rounded-2xl border border-zinc-200 bg-white p-6 shadow-xs hover:border-zinc-300 hover:shadow-md dark:border-zinc-800/90 dark:bg-zinc-900/50 dark:hover:border-zinc-700 dark:hover:bg-zinc-900/80 transition-all"
              >
                <div className="flex items-center justify-between mb-4">
                  <div
                    className={`h-10 w-10 rounded-xl bg-gradient-to-br border flex items-center justify-center ${agent.accent}`}
                  >
                    <Icon className="h-5 w-5" />
                  </div>
                  <span className="text-xs font-mono text-zinc-400 dark:text-zinc-500">
                    STEP {agent.step}
                  </span>
                </div>
                <h3 className="text-base font-semibold text-zinc-900 dark:text-white">
                  {agent.title}
                </h3>
                <p className="mt-0.5 text-xs font-medium text-emerald-600 dark:text-emerald-400/90">
                  {agent.subtitle}
                </p>
                <p className="mt-3 text-sm text-zinc-600 dark:text-zinc-400 leading-relaxed">
                  {agent.description}
                </p>
              </div>
            );
          })}
        </div>
      </section>

      {/* Key Features */}
      <section className="max-w-6xl mx-auto px-4 sm:px-6 lg:px-8 pb-12">
        <div className="rounded-3xl border border-zinc-200 bg-white p-6 sm:p-10 shadow-xs dark:border-zinc-800/80 dark:bg-zinc-900/35">
          <div className="max-w-2xl mb-8">
            <h2 className="text-2xl sm:text-3xl font-bold text-zinc-900 dark:text-white tracking-tight">
              Everything you need to walk in prepared
            </h2>
            <p className="mt-2 text-sm text-zinc-600 dark:text-zinc-400">
              Focused, practical practice built around your actual goals.
            </p>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6">
            {FEATURES.map(({ icon: Icon, title, description }) => (
              <div key={title} className="flex items-start gap-3.5">
                <div className="mt-0.5 h-9 w-9 shrink-0 rounded-lg border border-zinc-200 bg-zinc-50 flex items-center justify-center text-indigo-600 dark:border-zinc-800 dark:bg-zinc-900 dark:text-indigo-300">
                  <Icon className="h-4 w-4" />
                </div>
                <div>
                  <h3 className="text-sm font-semibold text-zinc-900 dark:text-white">
                    {title}
                  </h3>
                  <p className="mt-1 text-xs sm:text-sm text-zinc-600 dark:text-zinc-400 leading-relaxed">
                    {description}
                  </p>
                </div>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* Standard Multi-Column SaaS Footer */}
      <footer className="border-t border-zinc-200 bg-white/60 dark:border-zinc-800/70 dark:bg-zinc-950/60 mt-4">
        <div className="max-w-6xl mx-auto px-4 sm:px-6 lg:px-8 py-12">
          <div className="grid grid-cols-2 md:grid-cols-4 gap-8">
            {/* Brand Column */}
            <div className="col-span-2 md:col-span-1 space-y-3">
              <Link to="/" className="inline-block">
                <RoleReadyLogo />
              </Link>
              <p className="text-xs text-zinc-600 dark:text-zinc-400 leading-relaxed max-w-[220px]">
                Practice smarter with personalized mock interviews, guided hints, and clear readiness scorecards.
              </p>
            </div>

            {/* Product */}
            <div className="space-y-3">
              <h3 className="text-xs font-semibold uppercase tracking-wider text-zinc-900 dark:text-zinc-200">
                Product
              </h3>
              <ul className="space-y-2 text-xs text-zinc-600 dark:text-zinc-400">
                <li>
                  <Link to="/dashboard" className="hover:text-zinc-900 dark:hover:text-white transition-colors">
                    Dashboard
                  </Link>
                </li>
                <li>
                  <Link to="/interview/new" className="hover:text-zinc-900 dark:hover:text-white transition-colors">
                    New Interview
                  </Link>
                </li>
                <li>
                  <Link to="/memory" className="hover:text-zinc-900 dark:hover:text-white transition-colors">
                    Memory Bank
                  </Link>
                </li>
                <li>
                  <Link to="/#how-it-works" className="hover:text-zinc-900 dark:hover:text-white transition-colors">
                    How It Works
                  </Link>
                </li>
              </ul>
            </div>

            {/* Support */}
            <div className="space-y-3">
              <h3 className="text-xs font-semibold uppercase tracking-wider text-zinc-900 dark:text-zinc-200">
                Support
              </h3>
              <ul className="space-y-2 text-xs text-zinc-600 dark:text-zinc-400">
                <li>
                  <Link to="/support" className="hover:text-zinc-900 dark:hover:text-white transition-colors">
                    Help &amp; FAQ
                  </Link>
                </li>
                <li>
                  <Link to="/contact" className="hover:text-zinc-900 dark:hover:text-white transition-colors">
                    Contact Us
                  </Link>
                </li>
                <li>
                  <Link to="/support#report" className="hover:text-zinc-900 dark:hover:text-white transition-colors">
                    Report an Issue
                  </Link>
                </li>
              </ul>
            </div>

            {/* Company & Legal */}
            <div className="space-y-3">
              <h3 className="text-xs font-semibold uppercase tracking-wider text-zinc-900 dark:text-zinc-200">
                Company
              </h3>
              <ul className="space-y-2 text-xs text-zinc-600 dark:text-zinc-400">
                <li>
                  <Link to="/about" className="hover:text-zinc-900 dark:hover:text-white transition-colors">
                    About Us
                  </Link>
                </li>
                <li>
                  <Link to="/privacy" className="hover:text-zinc-900 dark:hover:text-white transition-colors">
                    Privacy Policy
                  </Link>
                </li>
                <li>
                  <Link to="/terms" className="hover:text-zinc-900 dark:hover:text-white transition-colors">
                    Terms of Service
                  </Link>
                </li>
              </ul>
            </div>
          </div>

          <div className="mt-10 pt-6 border-t border-zinc-200 dark:border-zinc-800/70 flex flex-col sm:flex-row items-center justify-between gap-2 text-xs text-zinc-500">
            <span>© {new Date().getFullYear()} RoleReady. All rights reserved.</span>
            <span>Practice smarter, interview with confidence.</span>
          </div>
        </div>
      </footer>
    </div>
  );
}
