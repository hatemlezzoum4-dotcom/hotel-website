"use client";
import { useState } from "react";
import type { LText } from "@/lib/i18n/config";

/** Repeating trilingual list (amenities.fr[], amenities.ar[], amenities.en[]). */
export function AmenitiesEditor({ initial, label, addLabel, removeLabel, name = "amenities" }: { initial: LText[]; label: string; addLabel: string; removeLabel: string; name?: string }) {
  const [rows, setRows] = useState(initial.map((v, i) => ({ k: i, v })));
  return (
    <fieldset>
      <legend className="admin-label">{label}</legend>
      <div className="space-y-2">
        {rows.map((row) => (
          <div key={row.k} className="flex gap-2">
            {(["fr", "ar", "en"] as const).map((l) => (
              <input key={l} name={`${name}.${l}`} defaultValue={row.v[l] ?? ""} placeholder={l.toUpperCase()} dir={l === "ar" ? "rtl" : "ltr"} className="admin-input" />
            ))}
            <button type="button" className="admin-btn admin-btn-ghost px-2" aria-label={removeLabel} onClick={() => setRows(rows.filter((r) => r.k !== row.k))}>✕</button>
          </div>
        ))}
      </div>
      <button type="button" className="admin-btn admin-btn-ghost mt-2" onClick={() => setRows([...rows, { k: Date.now(), v: {} }])}>+ {addLabel}</button>
    </fieldset>
  );
}
