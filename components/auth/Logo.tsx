export function Logo({ className = "" }: { className?: string }) {
  return (
    <div className={`flex items-center gap-2 ${className}`}>
      <svg width="40" height="36" viewBox="0 0 40 36" fill="none" aria-hidden>
        <defs>
          <linearGradient id="lg-a" x1="0" y1="0" x2="20" y2="16">
            <stop stopColor="#a5b4fc" />
            <stop offset="1" stopColor="#c4b5fd" />
          </linearGradient>
          <linearGradient id="lg-b" x1="20" y1="0" x2="40" y2="16">
            <stop stopColor="#f9a8d4" />
            <stop offset="1" stopColor="#f472b6" />
          </linearGradient>
          <linearGradient id="lg-c" x1="0" y1="16" x2="20" y2="36">
            <stop stopColor="#7dd3fc" />
            <stop offset="1" stopColor="#93c5fd" />
          </linearGradient>
          <linearGradient id="lg-d" x1="20" y1="16" x2="40" y2="32">
            <stop stopColor="#f0abfc" />
            <stop offset="1" stopColor="#a5f3fc" />
          </linearGradient>
        </defs>
        <path d="M19 2H10C5.6 2 2 5.6 2 10v5h17V2Z" fill="url(#lg-a)" />
        <path d="M21 2h9c4.4 0 8 3.6 8 8v5H21V2Z" fill="url(#lg-b)" />
        <path d="M2 17h17v13h-9l-6 5v-6.5C2.8 27 2 25 2 23v-6Z" fill="url(#lg-c)" />
        <path d="M21 17h17v6c0 3.9-3.1 7-7 7H21V17Z" fill="url(#lg-d)" />
      </svg>
      <span className="bg-gradient-to-r from-pink-400 via-fuchsia-400 to-sky-400 bg-clip-text text-2xl font-bold text-transparent">
        Pollable
      </span>
    </div>
  );
}
