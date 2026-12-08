import Link from "next/link";
import { Logo } from "./Logo";
import type { Dictionary, Locale } from "@/lib/i18n";
import { lt } from "@/lib/i18n";
import type { SiteSettings } from "@/lib/types";
import { telHref, whatsappHref } from "@/lib/site";

export function Footer({ locale, t, settings }: { locale: Locale; t: Dictionary; settings: SiteSettings }) {
  const h = settings.hotel;
  const socials = Object.entries(settings.social).filter(([, v]) => v);
  const year = new Date().getFullYear();
  const links: [string, string][] = [
    ["", t.nav.home], ["/chambres", t.nav.rooms], ["/restaurant", t.nav.restaurant],
    ["/galerie", t.nav.gallery], ["/a-propos", t.nav.about], ["/contact", t.nav.contact], ["/reservation", t.nav.book],
  ];
  return (
    <footer className="on-dark relative overflow-hidden bg-forest-950 text-ivory/80">
      <div className="gold-rule opacity-60" />
      <div className="container-lux grid gap-12 py-20 md:grid-cols-12">
        <div className="md:col-span-5">
          <Logo />
          <p className="mt-6 max-w-sm font-serif text-2xl leading-snug text-ivory">{t.footer.tagline}</p>
          <p className="mt-4 text-sm text-ivory/60" lang="ar" dir="rtl">{h.name_ar}</p>
        </div>
        <div className="md:col-span-3">
          <h2 className="eyebrow mb-5">{t.footer.explore}</h2>
          <ul className="space-y-2.5 text-sm">
            {links.map(([p, label]) => (
              <li key={p}><Link className="transition-colors hover:text-gold" href={`/${locale}${p}`}>{label}</Link></li>
            ))}
          </ul>
        </div>
        <div className="md:col-span-4">
          <h2 className="eyebrow mb-5">{t.footer.contact}</h2>
          <address className="space-y-2.5 text-sm not-italic">
            <p>{lt(h.address, locale)}</p>
            {h.phone && <p><a className="hover:text-gold" href={telHref(h.phone)} dir="ltr">{h.phone_display || h.phone}</a></p>}
            {h.email && <p><a className="hover:text-gold" href={`mailto:${h.email}`}>{h.email}</a></p>}
            {h.whatsapp && <p><a className="hover:text-gold" href={whatsappHref(h.whatsapp)} target="_blank" rel="noopener noreferrer">WhatsApp</a></p>}
            {!h.contact_verified && <p className="text-xs text-ivory/45">{t.common.unverifiedContact}</p>}
          </address>
          {socials.length > 0 && (
            <>
              <h2 className="eyebrow mt-8 mb-4">{t.footer.follow}</h2>
              <ul className="flex flex-wrap gap-4 text-sm capitalize">
                {socials.map(([k, v]) => (
                  <li key={k}><a className="hover:text-gold" href={v} target="_blank" rel="noopener noreferrer">{k}</a></li>
                ))}
              </ul>
            </>
          )}
        </div>
      </div>
      <div className="border-t border-ivory/10">
        <div className="container-lux flex flex-col items-start justify-between gap-3 py-6 text-xs text-ivory/50 sm:flex-row sm:items-center">
          <p>© {year} {h.name}. {t.footer.rights}</p>
          <Link href={`/${locale}/admin`} className="hover:text-gold" rel="nofollow">{t.footer.staff}</Link>
        </div>
      </div>
    </footer>
  );
}
