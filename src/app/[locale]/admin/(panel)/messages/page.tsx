import { adminPage } from "@/lib/admin-page";
import { formatDate } from "@/lib/i18n";
import { ActionButton, StatusBadge } from "@/components/admin/ui";
import { setMessageStatus } from "@/app/actions/admin";
import type { ContactMessage } from "@/lib/types";

export const dynamic = "force-dynamic";

export default async function Messages({ params }: PageProps<"/[locale]/admin/messages">) {
  const { locale, t, db, ct } = await adminPage((await params).locale);
  const { data } = await db.from("contact_messages").select("*").order("created_at", { ascending: false }).limit(200);
  const rows = (data ?? []) as ContactMessage[];
  return (
    <div className="space-y-6">
      <h1 className="text-2xl">{t.messages.title}</h1>
      <div className="space-y-3">
        {rows.map((m) => (
          <article key={m.id} className={`admin-card p-5 ${m.status === "new" ? "border-s-4 border-s-gold" : ""}`}>
            <div className="flex flex-wrap items-start justify-between gap-3">
              <div>
                <p className="font-semibold">{m.subject || "—"} <StatusBadge status={m.status} label={t.messages.status[m.status]} /></p>
                <p className="text-sm text-slate-500">{t.messages.from} {m.full_name} · <a className="text-forest hover:underline" href={`mailto:${m.email}`}>{m.email}</a>{m.phone && <> · <span dir="ltr">{m.phone}</span></>}</p>
              </div>
              <span className="text-xs text-slate-400">{formatDate(m.created_at, locale, { dateStyle: "medium", timeStyle: "short" })}</span>
            </div>
            <p className="mt-3 whitespace-pre-line text-sm text-slate-700">{m.message}</p>
            <div className="mt-4 flex flex-wrap gap-2">
              <a className="admin-btn admin-btn-primary" href={`mailto:${m.email}?subject=${encodeURIComponent("Re: " + (m.subject || "Hôtel El Sahel"))}`}>{t.messages.reply}</a>
              {m.status === "new" && <ActionButton t={ct} className="admin-btn-ghost" run={setMessageStatus.bind(null, m.id, "read")}>{t.messages.markRead}</ActionButton>}
              {m.status !== "archived" && <ActionButton t={ct} className="admin-btn-ghost" run={setMessageStatus.bind(null, m.id, "archived")}>{t.messages.archive}</ActionButton>}
            </div>
          </article>
        ))}
        {!rows.length && <p className="text-slate-500">{t.common.none}</p>}
      </div>
    </div>
  );
}
