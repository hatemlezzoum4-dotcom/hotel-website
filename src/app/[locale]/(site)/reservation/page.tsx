import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { PageHero } from "@/components/site/PageHero";
import { BookingForm } from "@/components/site/BookingForm";
import { getDictionary, isLocale, lt } from "@/lib/i18n";
import { getSiteContent } from "@/lib/data";
import { todayInAlgeria } from "@/lib/validation";
import { telHref } from "@/lib/site";

export async function generateMetadata({ params }: PageProps<"/[locale]/reservation">): Promise<Metadata> {
  const { locale } = await params;
  if (!isLocale(locale)) return {};
  const t = getDictionary(locale);
  return { title: t.booking.title, description: t.booking.subtitle, alternates: { canonical: `/${locale}/reservation` } };
}

export default async function BookingPage({ params, searchParams }: PageProps<"/[locale]/reservation">) {
  const { locale } = await params;
  if (!isLocale(locale)) notFound();
  const sp = await searchParams;
  const t = getDictionary(locale);
  const { settings, rooms } = await getSiteContent();
  const wanted = typeof sp.chambre === "string" ? rooms.find((r) => r.slug === sp.chambre)?.id : undefined;
  const response = lt(settings.booking.response_time, locale);
  return (
    <>
      <PageHero eyebrow={t.nav.book} title={t.booking.title} subtitle={t.booking.subtitle} />
      <section className="py-20 md:py-28">
        <div className="container-lux grid gap-16 lg:grid-cols-12">
          <div className="lg:col-span-8">
            <BookingForm
              locale={locale}
              t={{ booking: t.booking, validation: t.validation, common: t.common }}
              rooms={rooms.map((r) => ({ id: r.id, name: lt(r.name, locale), capacity: r.capacity, price: r.price_per_night, priceVerified: r.price_verified }))}
              limits={{ maxGuests: settings.booking.max_guests, maxRooms: settings.booking.max_rooms, maxNights: settings.booking.max_nights }}
              defaultRoomId={wanted}
              whatsapp={settings.hotel.whatsapp}
              today={todayInAlgeria()}
              enabled={settings.booking.enabled}
            />
          </div>
          <aside className="lg:col-span-4">
            <div className="on-dark sticky top-28 bg-forest-900 p-8 text-ivory">
              <p className="eyebrow mb-4">{t.home.contactEyebrow}</p>
              <p className="font-serif text-2xl">{settings.hotel.name}</p>
              <p className="mt-2 text-ivory/70">{lt(settings.hotel.address, locale)}</p>
              {settings.hotel.phone && <a href={telHref(settings.hotel.phone)} className="mt-6 block font-serif text-2xl text-gold" dir="ltr">{settings.hotel.phone_display}</a>}
              {response && <p className="mt-6 border-t border-ivory/10 pt-6 text-sm text-ivory/70">{response}</p>}
              <p className="mt-6 border-t border-ivory/10 pt-6 text-sm text-ivory/60">{t.booking.notice}</p>
            </div>
          </aside>
        </div>
      </section>
    </>
  );
}
