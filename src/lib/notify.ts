import "server-only";
import nodemailer from "nodemailer";
import { createSupabaseService } from "./supabase/server";
import type { NotificationSettings } from "./types";

export interface BookingNotice {
  reference: string; fullName: string; email: string; phone: string; checkIn: string; checkOut: string;
  nights: number; roomName: string; guests: number; roomsCount: number; special: string; locale: string;
}

function transport() {
  const host = process.env.SMTP_HOST;
  if (!host) return null;
  const port = Number(process.env.SMTP_PORT || 465);
  return nodemailer.createTransport({
    host, port, secure: port === 465,
    auth: process.env.SMTP_USER ? { user: process.env.SMTP_USER, pass: process.env.SMTP_PASS } : undefined,
  });
}

async function loadNotificationSettings(): Promise<NotificationSettings | null> {
  const db = createSupabaseService();
  if (!db) return null;
  const { data } = await db.from("hotel_settings").select("value").eq("key", "notifications").maybeSingle();
  return (data?.value as NotificationSettings) ?? null;
}

const esc = (s: string) => s.replace(/[&<>"]/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" })[c]!);

/**
 * Notifies the hotel of a new request via email (SMTP) and/or webhook.
 * Recipients come from the dashboard (Settings → Notifications) when the
 * service-role key is set, otherwise from NOTIFY_EMAIL_TO. Never throws.
 */
export async function notifyNewBooking(b: BookingNotice, adminUrl: string) {
  const results: string[] = [];
  try {
    const s = await loadNotificationSettings().catch(() => null);
    const recipients = (s?.email_recipients?.length ? s.email_recipients : (process.env.NOTIFY_EMAIL_TO || "").split(","))
      .map((r) => r.trim()).filter(Boolean);
    const emailOn = s ? s.email_enabled : true;
    const t = transport();
    const lines: [string, string][] = [
      ["Référence", b.reference], ["Client", b.fullName], ["Téléphone", b.phone], ["E-mail", b.email],
      ["Arrivée", b.checkIn], ["Départ", b.checkOut], ["Nuits", String(b.nights)], ["Chambre", b.roomName],
      ["Personnes", String(b.guests)], ["Chambres", String(b.roomsCount)], ["Langue", b.locale], ["Demandes", b.special || "—"],
    ];
    if (emailOn && t && recipients.length) {
      await t.sendMail({
        from: process.env.SMTP_FROM || process.env.SMTP_USER,
        to: recipients,
        replyTo: b.email,
        subject: `Nouvelle demande de réservation ${b.reference} – ${b.fullName}`,
        text: lines.map(([k, v]) => `${k} : ${v}`).join("\n") + `\n\nTableau de bord : ${adminUrl}`,
        html: `<h2 style="font-family:Georgia,serif;color:#123D32">Nouvelle demande ${esc(b.reference)}</h2><table cellpadding="6">${lines
          .map(([k, v]) => `<tr><td style="color:#6b736c">${esc(k)}</td><td><b>${esc(v)}</b></td></tr>`).join("")}</table>
          <p><a href="${esc(adminUrl)}" style="color:#9c7c45">Ouvrir dans le tableau de bord</a></p>`,
      });
      results.push("email");
    }
    const hook = process.env.NOTIFY_WEBHOOK_URL;
    if (hook && (s ? s.webhook_enabled : true)) {
      await fetch(hook, {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({ type: "booking_request.created", booking: b, admin_url: adminUrl,
          text: `Nouvelle demande ${b.reference} : ${b.fullName}, ${b.checkIn} → ${b.checkOut}, ${b.roomName}` }),
        signal: AbortSignal.timeout(5000),
      });
      results.push("webhook");
    }
  } catch (e) {
    console.error("[notify] booking notification failed:", e instanceof Error ? e.message : e);
  }
  return results;
}

/** Acknowledgement to the guest (only when SMTP is configured). States clearly that it is not a confirmation. */
export async function acknowledgeGuest(to: string, subject: string, body: string) {
  const t = transport();
  if (!t) return false;
  try {
    await t.sendMail({ from: process.env.SMTP_FROM || process.env.SMTP_USER, to, subject, text: body });
    return true;
  } catch (e) {
    console.error("[notify] guest acknowledgement failed:", e instanceof Error ? e.message : e);
    return false;
  }
}

export async function notifyNewMessage(m: { fullName: string; email: string; subject: string; message: string }) {
  const t = transport();
  const to = (process.env.NOTIFY_EMAIL_TO || "").split(",").map((r) => r.trim()).filter(Boolean);
  if (!t || !to.length) return;
  try {
    await t.sendMail({ from: process.env.SMTP_FROM || process.env.SMTP_USER, to, replyTo: m.email,
      subject: `Message du site : ${m.subject || m.fullName}`, text: `${m.fullName} <${m.email}>\n\n${m.message}` });
  } catch (e) {
    console.error("[notify] message notification failed:", e instanceof Error ? e.message : e);
  }
}
