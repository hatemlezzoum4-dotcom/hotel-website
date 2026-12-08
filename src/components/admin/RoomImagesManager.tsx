"use client";
import Image from "next/image";
import { useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import { ImageUploader, type AdminT } from "./ui";
import { addRoomImage, deleteMedia, reorder, updateRoomImage } from "@/app/actions/admin";
import type { Hotspot, RoomImage } from "@/lib/types";
import { lt, type Locale } from "@/lib/i18n/config";

type L = { photoKind: string; kindPhoto: string; kindPanorama: string; hotspots: string; hotspotsHelp: string; hotspotLabel: string };

export function RoomImagesManager({ roomId, images, locale, t, labels }: { roomId: string; images: RoomImage[]; locale: Locale; t: AdminT & { moveUp: string; moveDown: string }; labels: L }) {
  const router = useRouter();
  const [pending, start] = useTransition();
  const [editing, setEditing] = useState<string | null>(null);
  const run = (fn: () => Promise<unknown>) => start(async () => { await fn(); router.refresh(); });
  const move = (i: number, d: number) => {
    const ids = images.map((x) => x.id);
    const j = i + d;
    if (j < 0 || j >= ids.length) return;
    [ids[i], ids[j]] = [ids[j], ids[i]];
    run(() => reorder("room_images", ids));
  };
  return (
    <div className={pending ? "pointer-events-none opacity-60" : ""}>
      <ImageUploader folder={`rooms/${roomId}`} t={t} onUploaded={(f) => addRoomImage(roomId, f.url, f.path, "photo")} />
      <ul className="mt-4 space-y-4">
        {images.map((img, i) => (
          <li key={img.id} className="rounded-lg border border-slate-200 p-3">
            <div className="flex gap-3">
              <div className="relative h-20 w-28 shrink-0 overflow-hidden rounded bg-slate-100"><Image src={img.url} alt="" fill sizes="112px" className="object-cover" /></div>
              <div className="min-w-0 flex-1 space-y-2 text-sm">
                <select value={img.kind} onChange={(e) => run(() => updateRoomImage(img.id, { kind: e.target.value as "photo" | "panorama" }))} className="admin-input py-1" aria-label={labels.photoKind}>
                  <option value="photo">{labels.kindPhoto}</option><option value="panorama">{labels.kindPanorama}</option>
                </select>
                <div className="flex flex-wrap gap-1">
                  <button type="button" className="admin-btn admin-btn-ghost px-2 py-1" onClick={() => move(i, -1)} aria-label={t.moveUp}>↑</button>
                  <button type="button" className="admin-btn admin-btn-ghost px-2 py-1" onClick={() => move(i, 1)} aria-label={t.moveDown}>↓</button>
                  {img.kind === "photo" && <button type="button" className="admin-btn admin-btn-ghost px-2 py-1" onClick={() => setEditing(editing === img.id ? null : img.id)}>{labels.hotspots} ({img.hotspots.length})</button>}
                  <button type="button" className="admin-btn admin-btn-danger px-2 py-1" onClick={() => confirm(t.confirmDelete) && run(() => deleteMedia("room_images", img.id))}>{t.delete}</button>
                </div>
              </div>
            </div>
            <AltEditor img={img} onSave={(alt) => run(() => updateRoomImage(img.id, { alt }))} />
            {editing === img.id && <HotspotEditor img={img} locale={locale} labels={labels} save={t.save} onSave={(h) => run(() => updateRoomImage(img.id, { hotspots: h }))} />}
          </li>
        ))}
      </ul>
    </div>
  );
}

function AltEditor({ img, onSave }: { img: RoomImage; onSave: (a: RoomImage["alt"]) => void }) {
  return (
    <div className="mt-2 grid grid-cols-3 gap-1">
      {(["fr", "ar", "en"] as const).map((l) => (
        <input key={l} defaultValue={img.alt?.[l] ?? ""} placeholder={`alt ${l}`} dir={l === "ar" ? "rtl" : "ltr"} className="admin-input py-1 text-xs"
          onBlur={(e) => { if ((img.alt?.[l] ?? "") !== e.target.value) onSave({ ...img.alt, [l]: e.target.value }); }} />
      ))}
    </div>
  );
}

function HotspotEditor({ img, locale, labels, save, onSave }: { img: RoomImage; locale: Locale; labels: L; save: string; onSave: (h: Hotspot[]) => void }) {
  const [spots, setSpots] = useState<Hotspot[]>(img.hotspots);
  return (
    <div className="mt-3 border-t border-slate-100 pt-3">
      <p className="mb-2 text-xs text-slate-500">{labels.hotspotsHelp}</p>
      <div className="relative aspect-[16/10] cursor-crosshair overflow-hidden rounded" onClick={(e) => {
        const r = e.currentTarget.getBoundingClientRect();
        setSpots([...spots, { x: Math.round(((e.clientX - r.left) / r.width) * 1000) / 10, y: Math.round(((e.clientY - r.top) / r.height) * 1000) / 10, label: {} }]);
      }}>
        <Image src={img.url} alt="" fill sizes="400px" className="object-cover" />
        {spots.map((s, i) => (
          <span key={i} className="absolute flex h-5 w-5 -translate-x-1/2 -translate-y-1/2 items-center justify-center rounded-full border-2 border-white bg-gold text-[10px] font-bold text-forest-900" style={{ left: `${s.x}%`, top: `${s.y}%` }}>{i + 1}</span>
        ))}
      </div>
      <ul className="mt-2 space-y-1">
        {spots.map((s, i) => (
          <li key={i} className="flex items-center gap-1">
            <span className="w-5 text-xs font-bold">{i + 1}</span>
            {(["fr", "ar", "en"] as const).map((l) => (
              <input key={l} value={s.label[l] ?? ""} placeholder={`${labels.hotspotLabel} ${l}`} dir={l === "ar" ? "rtl" : "ltr"} className="admin-input py-1 text-xs"
                onChange={(e) => setSpots(spots.map((x, j) => (j === i ? { ...x, label: { ...x.label, [l]: e.target.value } } : x)))} />
            ))}
            <button type="button" className="px-1 text-red-600" onClick={() => setSpots(spots.filter((_, j) => j !== i))} aria-label="✕">✕</button>
          </li>
        ))}
      </ul>
      <button type="button" className="admin-btn admin-btn-primary mt-2 py-1" onClick={() => onSave(spots.filter((s) => lt(s.label, locale) || s.label.fr))}>{save}</button>
    </div>
  );
}
