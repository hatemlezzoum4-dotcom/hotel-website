import type { Locale } from "@/lib/i18n";
import { lt } from "@/lib/i18n";
import type { SiteSettings } from "@/lib/types";
import { siteUrl } from "@/lib/site";

/** Structured data limited to verified/known facts (name, address, contact). */
export function HotelJsonLd({ settings, locale }: { settings: SiteSettings; locale: Locale }) {
  const h = settings.hotel;
  const data = {
    "@context": "https://schema.org",
    "@type": "Hotel",
    name: h.name,
    alternateName: h.name_ar,
    url: `${siteUrl()}/${locale}`,
    address: {
      "@type": "PostalAddress",
      streetAddress: "01 Rue Mohamed Lazzouni",
      addressLocality: "Douéra",
      addressRegion: "Alger",
      addressCountry: "DZ",
    },
    ...(h.contact_verified && h.phone ? { telephone: h.phone } : {}),
    ...(h.contact_verified && h.email ? { email: h.email } : {}),
    description: lt(settings.home.intro_text, locale),
  };
  return <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(data).replace(/</g, "\\u003c") }} />;
}
