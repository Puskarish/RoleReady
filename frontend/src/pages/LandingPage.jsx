import { Link } from 'react-router-dom';
import {
  ArrowRight,
  Brain,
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

const AGENTS = [
  {
    step: '01',
    title: 'Gap Analyst',
    subtitle: 'Zod Structured Output',
    description:
      'Parses your Resume PDF against the target JD to extract matched skills, missing gaps, projects, and focus areas.',
    icon: FileSearch,
    accent: 'from-indigo-500/20 to-indigo-500/5 border-indigo-500/25 text-indigo-300',
  },
  {
    step: '02',
    title: 'Question Strategist',
    subtitle: 'ReAct + Tavily Search',
    description:
      'Combines live company interview patterns with your past weak topics to craft 5 tailored questions and grading rubrics.',
    icon: Search,
    accent: 'from-sky-500/20 to-sky-500/5 border-sky-500/25 text-sky-300',
  },
  {
    step: '03',
    title: 'Socratic Coach',
    subtitle: 'LangGraph StateGraph',
    description:
      'Evaluates answers live against rubrics — nudging with hints, unblocking when stuck, and advancing without infinite loops.',
    icon: MessageSquareCode,
    accent: 'from-emerald-500/20 to-emerald-500/5 border-emerald-500/25 text-emerald-300',
  },
  {
    step: '04',
    title: 'Memory Tracker',
    subtitle: 'Persistent MongoDB',
    description:
      'Logs struggling concepts into long-term user memory so your next mock interview automatically targets recurring gaps.',
    icon: Brain,
    accent: 'from-amber-500/20 to-amber-500/5 border-amber-500/25 text-amber-300',
  },
];

const FEATURES = [
  {
    icon: Activity,
    title: 'Live SSE Execution Trace',
    description:
      'Watch every LangGraph node execute in real time via Server-Sent Events while your answer is evaluated.',
  },
  {
    icon: ShieldCheck,
    title: 'Production Guardrails',
    description:
      'Magic-byte PDF checks, page caps, token budgeting, rate limits, timeouts, and strict Zod validation.',
  },
  {
    icon: GitBranch,
    title: 'Bounded Conditional Loops',
    description:
      'Smart routing caps follow-ups cleanly and prevents runaway agent loops or wasted API tokens.',
  },
  {
    icon: Database,
    title: 'Cross-Session Memory',
    description:
      'Weak, improving, and strong topics persist across interviews instead of resetting every chat.',
  },
  {
    icon: Zap,
    title: 'Rubric-Grounded Grading',
    description:
      'Every question ships with key points, red flags, and strong-answer signals for consistent feedback.',
  },
  {
    icon: Sparkles,
    title: 'Resume & JD Precision',
    description:
      'Zero fluff questions — every prompt ties directly to your actual projects, target stack, and skill gaps.',
  },
];

export default function LandingPage() {
  return (
    <div className="min-h-screen bg-zinc-950 text-zinc-100 relative overflow-hidden">
      {/* Ambient background glow */}
      <div className="pointer-events-none fixed inset-0 -z-10">
        <div className="absolute -top-40 left-1/2 -translate-x-1/2 h-[480px] w-[760px] rounded-full bg-indigo-600/15 blur-3xl" />
        <div className="absolute top-64 right-0 h-[360px] w-[420px] rounded-full bg-emerald-500/10 blur-3xl" />
      </div>

      {/* Navbar */}
      <header className="border-b border-zinc-800/70 bg-zinc-950/70 backdrop-blur-xl sticky top-0 z-20">
        <div className="max-w-6xl mx-auto h-16 px-4 sm:px-6 lg:px-8 flex items-center justify-between">
          <Link to="/" className="flex items-center gap-2.5">
            <div className="h-8 w-8 rounded-lg bg-gradient-to-br from-indigo-500 to-emerald-500 flex items-center justify-center shadow-lg shadow-indigo-500/20">
              <Sparkles className="h-4 w-4 text-white" />
            </div>
            <span className="font-bold tracking-tight text-white text-lg">
              RoleReady
            </span>
          </Link>

          <div className="flex items-center gap-3">
            <Link
              to="/dashboard"
              className="rounded-lg px-3.5 py-2 text-sm font-medium text-zinc-300 hover:text-white hover:bg-zinc-900 transition-colors"
            >
              Dashboard
            </Link>
            <Link
              to="/interview/new"
              className="inline-flex items-center gap-1.5 rounded-lg bg-indigo-500 px-3.5 py-2 text-sm font-medium text-white hover:bg-indigo-400 transition-colors shadow-lg shadow-indigo-500/20"
            >
              <span>Start Mock</span>
              <ArrowRight className="h-4 w-4" />
            </Link>
          </div>
        </div>
      </header>

      {/* Hero */}
      <section className="max-w-6xl mx-auto px-4 sm:px-6 lg:px-8 pt-20 pb-16 text-center">
        <span className="inline-flex items-center gap-2 rounded-full border border-indigo-500/25 bg-indigo-500/10 px-3.5 py-1 text-xs font-medium text-indigo-300">
          <Sparkles className="h-3.5 w-3.5" />
          Powered by LangGraph.js & Gemini 2.5 Flash
        </span>

        <h1 className="mt-6 text-4xl sm:text-5xl lg:text-6xl font-extrabold tracking-tight text-white leading-[1.1] max-w-4xl mx-auto">
          Master Your Next Tech Interview with{' '}
          <span className="bg-gradient-to-r from-indigo-400 via-sky-300 to-emerald-400 bg-clip-text text-transparent">
            Multi-Agent AI
          </span>
        </h1>

        <p className="mt-6 text-base sm:text-lg text-zinc-400 max-w-2xl mx-auto leading-relaxed">
          Upload your resume and target job description. Four specialized AI agents
          analyze your skill gaps, research recent company questions, coach you
          with Socratic hints, and remember your weak spots across sessions.
        </p>

        <div className="mt-9 flex flex-col sm:flex-row items-center justify-center gap-3.5">
          <Link
            to="/interview/new"
            className="w-full sm:w-auto inline-flex items-center justify-center gap-2 rounded-xl bg-indigo-500 px-6 py-3 text-sm font-semibold text-white hover:bg-indigo-400 transition-all shadow-xl shadow-indigo-500/25"
          >
            <span>Start Mock Interview</span>
            <ArrowRight className="h-4 w-4" />
          </Link>
          <Link
            to="/dashboard"
            className="w-full sm:w-auto inline-flex items-center justify-center gap-2 rounded-xl border border-zinc-800 bg-zinc-900/70 px-6 py-3 text-sm font-semibold text-zinc-200 hover:bg-zinc-800 hover:border-zinc-700 transition-all"
          >
            <span>Go to Dashboard</span>
          </Link>
        </div>
      </section>

      {/* 4-Agent Workflow Cards */}
      <section className="max-w-6xl mx-auto px-4 sm:px-6 lg:px-8 py-14">
        <div className="text-center mb-10">
          <h2 className="text-2xl sm:text-3xl font-bold text-white tracking-tight">
            Your 4-Agent Interview Pipeline
          </h2>
          <p className="mt-2 text-sm text-zinc-400">
            Not a generic chatbot — a coordinated graph of specialized agents with real memory and guardrails.
          </p>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
          {AGENTS.map((agent) => {
            const Icon = agent.icon;
            return (
              <div
                key={agent.step}
                className="group relative rounded-2xl border border-zinc-800/90 bg-zinc-900/50 p-5 hover:border-zinc-700 hover:bg-zinc-900/80 transition-all"
              >
                <div className="flex items-center justify-between mb-4">
                  <div
                    className={`h-10 w-10 rounded-xl bg-gradient-to-br border flex items-center justify-center ${agent.accent}`}
                  >
                    <Icon className="h-5 w-5" />
                  </div>
                  <span className="text-xs font-mono text-zinc-500">
                    STEP {agent.step}
                  </span>
                </div>
                <h3 className="text-base font-semibold text-white">
                  {agent.title}
                </h3>
                <p className="mt-0.5 text-xs font-medium text-emerald-400/90">
                  {agent.subtitle}
                </p>
                <p className="mt-3 text-sm text-zinc-400 leading-relaxed">
                  {agent.description}
                </p>
              </div>
            );
          })}
        </div>
      </section>

      {/* Key Features */}
      <section className="max-w-6xl mx-auto px-4 sm:px-6 lg:px-8 py-14">
        <div className="rounded-3xl border border-zinc-800/80 bg-zinc-900/35 p-6 sm:p-10">
          <div className="max-w-2xl mb-8">
            <h2 className="text-2xl sm:text-3xl font-bold text-white tracking-tight">
              Built like a production AI system
            </h2>
            <p className="mt-2 text-sm text-zinc-400">
              Engineered for reliability, observability, and real interview readiness.
            </p>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6">
            {FEATURES.map(({ icon: Icon, title, description }) => (
              <div key={title} className="flex items-start gap-3.5">
                <div className="mt-0.5 h-9 w-9 shrink-0 rounded-lg border border-zinc-800 bg-zinc-900 flex items-center justify-center text-indigo-300">
                  <Icon className="h-4 w-4" />
                </div>
                <div>
                  <h3 className="text-sm font-semibold text-white">{title}</h3>
                  <p className="mt-1 text-xs sm:text-sm text-zinc-400 leading-relaxed">
                    {description}
                  </p>
                </div>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* Footer */}
      <footer className="border-t border-zinc-800/70 py-8 mt-6">
        <div className="max-w-6xl mx-auto px-4 sm:px-6 lg:px-8 flex flex-col sm:flex-row items-center justify-between gap-3 text-xs text-zinc-500">
          <span>RoleReady — MERN + LangGraph.js + Gemini API</span>
          <Link to="/dashboard" className="text-zinc-400 hover:text-white transition-colors">
            Open Workspace →
          </Link>
        </div>
      </footer>
    </div>
  );
}
