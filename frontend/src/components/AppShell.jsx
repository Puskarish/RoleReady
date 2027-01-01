import { useState } from 'react';
import { Link, NavLink, useLocation } from 'react-router-dom';
import {
  Brain,
  HelpCircle,
  LayoutDashboard,
  PlusCircle,
  Menu,
  X,
  Home,
  Lightbulb,
} from 'lucide-react';
import RoleReadyLogo from './RoleReadyLogo.jsx';
import ThemeToggle from './ThemeToggle.jsx';

const NAV_ITEMS = [
  { to: '/dashboard', label: 'Dashboard', icon: LayoutDashboard },
  { to: '/interview/new', label: 'New Interview', icon: PlusCircle },
  { to: '/memory', label: 'Memory Bank', icon: Brain },
  { to: '/support', label: 'Help & Support', icon: HelpCircle },
  { to: '/', label: 'Home', icon: Home },
];

function getPageTitle(pathname) {
  if (pathname === '/dashboard') return 'Dashboard';
  if (pathname === '/interview/new') return 'New Interview Setup';
  if (pathname === '/memory') return 'Memory Bank';
  if (pathname === '/support') return 'Help & Support';
  if (pathname === '/contact') return 'Contact Us';
  if (pathname === '/about') return 'About RoleReady';
  if (pathname === '/privacy') return 'Privacy Policy';
  if (pathname === '/terms') return 'Terms of Service';
  if (pathname.endsWith('/report')) return 'Interview Scorecard';
  if (pathname.startsWith('/interview/')) return 'Interview Session';
  return 'RoleReady';
}

const HIDE_TOPBAR_NEW_CTA = new Set([
  '/interview/new',
  '/dashboard',
  '/memory',
]);

export default function AppShell({ children }) {
  const [sidebarOpen, setSidebarOpen] = useState(false);
  const location = useLocation();
  const title = getPageTitle(location.pathname);
  const showNewInterviewCta =
    !HIDE_TOPBAR_NEW_CTA.has(location.pathname) &&
    !location.pathname.startsWith('/interview/');

  return (
    <div className="min-h-screen bg-zinc-50 text-zinc-900 dark:bg-zinc-950 dark:text-zinc-100 flex transition-colors duration-200">
      {/* Mobile backdrop */}
      {sidebarOpen && (
        <button
          type="button"
          aria-label="Close sidebar"
          onClick={() => setSidebarOpen(false)}
          className="fixed inset-0 z-30 bg-black/50 backdrop-blur-xs lg:hidden"
        />
      )}

      {/* Sidebar */}
      <aside
        className={`fixed inset-y-0 left-0 z-40 w-64 max-w-[85vw] shrink-0 border-r border-zinc-200 bg-white/95 dark:border-zinc-800/80 dark:bg-zinc-950/95 backdrop-blur-xl flex flex-col transition-transform duration-200 lg:static lg:translate-x-0 ${
          sidebarOpen ? 'translate-x-0' : '-translate-x-full'
        }`}
      >
        <div className="h-16 px-5 border-b border-zinc-200 dark:border-zinc-800/80 flex items-center justify-between">
          <Link to="/" className="group">
            <RoleReadyLogo />
          </Link>
          <button
            type="button"
            onClick={() => setSidebarOpen(false)}
            className="lg:hidden rounded-md p-1.5 text-zinc-500 hover:bg-zinc-100 hover:text-zinc-900 dark:text-zinc-400 dark:hover:bg-zinc-800 dark:hover:text-white"
            aria-label="Close menu"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        <nav className="flex-1 p-3 space-y-1">
          {NAV_ITEMS.map(({ to, label, icon: Icon }) => (
            <NavLink
              key={to}
              to={to}
              end={to === '/'}
              onClick={() => setSidebarOpen(false)}
              className={({ isActive }) =>
                `flex items-center gap-3 rounded-lg px-3 py-2.5 text-sm font-medium transition-all ${
                  isActive
                    ? 'bg-indigo-50 text-indigo-700 border border-indigo-200 dark:bg-indigo-500/15 dark:text-indigo-300 dark:border-indigo-500/30 shadow-xs'
                    : 'text-zinc-600 hover:text-zinc-900 hover:bg-zinc-100 border border-transparent dark:text-zinc-400 dark:hover:text-zinc-100 dark:hover:bg-zinc-900'
                }`
              }
            >
              <Icon className="h-4 w-4 shrink-0" />
              <span>{label}</span>
            </NavLink>
          ))}
        </nav>

        <div className="p-4 border-t border-zinc-200 dark:border-zinc-800/80">
          <div className="rounded-xl border border-zinc-200 bg-zinc-50 p-3.5 dark:border-zinc-800/90 dark:bg-zinc-900/60">
            <div className="flex items-center gap-2 text-xs font-medium text-emerald-600 dark:text-emerald-400">
              <Lightbulb className="h-3.5 w-3.5 shrink-0" />
              <span>Practice Tip</span>
            </div>
            <p className="mt-1.5 text-[11px] leading-relaxed text-zinc-600 dark:text-zinc-400">
              Short, focused mock rounds build real interview confidence faster than cramming.
            </p>
          </div>
        </div>
      </aside>

      {/* Main Content Area */}
      <div className="flex-1 min-w-0 flex flex-col">
        <header className="sticky top-0 z-20 h-16 border-b border-zinc-200 bg-white/80 dark:border-zinc-800/80 dark:bg-zinc-950/80 backdrop-blur-xl px-4 sm:px-6 lg:px-8 flex items-center justify-between gap-3">
          <div className="flex items-center gap-3 min-w-0">
            <button
              type="button"
              onClick={() => setSidebarOpen(true)}
              className="lg:hidden rounded-lg border border-zinc-200 p-2 text-zinc-600 hover:text-zinc-900 hover:bg-zinc-100 dark:border-zinc-800 dark:text-zinc-400 dark:hover:text-white dark:hover:bg-zinc-900"
              aria-label="Open menu"
            >
              <Menu className="h-4 w-4" />
            </button>
            <h1 className="text-base sm:text-lg font-semibold text-zinc-900 dark:text-white tracking-tight truncate">
              {title}
            </h1>
          </div>

          <div className="flex items-center gap-2.5 shrink-0">
            <ThemeToggle />
            {showNewInterviewCta && (
              <Link
                to="/interview/new"
                className="inline-flex items-center gap-2 whitespace-nowrap shrink-0 rounded-lg bg-indigo-600 px-3 sm:px-3.5 py-2 text-xs sm:text-sm font-medium text-white hover:bg-indigo-500 transition-colors shadow-sm shadow-indigo-500/20"
              >
                <PlusCircle className="h-4 w-4 shrink-0" />
                <span className="hidden sm:inline">New Interview</span>
              </Link>
            )}
          </div>
        </header>

        <main className="flex-1 px-4 sm:px-6 lg:px-8 py-6 sm:py-8 max-w-6xl w-full mx-auto">
          {children}
        </main>
      </div>
    </div>
  );
}
