import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { RevealScope } from "@/components/site/Motion";
import { RoomShowcase } from "@/components/site/RoomShowcase";
import { PriceTag, RoomCard } from "@/components/site/Bits";
import { fmt, getDictionary, isLocale, lt } from "@/lib/i18n";
import { getSiteContent } from "@/lib/data";
import { seedRooms } from "@/lib/seed";

export const revalidate = 300;

export async function generateStaticParams() {
  return seedRooms.map((r) => ({ slug: r.slug }));
}

export async function generateMetadata({ params }: PageProps<"/[locale]/chambres/[slug]">): Promise<Metadata> {
  const { locale, slug } = await params;
  if (!isLocale(locale)) return {};
  const { rooms } = await getSiteContent();
  const room = rooms.find((r) => r.slug === slug);
  if (!room) return {};
  const photo = room.room_images?.find((i) => i.kind === "photo");
  return {
    title: lt(room.name, locale),
    description: lt(room.short_description, locale),
    alternates: { canonical: `/${locale}/chambres/${slug}` },
    openGraph: photo ? { images: [{ url: photo.url }] } : undefined,
  };
}

export default async function RoomPage({ params }: PageProps<"/[locale]/chambres/[slug]">) {
  const { locale, slug } = await params;
  if (!isLocale(locale)) notFound();
  const t = getDictionary(locale);
  const { rooms } = await getSiteContent();
  const room = rooms.find((r) => r.slug === slug);
  if (!room) notFound();
  const name = lt(room.name, locale);
  const others = rooms.filter((r) => r.id !== room.id);
  const amenities = room.amenities.map((a) => lt(a, locale)).filter(Boolean);
  const beds = lt(room.bed_info, locale);

  return (
    <RevealScope>
      <section className="on-dark relative bg-forest-900 pt-36 pb-16 text-ivory md:pt-44">
        <div className="container-lux">
          <Link href={`/${locale}/chambres`} className="text-xs uppercase tracking-[0.25em] text-gold hover:text-gold-light [:lang(ar)_&]:tracking-normal">
            <span className="inline-block rtl:rotate-180">←</span> {t.rooms.title}
          </Link>
          <div className="mt-8 flex flex-wrap items-end justify-between gap-8">
            <div>
              <p className="eyebrow mb-4">{t.rooms.categories[room.category]}</p>
              <h1 className="text-5xl md:text-8xl">{name}</h1>
            </div>
            <PriceTag amount={room.price_per_night} verified={room.price_verified} locale={locale} t={t} size="lg" dark />
          </div>
        </div>
      </section>

      <section className="py-16 md:py-24">
        <div className="container-lux grid gap-14 lg:grid-cols-12">
          <div className="lg:col-span-8" data-reveal="fade">
            <RoomShowcase images={room.room_images ?? []} panoramaUrl={room.panorama_url} modelUrl={room.model_url} roomName={name} locale={locale}
              labels={{ photos: t.rooms.photos, view360: t.rooms.view360, view3d: t.rooms.view3d, viewerHint: t.rooms.viewerHint, hotspotsHint: t.rooms.hotspotsHint, photoComing: t.common.photoComing, previous: t.common.previous, next: t.common.next }} />
            <p className="mt-4 text-xs text-mist">{t.rooms.notice3d}</p>
            <div className="mt-14 max-w-2xl">
              <p data-reveal className="font-serif text-3xl leading-snug text-forest">{lt(room.short_description, locale)}</p>
              <p data-reveal className="mt-6 whitespace-pre-line text-lg text-charcoal/80">{lt(room.description, locale)}</p>
            </div>
          </div>
          <aside className="lg:col-span-4">
            <div className="sticky top-28 border border-forest/10 bg-white p-8">
              <dl className="divide-y divide-forest/10">
                <div className="pb-5">
                  <dt className="field-label">{t.rooms.capacity}</dt>
                  <dd className="text-lg">{room.capacity ? fmt(t.rooms.persons, { n: room.capacity }) : t.common.toConfirm}</dd>
                </div>
                <div className="py-5">
                  <dt className="field-label">{t.rooms.beds}</dt>
                  <dd className="text-lg">{beds || <span className="text-mist">{t.common.toConfirm}</span>}</dd>
                </div>
                <div className="py-5">
                  <dt className="field-label">{t.rooms.breakfast}</dt>
                  <dd className="text-lg">
                    {room.breakfast_included === null ? <span className="text-mist">{t.common.toConfirm}</span> : room.breakfast_included ? t.rooms.breakfastIncluded : t.rooms.breakfastNotIncluded}
                    {lt(room.breakfast_info, locale) && <span className="mt-1 block text-sm text-mist">{lt(room.breakfast_info, locale)}</span>}
                  </dd>
                </div>
                <div className="py-5">
                  <dt className="field-label">{t.rooms.amenities}</dt>
                  <dd>
                    {amenities.length ? (
                      <ul className="mt-1 space-y-2">{amenities.map((a) => <li key={a} className="flex items-center gap-3"><span aria-hidden className="h-1.5 w-1.5 rotate-45 bg-gold" />{a}</li>)}</ul>
                    ) : <span className="text-sm text-mist">{t.rooms.noAmenities}</span>}
                  </dd>
                </div>
                <div className="pt-5">
                  <dt className="field-label">{t.rooms.price}</dt>
                  <dd><PriceTag amount={room.price_per_night} verified={room.price_verified} locale={locale} t={t} /></dd>
                </div>
              </dl>
              <Link href={`/${locale}/reservation?chambre=${room.slug}`} className="btn btn-gold mt-8 w-full">{t.rooms.request}</Link>
            </div>
          </aside>
        </div>
      </section>

      {others.length > 0 && (
        <section className="bg-ivory-200/60 py-24">
          <div className="container-lux">
            <h2 data-reveal className="mb-14 text-4xl text-forest md:text-5xl">{t.rooms.others}</h2>
            <div className="grid gap-16 md:grid-cols-2">
              {others.slice(0, 2).map((r, i) => <RoomCard key={r.id} room={r} locale={locale} t={t} index={i} />)}
            </div>
          </div>
        </section>
      )}
    </RevealScope>
  );
}
