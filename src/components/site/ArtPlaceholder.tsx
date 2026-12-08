import clsx from "clsx";
import { Emblem } from "./Logo";

/**
 * Branded placeholder shown where a real photograph has not been provided yet.
 * It is clearly labelled so it is never mistaken for a photo of the hotel.
 */
export function ArtPlaceholder({ label, variant = "arch", className }: { label: string; variant?: "arch" | "table" | "door"; className?: string }) {
  return (
    <div className={clsx(!className?.includes("absolute") && "relative", "isolate overflow-hidden bg-forest-900 text-gold grain", className)} role="img" aria-label={label}>
      <div className="absolute inset-0 bg-[radial-gradient(ellipse_at_50%_110%,rgba(197,164,109,0.35),transparent_60%)]" />
      <svg className="absolute inset-0 h-full w-full opacity-40" viewBox="0 0 400 300" preserveAspectRatio="xMidYMid slice" aria-hidden>
        <defs>
          <pattern id={`zl-${variant}`} width="40" height="40" patternUnits="userSpaceOnUse" patternTransform="rotate(45)">
            <rect width="40" height="40" fill="none" />
            <path d="M0 20h40M20 0v40" stroke="currentColor" strokeWidth=".4" opacity=".35" />
          </pattern>
        </defs>
        <rect width="400" height="300" fill={`url(#zl-${variant})`} />
        {variant === "arch" &&
          [0, 1, 2, 3, 4].map((i) => (
            <path key={i} d={`M${40 + i * 70} 300V160a35 35 0 1 1 70 0v140`} fill="none" stroke="currentColor" strokeWidth="1" opacity={0.5 + i * 0.08} />
          ))}
        {variant === "table" && (
          <g fill="none" stroke="currentColor" strokeWidth="1">
            <ellipse cx="200" cy="210" rx="150" ry="34" />
            <circle cx="140" cy="205" r="20" /><circle cx="260" cy="205" r="20" />
            <path d="M200 60v60M185 120h30" />
          </g>
        )}
        {variant === "door" && <path d="M130 300V120a70 70 0 1 1 140 0v180" fill="none" stroke="currentColor" strokeWidth="1.2" />}
      </svg>
      <div className="relative flex h-full min-h-[inherit] w-full flex-col items-center justify-center gap-3 p-6 text-center">
        <Emblem className="h-14 w-12 opacity-80" />
        <span className="text-[0.65rem] font-semibold uppercase tracking-[0.3em] text-gold/90 [:lang(ar)_&]:tracking-normal">{label}</span>
      </div>
    </div>
  );
}
