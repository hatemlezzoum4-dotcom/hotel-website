import Link from "next/link";
import { adminPage } from "@/lib/admin-page";
import { formatDate } from "@/lib/i18n";
import { Card, StatusBadge } from "@/components/admin/ui";
import type { BookingRequest } from "@/lib/types";
import { todayInAlgeria } from "@/lib/validation";

export const dynamic = "force-dynamic";

export default async function Overview({ params }: PageProps<"/[locale]/admin">) {
  const { locale, t, db } = await adminPage((await params).locale);
  const count = (status?: string) => {
    let q = db.from("booking_requests").select("id", { count: "exact", head: true });
    if (status) q = q.eq("status", status);
    return q.then((r) => r.count ?? 0);
  };
  const [total, pending, confirmed, rejected, cancelled, msgs, recent, upcoming] = await Promise.all([
    count(), count("pending"), count("confirmed"), count("rejected"), count("cancelled"),
    db.from("contact_messages").select("id", { count: "exact", head: true }).eq("status", "new").then((r) => r.count ?? 0),
    db.from("booking_events").select("id,event,to_status,from_status,actor_email,created_at,booking_requests(id,reference,full_name)").order("created_at", { ascending: false }).limit(12),
    db.from("booking_requests").select("*").eq("status", "confirmed").gte("check_in", todayInAlgeria()).order("check_in").limit(8),
  ]);
  const stats = [
    [t.overview.total, total, "text-slate-900"], [t.overview.pending, pending, "text-amber-700"], [t.overview.confirmed, confirmed, "text-emerald-700"],
    [t.overview.rejected, rejected, "text-red-700"], [t.overview.cancelled, cancelled, "text-slate-500"], [t.overview.newMessages, msgs, "text-sky-700"],
  ] as const;
  type Ev = { id: number; event: string; to_status: string | null; actor_email: string | null; created_at: string; booking_requests: { id: string; reference: string; full_name: string } | null };
  return (
    <div className="space-y-8">
      <h1 className="text-2xl">{t.overview.title}</h1>
      <div className="grid grid-cols-2 gap-4 md:grid-cols-3 xl:grid-cols-6">
        {stats.map(([label, n, cls]) => (
          <div key={label} className="admin-card p-5" data-testid={`stat-${label}`}>
            <p className="text-xs font-semibold text-slate-500">{label}</p>
            <p className={`mt-2 text-3xl font-semibold ${cls}`}>{n}</p>
          </div>
        ))}
      </div>
      <div className="grid gap-6 xl:grid-cols-2">
        <Card title={t.overview.recent}>
          <ul className="divide-y divide-slate-100">
            {((recent.data ?? []) as unknown as Ev[]).map((e) => (
              <li key={e.id} className="flex flex-wrap items-center justify-between gap-2 py-2.5 text-sm">
                <span>
                  <Link className="font-mono font-semibold text-forest hover:underline" href={`/${locale}/admin/reservations/${e.booking_requests?.id}`}>{e.booking_requests?.reference}</Link>
                  <span className="text-slate-600"> · {e.booking_requests?.full_name} · {t.bookings[`ev_${e.event}` as "ev_created"]}</span>
                  {e.to_status && e.event === "status_changed" && <> <StatusBadge status={e.to_status} label={t.status[e.to_status as "pending"]} /></>}
                </span>
                <span className="text-xs text-slate-400">{formatDate(e.created_at, locale, { dateStyle: "short", timeStyle: "short" })}</span>
              </li>
            ))}
            {!recent.data?.length && <li className="py-3 text-sm text-slate-500">{t.overview.noActivity}</li>}
          </ul>
        </Card>
        <Card title={t.overview.upcoming}>
          <ul className="divide-y divide-slate-100">
            {((upcoming.data ?? []) as BookingRequest[]).map((b) => (
              <li key={b.id} className="flex items-center justify-between gap-2 py-2.5 text-sm">
                <Link href={`/${locale}/admin/reservations/${b.id}`} className="hover:underline">{b.full_name} <span className="text-slate-400">· {b.room_name_snapshot}</span></Link>
                <span className="text-slate-600">{formatDate(b.check_in, locale)} → {formatDate(b.check_out, locale)}</span>
              </li>
            ))}
            {!upcoming.data?.length && <li className="py-3 text-sm text-slate-500">{t.overview.noActivity}</li>}
          </ul>
        </Card>
      </div>
    </div>
  );
}
