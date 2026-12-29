export default function RoleReadyLogo({ size = 'md', showWordmark = true }) {
  const boxSize = size === 'sm' ? 'h-7 w-7 rounded-lg' : 'h-8 w-8 rounded-xl';
  const iconSize = size === 'sm' ? 'h-4.5 w-4.5' : 'h-5 w-5';

  return (
    <span className="inline-flex items-center gap-2.5 select-none">
      <span
        className={`${boxSize} inline-flex shrink-0 items-center justify-center bg-gradient-to-br from-indigo-500 to-emerald-500 shadow-lg shadow-indigo-500/20`}
      >
        <svg
          viewBox="0 0 32 32"
          fill="none"
          className={iconSize}
          aria-hidden="true"
        >
          {/* Briefcase handle */}
          <path
            d="M12.2 10.5V9.2C12.2 8.26 12.96 7.5 13.9 7.5H18.1C19.04 7.5 19.8 8.26 19.8 9.2V10.5"
            stroke="white"
            strokeWidth="2.1"
            strokeLinecap="round"
          />
          {/* Briefcase frame */}
          <rect
            x="6.5"
            y="10.5"
            width="19"
            height="14"
            rx="3.6"
            fill="rgba(255,255,255,0.16)"
            stroke="white"
            strokeWidth="2"
          />
          {/* Ready checkmark */}
          <path
            d="M12 17.6L14.9 20.5L20.4 14.5"
            stroke="white"
            strokeWidth="2.3"
            strokeLinecap="round"
            strokeLinejoin="round"
          />
        </svg>
      </span>
      {showWordmark && (
        <span className="font-bold tracking-tight text-zinc-900 dark:text-white text-[17px]">
          RoleReady
        </span>
      )}
    </span>
  );
}
