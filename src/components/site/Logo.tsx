import clsx from "clsx";

/** Emblem: an eight-pointed star (khatam) framed by a horseshoe arch, a nod to Andalusian-Algerian architecture. */
export function Emblem({ className, title }: { className?: string; title?: string }) {
  return (
    <svg viewBox="0 0 64 72" className={className} role={title ? "img" : undefined} aria-hidden={title ? undefined : true} aria-label={title}>
      <path d="M10 70V32a22 22 0 1 1 44 0v38" fill="none" stroke="currentColor" strokeWidth="2" />
      <path d="M16 70V33a16 16 0 1 1 32 0v37" fill="none" stroke="currentColor" strokeWidth="0.8" opacity=".6" />
      <g transform="translate(32 36)" fill="currentColor">
        <rect x="-8.5" y="-8.5" width="17" height="17" />
        <rect x="-8.5" y="-8.5" width="17" height="17" transform="rotate(45)" />
      </g>
      <circle cx="32" cy="36" r="3.4" fill="var(--logo-bg, #0B2923)" />
    </svg>
  );
}

export function Logo({ className, compact = false, tone = "light" }: { className?: string; compact?: boolean; tone?: "light" | "dark" }) {
  return (
    <span className={clsx("inline-flex items-center gap-3", tone === "light" ? "text-ivory" : "text-forest", className)}>
      <Emblem className={clsx("h-10 w-9 shrink-0", tone === "light" ? "text-gold" : "text-gold-dark")} />
      <span className="flex flex-col leading-none" dir="ltr">
        <span className="font-serif text-[1.55rem] font-medium tracking-[0.14em]" style={{ fontFamily: "var(--font-serif)" }}>
          EL SAHEL
        </span>
        {!compact && (
          <span className={clsx("mt-1 text-[0.58rem] font-semibold tracking-[0.42em]", tone === "light" ? "text-gold" : "text-gold-dark")}>
            HÔTEL · DOUÉRA
          </span>
        )}
      </span>
    </span>
  );
}
