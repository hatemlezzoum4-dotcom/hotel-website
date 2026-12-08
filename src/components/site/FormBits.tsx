"use client";
import type { ReactNode } from "react";
import { fmt } from "@/lib/i18n/config";

export type ValidationDict = Record<string, string>;

export function errorText(key: string | undefined, v: ValidationDict, vars: Record<string, number> = {}) {
  if (!key) return undefined;
  return fmt(v[key] ?? v.server, vars);
}

export function Field({ id, label, error, children, className }: { id: string; label: string; error?: string; children: ReactNode; className?: string }) {
  return (
    <div className={className}>
      <label htmlFor={id} className="field-label">{label}</label>
      {children}
      {error && <p id={`${id}-error`} className="field-error" role="alert">{error}</p>}
    </div>
  );
}

export function Honeypot() {
  return (
    <div aria-hidden className="sr-only">
      <label>Website<input type="text" name="website" tabIndex={-1} autoComplete="off" /></label>
    </div>
  );
}
