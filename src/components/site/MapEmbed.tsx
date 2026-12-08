"use client";
import { useState } from "react";
import { mapsDirectionsHref, mapsSearchHref } from "@/lib/site";

/** Google Maps iframe loaded only on demand (privacy + performance). */
export function MapEmbed({ query, labels }: { query: string; labels: { load: string; notice: string; open: string; directions: string } }) {
  const [show, setShow] = useState(false);
  const src = `https://maps.google.com/maps?q=${encodeURIComponent(query)}&z=16&output=embed`;
  return (
    <div>
      <div className="relative aspect-[4/3] overflow-hidden bg-forest-900 md:aspect-[16/10]">
        {show ? (
          <iframe title={query} src={src} className="absolute inset-0 h-full w-full border-0 grayscale-[30%]" loading="lazy" referrerPolicy="no-referrer-when-downgrade" allowFullScreen />
        ) : (
          <div className="on-dark absolute inset-0 flex flex-col items-center justify-center gap-5 p-8 text-center text-ivory grain">
            <svg viewBox="0 0 200 140" className="absolute inset-0 h-full w-full text-gold/15" preserveAspectRatio="xMidYMid slice" aria-hidden>
              <path d="M0 90 C60 70 80 110 140 80 S 190 60 200 70 M30 0 L60 140 M0 30 C70 40 120 20 200 40 M120 0 L140 140" fill="none" stroke="currentColor" />
            </svg>
            <span className="relative flex h-14 w-14 items-center justify-center rounded-full bg-gold text-forest-900" aria-hidden>
              <svg viewBox="0 0 24 24" className="h-6 w-6" fill="currentColor"><path d="M12 2a7 7 0 0 0-7 7c0 5.2 7 13 7 13s7-7.8 7-13a7 7 0 0 0-7-7Zm0 9.5A2.5 2.5 0 1 1 12 6a2.5 2.5 0 0 1 0 5.5Z" /></svg>
            </span>
            <button type="button" onClick={() => setShow(true)} className="btn btn-outline-light relative">{labels.load}</button>
            <p className="relative max-w-sm text-xs text-ivory/60">{labels.notice}</p>
          </div>
        )}
      </div>
      <div className="mt-4 flex flex-wrap gap-6">
        <a className="link-lux" href={mapsDirectionsHref(query)} target="_blank" rel="noopener noreferrer">{labels.directions} ↗</a>
        <a className="link-lux" href={mapsSearchHref(query)} target="_blank" rel="noopener noreferrer">{labels.open} ↗</a>
      </div>
    </div>
  );
}
