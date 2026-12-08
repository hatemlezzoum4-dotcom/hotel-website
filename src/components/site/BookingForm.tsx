"use client";
import { useActionState, useMemo, useState } from "react";
import Link from "next/link";
import { submitBooking, type BookingState } from "@/app/actions/public";
import { bookingSchema, nightsBetween, toFieldErrors, type FieldErrors } from "@/lib/validation";
import { Field, Honeypot, errorText } from "./FormBits";
import { fmt, formatDate, formatPrice, type Locale } from "@/lib/i18n/config";
import { whatsappHref } from "@/lib/site";
import type { Dictionary } from "@/lib/i18n";

export interface BookingRoomOption { id: string; name: string; capacity: number | null; price: number | null; priceVerified: boolean }

type Props = {
  locale: Locale;
  t: Pick<Dictionary, "booking" | "validation" | "common">;
  rooms: BookingRoomOption[];
  limits: { maxGuests: number; maxRooms: number; maxNights: number };
  defaultRoomId?: string;
  whatsapp: string;
  today: string;
  enabled: boolean;
};

const initial: BookingState = { ok: false };

export function BookingForm({ locale, t, rooms, limits, defaultRoomId, whatsapp, today, enabled }: Props) {
  const [state, action, pending] = useActionState(submitBooking, initial);
  const [values, setValues] = useState({
    checkIn: "", checkOut: "", roomId: defaultRoomId && rooms.some((r) => r.id === defaultRoomId) ? defaultRoomId : rooms[0]?.id ?? "",
    guests: "1", roomsCount: "1", fullName: "", phone: "", email: "", special: "",
  });
  const [touched, setTouched] = useState<Record<string, boolean>>({});
  const [submitted, setSubmitted] = useState(false);

  const clientErrors: FieldErrors = useMemo(() => {
    const r = bookingSchema(limits, today).safeParse(values);
    const errs = r.success ? {} : toFieldErrors(r.error);
    const room = rooms.find((x) => x.id === values.roomId);
    if (room?.capacity && Number(values.guests) > room.capacity * Number(values.roomsCount || 1) && !errs.guests) errs.guests = "capacity";
    return errs;
  }, [values, limits, today, rooms]);

  const serverErrors = state.errors ?? {};
  const err = (k: keyof typeof values) => {
    const key = (submitted || touched[k] ? clientErrors[k] : undefined) ?? serverErrors[k];
    const room = rooms.find((x) => x.id === values.roomId);
    return errorText(key, t.validation, {
      n: key === "guests" ? limits.maxGuests : key === "rooms" ? limits.maxRooms : key === "maxNights" ? limits.maxNights
        : key === "capacity" ? (room?.capacity ?? 1) * Number(values.roomsCount || 1) : 0,
    });
  };
  const set = (k: keyof typeof values) => (e: React.ChangeEvent<HTMLInputElement | HTMLSelectElement | HTMLTextAreaElement>) =>
    setValues((v) => ({ ...v, [k]: e.target.value }));
  const blur = (k: string) => () => setTouched((x) => ({ ...x, [k]: true }));
  const a11y = (k: keyof typeof values) => ({ "aria-invalid": !!err(k) || undefined, "aria-describedby": err(k) ? `b-${k}-error` : undefined });

  const nights = values.checkIn && values.checkOut ? nightsBetween(values.checkIn, values.checkOut) : 0;
  const room = rooms.find((r) => r.id === values.roomId);
  const estimate = nights > 0 && room?.price ? room.price * nights * Number(values.roomsCount || 1) : null;

  if (state.ok && state.result) {
    const r = state.result;
    const msg = fmt(t.booking.whatsappMessage, { ref: r.reference, from: r.checkIn, to: r.checkOut });
    return (
      <div className="border border-gold/40 bg-white p-8 md:p-12" role="status" aria-live="polite">
        <p className="eyebrow mb-4">{t.booking.successTitle}</p>
        <h2 className="text-4xl text-forest md:text-5xl">{t.booking.successTitle}</h2>
        <p className="mt-5 max-w-xl text-charcoal/80">{fmt(t.booking.successText, { name: r.name })}</p>
        <div className="mt-8 inline-block border-s-2 border-gold bg-ivory px-6 py-4">
          <p className="text-xs font-semibold uppercase tracking-[0.2em] text-mist [:lang(ar)_&]:tracking-normal">{t.booking.reference}</p>
          <p className="mt-1 font-mono text-2xl tracking-wider text-forest" dir="ltr" data-testid="booking-reference">{r.reference}</p>
        </div>
        <p className="mt-3 text-sm text-mist">{t.booking.keepReference}</p>
        <p className="mt-6 border-t border-forest/10 pt-6 text-sm text-charcoal/70">{t.booking.notice}</p>
        <div className="mt-8 flex flex-wrap gap-3">
          {whatsapp && (
            <a className="btn btn-forest" href={whatsappHref(whatsapp, msg)} target="_blank" rel="noopener noreferrer">{t.booking.whatsappCta}</a>
          )}
          <Link href={`/${locale}`} className="btn btn-outline">{t.common.back}</Link>
        </div>
      </div>
    );
  }

  if (!enabled) return <p className="border border-gold/40 bg-white p-8 text-lg">{t.booking.disabled}</p>;

  const formErrorText = state.formError ? (state.formError === "disabled" ? t.booking.disabled : t.validation[state.formError]) : null;

  return (
    <form action={action} noValidate onSubmit={(e) => {
      setSubmitted(true);
      if (Object.keys(clientErrors).length) { e.preventDefault(); document.querySelector<HTMLElement>("[aria-invalid='true']")?.focus(); }
    }} className="relative space-y-12">
      <input type="hidden" name="locale" value={locale} />
      <Honeypot />
      <p className="border-s-2 border-gold bg-gold/10 px-5 py-4 text-sm text-forest" role="note">{t.booking.notice}</p>

      <fieldset>
        <legend className="mb-6 font-serif text-3xl text-forest">{t.booking.stay}</legend>
        <div className="grid gap-8 sm:grid-cols-2">
          <Field id="b-checkIn" label={t.booking.checkIn} error={err("checkIn")}>
            <input id="b-checkIn" name="checkIn" type="date" min={today} required className="field" value={values.checkIn} onChange={set("checkIn")} onBlur={blur("checkIn")} {...a11y("checkIn")} />
          </Field>
          <Field id="b-checkOut" label={t.booking.checkOut} error={err("checkOut")}>
            <input id="b-checkOut" name="checkOut" type="date" min={values.checkIn || today} required className="field" value={values.checkOut} onChange={set("checkOut")} onBlur={blur("checkOut")} {...a11y("checkOut")} />
          </Field>
          <Field id="b-roomId" label={t.booking.room} error={err("roomId")} className="sm:col-span-2">
            <select id="b-roomId" name="roomId" required className="field" value={values.roomId} onChange={set("roomId")} onBlur={blur("roomId")} {...a11y("roomId")}>
              {rooms.map((r) => (
                <option key={r.id} value={r.id}>
                  {r.name}{r.price ? ` — ${formatPrice(r.price, locale)}${t.common.perNight}${r.priceVerified ? "" : ` (${t.common.toConfirm})`}` : ""}
                </option>
              ))}
            </select>
          </Field>
          <Field id="b-guests" label={t.booking.guests} error={err("guests")}>
            <input id="b-guests" name="guests" type="number" inputMode="numeric" min={1} max={limits.maxGuests} required className="field" value={values.guests} onChange={set("guests")} onBlur={blur("guests")} {...a11y("guests")} />
          </Field>
          <Field id="b-roomsCount" label={t.booking.roomsCount} error={err("roomsCount")}>
            <input id="b-roomsCount" name="roomsCount" type="number" inputMode="numeric" min={1} max={limits.maxRooms} required className="field" value={values.roomsCount} onChange={set("roomsCount")} onBlur={blur("roomsCount")} {...a11y("roomsCount")} />
          </Field>
        </div>
        {nights > 0 && (
          <div className="mt-8 flex flex-wrap items-baseline justify-between gap-3 border-y border-forest/10 py-4 text-sm" aria-live="polite">
            <span>{formatDate(values.checkIn, locale)} → {formatDate(values.checkOut, locale)} · {fmt(t.booking.nights, { n: nights })}</span>
            {estimate !== null && (
              <span className="text-forest"><span className="text-mist">{t.booking.estimate} : </span><strong>{formatPrice(estimate, locale)}</strong></span>
            )}
          </div>
        )}
        {estimate !== null && nights > 0 && <p className="mt-2 text-xs text-mist">{t.booking.estimateNote}</p>}
      </fieldset>

      <fieldset>
        <legend className="mb-6 font-serif text-3xl text-forest">{t.booking.guest}</legend>
        <div className="grid gap-8 sm:grid-cols-2">
          <Field id="b-fullName" label={t.booking.fullName} error={err("fullName")} className="sm:col-span-2">
            <input id="b-fullName" name="fullName" autoComplete="name" required maxLength={120} className="field" value={values.fullName} onChange={set("fullName")} onBlur={blur("fullName")} {...a11y("fullName")} />
          </Field>
          <Field id="b-phone" label={t.booking.phone} error={err("phone")}>
            <input id="b-phone" name="phone" type="tel" autoComplete="tel" dir="ltr" required className="field text-start" value={values.phone} onChange={set("phone")} onBlur={blur("phone")} {...a11y("phone")} />
          </Field>
          <Field id="b-email" label={t.booking.email} error={err("email")}>
            <input id="b-email" name="email" type="email" autoComplete="email" dir="ltr" required className="field text-start" value={values.email} onChange={set("email")} onBlur={blur("email")} {...a11y("email")} />
          </Field>
          <Field id="b-special" label={t.booking.special} error={err("special")} className="sm:col-span-2">
            <textarea id="b-special" name="special" rows={4} maxLength={2000} className="field resize-y" value={values.special} onChange={set("special")} onBlur={blur("special")} {...a11y("special")} />
          </Field>
        </div>
      </fieldset>

      {formErrorText && <p className="border border-red-200 bg-red-50 px-5 py-4 text-red-800" role="alert">{formErrorText}</p>}
      <button type="submit" className="btn btn-gold w-full sm:w-auto" disabled={pending}>
        {pending ? t.booking.submitting : t.booking.submit}
      </button>
    </form>
  );
}
