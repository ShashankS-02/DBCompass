import { useId } from "react";

/** DBCompass mark: a neon compass needle inside a dashed ring, on a dark rounded tile. */
export function CompassMark({ className = "h-8 w-8", spinning = false }: { className?: string; spinning?: boolean }) {
  const gradientId = useId();
  return (
    <svg viewBox="0 0 48 48" className={className} aria-hidden="true">
      <defs>
        <linearGradient id={gradientId} x1="0" y1="0" x2="1" y2="1">
          <stop offset="0" stopColor="#7C5CFF" />
          <stop offset="0.55" stopColor="#22D3EE" />
          <stop offset="1" stopColor="#F472B6" />
        </linearGradient>
      </defs>
      <rect x="2" y="2" width="44" height="44" rx="13" fill="#0B0A1F" />
      <rect x="2.75" y="2.75" width="42.5" height="42.5" rx="12.25" fill="none" stroke={`url(#${gradientId})`} strokeWidth="1.5" />
      <circle
        cx="24"
        cy="24"
        r="13"
        fill="none"
        stroke={`url(#${gradientId})`}
        strokeWidth="2"
        strokeDasharray="2.5 3.2"
        className="origin-center animate-spin-slow"
        style={{ transformBox: "fill-box", transformOrigin: "center" }}
      />
      <g className={spinning ? "animate-needle-seek" : ""} style={{ transformBox: "view-box", transformOrigin: "24px 24px" }}>
        <path d="M24 10.5 L28.6 24 L24 37.5 L19.4 24 Z" fill={`url(#${gradientId})`} />
        <path d="M24 24 L28.6 24 L24 37.5 Z" fill="#0B0A1F" opacity="0.45" />
      </g>
      <circle cx="24" cy="24" r="2.4" fill="#FFFFFF" />
    </svg>
  );
}

export function Wordmark() {
  return (
    <span className="font-display text-lg font-bold tracking-tight text-slate-900">
      DB<span className="text-gradient">Compass</span>
    </span>
  );
}

/** Fixed, theme-aware aurora backdrop drawn behind every page. */
export function AuroraBackdrop() {
  return (
    <div className="aurora" aria-hidden="true">
      <div className="aurora-blob -left-[10%] -top-[20%] h-[38rem] w-[38rem] bg-brand-500" />
      <div className="aurora-blob -right-[12%] top-[5%] h-[34rem] w-[34rem] bg-cyan-500 [animation-delay:-7s]" />
      <div className="aurora-blob bottom-[-25%] left-[30%] h-[36rem] w-[36rem] bg-pink-500 [animation-delay:-14s]" />
    </div>
  );
}

/** Concentric rings and degree ticks, slowly rotating; decorative layer for hero panels. */
export function DialBackdrop({ className = "" }: { className?: string }) {
  const ticks = [];
  for (let degree = 0; degree < 360; degree += 4) {
    const major = degree % 40 === 0;
    const radians = (degree * Math.PI) / 180;
    const outer = 290;
    const inner = major ? 262 : 278;
    ticks.push(
      <line
        key={degree}
        x1={300 + outer * Math.sin(radians)}
        y1={300 - outer * Math.cos(radians)}
        x2={300 + inner * Math.sin(radians)}
        y2={300 - inner * Math.cos(radians)}
        strokeWidth={major ? 2.2 : 1}
      />,
    );
  }
  return (
    <svg viewBox="0 0 600 600" aria-hidden="true" className={`pointer-events-none absolute text-brand-500/25 ${className}`}>
      <g
        className="origin-center animate-spin-slow [animation-duration:140s]"
        style={{ transformBox: "fill-box", transformOrigin: "center" }}
        stroke="currentColor"
      >
        {ticks}
      </g>
      <circle cx="300" cy="300" r="240" fill="none" stroke="currentColor" strokeWidth="1" />
      <circle cx="300" cy="300" r="170" fill="none" stroke="currentColor" strokeWidth="1" strokeDasharray="2 8" />
      <circle cx="300" cy="300" r="96" fill="none" stroke="currentColor" strokeWidth="1" />
      <g
        className="origin-center animate-spin-slow [animation-duration:20s]"
        style={{ transformBox: "view-box", transformOrigin: "300px 300px" }}
      >
        <path d="M300 300 L300 62 A238 238 0 0 1 418 93 Z" fill="currentColor" opacity="0.5" />
      </g>
    </svg>
  );
}
