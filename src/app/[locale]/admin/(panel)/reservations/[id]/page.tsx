import Link from "next/link";
import { notFound } from "next/navigation";
import { adminPage } from "@/lib/admin-page";
import { fmt, formatDate, lt } from "@/lib/i18n";
import { ActionButton, AdminForm, Card, StatusBadge } from "@/components/admin/ui";
import { deleteBooking, setBookingStatus, updateBooking } from "@/app/actions/admin";
import type { BookingEvent, BookingRequest, Room } from "@/lib/types";
import { nightsBetween } from "@/lib/validation";
import { whatsappHref } from "@/lib/site";

export const dynamic = "force-dynamic";

export default async function BookingDetail({ params }: PageProps<"/[locale]/admin/reservations/[id]">) {
  const { id, locale: l } = await params;
  const { locale, t, db, ctx, ct, full } = await adminPage(l);
  if (!/^[0-9a-f-]{36}$/.test(id)) notFound();
  const [{ data: b }, { data: events }, { data: rooms }] = await Promise.all([
    db.from("booking_requests").select("*").eq("id", id).maybeSingle(),
    db.from("booking_events").select("*").eq("booking_id", id).order("created_at"),
    db.from("rooms").select("id,name").order("sort_order"),
  ]);
  if (!b) notFound();
  const bk = b as BookingRequest;
  const nights = nightsBetween(bk.check_in, bk.check_out);
  const transitions: [string, "pending" | "confirmed" | "rejected" | "cancelled", string][] = (
    [
      [t.bookings.confirm, "confirmed", "admin-btn-primary"], [t.bookings.reject, "rejected", "admin-btn-danger"],
      [t.bookings.cancel, "cancelled", "admin-btn-ghost"], [t.bookings.reopen, "pending", "admin-btn-ghost"],
    ] as [string, "pending" | "confirmed" | "rejected" | "cancelled", string][]
  ).filter(([, s]) => s !== bk.status);
  const evs = (events ?? []) as BookingEvent[];
  const fieldLabels: Record<string, string> = {
    check_in: full.booking.checkIn, check_out: full.booking.checkOut, guests: t.bookings.guests, rooms_count: t.bookings.roomsCount,
    full_name: full.booking.fullName, phone: full.booking.phone, email: full.booking.email, special_requests: t.bookings.special,
    admin_notes: t.bookings.notes, room_id: t.bookings.room, room_category: t.rooms.category,
  };
  return (
    <div className="space-y-6">
      <Link href={`/${locale}/admin/reservations`} className="text-sm text-slate-500 hover:text-slate-900">← {t.common.backToList}</Link>
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="flex items-center gap-3 text-2xl"><span className="font-mono" dir="ltr">{bk.reference}</span> <StatusBadge status={bk.status} label={t.status[bk.status]} /></h1>
          <p className="mt-1 text-sm text-slate-500">{t.bookings.created} {formatDate(bk.created_at, locale, { dateStyle: "long", timeStyle: "short" })}</p>
        </div>
        <div className="flex flex-wrap gap-2" data-testid="status-actions">
          {transitions.map(([label, s, cls]) => (
            <ActionButton key={s} t={ct} className={cls} run={setBookingStatus.bind(null, bk.id, s)}>{label}</ActionButton>
          ))}
        </div>
      </div>

      <div className="grid gap-6 xl:grid-cols-3">
        <div className="space-y-6 xl:col-span-2">
          <div className="grid gap-6 md:grid-cols-2">
            <Card title={t.bookings.customer}>
              <dl className="space-y-2 text-sm">
                <div><dt className="admin-label">{full.booking.fullName}</dt><dd className="font-medium">{bk.full_name}</dd></div>
                <div><dt className="admin-label">{full.booking.phone}</dt><dd dir="ltr" className="text-start"><a className="text-forest hover:underline" href={`tel:${bk.phone}`}>{bk.phone}</a></dd></div>
                <div><dt className="admin-label">{full.booking.email}</dt><dd><a className="text-forest hover:underline" href={`mailto:${bk.email}?subject=${encodeURIComponent(bk.reference)}`}>{bk.email}</a></dd></div>
                <div><dt className="admin-label">{t.bookings.locale}</dt><dd>{full.languages[bk.locale as "fr"] ?? bk.locale}</dd></div>
              </dl>
              <div className="mt-4 flex flex-wrap gap-2">
                <a className="admin-btn admin-btn-ghost" href={`mailto:${bk.email}?subject=${encodeURIComponent(bk.reference)}`}>{t.bookings.writeCustomer}</a>
                <a className="admin-btn admin-btn-ghost" href={whatsappHref(bk.phone, bk.reference)} target="_blank" rel="noopener noreferrer">{t.bookings.whatsappCustomer}</a>
              </div>
            </Card>
            <Card title={t.bookings.stay}>
              <dl className="space-y-2 text-sm">
                <div><dt className="admin-label">{t.bookings.dates}</dt><dd>{formatDate(bk.check_in, locale, { dateStyle: "full" })} → {formatDate(bk.check_out, locale, { dateStyle: "full" })}</dd></div>
                <div><dd className="text-slate-500">{fmt(full.booking.nights, { n: nights })}</dd></div>
                <div><dt className="admin-label">{t.bookings.room}</dt><dd>{bk.room_name_snapshot ?? "—"} × {bk.rooms_count}</dd></div>
                <div><dt className="admin-label">{t.bookings.guests}</dt><dd>{bk.guests}</dd></div>
                <div><dt className="admin-label">{t.bookings.special}</dt><dd className="whitespace-pre-line">{bk.special_requests || "—"}</dd></div>
              </dl>
            </Card>
          </div>
          <Card title={t.bookings.edit}>
            <AdminForm t={ct} action={updateBooking.bind(null, bk.id)} className="grid gap-4 md:grid-cols-2 [&>div:last-child]:md:col-span-2">
              <div><label className="admin-label" htmlFor="ci">{full.booking.checkIn}</label><input id="ci" name="check_in" type="date" defaultValue={bk.check_in} className="admin-input" required /></div>
              <div><label className="admin-label" htmlFor="co">{full.booking.checkOut}</label><input id="co" name="check_out" type="date" defaultValue={bk.check_out} className="admin-input" required /></div>
              <div><label className="admin-label" htmlFor="rm">{t.bookings.room}</label>
                <select id="rm" name="room_id" defaultValue={bk.room_id ?? ""} className="admin-input">
                  <option value="">—</option>
                  {((rooms ?? []) as Pick<Room, "id" | "name">[]).map((r) => <option key={r.id} value={r.id}>{lt(r.name, locale)}</option>)}
                </select></div>
              <div className="grid grid-cols-2 gap-4">
                <div><label className="admin-label" htmlFor="g">{t.bookings.guests}</label><input id="g" name="guests" type="number" min={1} max={50} defaultValue={bk.guests} className="admin-input" /></div>
                <div><label className="admin-label" htmlFor="rc">{t.bookings.roomsCount}</label><input id="rc" name="rooms_count" type="number" min={1} max={20} defaultValue={bk.rooms_count} className="admin-input" /></div>
              </div>
              <div><label className="admin-label" htmlFor="fn">{full.booking.fullName}</label><input id="fn" name="full_name" defaultValue={bk.full_name} className="admin-input" required /></div>
              <div><label className="admin-label" htmlFor="ph">{full.booking.phone}</label><input id="ph" name="phone" defaultValue={bk.phone} className="admin-input" dir="ltr" required /></div>
              <div><label className="admin-label" htmlFor="em">{full.booking.email}</label><input id="em" name="email" type="email" defaultValue={bk.email} className="admin-input" dir="ltr" required /></div>
              <div><label className="admin-label" htmlFor="sr">{t.bookings.special}</label><textarea id="sr" name="special_requests" defaultValue={bk.special_requests ?? ""} className="admin-input" rows={2} /></div>
              <div><label className="admin-label" htmlFor="an">{t.bookings.notes}</label><textarea id="an" name="admin_notes" defaultValue={bk.admin_notes ?? ""} className="admin-input" rows={3} /></div>
            </AdminForm>
          </Card>
        </div>
        <Card title={t.bookings.history}>
          <ol className="relative space-y-5 border-s border-slate-200 ps-5" data-testid="history">
            {evs.map((e) => (
              <li key={e.id} className="relative text-sm">
                <span className="absolute -start-[25px] top-1.5 h-2.5 w-2.5 rounded-full bg-gold ring-4 ring-white" />
                <p className="font-medium">
                  {t.bookings[`ev_${e.event}` as "ev_created"]}
                  {e.event === "status_changed" && e.to_status && <> : {e.from_status && t.status[e.from_status as "pending"]} → {t.status[e.to_status as "pending"]}</>}
                </p>
                {e.event !== "created" && Object.keys(e.changes ?? {}).length > 0 && (
                  <ul className="mt-1 space-y-0.5 text-xs text-slate-500">
                    {Object.entries(e.changes).map(([k, v]) => <li key={k}>{fieldLabels[k] ?? k}: <s>{String(v.from ?? "—")}</s> → {String(v.to ?? "—")}</li>)}
                  </ul>
                )}
                <p className="text-xs text-slate-400">{formatDate(e.created_at, locale, { dateStyle: "short", timeStyle: "short" })} · {fmt(t.bookings.by, { who: e.actor_email ?? t.bookings.system })}</p>
              </li>
            ))}
          </ol>
          {ctx.role === "admin" && (
            <div className="mt-8 border-t border-slate-100 pt-4">
              <ActionButton t={ct} className="admin-btn-danger" confirmText={t.common.confirmDelete} run={deleteBooking.bind(null, bk.id, locale)}>{t.common.delete}</ActionButton>
            </div>
          )}
        </Card>
      </div>
    </div>
  );
}
