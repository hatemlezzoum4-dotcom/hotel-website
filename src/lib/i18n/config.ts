export const locales = ["fr", "ar", "en"] as const;
export type Locale = (typeof locales)[number];
export const defaultLocale: Locale = "fr";
export const isLocale = (v: string | undefined | null): v is Locale => !!v && (locales as readonly string[]).includes(v);
export const dirOf = (l: Locale) => (l === "ar" ? "rtl" : "ltr");
export const htmlLang: Record<Locale, string> = { fr: "fr-DZ", ar: "ar-DZ", en: "en" };
export const intlLocale: Record<Locale, string> = { fr: "fr-FR", ar: "ar-DZ", en: "en-GB" };

/** Localised text stored in the database as {"fr","ar","en"}. */
export type LText = Partial<Record<Locale, string>>;

/** Pick a translation with French fallback (default language). */
export function lt(value: LText | null | undefined, locale: Locale): string {
  if (!value) return "";
  return value[locale]?.trim() || value.fr?.trim() || value.en?.trim() || value.ar?.trim() || "";
}

/** Simple `{name}` interpolation. */
export function fmt(template: string, vars: Record<string, string | number>): string {
  return template.replace(/\{(\w+)\}/g, (_, k) => (k in vars ? String(vars[k]) : `{${k}}`));
}

export function formatPrice(amount: number, locale: Locale, currency = "DZD"): string {
  const n = new Intl.NumberFormat(intlLocale[locale], { maximumFractionDigits: 0 }).format(amount);
  const unit = currency === "DZD" ? (locale === "ar" ? "دج" : "DA") : currency;
  return `${n} ${unit}`;
}

export function formatDate(d: string | Date, locale: Locale, opts: Intl.DateTimeFormatOptions = { dateStyle: "medium" }) {
  // Date-only values are anchored at noon UTC; times are always shown in the hotel's time zone.
  const date = typeof d === "string" ? new Date(d.length === 10 ? `${d}T12:00:00Z` : d) : d;
  return new Intl.DateTimeFormat(intlLocale[locale], { timeZone: "Africa/Algiers", ...opts }).format(date);
}
