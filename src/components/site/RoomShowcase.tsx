"use client";
import dynamic from "next/dynamic";
import Image from "next/image";
import { useEffect, useRef, useState } from "react";
import clsx from "clsx";
import { gsap } from "gsap";
import { ArtPlaceholder } from "./ArtPlaceholder";
import type { RoomImage } from "@/lib/types";
import type { Locale } from "@/lib/i18n/config";
import { lt } from "@/lib/i18n/config";

const PanoramaViewer = dynamic(() => import("../three/RoomViewers").then((m) => m.PanoramaViewer), { ssr: false });
const ModelViewer = dynamic(() => import("../three/RoomViewers").then((m) => m.ModelViewer), { ssr: false });

type Labels = { photos: string; view360: string; view3d: string; viewerHint: string; hotspotsHint: string; photoComing: string; previous: string; next: string };

export function RoomShowcase({ images, panoramaUrl, modelUrl, roomName, locale, labels }: {
  images: RoomImage[]; panoramaUrl: string | null; modelUrl: string | null; roomName: string; locale: Locale; labels: Labels;
}) {
  const photos = images.filter((i) => i.kind === "photo");
  const pano = panoramaUrl || images.find((i) => i.kind === "panorama")?.url || null;
  const tabs = [
    { id: "photos" as const, label: labels.photos, show: true },
    { id: "360" as const, label: labels.view360, show: !!pano },
    { id: "3d" as const, label: labels.view3d, show: !!modelUrl },
  ].filter((t) => t.show);
  const [tab, setTab] = useState<"photos" | "360" | "3d">("photos");
  const [index, setIndex] = useState(0);
  const [openHotspot, setOpenHotspot] = useState<number | null>(null);
  const stage = useRef<HTMLDivElement>(null);
  const touchX = useRef<number | null>(null);
  const reduced = typeof window !== "undefined" && window.matchMedia("(prefers-reduced-motion: reduce)").matches;

  useEffect(() => {
    if (!stage.current || reduced) return;
    gsap.fromTo(stage.current.querySelector("[data-current]"), { opacity: 0, scale: 1.06 }, { opacity: 1, scale: 1, duration: 1.2, ease: "expo.out" });
  }, [index, tab, reduced]);

  const go = (d: number) => { setOpenHotspot(null); setIndex((i) => (i + d + photos.length) % photos.length); };
  const current = photos[index];

  return (
    <div>
      {tabs.length > 1 && (
        <div className="mb-4 flex gap-2" role="tablist">
          {tabs.map((t) => (
            <button key={t.id} role="tab" aria-selected={tab === t.id} onClick={() => setTab(t.id)}
              className={clsx("border px-4 py-2 text-xs font-semibold uppercase tracking-[0.18em] transition-colors [:lang(ar)_&]:tracking-normal",
                tab === t.id ? "border-forest bg-forest text-ivory" : "border-forest/20 text-forest hover:border-gold-dark")}>
              {t.label}
            </button>
          ))}
        </div>
      )}

      <div ref={stage} className="relative aspect-[4/3] overflow-hidden bg-forest-900 md:aspect-[16/10]"
        onTouchStart={(e) => (touchX.current = e.touches[0].clientX)}
        onTouchEnd={(e) => {
          if (touchX.current === null || photos.length < 2 || tab !== "photos") return;
          const dx = e.changedTouches[0].clientX - touchX.current;
          if (Math.abs(dx) > 50) go((dx < 0 ? 1 : -1) * (locale === "ar" ? -1 : 1));
          touchX.current = null;
        }}>
        {tab === "photos" && (
          current ? (
            <div data-current key={current.id} className="absolute inset-0">
              <Image src={current.url} alt={lt(current.alt, locale) || roomName} fill sizes="(min-width: 1024px) 66vw, 100vw" className="object-cover" priority={index === 0} />
              {current.hotspots.map((h, i) => (
                <div key={i} className="absolute" style={{ left: `${h.x}%`, top: `${h.y}%` }}>
                  <button type="button" onClick={() => setOpenHotspot(openHotspot === i ? null : i)} aria-expanded={openHotspot === i}
                    className="relative -translate-x-1/2 -translate-y-1/2 rounded-full" aria-label={lt(h.label, locale)}>
                    <span className="absolute inset-0 animate-ping rounded-full bg-gold/60" />
                    <span className="relative block h-5 w-5 rounded-full border-2 border-ivory bg-gold shadow-lg" />
                  </button>
                  {openHotspot === i && (
                    <span className="absolute start-4 top-3 z-10 whitespace-nowrap bg-forest-900/95 px-3 py-2 text-sm text-ivory shadow-xl">{lt(h.label, locale)}</span>
                  )}
                </div>
              ))}
            </div>
          ) : (
            <ArtPlaceholder label={labels.photoComing} variant="door" className="absolute inset-0" />
          )
        )}
        {tab === "360" && pano && <div className="absolute inset-0 cursor-grab active:cursor-grabbing"><PanoramaViewer url={pano} reducedMotion={reduced} /></div>}
        {tab === "3d" && modelUrl && <div className="absolute inset-0 cursor-grab active:cursor-grabbing"><ModelViewer url={modelUrl} reducedMotion={reduced} /></div>}

        {tab !== "photos" && (
          <p className="pointer-events-none absolute bottom-4 left-1/2 -translate-x-1/2 bg-forest-900/80 px-4 py-2 text-xs uppercase tracking-[0.2em] text-ivory [:lang(ar)_&]:tracking-normal">{labels.viewerHint}</p>
        )}
        {tab === "photos" && photos.length > 1 && (
          <>
            <button onClick={() => go(-1)} aria-label={labels.previous} className="absolute start-4 top-1/2 flex h-12 w-12 -translate-y-1/2 items-center justify-center bg-forest-900/70 text-ivory backdrop-blur transition-colors hover:bg-gold hover:text-forest-900">
              <span aria-hidden className="rtl:rotate-180">←</span>
            </button>
            <button onClick={() => go(1)} aria-label={labels.next} className="absolute end-4 top-1/2 flex h-12 w-12 -translate-y-1/2 items-center justify-center bg-forest-900/70 text-ivory backdrop-blur transition-colors hover:bg-gold hover:text-forest-900">
              <span aria-hidden className="rtl:rotate-180">→</span>
            </button>
          </>
        )}
      </div>

      {tab === "photos" && current?.hotspots.length ? <p className="mt-3 text-sm text-mist">{labels.hotspotsHint}</p> : null}
      {tab === "photos" && photos.length > 1 && (
        <div className="mt-4 flex gap-3 overflow-x-auto pb-2">
          {photos.map((p, i) => (
            <button key={p.id} onClick={() => { setOpenHotspot(null); setIndex(i); }} aria-label={`${i + 1}`} aria-current={i === index}
              className={clsx("relative h-16 w-24 shrink-0 overflow-hidden transition-opacity", i === index ? "ring-2 ring-gold" : "opacity-60 hover:opacity-100")}>
              <Image src={p.url} alt="" fill sizes="96px" className="object-cover" />
            </button>
          ))}
        </div>
      )}
    </div>
  );
}
