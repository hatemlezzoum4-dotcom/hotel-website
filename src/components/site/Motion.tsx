"use client";
import { useEffect, useRef, type ReactNode } from "react";
import { gsap } from "gsap";
import { ScrollTrigger } from "gsap/ScrollTrigger";

if (typeof window !== "undefined") gsap.registerPlugin(ScrollTrigger);

export const prefersReducedMotion = () =>
  typeof window !== "undefined" && window.matchMedia("(prefers-reduced-motion: reduce)").matches;

/**
 * Animates every [data-reveal] descendant into view.
 * data-reveal="up" (default) | "fade" | "clip" | "lines"; data-delay="0.2"
 */
export function RevealScope({ children, className }: { children: ReactNode; className?: string }) {
  const ref = useRef<HTMLDivElement>(null);
  useEffect(() => {
    const root = ref.current;
    if (!root) return;
    const els = Array.from(root.querySelectorAll<HTMLElement>("[data-reveal]"));
    if (prefersReducedMotion()) {
      gsap.set(els, { opacity: 1, clearProps: "transform,clipPath" });
      return;
    }
    const ctx = gsap.context(() => {
      els.forEach((el) => {
        const kind = el.dataset.reveal || "up";
        const delay = Number(el.dataset.delay || 0);
        const st = { trigger: el, start: "top 88%", once: true };
        if (kind === "clip") {
          gsap.fromTo(el, { opacity: 1, clipPath: "inset(18% 12% 18% 12%)", scale: 1.06 },
            { clipPath: "inset(0% 0% 0% 0%)", scale: 1, duration: 1.6, ease: "expo.out", delay, scrollTrigger: st });
        } else if (kind === "fade") {
          gsap.fromTo(el, { opacity: 0 }, { opacity: 1, duration: 1.4, ease: "power2.out", delay, scrollTrigger: st });
        } else if (kind === "stagger") {
          gsap.set(el, { opacity: 1 });
          gsap.fromTo(el.children, { opacity: 0, y: 40 },
            { opacity: 1, y: 0, duration: 1.1, ease: "expo.out", stagger: 0.12, delay, scrollTrigger: st });
        } else {
          gsap.fromTo(el, { opacity: 0, y: 48 }, { opacity: 1, y: 0, duration: 1.2, ease: "expo.out", delay, scrollTrigger: st });
        }
      });
      root.querySelectorAll<HTMLElement>("[data-parallax]").forEach((el) => {
        const amount = Number(el.dataset.parallax || 12);
        gsap.fromTo(el, { yPercent: -amount / 2 }, {
          yPercent: amount / 2, ease: "none",
          scrollTrigger: { trigger: el.parentElement ?? el, start: "top bottom", end: "bottom top", scrub: true },
        });
      });
    }, root);
    return () => ctx.revert();
  }, []);
  return <div ref={ref} className={className}>{children}</div>;
}

/** Lenis smooth scrolling synced with GSAP ScrollTrigger. Disabled for reduced motion. */
export function SmoothScroll() {
  useEffect(() => {
    if (prefersReducedMotion()) return;
    let destroyed = false;
    let cleanup = () => {};
    import("lenis").then(({ default: Lenis }) => {
      if (destroyed) return;
      const lenis = new Lenis({ duration: 1.15, smoothWheel: true });
      lenis.on("scroll", ScrollTrigger.update);
      const tick = (time: number) => lenis.raf(time * 1000);
      gsap.ticker.add(tick);
      gsap.ticker.lagSmoothing(0);
      cleanup = () => { gsap.ticker.remove(tick); lenis.destroy(); };
    });
    return () => { destroyed = true; cleanup(); };
  }, []);
  return null;
}
