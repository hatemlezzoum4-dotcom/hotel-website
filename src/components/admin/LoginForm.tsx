"use client";
import { useState } from "react";
import { getSupabaseBrowser } from "@/lib/supabase/client";

export function LoginForm({ next, t }: { next: string; t: { email: string; password: string; submit: string; invalid: string; notAdmin: string } }) {
  const [error, setError] = useState<string | null>(null);
  const [pending, setPending] = useState(false);
  return (
    <form className="mt-8 space-y-4" onSubmit={async (e) => {
      e.preventDefault();
      const f = new FormData(e.currentTarget);
      setPending(true); setError(null);
      const sb = getSupabaseBrowser();
      const { data, error } = await sb.auth.signInWithPassword({ email: String(f.get("email")), password: String(f.get("password")) });
      if (error || !data.user) { setError(t.invalid); setPending(false); return; }
      const { data: row } = await sb.from("admins").select("role").eq("user_id", data.user.id).maybeSingle();
      if (!row) { await sb.auth.signOut(); setError(t.notAdmin); setPending(false); return; }
      window.location.assign(next);
    }}>
      <div><label className="admin-label" htmlFor="email">{t.email}</label><input id="email" name="email" type="email" autoComplete="username" required className="admin-input" dir="ltr" /></div>
      <div><label className="admin-label" htmlFor="password">{t.password}</label><input id="password" name="password" type="password" autoComplete="current-password" required className="admin-input" dir="ltr" /></div>
      {error && <p className="rounded-md bg-red-50 p-3 text-sm text-red-800" role="alert">{error}</p>}
      <button className="admin-btn admin-btn-primary w-full py-2.5" disabled={pending}>{pending ? "…" : t.submit}</button>
    </form>
  );
}
