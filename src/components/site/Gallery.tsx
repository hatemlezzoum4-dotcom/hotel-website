"use client";
import Image from "next/image";
import { useCallback, useEffect, useRef, useState } from "react";
import clsx from "clsx";
import { gsap } from "gsap";
import type { GalleryCategory, GalleryImage } from "@/lib/types";
import type { Locale } from "@/lib/i18n/config";
import { fmt, lt } from "@/lib/i18n/config";

type Labels = { all: string; open: string; close: string; previous: string; next: string; counter: string };

export function Gallery({ images, categories, locale, labels, filters = true }: {
  images: GalleryImage[]; categories: GalleryCategory[]; locale: Locale; labels: Labels; filters?: boolean;
}) {
  const [cat, setCat] = useState<string>("all");
  const [open, setOpen] = useState<number | null>(null);
  const grid = useRef<HTMLDivElement>(null);
  const touchX = useRef<number | null>(null);
  const usedCats = categories.filter((c) => images.some((i) => i.category_id === c.id));
  const visible = cat === "all" ? images : images.filter((i) => i.category_id === cat);

  useEffect(() => {
    if (!grid.current || window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    gsap.fromTo(grid.current.children, { opacity: 0, y: 30 }, { opacity: 1, y: 0, duration: 0.9, stagger: 0.05, ease: "expo.out" });
  }, [cat]);

  const step = useCallback((d: number) => setOpen((o) => (o === null ? o : (o + d + visible.length) % visible.length)), [visible.length]);
  useEffect(() => {
    if (open === null) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") setOpen(null);
      const rtl = locale === "ar";
      if (e.key === "ArrowRight") step(rtl ? -1 : 1);
      if (e.key === "ArrowLeft") step(rtl ? 1 : -1);
    };
    document.documentElement.style.overflow = "hidden";
    window.addEventListener("keydown", onKey);
    return () => { document.documentElement.style.overflow = ""; window.removeEventListener("keydown", onKey); };
  }, [open, step, locale]);

  const img = open !== null ? visible[open] : null;
  return (
    <div>
      {filters && usedCats.length > 1 && (
        <div className="mb-10 flex flex-wrap gap-2" role="group">
          {[{ id: "all", name: { fr: labels.all, ar: labels.all, en: labels.all } }, ...usedCats].map((c) => (
            <button key={c.id} onClick={() => setCat(c.id)} aria-pressed={cat === c.id}
              className={clsx("border px-4 py-2 text-xs font-semibold uppercase tracking-[0.18em] transition-colors [:lang(ar)_&]:tracking-normal [:lang(ar)_&]:text-sm",
                cat === c.id ? "border-forest bg-forest text-ivory" : "border-forest/20 text-forest hover:border-gold-dark")}>
              {lt(c.name, locale)}
            </button>
          ))}
        </div>
      )}
      <div ref={grid} className="columns-1 gap-4 sm:columns-2 lg:columns-3 [&>*]:mb-4">
        {visible.map((g, i) => (
          <button key={g.id} onClick={() => setOpen(i)} className="group relative block w-full break-inside-avoid overflow-hidden bg-forest-900" aria-label={`${labels.open}: ${lt(g.alt, locale)}`}>
            <Image src={g.url} alt={lt(g.alt, locale)} width={g.width ?? 1200} height={g.height ?? 800} sizes="(min-width: 1024px) 33vw, (min-width: 640px) 50vw, 100vw"
              className="h-auto w-full transition-transform duration-[1.6s] [transition-timing-function:var(--ease-luxe)] group-hover:scale-105" />
            {lt(g.caption, locale) && (
              <span className="absolute inset-x-0 bottom-0 translate-y-full bg-gradient-to-t from-forest-950/90 to-transparent p-4 text-start text-sm text-ivory transition-transform duration-500 group-hover:translate-y-0 group-focus-visible:translate-y-0">
                {lt(g.caption, locale)}
              </span>
            )}
          </button>
        ))}
      </div>

      {img && (
        <div className="fixed inset-0 z-[90] flex flex-col bg-forest-950/97 backdrop-blur" role="dialog" aria-modal="true" aria-label={lt(img.alt, locale)}
          onTouchStart={(e) => (touchX.current = e.touches[0].clientX)}
          onTouchEnd={(e) => {
            if (touchX.current === null) return;
            const dx = e.changedTouches[0].clientX - touchX.current;
            if (Math.abs(dx) > 50) step((dx < 0 ? 1 : -1) * (locale === "ar" ? -1 : 1));
            touchX.current = null;
          }}>
          <div className="flex items-center justify-between p-4 text-ivory/70 md:p-6">
            <span className="text-sm" dir="ltr">{fmt(labels.counter, { i: (open ?? 0) + 1, n: visible.length })}</span>
            <button onClick={() => setOpen(null)} className="h-11 px-4 text-sm uppercase tracking-[0.2em] text-ivory hover:text-gold" autoFocus>{labels.close} ✕</button>
          </div>
          <div className="relative flex-1">
            <Image key={img.id} src={img.url} alt={lt(img.alt, locale)} fill sizes="100vw" className="object-contain p-2 md:p-10" />
          </div>
          {lt(img.caption, locale) && <p className="p-4 text-center text-ivory/80">{lt(img.caption, locale)}</p>}
          {visible.length > 1 && (
            <>
              <button onClick={() => step(-1)} aria-label={labels.previous} className="absolute start-2 top-1/2 h-14 w-14 -translate-y-1/2 text-3xl text-ivory hover:text-gold md:start-6"><span className="inline-block rtl:rotate-180">‹</span></button>
              <button onClick={() => step(1)} aria-label={labels.next} className="absolute end-2 top-1/2 h-14 w-14 -translate-y-1/2 text-3xl text-ivory hover:text-gold md:end-6"><span className="inline-block rtl:rotate-180">›</span></button>
            </>
          )}
        </div>
      )}
    </div>
  );
}
