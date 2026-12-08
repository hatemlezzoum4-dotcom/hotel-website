import type { Metadata } from "next";
import Image from "next/image";
import Link from "next/link";
import { notFound } from "next/navigation";
import { PageHero } from "@/components/site/PageHero";
import { RevealScope } from "@/components/site/Motion";
import { ArtPlaceholder } from "@/components/site/ArtPlaceholder";
import { formatPrice, getDictionary, isLocale, lt } from "@/lib/i18n";
import { getSiteContent } from "@/lib/data";
import { telHref } from "@/lib/site";

export const revalidate = 300;

export async function generateMetadata({ params }: PageProps<"/[locale]/restaurant">): Promise<Metadata> {
  const { locale } = await params;
  if (!isLocale(locale)) return {};
  const t = getDictionary(locale);
  return { title: t.restaurant.title, description: t.restaurant.subtitle, alternates: { canonical: `/${locale}/restaurant` } };
}

export default async function RestaurantPage({ params }: PageProps<"/[locale]/restaurant">) {
  const { locale } = await params;
  if (!isLocale(locale)) notFound();
  const t = getDictionary(locale);
  const { settings, menuCategories, menuItems, galleryImages, galleryCategories } = await getSiteContent();
  const r = settings.restaurant;
  const hours = lt(r.hours, locale);
  const catSlug = (id: string | null) => galleryCategories.find((c) => c.id === id)?.slug;
  const photos = galleryImages.filter((g) => ["restaurant", "cuisine"].includes(catSlug(g.category_id) ?? "")).slice(0, 3);
  const categories = menuCategories.map((c) => ({ ...c, items: menuItems.filter((m) => m.category_id === c.id) })).filter((c) => c.items.length);

  return (
    <>
      <PageHero eyebrow={t.home.restaurantEyebrow} title={t.restaurant.title} subtitle={t.restaurant.subtitle} />
      <RevealScope>
        <section className="py-24 md:py-32">
          <div className="container-lux grid gap-16 lg:grid-cols-12">
            <div className="lg:col-span-5">
              <p data-reveal className="font-serif text-3xl leading-snug text-forest md:text-4xl">{lt(r.intro, locale)}</p>
              <dl data-reveal="stagger" className="mt-12 grid grid-cols-2 gap-px bg-forest/10">
                {[[t.restaurant.lunch, r.lunch_price], [t.restaurant.dinner, r.dinner_price]].map(([label, price]) => (
                  <div key={String(label)} className="bg-ivory p-6">
                    <dt className="field-label">{label}</dt>
                    <dd className="font-serif text-3xl text-forest">{price ? formatPrice(Number(price), locale) : "—"}</dd>
                    <dd className="mt-1 text-xs text-mist">{t.restaurant.mealPrice}</dd>
                  </div>
                ))}
              </dl>
              {!r.prices_verified && <p className="mt-3 text-xs text-gold-dark">{t.common.indicativePrice}</p>}
              <div data-reveal className="mt-10">
                <p className="field-label">{t.restaurant.hours}</p>
                <p className="text-lg">{hours || <span className="text-mist">{t.restaurant.hoursToConfirm}</span>}</p>
              </div>
              <div data-reveal className="mt-10 flex flex-wrap gap-3">
                {settings.hotel.phone && <a href={telHref(settings.hotel.phone)} className="btn btn-forest">{t.restaurant.reserveTable}</a>}
                <Link href={`/${locale}/contact`} className="btn btn-outline">{t.nav.contact}</Link>
              </div>
            </div>
            <div className="grid grid-cols-2 gap-4 lg:col-span-6 lg:col-start-7">
              {[0, 1, 2].map((i) => {
                const p = photos[i];
                const cls = i === 0 ? "col-span-2 aspect-[16/10]" : "aspect-square";
                return (
                  <div key={i} data-reveal="clip" data-delay={String(i * 0.12)} className={`relative overflow-hidden ${cls}`}>
                    {p ? <Image src={p.url} alt={lt(p.alt, locale)} fill sizes="(min-width:1024px) 40vw, 100vw" className="object-cover" />
                      : <ArtPlaceholder label={t.common.photoComing} variant={i === 0 ? "table" : "arch"} className="absolute inset-0" />}
                  </div>
                );
              })}
            </div>
          </div>
        </section>

        <section className="on-dark bg-forest-900 py-24 text-ivory md:py-32 grain relative">
          <div className="container-lux">
            <p data-reveal="fade" className="eyebrow mb-5">{t.home.restaurantEyebrow}</p>
            <h2 data-reveal className="text-5xl md:text-7xl">{t.restaurant.menu}</h2>
            {categories.length === 0 ? (
              <p data-reveal className="mt-10 max-w-xl text-lg text-ivory/70">{t.restaurant.menuEmpty}</p>
            ) : (
              <div className="mt-16 grid gap-16 lg:grid-cols-2">
                {categories.map((c) => (
                  <div key={c.id} data-reveal>
                    <h3 className="border-b border-gold/30 pb-4 font-serif text-3xl text-gold">{lt(c.name, locale)}</h3>
                    {lt(c.description, locale) && <p className="mt-3 text-sm text-ivory/60">{lt(c.description, locale)}</p>}
                    <ul className="mt-6 space-y-6">
                      {c.items.map((m) => (
                        <li key={m.id} className="flex gap-5">
                          {m.image_url && (
                            <div className="relative h-20 w-20 shrink-0 overflow-hidden"><Image src={m.image_url} alt={lt(m.name, locale)} fill sizes="80px" className="object-cover" /></div>
                          )}
                          <div className="flex-1">
                            <div className="flex items-baseline gap-3">
                              <span className="font-serif text-2xl">{lt(m.name, locale)}</span>
                              <span className="flex-1 border-b border-dotted border-ivory/20" aria-hidden />
                              {m.price !== null && <span className="text-gold">{formatPrice(m.price, locale)}</span>}
                            </div>
                            {lt(m.description, locale) && <p className="mt-1 text-sm text-ivory/60">{lt(m.description, locale)}</p>}
                          </div>
                        </li>
                      ))}
                    </ul>
                  </div>
                ))}
              </div>
            )}
          </div>
        </section>
      </RevealScope>
    </>
  );
}
