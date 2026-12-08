import { notFound } from "next/navigation";
import { Nav } from "@/components/site/Nav";
import { Footer } from "@/components/site/Footer";
import { SmoothScroll } from "@/components/site/Motion";
import { getDictionary, isLocale } from "@/lib/i18n";
import { getSiteContent } from "@/lib/data";
import { HotelJsonLd } from "@/components/site/JsonLd";

export default async function SiteLayout({ children, params }: LayoutProps<"/[locale]">) {
  const { locale } = await params;
  if (!isLocale(locale)) notFound();
  const t = getDictionary(locale);
  const { settings } = await getSiteContent();
  return (
    <>
      <SmoothScroll />
      <Nav locale={locale} t={{ nav: t.nav, languages: t.languages, common: t.common }} />
      <main id="main">{children}</main>
      <Footer locale={locale} t={t} settings={settings} />
      <HotelJsonLd settings={settings} locale={locale} />
    </>
  );
}
