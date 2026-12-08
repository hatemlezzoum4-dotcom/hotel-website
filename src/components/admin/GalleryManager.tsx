"use client";
import Image from "next/image";
import { useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import { AdminForm, ImageUploader, LTextField, Toggle, type AdminT } from "./ui";
import { OrderButtons } from "./MenuBits";
import { addGalleryImage, deleteMedia, updateGalleryImage } from "@/app/actions/admin";
import type { GalleryImage } from "@/lib/types";

type L = { alt: string; caption: string; published: string; uncategorized: string; categories: string };

export function GalleryManager({ images, categories, t, labels }: { images: GalleryImage[]; categories: { id: string; name: string }[]; t: AdminT & { moveUp: string; moveDown: string; edit: string }; labels: L }) {
  const [cat, setCat] = useState<string>(categories[0]?.id ?? "");
  const [open, setOpen] = useState<string | null>(null);
  const router = useRouter();
  const [pending, start] = useTransition();
  const ids = images.map((i) => i.id);
  return (
    <div>
      <div className="flex flex-wrap items-end gap-3">
        <div><label className="admin-label">{labels.categories}</label>
          <select value={cat} onChange={(e) => setCat(e.target.value)} className="admin-input">
            <option value="">{labels.uncategorized}</option>
            {categories.map((c) => <option key={c.id} value={c.id}>{c.name}</option>)}
          </select></div>
        <ImageUploader folder="gallery" t={t} onUploaded={(f) => addGalleryImage(f.url, f.path, cat || null, f.width, f.height)} />
      </div>
      <ul className={`mt-6 grid gap-4 sm:grid-cols-2 xl:grid-cols-4 ${pending ? "opacity-60" : ""}`}>
        {images.map((img, i) => (
          <li key={img.id} className="overflow-hidden rounded-lg border border-slate-200">
            <div className="relative aspect-[4/3] bg-slate-100">
              <Image src={img.url} alt="" fill sizes="300px" className="object-cover" />
              {!img.is_published && <span className="absolute start-2 top-2 rounded bg-slate-900/80 px-2 py-0.5 text-xs text-white">{labels.published}: ✕</span>}
            </div>
            <div className="flex flex-wrap items-center gap-1 p-2 text-xs">
              <span className="flex-1 truncate text-slate-500">{categories.find((c) => c.id === img.category_id)?.name ?? labels.uncategorized}</span>
              <OrderButtons table="gallery_images" ids={ids} index={i} t={t} />
              <button type="button" className="admin-btn admin-btn-ghost px-2 py-1" onClick={() => setOpen(open === img.id ? null : img.id)}>{t.edit}</button>
              <button type="button" className="admin-btn admin-btn-danger px-2 py-1" onClick={() => confirm(t.confirmDelete) && start(async () => { await deleteMedia("gallery_images", img.id); router.refresh(); })}>✕</button>
            </div>
            {open === img.id && (
              <div className="border-t border-slate-100 p-3">
                <AdminForm t={t} action={updateGalleryImage.bind(null, img.id)}>
                  <select name="category_id" defaultValue={img.category_id ?? ""} className="admin-input">
                    <option value="">{labels.uncategorized}</option>
                    {categories.map((c) => <option key={c.id} value={c.id}>{c.name}</option>)}
                  </select>
                  <LTextField name="alt" label={labels.alt} value={img.alt} multiline rows={1} />
                  <LTextField name="caption" label={labels.caption} value={img.caption} multiline rows={1} />
                  <Toggle name="is_published" label={labels.published} defaultChecked={img.is_published} />
                </AdminForm>
              </div>
            )}
          </li>
        ))}
      </ul>
    </div>
  );
}
