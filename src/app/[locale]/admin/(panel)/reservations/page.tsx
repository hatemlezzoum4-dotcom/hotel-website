import Link from "next/link";
import clsx from "clsx";
import { adminPage } from "@/lib/admin-page";
import { formatDate } from "@/lib/i18n";
import { StatusBadge } from "@/components/admin/ui";
import type { BookingRequest } from "@/lib/types";

export const dynamic = "force-dynamic";

export default async function Bookings({ params, searchParams }: PageProps<"/[locale]/admin/reservations">) {
  const { locale, t, db } = await adminPage((await params).locale);
  const sp = await searchParams;
  const q = typeof sp.q === "string" ? sp.q.trim().slice(0, 80) : "";
  const status = typeof sp.status === "string" && ["pending", "confirmed", "rejected", "cancelled"].includes(sp.status) ? sp.status : "";
  let query = db.from("booking_requests").select("*").order("created_at", { ascending: false }).limit(200);
  if (status) query = query.eq("status", status);
  if (q) {
    const safe = q.replace(/[%,()*]/g, " ");
    query = query.or(`reference.ilike.%${safe}%,full_name.ilike.%${safe}%,email.ilike.%${safe}%,phone.ilike.%${safe}%`);
  }
  const { data, error } = await query;
  const rows = (data ?? []) as BookingRequest[];
  const tabs = [["", t.common.all], ["pending", t.status.pending], ["confirmed", t.status.confirmed], ["rejected", t.status.rejected], ["cancelled", t.status.cancelled]];
  const qs = (s: string) => { const p = new URLSearchParams(); if (s) p.set("status", s); if (q) p.set("q", q); const x = p.toString(); return x ? `?${x}` : ""; };
  return (
    <div className="space-y-6">
      <h1 className="text-2xl">{t.bookings.title}</h1>
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div className="flex flex-wrap gap-1 rounded-lg bg-slate-100 p-1">
          {tabs.map(([s, label]) => (
            <Link key={s} href={`/${locale}/admin/reservations${qs(s)}`} className={clsx("rounded-md px-3 py-1.5 text-sm font-medium", status === s ? "bg-white shadow-xs" : "text-slate-600 hover:text-slate-900")}>{label}</Link>
          ))}
        </div>
        <form className="flex gap-2" role="search">
          {status && <input type="hidden" name="status" value={status} />}
          <input name="q" defaultValue={q} placeholder={t.bookings.searchPlaceholder} className="admin-input w-72" aria-label={t.common.search} />
          <button className="admin-btn admin-btn-ghost">{t.common.search}</button>
        </form>
      </div>
      {error && <p className="text-sm text-red-700">{t.common.error}</p>}
      <div className="admin-card overflow-x-auto">
        <table className="w-full min-w-[760px] text-sm">
          <thead className="border-b border-slate-200 bg-slate-50 text-start text-xs text-slate-500">
            <tr>{[t.bookings.reference, t.bookings.guest, t.bookings.dates, t.bookings.room, t.bookings.status, t.bookings.created].map((h) => <th key={h} className="px-4 py-3 text-start font-semibold">{h}</th>)}</tr>
          </thead>
          <tbody className="divide-y divide-slate-100">
            {rows.map((b) => (
              <tr key={b.id} className="hover:bg-slate-50">
                <td className="px-4 py-3"><Link href={`/${locale}/admin/reservations/${b.id}`} className="font-mono font-semibold text-forest hover:underline" dir="ltr">{b.reference}</Link></td>
                <td className="px-4 py-3"><div className="font-medium">{b.full_name}</div><div className="text-xs text-slate-500" dir="ltr">{b.phone}</div></td>
                <td className="px-4 py-3 whitespace-nowrap">{formatDate(b.check_in, locale)} → {formatDate(b.check_out, locale)}</td>
                <td className="px-4 py-3">{b.room_name_snapshot ?? "—"} <span className="text-slate-400">×{b.rooms_count}</span></td>
                <td className="px-4 py-3"><StatusBadge status={b.status} label={t.status[b.status]} /></td>
                <td className="px-4 py-3 text-slate-500 whitespace-nowrap">{formatDate(b.created_at, locale, { dateStyle: "short", timeStyle: "short" })}</td>
              </tr>
            ))}
            {!rows.length && <tr><td colSpan={6} className="px-4 py-10 text-center text-slate-500">{t.bookings.empty}</td></tr>}
          </tbody>
        </table>
      </div>
    </div>
  );
}
