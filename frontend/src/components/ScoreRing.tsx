import { useId } from "react";
import { useCountUp } from "../hooks/useCountUp";

/** Circular gauge for a 0–100 score with a neon gradient stroke and a count-up number. */
export default function ScoreRing({ score, size = 132, label = "score" }: { score: number; size?: number; label?: string }) {
  const gradientId = useId();
  const shown = useCountUp(Math.round(score * 10), 1100) / 10;
  const radius = 52;
  const circumference = 2 * Math.PI * radius;
  const filled = Math.max(0, Math.min(100, score)) / 100;
  return (
    <div
      className="relative shrink-0"
      style={{ width: size, height: size }}
      role="img"
      aria-label={`${label} ${score.toFixed(1)} out of 100`}
    >
      <svg viewBox="0 0 120 120" className="h-full w-full -rotate-90">
        <defs>
          <linearGradient id={gradientId} x1="0" y1="0" x2="1" y2="1">
            <stop offset="0" stopColor="#7C5CFF" />
            <stop offset="0.6" stopColor="#22D3EE" />
            <stop offset="1" stopColor="#F472B6" />
          </linearGradient>
        </defs>
        <circle cx="60" cy="60" r={radius} fill="none" stroke="currentColor" strokeWidth="9" className="text-slate-200" />
        <circle
          cx="60"
          cy="60"
          r={radius}
          fill="none"
          stroke={`url(#${gradientId})`}
          strokeWidth="9"
          strokeLinecap="round"
          strokeDasharray={circumference}
          strokeDashoffset={circumference * (1 - filled)}
          className="transition-[stroke-dashoffset] duration-1000 ease-out"
          style={{ filter: "drop-shadow(0 0 6px rgb(124 92 255 / 0.55))" }}
        />
      </svg>
      <div className="absolute inset-0 grid place-items-center text-center">
        <div>
          <p className="font-display text-3xl font-bold tabular-nums text-slate-900">{shown.toFixed(1)}</p>
          <p className="font-mono text-[10px] uppercase tracking-widest text-slate-500">{label}</p>
        </div>
      </div>
    </div>
  );
}
