"use client";
import dynamic from "next/dynamic";
import Link from "next/link";
import { useEffect, useRef, useState } from "react";
import { gsap } from "gsap";
import clsx from "clsx";
import { Emblem } from "./Logo";
import type { Quality } from "../three/HeroScene";

const HeroScene = dynamic(() => import("../three/HeroScene"), { ssr: false });

type Props = {
  locale: string;
  name: string;
  nameAr: string;
  title: string;
  subtitle: string;
  labels: { eyebrow: string; discover: string; book: string; scroll: string; sceneLabel: string; sceneNote: string };
};

function detectQuality(): Quality {
  const coarse = window.matchMedia("(pointer: coarse)").matches;
  const small = window.innerWidth < 768;
  const cores = navigator.hardwareConcurrency || 4;
  const mem = (navigator as Navigator & { deviceMemory?: number }).deviceMemory ?? 8;
  if (small || cores <= 4 || mem <= 4) return "low";
  if (coarse || cores <= 6) return "medium";
  return "high";
}

function hasWebGL() {
  try {
    const c = document.createElement("canvas");
    return !!(c.getContext("webgl2") || c.getContext("webgl"));
  } catch {
    return false;
  }
}

export function Hero({ locale, name, nameAr, title, subtitle, labels }: Props) {
  const section = useRef<HTMLElement>(null);
  const overlay = useRef<HTMLDivElement>(null);
  const veil = useRef<HTMLDivElement>(null);
  const progress = useRef(0);
  const [mount3d, setMount3d] = useState(false);
  const [ready, setReady] = useState(false);
  const [active, setActive] = useState(true);
  const [reduced, setReduced] = useState(false);
  const [quality, setQuality] = useState<Quality>("medium");
  const isArabic = locale === "ar";

  // Mount WebGL after first paint / idle, never blocking initial render.
  useEffect(() => {
    const rm = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    setReduced(rm);
    setQuality(detectQuality());
    if (!hasWebGL()) return;
    const start = () => setMount3d(true);
    const w = window as Window & { requestIdleCallback?: (cb: () => void, o?: { timeout: number }) => number };
    if (w.requestIdleCallback) w.requestIdleCallback(start, { timeout: 1200 });
    else setTimeout(start, 300);
  }, []);

  // Pause rendering when the hero is off-screen.
  useEffect(() => {
    const el = section.current;
    if (!el) return;
    const io = new IntersectionObserver(([e]) => setActive(e.isIntersecting), { rootMargin: "100px" });
    io.observe(el);
    return () => io.disconnect();
  }, []);

  // Scroll progress drives the camera flythrough and the overlay fade.
  useEffect(() => {
    const el = section.current;
    if (!el) return;
    let raf = 0;
    const update = () => {
      raf = 0;
      const rect = el.getBoundingClientRect();
      const total = el.offsetHeight - window.innerHeight;
      const p = total > 0 ? Math.min(1, Math.max(0, -rect.top / total)) : 0;
      progress.current = p;
      if (overlay.current) {
        overlay.current.style.opacity = String(Math.max(0, 1 - p * 2.2));
        overlay.current.style.transform = `translate3d(0, ${p * -80}px, 0)`;
      }
      if (veil.current) veil.current.style.opacity = String(Math.max(0, (p - 0.65) / 0.35));
    };
    const onScroll = () => { if (!raf) raf = requestAnimationFrame(update); };
    update();
    window.addEventListener("scroll", onScroll, { passive: true });
    window.addEventListener("resize", onScroll);
    return () => { window.removeEventListener("scroll", onScroll); window.removeEventListener("resize", onScroll); cancelAnimationFrame(raf); };
  }, []);

  // Cinematic typography entrance.
  useEffect(() => {
    const root = overlay.current;
    if (!root) return;
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) {
      gsap.set(root.querySelectorAll("[data-hero-in],[data-hero-char]"), { opacity: 1 });
      return;
    }
    const ctx = gsap.context(() => {
      const tl = gsap.timeline({ defaults: { ease: "expo.out" }, delay: 0.25 });
      tl.fromTo("[data-hero-in='eyebrow']", { opacity: 0, y: 20 }, { opacity: 1, y: 0, duration: 1.2 })
        .fromTo("[data-hero-char]", { opacity: 0, yPercent: 110, rotate: 4 }, { opacity: 1, yPercent: 0, rotate: 0, duration: 1.6, stagger: 0.05 }, "-=0.8")
        .fromTo("[data-hero-in='rule']", { scaleX: 0, opacity: 1 }, { scaleX: 1, opacity: 1, duration: 1.4 }, "-=1.1")
        .fromTo("[data-hero-in='title']", { opacity: 0, y: 30 }, { opacity: 1, y: 0, duration: 1.3 }, "-=1.0")
        .fromTo("[data-hero-in='sub']", { opacity: 0, y: 24 }, { opacity: 1, y: 0, duration: 1.2 }, "-=0.95")
        .fromTo("[data-hero-in='cta']", { opacity: 0, y: 20 }, { opacity: 1, y: 0, duration: 1.1, stagger: 0.1 }, "-=0.9")
        .fromTo("[data-hero-in='scroll']", { opacity: 0 }, { opacity: 1, duration: 1 }, "-=0.4");
    }, root);
    return () => ctx.revert();
  }, []);

  const display = isArabic ? nameAr : name.replace(/^Hôtel\s+/i, "");
  const units = isArabic ? display.split(" ") : Array.from(display);

  return (
    <section ref={section} className={clsx("relative bg-forest-950", reduced ? "h-[100svh]" : "h-[190svh]")} aria-label={name}>
      <div className="sticky top-0 h-[100svh] w-full overflow-hidden">
        {/* Instant poster (no JS / no WebGL fallback) */}
        <div className="absolute inset-0" aria-hidden>
          <div className="absolute inset-0 bg-[radial-gradient(ellipse_at_50%_58%,rgba(246,216,160,.45)_0%,rgba(197,164,109,.12)_18%,transparent_42%),linear-gradient(180deg,#06140f_0%,#0b2923_55%,#071a16_100%)]" />
          <svg className="absolute inset-x-0 bottom-0 h-[78%] w-full text-ivory/[0.08]" viewBox="0 0 1200 600" preserveAspectRatio="xMidYMax slice">
            {[0, 1, 2, 3, 4].map((i) => {
              const s = 1 - i * 0.17, cx = 600, w = 220 * s, off = 330 * s + 120;
              return (
                <g key={i} fill="none" stroke="currentColor" strokeWidth={1.5 * s}>
                  <path d={`M${cx - off - w / 2} 600V${600 - 260 * s}a${w / 2} ${w / 2} 0 1 1 ${w} 0V600`} />
                  <path d={`M${cx + off - w / 2} 600V${600 - 260 * s}a${w / 2} ${w / 2} 0 1 1 ${w} 0V600`} />
                </g>
              );
            })}
            <path d="M540 600V420a60 60 0 1 1 120 0v180" fill="rgba(246,216,160,.25)" stroke="none" />
          </svg>
        </div>

        {mount3d && (
          <div className={clsx("absolute inset-0 transition-opacity duration-[2000ms]", ready ? "opacity-100" : "opacity-0")} role="img" aria-label={labels.sceneLabel}>
            <HeroScene progress={progress} quality={quality} reducedMotion={reduced} active={active} onReady={() => setReady(true)} />
          </div>
        )}

        {/* Legibility gradients */}
        <div className="pointer-events-none absolute inset-0 bg-[linear-gradient(180deg,rgba(6,20,15,.6)_0%,transparent_26%,transparent_45%,rgba(6,20,15,.92)_100%)]" />
        <div className="pointer-events-none absolute inset-0 bg-[radial-gradient(ellipse_at_center,transparent_40%,rgba(6,20,15,.55)_100%)]" />
        <div className="pointer-events-none absolute inset-x-0 bottom-0 h-3/4 bg-gradient-to-t from-forest-950 via-forest-950/75 to-transparent md:hidden" />

        {/* Loader */}
        {mount3d && !ready && (
          <div className="absolute end-6 bottom-6 flex items-center gap-3 text-[0.65rem] uppercase tracking-[0.3em] text-gold/80" aria-hidden>
            <Emblem className="h-6 w-5 animate-pulse text-gold" />
          </div>
        )}

        <div ref={overlay} className="on-dark relative z-10 flex h-full flex-col justify-end pb-[max(7rem,14svh)] text-ivory will-change-transform">
          <div className="container-lux">
            <p data-hero-in="eyebrow" className="eyebrow mb-5 [.js_&]:opacity-0">{labels.eyebrow}</p>
            <h1 className="sr-only">{name} — {title}</h1>
            <div aria-hidden className={clsx("flex flex-wrap items-end select-none overflow-hidden pb-2", isArabic ? "gap-x-5" : "gap-0")}>
              {!isArabic && <span data-hero-char className="me-3 inline-block pb-[0.16em] font-serif text-[clamp(1.3rem,2.6vw,2.2rem)] italic text-gold [.js_&]:opacity-0 md:me-5">Hôtel</span>}
              {units.map((ch, i) => (
                <span
                  key={i}
                  data-hero-char
                  className={clsx(
                    "inline-block font-serif leading-[0.88] [.js_&]:opacity-0",
                    isArabic ? "text-[clamp(3.4rem,11vw,8.5rem)] font-bold" : "text-[clamp(3.6rem,12.5vw,11rem)] font-medium",
                  )}
                  style={isArabic ? { fontFamily: "var(--font-arabic-serif)" } : undefined}
                >
                  {ch === " " ? "\u00A0" : ch}
                </span>
              ))}
            </div>
            <div className="mt-6 grid gap-8 md:grid-cols-12 md:items-end">
              <div className="md:col-span-7">
                <div data-hero-in="rule" className="mb-6 h-px w-40 origin-[0%_50%] bg-gold [.js_&]:opacity-0 rtl:origin-[100%_50%]" />
                <p data-hero-in="title" className="max-w-2xl font-serif text-[clamp(1.45rem,2.8vw,2.4rem)] leading-tight [.js_&]:opacity-0" style={isArabic ? { fontFamily: "var(--font-arabic-serif)" } : undefined}>
                  {title}
                </p>
                <p data-hero-in="sub" className="mt-4 max-w-xl text-base text-ivory/75 [.js_&]:opacity-0 md:text-lg">{subtitle}</p>
              </div>
              <div className="flex flex-col gap-3 sm:flex-row md:col-span-5 md:justify-end">
                <a data-hero-in="cta" href="#decouvrir" className="btn btn-outline-light [.js_&]:opacity-0">{labels.discover}</a>
                <Link data-hero-in="cta" href={`/${locale}/reservation`} className="btn btn-gold [.js_&]:opacity-0">{labels.book}</Link>
              </div>
            </div>
          </div>
          <div data-hero-in="scroll" className="absolute bottom-6 left-1/2 hidden -translate-x-1/2 flex-col items-center gap-3 text-[0.62rem] uppercase tracking-[0.35em] text-ivory/60 [.js_&]:opacity-0 md:flex [:lang(ar)_&]:tracking-normal">
            {labels.scroll}
            <span className="relative h-10 w-px overflow-hidden bg-ivory/20">
              <span className="absolute inset-x-0 top-0 h-1/2 animate-[scrollcue_2.2s_ease-in-out_infinite] bg-gold" />
            </span>
          </div>
          {mount3d && <p className="absolute end-5 bottom-6 hidden max-w-[15rem] text-end text-[0.6rem] leading-relaxed text-ivory/40 lg:block">{labels.sceneNote}</p>}
        </div>

        <div ref={veil} className="pointer-events-none absolute inset-0 bg-ivory opacity-0" />
      </div>
      <style>{`@keyframes scrollcue{0%{transform:translateY(-100%)}100%{transform:translateY(220%)}}`}</style>
    </section>
  );
}
