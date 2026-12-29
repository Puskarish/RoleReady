import { Monitor, Moon, Sun } from 'lucide-react';
import { useTheme } from './ThemeProvider.jsx';

const OPTIONS = [
  { value: 'light', label: 'Light theme', icon: Sun },
  { value: 'system', label: 'System default theme', icon: Monitor },
  { value: 'dark', label: 'Dark theme', icon: Moon },
];

export default function ThemeToggle() {
  const { theme, setTheme } = useTheme();

  return (
    <div
      role="group"
      aria-label="Theme mode"
      className="inline-flex items-center rounded-lg border border-zinc-200 bg-zinc-100/90 p-0.5 dark:border-zinc-800 dark:bg-zinc-900/90"
    >
      {OPTIONS.map(({ value, label, icon: Icon }) => {
        const active = theme === value;
        return (
          <button
            key={value}
            type="button"
            title={label}
            aria-label={label}
            aria-pressed={active}
            onClick={() => setTheme(value)}
            className={`inline-flex h-7 w-7 items-center justify-center rounded-md transition-all cursor-pointer ${
              active
                ? 'bg-white text-indigo-600 shadow-xs dark:bg-zinc-800 dark:text-indigo-300'
                : 'text-zinc-500 hover:text-zinc-900 dark:text-zinc-400 dark:hover:text-zinc-100'
            }`}
          >
            <Icon className="h-3.5 w-3.5" />
          </button>
        );
      })}
    </div>
  );
}
