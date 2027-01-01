import { Link } from 'react-router-dom';
import { ArrowLeft, Compass, LayoutDashboard, PlusCircle } from 'lucide-react';
import RoleReadyLogo from '../components/RoleReadyLogo.jsx';
import ThemeToggle from '../components/ThemeToggle.jsx';

export default function NotFoundPage() {
  return (
    <div className="min-h-screen bg-zinc-50 text-zinc-900 dark:bg-zinc-950 dark:text-zinc-100 flex flex-col transition-colors duration-200 relative overflow-hidden">
      <div className="pointer-events-none fixed inset-0 -z-10">
        <div className="absolute top-1/3 left-1/2 -translate-x-1/2 h-[340px] w-[540px] rounded-full bg-indigo-500/10 blur-3xl" />
      </div>

      <header className="h-16 border-b border-zinc-200/80 bg-white/75 dark:border-zinc-800/70 dark:bg-zinc-950/70 backdrop-blur-xl px-4 sm:px-6 lg:px-8 flex items-center justify-between">
        <Link to="/">
          <RoleReadyLogo />
        </Link>
        <ThemeToggle />
      </header>

      <main className="flex-1 flex items-center justify-center px-6 py-16">
        <div className="max-w-md w-full text-center space-y-6">
          <div className="mx-auto h-14 w-14 rounded-2xl border border-indigo-200 bg-indigo-50 text-indigo-600 dark:border-indigo-500/25 dark:bg-indigo-500/10 dark:text-indigo-300 flex items-center justify-center">
            <Compass className="h-7 w-7" />
          </div>

          <div className="space-y-2">
            <p className="text-5xl font-extrabold tracking-tight bg-gradient-to-r from-indigo-600 to-emerald-500 dark:from-indigo-400 dark:to-emerald-400 bg-clip-text text-transparent">
              404
            </p>
            <h1 className="text-xl font-bold text-zinc-900 dark:text-white">
              Page not found
            </h1>
            <p className="text-sm text-zinc-600 dark:text-zinc-400 leading-relaxed">
              This page doesn&apos;t exist or may have moved. Head back to your workspace to keep practicing.
            </p>
          </div>

          <div className="flex flex-col sm:flex-row items-center justify-center gap-3">
            <Link
              to="/dashboard"
              className="w-full sm:w-auto inline-flex items-center justify-center gap-2 rounded-xl bg-indigo-600 px-5 py-2.5 text-sm font-semibold text-white hover:bg-indigo-500 transition-colors shadow-sm shadow-indigo-500/20"
            >
              <LayoutDashboard className="h-4 w-4" />
              Go to Dashboard
            </Link>
            <Link
              to="/interview/new"
              className="w-full sm:w-auto inline-flex items-center justify-center gap-2 rounded-xl border border-zinc-200 bg-white px-5 py-2.5 text-sm font-semibold text-zinc-800 hover:bg-zinc-100 dark:border-zinc-800 dark:bg-zinc-900 dark:text-zinc-200 dark:hover:bg-zinc-800 transition-colors"
            >
              <PlusCircle className="h-4 w-4" />
              New Interview
            </Link>
          </div>

          <div>
            <Link
              to="/"
              className="inline-flex items-center gap-1.5 text-xs font-medium text-zinc-500 hover:text-zinc-900 dark:text-zinc-400 dark:hover:text-white transition-colors"
            >
              <ArrowLeft className="h-3.5 w-3.5" />
              Back to Home
            </Link>
          </div>
        </div>
      </main>
    </div>
  );
}
