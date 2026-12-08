"use client";
import { useState } from "react";
import type { Feature } from "@/lib/types";

const ICONS = ["restaurant", "breakfast", "wifi", "parking", "default"];
export function FeaturesEditor({ initial, labels }: { initial: Feature[]; labels: { verified: string; add: string; remove: string } }) {
  const [rows, setRows] = useState(initial);
  return (
    <div className="space-y-3">
      {rows.map((f) => (
        <div key={f.id} className="space-y-2 rounded-md border border-slate-200 p-3">
          <input type="hidden" name="feature.id" value={f.id} />
          <div className="flex flex-wrap items-center gap-2">
            <select name="feature.icon" defaultValue={f.icon} className="admin-input w-40">{ICONS.map((i) => <option key={i}>{i}</option>)}</select>
            {(["fr", "ar", "en"] as const).map((l) => (
              <input key={l} name={`feature.label.${l}`} defaultValue={f.label[l] ?? ""} placeholder={l.toUpperCase()} dir={l === "ar" ? "rtl" : "ltr"} className="admin-input min-w-0 flex-1" />
            ))}
          </div>
          <div className="flex items-center justify-between">
            <label className="flex items-center gap-2 text-sm"><input type="checkbox" name="feature.verified" value={f.id} defaultChecked={f.verified} className="accent-[#123D32]" /> {labels.verified}</label>
            <button type="button" className="text-sm text-red-700" onClick={() => setRows(rows.filter((r) => r.id !== f.id))}>{labels.remove}</button>
          </div>
        </div>
      ))}
      <button type="button" className="admin-btn admin-btn-ghost" onClick={() => setRows([...rows, { id: `f-${Date.now()}`, icon: "default", label: {}, verified: false }])}>+ {labels.add}</button>
    </div>
  );
}
