import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { PageHero } from "@/components/site/PageHero";
import { ContactForm } from "@/components/site/ContactForm";
import { MapEmbed } from "@/components/site/MapEmbed";
import { getDictionary, isLocale, lt } from "@/lib/i18n";
import { getSiteContent } from "@/lib/data";
import { telHref, whatsappHref } from "@/lib/site";

export const revalidate = 300;

export async function generateMetadata({ params }: PageProps<"/[locale]/contact">): Promise<Metadata> {
  const { locale } = await params;
  if (!isLocale(locale)) return {};
  const t = getDictionary(locale);
  return { title: t.contact.title, description: t.contact.subtitle, alternates: { canonical: `/${locale}/contact` } };
}

export default async function ContactPage({ params }: PageProps<"/[locale]/contact">) {
  const { locale } = await params;
  if (!isLocale(locale)) notFound();
  const t = getDictionary(locale);
  const { settings } = await getSiteContent();
  const h = settings.hotel;
  const info = lt(h.opening_info, locale);
  return (
    <>
      <PageHero eyebrow={t.home.contactEyebrow} title={t.contact.title} subtitle={t.contact.subtitle} />
      <section className="py-20 md:py-28">
        <div className="container-lux grid gap-16 lg:grid-cols-12">
          <div className="space-y-8 lg:col-span-4">
            <div><p className="field-label">{t.contact.address}</p><p className="font-serif text-2xl text-forest">{lt(h.address, locale)}</p></div>
            {h.phone && <div><p className="field-label">{t.contact.phone}</p><a className="font-serif text-2xl text-forest hover:text-gold-dark" href={telHref(h.phone)} dir="ltr">{h.phone_display || h.phone}</a></div>}
            {h.email && <div><p className="field-label">{t.contact.email}</p><a className="font-serif text-2xl text-forest hover:text-gold-dark break-all" href={`mailto:${h.email}`}>{h.email}</a></div>}
            {h.whatsapp && <div><p className="field-label">{t.contact.whatsapp}</p><a className="btn btn-forest" href={whatsappHref(h.whatsapp)} target="_blank" rel="noopener noreferrer">{t.common.whatsapp}</a></div>}
            {info && <div><p className="field-label">{t.contact.hours}</p><p className="whitespace-pre-line">{info}</p></div>}
            {!h.contact_verified && <p className="text-xs text-mist">{t.common.unverifiedContact}</p>}
          </div>
          <div className="lg:col-span-8">
            <h2 className="mb-10 text-4xl text-forest md:text-5xl">{t.contact.formTitle}</h2>
            <ContactForm locale={locale} t={{ contact: t.contact, validation: t.validation, booking: t.booking }} />
          </div>
        </div>
        <div className="container-lux mt-24">
          <MapEmbed query={h.maps_query} labels={{ load: t.contact.mapLoad, notice: t.contact.mapNotice, open: t.contact.openMaps, directions: t.common.directions }} />
        </div>
      </section>
    </>
  );
}
