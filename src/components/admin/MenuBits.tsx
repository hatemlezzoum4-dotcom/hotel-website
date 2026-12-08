"use client";
import Image from "next/image";
import { useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import { AdminForm, ImageUploader, LTextField, Toggle, type AdminT } from "./ui";
import { deleteMedia, reorder, saveMenuItem } from "@/app/actions/admin";
import type { MenuItem } from "@/lib/types";

type Ordered = "menu_categories" | "restaurant_menu" | "gallery_images" | "gallery_categories" | "rooms";

export function OrderButtons({ table, ids, index, t }: { table: Ordered; ids: string[]; index: number; t: AdminT & { moveUp: string; moveDown: string } }) {
  const router = useRouter();
  const [pending, start] = useTransition();
  const move = (d: number) => {
    const next = [...ids]; const j = index + d;
    if (j < 0 || j >= next.length) return;
    [next[index], next[j]] = [next[j], next[index]];
    start(async () => { await reorder(table, next); router.refresh(); });
  };
  return (
    <span className="inline-flex gap-1">
      <button type="button" disabled={pending || index === 0} onClick={() => move(-1)} className="admin-btn admin-btn-ghost px-2 py-1" aria-label={t.moveUp}>↑</button>
      <button type="button" disabled={pending || index === ids.length - 1} onClick={() => move(1)} className="admin-btn admin-btn-ghost px-2 py-1" aria-label={t.moveDown}>↓</button>
    </span>
  );
}

type TR = { itemName: string; itemDescription: string; itemPrice: string; available: string; category: string };
export function MenuItemRow({ item, ids, index, categories, t, tr }: {
  item: MenuItem; ids: string[]; index: number; categories: { id: string; name: string }[]; t: AdminT & { moveUp: string; moveDown: string; edit: string }; tr: TR;
}) {
  const [open, setOpen] = useState(false);
  const [img, setImg] = useState<{ url: string; path: string } | null>(null);
  const router = useRouter();
  const [pending, start] = useTransition();
  return (
    <li className="rounded-md bg-slate-50 p-3">
      <div className="flex items-center gap-3 text-sm">
        {item.image_url && <span className="relative h-10 w-10 overflow-hidden rounded"><Image src={item.image_url} alt="" fill sizes="40px" className="object-cover" /></span>}
        <span className="flex-1 font-medium">{item.name.fr} {!item.is_available && <span className="text-xs text-slate-400">({tr.available}: ✕)</span>}</span>
        <span className="text-slate-600">{item.price !== null ? `${item.price} DA` : "—"}</span>
        <OrderButtons table="restaurant_menu" ids={ids} index={index} t={t} />
        <button type="button" className="admin-btn admin-btn-ghost px-2 py-1" onClick={() => setOpen(!open)}>{t.edit}</button>
        <button type="button" disabled={pending} className="admin-btn admin-btn-danger px-2 py-1" onClick={() => confirm(t.confirmDelete) && start(async () => { await deleteMedia("restaurant_menu", item.id); router.refresh(); })}>{t.delete}</button>
      </div>
      {open && (
        <AdminForm t={t} action={saveMenuItem.bind(null, item.id)} className="mt-3">
          <div><label className="admin-label">{tr.category}</label>
            <select name="category_id" defaultValue={item.category_id} className="admin-input">{categories.map((c) => <option key={c.id} value={c.id}>{c.name}</option>)}</select></div>
          <LTextField name="name" label={tr.itemName} value={item.name} required />
          <LTextField name="description" label={tr.itemDescription} value={item.description} />
          <div><label className="admin-label">{tr.itemPrice}</label><input name="price" inputMode="decimal" defaultValue={item.price ?? ""} className="admin-input md:w-1/3" /></div>
          <Toggle name="is_available" label={tr.available} defaultChecked={item.is_available} />
          <ImageUploader folder="menu" multiple={false} t={t} onUploaded={async (f) => { setImg({ url: f.url, path: f.path }); }} />
          {img && <><input type="hidden" name="image_url" value={img.url} /><input type="hidden" name="storage_path" value={img.path} /><p className="text-xs text-emerald-700">✓ {img.path}</p></>}
        </AdminForm>
      )}
    </li>
  );
}
