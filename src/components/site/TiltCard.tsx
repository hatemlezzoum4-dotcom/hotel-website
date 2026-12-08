"use client";
import { useRef, type ReactNode } from "react";
import clsx from "clsx";

/** Lightweight CSS 3D tilt with a moving gold sheen. Disabled on touch & reduced motion. */
export function TiltCard({ children, className, max = 7 }: { children: ReactNode; className?: string; max?: number }) {
  const ref = useRef<HTMLDivElement>(null);
  const enabled = () =>
    typeof window !== "undefined" &&
    window.matchMedia("(hover: hover) and (pointer: fine)").matches &&
    !window.matchMedia("(prefers-reduced-motion: reduce)").matches;

  const onMove = (e: React.PointerEvent) => {
    const el = ref.current;
    if (!el || !enabled()) return;
    const r = el.getBoundingClientRect();
    const x = (e.clientX - r.left) / r.width - 0.5;
    const y = (e.clientY - r.top) / r.height - 0.5;
    el.style.transform = `perspective(1100px) rotateY(${x * max}deg) rotateX(${-y * max}deg) translateZ(0)`;
    el.style.setProperty("--sx", `${(x + 0.5) * 100}%`);
    el.style.setProperty("--sy", `${(y + 0.5) * 100}%`);
  };
  const reset = () => {
    if (ref.current) ref.current.style.transform = "perspective(1100px) rotateY(0) rotateX(0)";
  };
  return (
    <div
      ref={ref}
      onPointerMove={onMove}
      onPointerLeave={reset}
      className={clsx("group relative transition-transform duration-700 [transform-style:preserve-3d] [transition-timing-function:var(--ease-luxe)]", className)}
    >
      {children}
      <div className="pointer-events-none absolute inset-0 opacity-0 transition-opacity duration-500 group-hover:opacity-100"
        style={{ background: "radial-gradient(circle at var(--sx,50%) var(--sy,50%), rgba(226,204,159,.22), transparent 45%)" }} />
    </div>
  );
}
