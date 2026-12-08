"use server";
import { headers } from "next/headers";
import { getSiteContent } from "@/lib/data";
import { createSupabaseAnon } from "@/lib/supabase/server";
import { isSupabaseConfigured } from "@/lib/supabase/env";
import { bookingSchema, contactSchema, generateReference, nightsBetween, toFieldErrors, type FieldErrors } from "@/lib/validation";
import { rateLimit } from "@/lib/rate-limit";
import { acknowledgeGuest, notifyNewBooking, notifyNewMessage } from "@/lib/notify";
import { fmt, getDictionary, isLocale, lt, type Locale } from "@/lib/i18n";
import { siteUrl } from "@/lib/site";

export type FormErrorKey = "rateLimited" | "server" | "notConfigured" | "fixErrors" | "disabled";
export interface BookingState {
  ok: boolean; errors?: FieldErrors; formError?: FormErrorKey;
  result?: { reference: string; name: string; checkIn: string; checkOut: string };
}
export interface ContactState { ok: boolean; errors?: FieldErrors; formError?: FormErrorKey }

async function clientKey(prefix: string) {
  const h = await headers();
  const ip = (h.get("x-forwarded-for") || "").split(",")[0].trim() || h.get("x-real-ip") || "unknown";
  return `${prefix}:${ip}`;
}

export async function submitBooking(_prev: BookingState, form: FormData): Promise<BookingState> {
  // Honeypot: bots fill hidden fields; reject without storing anything.
  if (String(form.get("website") || "")) return { ok: false, formError: "server" };
  const localeRaw = String(form.get("locale") || "fr");
  const locale: Locale = isLocale(localeRaw) ? localeRaw : "fr";

  const { settings, rooms, source } = await getSiteContent();
  if (!settings.booking.enabled) return { ok: false, formError: "disabled" };
  // Database configured but unreachable: never try to store a request against fallback rooms.
  if (isSupabaseConfigured() && source !== "database") return { ok: false, formError: "server" };

  const raw = Object.fromEntries(["checkIn", "checkOut", "roomId", "guests", "roomsCount", "fullName", "phone", "email", "special"].map((k) => [k, String(form.get(k) ?? "")]));
  const parsed = bookingSchema({ maxGuests: settings.booking.max_guests, maxRooms: settings.booking.max_rooms, maxNights: settings.booking.max_nights }).safeParse(raw);
  if (!parsed.success) return { ok: false, errors: toFieldErrors(parsed.error), formError: "fixErrors" };
  const v = parsed.data;

  const room = rooms.find((r) => r.id === v.roomId);
  if (!room) return { ok: false, errors: { roomId: "room" }, formError: "fixErrors" };
  if (room.capacity && v.guests > room.capacity * v.roomsCount) {
    return { ok: false, errors: { guests: "capacity" }, formError: "fixErrors" };
  }
  if (!isSupabaseConfigured()) return { ok: false, formError: "notConfigured" };
  if (!rateLimit(await clientKey("booking"), 5, 10 * 60_000)) return { ok: false, formError: "rateLimited" };

  const db = createSupabaseAnon();
  let reference = "";
  for (let attempt = 0; attempt < 4; attempt++) {
    reference = generateReference();
    const { error } = await db.from("booking_requests").insert({
      reference, check_in: v.checkIn, check_out: v.checkOut, room_id: room.id, room_category: room.category,
      room_name_snapshot: lt(room.name, "fr"), guests: v.guests, rooms_count: v.roomsCount, full_name: v.fullName,
      phone: v.phone, email: v.email.toLowerCase(), special_requests: v.special || null, locale,
    });
    if (!error) break;
    if (error.code === "23505" && attempt < 3) continue; // reference collision: retry
    console.error("[booking] insert failed:", error.code, error.message);
    return { ok: false, formError: "server" };
  }

  const nights = nightsBetween(v.checkIn, v.checkOut);
  await notifyNewBooking(
    { reference, fullName: v.fullName, email: v.email, phone: v.phone, checkIn: v.checkIn, checkOut: v.checkOut, nights,
      roomName: lt(room.name, "fr"), guests: v.guests, roomsCount: v.roomsCount, special: v.special, locale },
    `${siteUrl()}/fr/admin/reservations?q=${reference}`,
  );
  const t = getDictionary(locale);
  await acknowledgeGuest(
    v.email,
    `${t.booking.successTitle} – ${reference}`,
    `${fmt(t.booking.successText, { name: v.fullName })}\n\n${t.booking.reference}: ${reference}\n${t.booking.checkIn}: ${v.checkIn}\n${t.booking.checkOut}: ${v.checkOut}\n\n${t.booking.notice}\n\n${settings.hotel.name} · ${settings.hotel.phone_display}`,
  );
  return { ok: true, result: { reference, name: v.fullName, checkIn: v.checkIn, checkOut: v.checkOut } };
}

export async function submitContact(_prev: ContactState, form: FormData): Promise<ContactState> {
  if (String(form.get("website") || "")) return { ok: false, formError: "server" };
  const localeRaw = String(form.get("locale") || "fr");
  const raw = Object.fromEntries(["fullName", "email", "phone", "subject", "message"].map((k) => [k, String(form.get(k) ?? "")]));
  const parsed = contactSchema.safeParse(raw);
  if (!parsed.success) return { ok: false, errors: toFieldErrors(parsed.error), formError: "fixErrors" };
  if (!isSupabaseConfigured()) return { ok: false, formError: "notConfigured" };
  if (!rateLimit(await clientKey("contact"), 5, 10 * 60_000)) return { ok: false, formError: "rateLimited" };
  const v = parsed.data;
  const { error } = await createSupabaseAnon().from("contact_messages").insert({
    full_name: v.fullName, email: v.email.toLowerCase(), phone: v.phone || null, subject: v.subject || null,
    message: v.message, locale: isLocale(localeRaw) ? localeRaw : "fr",
  });
  if (error) {
    console.error("[contact] insert failed:", error.code, error.message);
    return { ok: false, formError: "server" };
  }
  await notifyNewMessage({ fullName: v.fullName, email: v.email, subject: v.subject, message: v.message });
  return { ok: true };
}
