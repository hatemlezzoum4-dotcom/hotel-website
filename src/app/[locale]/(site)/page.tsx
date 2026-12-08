import Link from "next/link";
import Image from "next/image";
import { notFound } from "next/navigation";
import { Hero } from "@/components/site/Hero";
import { RevealScope } from "@/components/site/Motion";
import { ArtPlaceholder } from "@/components/site/ArtPlaceholder";
import { FeatureIcon, RoomCard, SectionHeading } from "@/components/site/Bits";
import { Gallery } from "@/components/site/Gallery";
import { MapEmbed } from "@/components/site/MapEmbed";
import { Emblem } from "@/components/site/Logo";
import { formatPrice, getDictionary, isLocale, lt } from "@/lib/i18n";
import { getSiteContent } from "@/lib/data";
import { telHref, whatsappHref } from "@/lib/site";

export const revalidate = 300;

export default async function HomePage({ params }: PageProps<"/[locale]">) {
  const { locale } = await params;
  if (!isLocale(locale)) notFound();
  const t = getDictionary(locale);
  const { settings, rooms, galleryImages, galleryCategories } = await getSiteContent();
  const h = settings.hotel;
  const r = settings.restaurant;
  const features = settings.features.items.filter((f) => f.verified);
  const restaurantPhoto = galleryImages.find((g) => galleryCategories.find((c) => c.id === g.category_id)?.slug === "restaurant");
  const introPhoto = galleryImages.find((g) => galleryCategories.find((c) => c.id === g.category_id)?.slug === "exterieur") ?? galleryImages[0];

  return (
    <>
      <Hero locale={locale} name={h.name} nameAr={h.name_ar} title={lt(settings.home.hero_title, locale)}
        subtitle={lt(settings.home.hero_subtitle, locale)} labels={t.hero} />

      <RevealScope>
        {/* Introduction */}
        <section id="decouvrir" className="relative overflow-hidden py-28 md:py-40">
          <Emblem className="pointer-events-none absolute -top-10 end-[-6rem] h-[34rem] w-[30rem] text-gold/[0.08]" />
          <div className="container-lux grid items-center gap-16 lg:grid-cols-12">
            <div className="lg:col-span-6">
              <p data-reveal="fade" className="eyebrow mb-6">{t.home.introEyebrow}</p>
              <h2 data-reveal className="text-5xl leading-[1.02] text-forest md:text-7xl">{lt(settings.home.intro_title, locale)}</h2>
              <div data-reveal data-delay="0.1" className="mt-8 h-px w-24 bg-gold" />
              <p data-reveal data-delay="0.15" className="mt-8 max-w-xl text-lg text-charcoal/80 md:text-xl">{lt(settings.home.intro_text, locale)}</p>
              <div data-reveal data-delay="0.2" className="mt-10 flex flex-wrap gap-6">
                <Link href={`/${locale}/a-propos`} className="link-lux">{t.nav.about}</Link>
                <Link href={`/${locale}/chambres`} className="link-lux">{t.nav.rooms}</Link>
              </div>
            </div>
            <div className="relative lg:col-span-6">
              <div data-reveal="clip" className="relative aspect-[4/5] overflow-hidden">
                <div data-parallax="14" className="absolute -inset-y-[10%] inset-x-0">
                  {introPhoto ? (
                    <Image src={introPhoto.url} alt={lt(introPhoto.alt, locale)} fill sizes="(min-width:1024px) 50vw, 100vw" className="object-cover" />
                  ) : (
                    <ArtPlaceholder label={t.common.photoComing} className="h-full w-full" />
                  )}
                </div>
              </div>
              <div data-reveal data-delay="0.3" className="absolute -bottom-8 start-[-1.5rem] hidden bg-forest px-8 py-7 text-ivory shadow-2xl md:block">
                <p className="eyebrow mb-2 text-gold">{t.contact.address}</p>
                <p className="max-w-[15rem] font-serif text-xl leading-snug">{lt(h.address, locale)}</p>
              </div>
            </div>
          </div>
        </section>

        {/* Rooms */}
        <section className="bg-ivory-200/60 py-28 md:py-36">
          <div className="container-lux">
            <div className="flex flex-wrap items-end justify-between gap-8">
              <SectionHeading eyebrow={t.home.roomsEyebrow} title={t.home.roomsTitle} text={t.home.roomsText} />
              <Link data-reveal href={`/${locale}/chambres`} className="btn btn-outline">{t.home.allRooms}</Link>
            </div>
            <div className="mt-20 grid gap-16 md:grid-cols-2 md:gap-12 lg:gap-20">
              {rooms.slice(0, 4).map((room, i) => (
                <div key={room.id} className={i % 2 === 1 ? "md:mt-24" : ""}>
                  <RoomCard room={room} locale={locale} t={t} index={i} />
                </div>
              ))}
              {rooms.length === 0 && <p className="text-mist">{t.rooms.empty}</p>}
            </div>
          </div>
        </section>

        {/* Restaurant */}
        <section className="on-dark relative overflow-hidden bg-forest-900 py-28 text-ivory md:py-40 grain">
          <div className="container-lux grid items-center gap-16 lg:grid-cols-12">
            <div className="order-2 lg:order-1 lg:col-span-6">
              <div data-reveal="clip" className="relative aspect-[5/4] overflow-hidden">
                <div data-parallax="12" className="absolute -inset-y-[10%] inset-x-0">
                  {restaurantPhoto ? (
                    <Image src={restaurantPhoto.url} alt={lt(restaurantPhoto.alt, locale)} fill sizes="(min-width:1024px) 50vw, 100vw" className="object-cover" />
                  ) : (
                    <ArtPlaceholder label={t.common.photoComing} variant="table" className="h-full w-full" />
                  )}
                </div>
              </div>
            </div>
            <div className="order-1 lg:order-2 lg:col-span-5 lg:col-start-8">
              <SectionHeading dark eyebrow={t.home.restaurantEyebrow} title={t.home.restaurantTitle} text={lt(r.intro, locale)} />
              <dl data-reveal="stagger" className="mt-10 grid grid-cols-2 gap-px bg-ivory/10">
                {[[t.restaurant.lunch, r.lunch_price], [t.restaurant.dinner, r.dinner_price]].map(([label, price]) => (
                  <div key={String(label)} className="bg-forest-900 p-6">
                    <dt className="eyebrow">{label}</dt>
                    <dd className="mt-3 font-serif text-3xl">{price ? formatPrice(Number(price), locale) : "—"}</dd>
                  </div>
                ))}
              </dl>
              {!r.prices_verified && <p className="mt-3 text-xs text-ivory/50">{t.common.indicativePrice}</p>}
              <Link data-reveal href={`/${locale}/restaurant`} className="btn btn-gold mt-10">{t.home.restaurantCta}</Link>
            </div>
          </div>
        </section>

        {/* Verified services only */}
        {features.length > 0 && (
          <section className="py-28 md:py-32">
            <div className="container-lux">
              <SectionHeading align="center" eyebrow={t.home.advantagesEyebrow} title={t.home.advantagesTitle} />
              <ul data-reveal="stagger" className="mx-auto mt-16 flex max-w-4xl flex-wrap justify-center gap-px bg-forest/10">
                {features.map((f) => (
                  <li key={f.id} className="flex min-w-[14rem] flex-1 flex-col items-center gap-4 bg-ivory px-8 py-10 text-center">
                    <FeatureIcon name={f.icon} className="h-8 w-8 text-gold-dark" />
                    <span className="font-serif text-2xl text-forest">{lt(f.label, locale)}</span>
                  </li>
                ))}
              </ul>
            </div>
          </section>
        )}

        {/* Gallery */}
        {galleryImages.length > 0 && (
          <section className="bg-ivory-200/60 py-28 md:py-36">
            <div className="container-lux">
              <div className="mb-14 flex flex-wrap items-end justify-between gap-8">
                <SectionHeading eyebrow={t.home.galleryEyebrow} title={t.home.galleryTitle} />
                <Link data-reveal href={`/${locale}/galerie`} className="btn btn-outline">{t.home.galleryCta}</Link>
              </div>
              <Gallery images={galleryImages.slice(0, 6)} categories={galleryCategories} locale={locale} filters={false}
                labels={{ all: t.gallery.all, open: t.gallery.open, close: t.common.close, previous: t.common.previous, next: t.common.next, counter: t.gallery.counter }} />
            </div>
          </section>
        )}

        {/* Location & contact */}
        <section className="py-28 md:py-36">
          <div className="container-lux grid gap-16 lg:grid-cols-12">
            <div className="lg:col-span-5">
              <SectionHeading eyebrow={t.home.locationEyebrow} title={t.home.locationTitle} />
              <dl data-reveal className="mt-12 space-y-7">
                <div><dt className="field-label">{t.contact.address}</dt><dd className="font-serif text-2xl text-forest">{lt(h.address, locale)}</dd></div>
                {h.phone && <div><dt className="field-label">{t.contact.phone}</dt><dd><a href={telHref(h.phone)} className="font-serif text-2xl text-forest hover:text-gold-dark" dir="ltr">{h.phone_display || h.phone}</a></dd></div>}
                {h.email && <div><dt className="field-label">{t.contact.email}</dt><dd><a href={`mailto:${h.email}`} className="font-serif text-2xl text-forest hover:text-gold-dark">{h.email}</a></dd></div>}
                {!h.contact_verified && <p className="text-xs text-mist">{t.common.unverifiedContact}</p>}
              </dl>
              <div data-reveal className="mt-10 flex flex-wrap gap-3">
                {h.phone && <a href={telHref(h.phone)} className="btn btn-forest">{t.common.call}</a>}
                {h.whatsapp && <a href={whatsappHref(h.whatsapp)} target="_blank" rel="noopener noreferrer" className="btn btn-outline">{t.common.whatsapp}</a>}
                <Link href={`/${locale}/contact`} className="btn btn-outline">{t.nav.contact}</Link>
              </div>
            </div>
            <div data-reveal="fade" className="lg:col-span-7">
              <MapEmbed query={h.maps_query} labels={{ load: t.contact.mapLoad, notice: t.contact.mapNotice, open: t.contact.openMaps, directions: t.common.directions }} />
            </div>
          </div>
        </section>

        {/* Booking band */}
        <section className="on-dark relative overflow-hidden bg-forest py-24 text-ivory md:py-32">
          <Emblem className="pointer-events-none absolute -bottom-20 start-1/2 h-[28rem] w-[24rem] -translate-x-1/2 text-gold/10" />
          <div className="container-lux relative text-center">
            <p data-reveal="fade" className="eyebrow mb-6 justify-center">{t.nav.book}</p>
            <h2 data-reveal className="mx-auto max-w-3xl text-4xl md:text-6xl">{t.home.bookBandTitle}</h2>
            <p data-reveal data-delay="0.1" className="mx-auto mt-6 max-w-xl text-ivory/70">{t.home.bookBandText}</p>
            <Link data-reveal data-delay="0.2" href={`/${locale}/reservation`} className="btn btn-gold mt-10">{t.hero.book}</Link>
          </div>
        </section>
      </RevealScope>
    </>
  );
}
