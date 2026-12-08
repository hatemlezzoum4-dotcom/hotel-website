import { adminPage } from "@/lib/admin-page";
import { ActionButton, AdminForm, Card, LTextField, Toggle } from "@/components/admin/ui";
import { Forbidden } from "@/components/admin/Forbidden";
import { addTeamMember, removeTeamMember, saveBookingSettings, saveHotelSettings, saveNotificationSettings } from "@/app/actions/admin";
import { getSiteContent } from "@/lib/data";
import type { NotificationSettings } from "@/lib/types";

export const dynamic = "force-dynamic";

export default async function SettingsAdmin({ params }: PageProps<"/[locale]/admin/parametres">) {
  const { t, db, forbidden, ct, ctx, full } = await adminPage((await params).locale, "admin");
  if (forbidden) return <Forbidden text={t.common.forbidden} />;
  const [{ settings: s }, { data: notif }, { data: team }] = await Promise.all([
    getSiteContent(),
    db.from("hotel_settings").select("value").eq("key", "notifications").maybeSingle(),
    db.from("admins").select("user_id,email,full_name,role").order("created_at"),
  ]);
  const n = (notif?.value ?? { email_enabled: true, email_recipients: [], webhook_enabled: false }) as NotificationSettings;
  const ts = t.settings;
  const h = s.hotel;
  return (
    <div className="space-y-6">
      <h1 className="text-2xl">{ts.title}</h1>
      <Card title={ts.hotel}>
        <AdminForm t={ct} action={saveHotelSettings}>
          <div className="grid gap-4 md:grid-cols-2">
            <div><label className="admin-label" htmlFor="hn">{ts.hotelName}</label><input id="hn" name="name" defaultValue={h.name} className="admin-input" required /></div>
            <div><label className="admin-label" htmlFor="hna">{ts.hotelName} (ع)</label><input id="hna" name="name_ar" defaultValue={h.name_ar} className="admin-input" dir="rtl" /></div>
          </div>
          <LTextField name="address" label={ts.address} value={h.address} />
          <div className="grid gap-4 md:grid-cols-2">
            <div><label className="admin-label" htmlFor="ph">{ts.phone}</label><input id="ph" name="phone" defaultValue={h.phone} className="admin-input" dir="ltr" /></div>
            <div><label className="admin-label" htmlFor="phd">{ts.phoneDisplay}</label><input id="phd" name="phone_display" defaultValue={h.phone_display} className="admin-input" dir="ltr" /></div>
            <div><label className="admin-label" htmlFor="em">{ts.email}</label><input id="em" name="email" type="email" defaultValue={h.email} className="admin-input" dir="ltr" /></div>
            <div><label className="admin-label" htmlFor="wa">{ts.whatsapp}</label><input id="wa" name="whatsapp" defaultValue={h.whatsapp} placeholder="+2135…" className="admin-input" dir="ltr" /></div>
          </div>
          <div><label className="admin-label" htmlFor="mq">{ts.mapsQuery}</label><input id="mq" name="maps_query" defaultValue={h.maps_query} className="admin-input" /></div>
          <LTextField name="opening_info" label={ts.openingInfo} value={h.opening_info} multiline rows={2} />
          <Toggle name="contact_verified" label={ts.contactVerified} defaultChecked={h.contact_verified} />
        </AdminForm>
      </Card>
      <Card title={ts.booking}>
        <AdminForm t={ct} action={saveBookingSettings}>
          <Toggle name="enabled" label={ts.bookingEnabled} defaultChecked={s.booking.enabled} />
          <div className="grid gap-4 md:grid-cols-3">
            <div><label className="admin-label" htmlFor="mg">{ts.maxGuests}</label><input id="mg" name="max_guests" type="number" min={1} max={50} defaultValue={s.booking.max_guests} className="admin-input" /></div>
            <div><label className="admin-label" htmlFor="mr">{ts.maxRooms}</label><input id="mr" name="max_rooms" type="number" min={1} max={20} defaultValue={s.booking.max_rooms} className="admin-input" /></div>
            <div><label className="admin-label" htmlFor="mn">{ts.maxNights}</label><input id="mn" name="max_nights" type="number" min={1} max={90} defaultValue={s.booking.max_nights} className="admin-input" /></div>
          </div>
          <LTextField name="response_time" label={ts.responseTime} value={s.booking.response_time} />
        </AdminForm>
      </Card>
      <Card title={ts.notifications}>
        <AdminForm t={ct} action={saveNotificationSettings}>
          <p className="text-sm text-slate-500">{ts.notificationsHelp}</p>
          <Toggle name="email_enabled" label={ts.emailEnabled} defaultChecked={n.email_enabled} />
          <div><label className="admin-label" htmlFor="rc">{ts.recipients}</label><textarea id="rc" name="email_recipients" rows={3} defaultValue={n.email_recipients.join("\n")} className="admin-input" dir="ltr" /></div>
          <Toggle name="webhook_enabled" label={ts.webhookEnabled} defaultChecked={n.webhook_enabled} />
        </AdminForm>
      </Card>
      <Card title={ts.languages}>
        <p className="text-sm text-slate-600">{ts.languagesHelp}</p>
        <p className="mt-2 text-sm">{Object.values(full.languages).join(" · ")}</p>
      </Card>
      <Card title={ts.team}>
        <ul className="divide-y divide-slate-100">
          {(team ?? []).map((m) => (
            <li key={m.user_id} className="flex items-center justify-between gap-3 py-2 text-sm">
              <span>{m.email} {m.full_name && <span className="text-slate-500">· {m.full_name}</span>} <span className="ms-2 rounded bg-slate-100 px-2 py-0.5 text-xs">{m.role === "admin" ? ts.roleAdmin : ts.roleStaff}</span></span>
              {m.user_id !== ctx.userId && <ActionButton t={ct} className="admin-btn-danger px-2 py-1" confirmText={t.common.confirmDelete} run={removeTeamMember.bind(null, m.user_id)}>{t.common.delete}</ActionButton>}
            </li>
          ))}
        </ul>
        <p className="mt-4 text-sm text-slate-500">{ts.teamHelp}</p>
        <AdminForm t={ct} action={addTeamMember} className="mt-3 grid gap-3 md:grid-cols-3" submitLabel={ts.addMember} resetOnSuccess>
          <input name="email" type="email" required placeholder={ts.email} className="admin-input" dir="ltr" />
          <input name="full_name" placeholder={full.booking.fullName} className="admin-input" />
          <select name="role" className="admin-input" aria-label={ts.role}><option value="staff">{ts.roleStaff}</option><option value="admin">{ts.roleAdmin}</option></select>
        </AdminForm>
      </Card>
    </div>
  );
}
