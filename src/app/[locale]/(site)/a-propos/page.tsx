import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { PageHero } from "@/components/site/PageHero";
import { RevealScope } from "@/components/site/Motion";
import { getDictionary, isLocale, lt } from "@/lib/i18n";
import { getSiteContent } from "@/lib/data";

export const revalidate = 300;

export async function generateMetadata({ params }: PageProps<"/[locale]/a-propos">): Promise<Metadata> {
  const { locale } = await params;
  if (!isLocale(locale)) return {};
  const t = getDictionary(locale);
  return { title: t.about.title, description: t.about.subtitle, alternates: { canonical: `/${locale}/a-propos` } };
}

export default async function AboutPage({ params }: PageProps<"/[locale]/a-propos">) {
  const { locale } = await params;
  if (!isLocale(locale)) notFound();
  const t = getDictionary(locale);
  const { settings } = await getSiteContent();
  const a = settings.about;
  const sections = (["welcome", "philosophy", "hospitality", "comfort", "location", "experience"] as const)
    .map((k) => ({ k, title: t.about[k], body: lt(a[k], locale) }))
    .filter((s) => s.body);
  return (
    <>
      <PageHero eyebrow={settings.hotel.name} title={t.about.title} subtitle={t.about.subtitle} />
      <RevealScope>
        <section className="py-24 md:py-36">
          <div className="container-lux">
            {sections.map((s, i) => (
              <article key={s.k} className="grid gap-6 border-t border-forest/10 py-14 md:grid-cols-12 md:py-20">
                <p data-reveal="fade" className="font-serif text-6xl text-gold/70 md:col-span-2" aria-hidden>{String(i + 1).padStart(2, "0")}</p>
                <h2 data-reveal className="text-4xl text-forest md:col-span-4 md:text-5xl">{s.title}</h2>
                <p data-reveal data-delay="0.1" className="whitespace-pre-line text-lg text-charcoal/80 md:col-span-6 md:text-xl">{s.body}</p>
              </article>
            ))}
            <div className="border-t border-forest/10 pt-14 text-center">
              <Link href={`/${locale}/reservation`} className="btn btn-gold">{t.hero.book}</Link>
            </div>
          </div>
        </section>
      </RevealScope>
    </>
  );
}
