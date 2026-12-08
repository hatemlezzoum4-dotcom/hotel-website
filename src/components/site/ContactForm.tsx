"use client";
import { useActionState, useMemo, useState } from "react";
import { submitContact, type ContactState } from "@/app/actions/public";
import { contactSchema, toFieldErrors } from "@/lib/validation";
import { Field, Honeypot, errorText } from "./FormBits";
import type { Dictionary } from "@/lib/i18n";

export function ContactForm({ locale, t }: { locale: string; t: Pick<Dictionary, "contact" | "validation" | "booking"> }) {
  const [state, action, pending] = useActionState(submitContact, { ok: false } as ContactState);
  const [v, setV] = useState({ fullName: "", email: "", phone: "", subject: "", message: "" });
  const [touched, setTouched] = useState<Record<string, boolean>>({});
  const [submitted, setSubmitted] = useState(false);
  const errs = useMemo(() => { const r = contactSchema.safeParse(v); return r.success ? {} : toFieldErrors(r.error); }, [v]);
  const err = (k: keyof typeof v) => errorText((submitted || touched[k] ? errs[k] : undefined) ?? state.errors?.[k], t.validation);
  const props = (k: keyof typeof v) => ({
    id: `c-${k}`, name: k, value: v[k], className: "field",
    onChange: (e: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement>) => setV((x) => ({ ...x, [k]: e.target.value })),
    onBlur: () => setTouched((x) => ({ ...x, [k]: true })),
    "aria-invalid": !!err(k) || undefined, "aria-describedby": err(k) ? `c-${k}-error` : undefined,
  });

  if (state.ok) return <p className="border border-gold/40 bg-white p-8 text-lg text-forest" role="status">{t.contact.success}</p>;
  return (
    <form action={action} noValidate className="relative grid gap-8 sm:grid-cols-2" onSubmit={(e) => {
      setSubmitted(true);
      if (Object.keys(errs).length) { e.preventDefault(); document.querySelector<HTMLElement>("form [aria-invalid='true']")?.focus(); }
    }}>
      <input type="hidden" name="locale" value={locale} />
      <Honeypot />
      <Field id="c-fullName" label={t.contact.name} error={err("fullName")}><input {...props("fullName")} autoComplete="name" required /></Field>
      <Field id="c-email" label={t.booking.email} error={err("email")}><input {...props("email")} type="email" autoComplete="email" dir="ltr" required /></Field>
      <Field id="c-phone" label={t.booking.phone} error={err("phone")}><input {...props("phone")} type="tel" autoComplete="tel" dir="ltr" /></Field>
      <Field id="c-subject" label={t.contact.subject} error={err("subject")}><input {...props("subject")} /></Field>
      <Field id="c-message" label={t.contact.message} error={err("message")} className="sm:col-span-2"><textarea {...props("message")} rows={5} required /></Field>
      {state.formError && <p className="border border-red-200 bg-red-50 px-5 py-4 text-red-800 sm:col-span-2" role="alert">{t.validation[state.formError === "disabled" ? "server" : state.formError]}</p>}
      <div className="sm:col-span-2">
        <button type="submit" className="btn btn-forest" disabled={pending}>{pending ? t.contact.sending : t.contact.send}</button>
      </div>
    </form>
  );
}
