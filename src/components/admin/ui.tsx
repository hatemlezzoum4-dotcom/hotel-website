"use client";
import { useActionState, useEffect, useRef, useState, useTransition, type ReactNode } from "react";
import { useFormStatus } from "react-dom";
import { useRouter } from "next/navigation";
import clsx from "clsx";
import type { ActionResult } from "@/app/actions/admin";
import type { LText } from "@/lib/i18n/config";
import { getSupabaseBrowser } from "@/lib/supabase/client";
import { MEDIA_BUCKET } from "@/lib/supabase/env";

export type AdminT = {
  save: string; saving: string; saved: string; error: string; forbidden: string; delete: string; confirmDelete: string;
  upload: string; uploading: string; uploadError: string; userNotFound?: string;
};

export function errorMessage(code: string | undefined, t: AdminT) {
  if (!code) return t.error;
  if (code === "forbidden") return t.forbidden;
  if (code === "userNotFound" && t.userNotFound) return t.userNotFound;
  return `${t.error} (${code})`;
}

function Submit({ t, className }: { t: AdminT; className?: string }) {
  const { pending } = useFormStatus();
  return <button type="submit" disabled={pending} className={clsx("admin-btn admin-btn-primary", className)}>{pending ? t.saving : t.save}</button>;
}

/** Form bound to a server action returning ActionResult, with inline success/error feedback. */
export function AdminForm({ action, t, children, className, submitLabel, resetOnSuccess }: {
  action: (p: ActionResult, f: FormData) => Promise<ActionResult>; t: AdminT; children: ReactNode; className?: string; submitLabel?: string; resetOnSuccess?: boolean;
}) {
  const [state, formAction] = useActionState(action, { ok: false } as ActionResult);
  const [dismissed, setDismissed] = useState<ActionResult | null>(null);
  const shown = dismissed !== state;
  const ref = useRef<HTMLFormElement>(null);
  const router = useRouter();
  useEffect(() => {
    if (state.ok) { router.refresh(); if (resetOnSuccess) ref.current?.reset(); }
    const id = setTimeout(() => setDismissed(state), 4000);
    return () => clearTimeout(id);
  }, [state, router, resetOnSuccess]);
  return (
    <form ref={ref} action={formAction} className={clsx("space-y-5", className)}>
      {children}
      <div className="flex flex-wrap items-center gap-3 pt-1">
        <Submit t={submitLabel ? { ...t, save: submitLabel } : t} />
        {shown && state.ok && <span className="text-sm text-emerald-700" role="status">✓ {t.saved}</span>}
        {shown && state.error && <span className="text-sm text-red-700" role="alert">{errorMessage(state.error, t)}</span>}
      </div>
    </form>
  );
}

/** Runs a server action from a button, optionally after confirmation. */
export function ActionButton({ run, children, className, confirmText, t }: {
  run: () => Promise<ActionResult | void>; children: ReactNode; className?: string; confirmText?: string; t: AdminT;
}) {
  const [pending, start] = useTransition();
  const [err, setErr] = useState<string | null>(null);
  const router = useRouter();
  return (
    <span className="inline-flex flex-col">
      <button type="button" disabled={pending} className={clsx("admin-btn", className)} onClick={() => {
        if (confirmText && !window.confirm(confirmText)) return;
        start(async () => {
          const r = await run();
          if (r && !r.ok) setErr(errorMessage(r.error, t)); else { setErr(null); router.refresh(); }
        });
      }}>{pending ? "…" : children}</button>
      {err && <span className="mt-1 text-xs text-red-700" role="alert">{err}</span>}
    </span>
  );
}

const LANGS = [["fr", "FR"], ["ar", "ع"], ["en", "EN"]] as const;
/** Trilingual input: renders name.fr / name.ar / name.en. */
export function LTextField({ name, label, value, multiline, rows = 3, required }: { name: string; label: string; value?: LText; multiline?: boolean; rows?: number; required?: boolean }) {
  return (
    <fieldset>
      <legend className="admin-label">{label}</legend>
      <div className={clsx("grid gap-2", multiline ? "lg:grid-cols-3" : "md:grid-cols-3")}>
        {LANGS.map(([l, tag]) => (
          // dir on the wrapper keeps the language badge on the side where the text ends (left for Arabic).
          <label key={l} className="relative block" dir={l === "ar" ? "rtl" : "ltr"}>
            <span className="absolute top-2 end-2 rounded bg-slate-100 px-1.5 text-[10px] font-bold text-slate-500">{tag}</span>
            {multiline ? (
              <textarea name={`${name}.${l}`} defaultValue={value?.[l] ?? ""} rows={rows} dir={l === "ar" ? "rtl" : "ltr"} lang={l} className="admin-input pe-9" required={required && l === "fr"} />
            ) : (
              <input name={`${name}.${l}`} defaultValue={value?.[l] ?? ""} dir={l === "ar" ? "rtl" : "ltr"} lang={l} className="admin-input pe-9" required={required && l === "fr"} />
            )}
          </label>
        ))}
      </div>
    </fieldset>
  );
}

export function Toggle({ name, label, defaultChecked }: { name: string; label: string; defaultChecked?: boolean }) {
  return (
    <label className="flex cursor-pointer items-center gap-3 text-sm text-slate-700">
      <input type="checkbox" name={name} defaultChecked={defaultChecked} className="h-4 w-4 rounded border-slate-300 accent-[#123D32]" />
      {label}
    </label>
  );
}

/** Resizes to max 2400px and re-encodes as WebP (q=0.82) before upload: keeps pages light. */
async function compress(file: File, max = 2400): Promise<{ blob: Blob; width: number; height: number; ext: string }> {
  if (!file.type.startsWith("image/") || file.type === "image/gif") return { blob: file, width: 0, height: 0, ext: file.name.split(".").pop() || "bin" };
  const bmp = await createImageBitmap(file);
  const scale = Math.min(1, max / Math.max(bmp.width, bmp.height));
  const w = Math.round(bmp.width * scale), h = Math.round(bmp.height * scale);
  const canvas = document.createElement("canvas");
  canvas.width = w; canvas.height = h;
  canvas.getContext("2d")!.drawImage(bmp, 0, 0, w, h);
  const blob: Blob = await new Promise((res, rej) => canvas.toBlob((b) => (b ? res(b) : rej(new Error("encode"))), "image/webp", 0.82));
  return { blob, width: w, height: h, ext: "webp" };
}

export function ImageUploader({ folder, onUploaded, t, multiple = true, accept = "image/*", keepOriginal = false }: {
  folder: string; t: AdminT; multiple?: boolean; accept?: string; keepOriginal?: boolean;
  onUploaded: (f: { url: string; path: string; width: number; height: number }) => Promise<ActionResult | void>;
}) {
  const [busy, setBusy] = useState(false);
  const [err, setErr] = useState<string | null>(null);
  const router = useRouter();
  return (
    <div>
      <label className={clsx("admin-btn admin-btn-ghost cursor-pointer", busy && "pointer-events-none opacity-60")}>
        <span aria-hidden>⬆</span> {busy ? t.uploading : t.upload}
        <input type="file" accept={accept} multiple={multiple} className="sr-only" onChange={async (e) => {
          const files = Array.from(e.target.files ?? []);
          e.target.value = "";
          if (!files.length) return;
          setBusy(true); setErr(null);
          try {
            const sb = getSupabaseBrowser();
            for (const file of files) {
              const c = keepOriginal ? { blob: file as Blob, width: 0, height: 0, ext: file.name.split(".").pop() || "bin" } : await compress(file);
              const path = `${folder}/${crypto.randomUUID()}.${c.ext}`;
              const { error } = await sb.storage.from(MEDIA_BUCKET).upload(path, c.blob, { cacheControl: "31536000", contentType: c.blob.type || undefined });
              if (error) throw error;
              const { data } = sb.storage.from(MEDIA_BUCKET).getPublicUrl(path);
              const r = await onUploaded({ url: data.publicUrl, path, width: c.width, height: c.height });
              if (r && !r.ok) throw new Error(r.error);
            }
            router.refresh();
          } catch (x) {
            setErr(`${t.uploadError} ${x instanceof Error ? x.message : ""}`);
          } finally { setBusy(false); }
        }} />
      </label>
      {err && <p className="mt-2 text-sm text-red-700" role="alert">{err}</p>}
    </div>
  );
}

export function StatusBadge({ status, label }: { status: string; label: string }) {
  const cls: Record<string, string> = {
    pending: "bg-amber-50 text-amber-800 ring-amber-200", confirmed: "bg-emerald-50 text-emerald-800 ring-emerald-200",
    rejected: "bg-red-50 text-red-800 ring-red-200", cancelled: "bg-slate-100 text-slate-600 ring-slate-200",
    new: "bg-sky-50 text-sky-800 ring-sky-200", read: "bg-slate-100 text-slate-600 ring-slate-200", archived: "bg-slate-50 text-slate-500 ring-slate-200",
  };
  return <span className={clsx("inline-flex rounded-full px-2.5 py-0.5 text-xs font-semibold ring-1 ring-inset", cls[status] ?? cls.read)}>{label}</span>;
}

export function Card({ title, children, actions, className }: { title?: string; children: ReactNode; actions?: ReactNode; className?: string }) {
  return (
    <section className={clsx("admin-card", className)}>
      {(title || actions) && (
        <header className="flex flex-wrap items-center justify-between gap-3 border-b border-slate-100 px-5 py-4">
          {title && <h2 className="text-base">{title}</h2>}
          {actions}
        </header>
      )}
      <div className="p-5">{children}</div>
    </section>
  );
}
