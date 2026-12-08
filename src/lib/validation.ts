import { z } from "zod";

/** Error codes are dictionary keys under `validation`, translated in the UI. */
export type VKey =
  | "required" | "email" | "phone" | "tooShort" | "tooLong" | "date" | "datePast" | "checkoutAfter"
  | "maxNights" | "guests" | "rooms" | "capacity" | "room";

export interface BookingLimits { maxGuests: number; maxRooms: number; maxNights: number }

/** Today's date in Algeria (UTC+1, no DST) as YYYY-MM-DD. */
export function todayInAlgeria(now = new Date()): string {
  return new Intl.DateTimeFormat("en-CA", { timeZone: "Africa/Algiers", year: "numeric", month: "2-digit", day: "2-digit" }).format(now);
}
export function nightsBetween(a: string, b: string): number {
  return Math.round((Date.parse(`${b}T00:00:00Z`) - Date.parse(`${a}T00:00:00Z`)) / 86_400_000);
}
const isoDate = /^\d{4}-\d{2}-\d{2}$/;
const validDate = (s: string) => isoDate.test(s) && !Number.isNaN(Date.parse(`${s}T00:00:00Z`)) && new Date(`${s}T00:00:00Z`).toISOString().startsWith(s);
const phoneRe = /^\+?[0-9 ().-]{6,25}$/;
const emailRe = /^[^@\s]+@[^@\s]+\.[^@\s]{2,}$/;

const text = (min: number, max: number) =>
  z.string().trim().min(1, "required").min(min, "tooShort").max(max, "tooLong");

export function bookingSchema(limits: BookingLimits, today = todayInAlgeria()) {
  return z
    .object({
      checkIn: z.string().trim().min(1, "required").refine(validDate, "date").refine((d) => d >= today, "datePast"),
      checkOut: z.string().trim().min(1, "required").refine(validDate, "date"),
      roomId: z.string().trim().min(1, "room"),
      guests: z.coerce.number().int("guests").min(1, "guests").max(limits.maxGuests, "guests"),
      roomsCount: z.coerce.number().int("rooms").min(1, "rooms").max(limits.maxRooms, "rooms"),
      fullName: text(2, 120),
      phone: z.string().trim().min(1, "required").regex(phoneRe, "phone").refine((p) => p.replace(/\D/g, "").length >= 8, "phone"),
      email: z.string().trim().min(1, "required").max(254, "tooLong").regex(emailRe, "email"),
      special: z.string().trim().max(2000, "tooLong").optional().default(""),
    })
    .superRefine((v, ctx) => {
      if (validDate(v.checkIn) && validDate(v.checkOut)) {
        const n = nightsBetween(v.checkIn, v.checkOut);
        if (n < 1) ctx.addIssue({ code: "custom", path: ["checkOut"], message: "checkoutAfter" });
        else if (n > limits.maxNights) ctx.addIssue({ code: "custom", path: ["checkOut"], message: "maxNights" });
      }
    });
}
export type BookingInput = z.infer<ReturnType<typeof bookingSchema>>;

export const contactSchema = z.object({
  fullName: text(2, 120),
  email: z.string().trim().min(1, "required").max(254, "tooLong").regex(emailRe, "email"),
  phone: z.string().trim().max(30, "tooLong").refine((p) => p === "" || (phoneRe.test(p) && p.replace(/\D/g, "").length >= 8), "phone").optional().default(""),
  subject: z.string().trim().max(200, "tooLong").optional().default(""),
  message: text(10, 4000),
});
export type ContactInput = z.infer<typeof contactSchema>;

export type FieldErrors = Partial<Record<string, VKey>>;
export function toFieldErrors(error: z.ZodError): FieldErrors {
  const out: FieldErrors = {};
  for (const issue of error.issues) {
    const key = String(issue.path[0] ?? "form");
    if (!out[key]) out[key] = issue.message as VKey;
  }
  return out;
}

const ALPHABET = "ABCDEFGHJKLMNPQRSTUVWXYZ23456789";
/** e.g. ES-261208-K7Q2M — date of request + 5 random chars (≈33 million combinations per day). */
export function generateReference(now = new Date(), random: () => number = cryptoRandom): string {
  const d = todayInAlgeria(now).replace(/-/g, "").slice(2);
  let s = "";
  for (let i = 0; i < 5; i++) s += ALPHABET[Math.floor(random() * ALPHABET.length)];
  return `ES-${d}-${s}`;
}
function cryptoRandom() {
  const a = new Uint32Array(1);
  globalThis.crypto.getRandomValues(a);
  return a[0] / 2 ** 32;
}
