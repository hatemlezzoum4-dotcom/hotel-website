import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { PageHero } from "@/components/site/PageHero";
import { RevealScope } from "@/components/site/Motion";
import { RoomCard } from "@/components/site/Bits";
import { getDictionary, isLocale } from "@/lib/i18n";
import { getSiteContent } from "@/lib/data";

export const revalidate = 300;

export async function generateMetadata({ params }: PageProps<"/[locale]/chambres">): Promise<Metadata> {
  const { locale } = await params;
  if (!isLocale(locale)) return {};
  const t = getDictionary(locale);
  return { title: t.rooms.title, description: t.rooms.subtitle, alternates: { canonical: `/${locale}/chambres` } };
}

export default async function RoomsPage({ params }: PageProps<"/[locale]/chambres">) {
  const { locale } = await params;
  if (!isLocale(locale)) notFound();
  const t = getDictionary(locale);
  const { rooms } = await getSiteContent();
  return (
    <>
      <PageHero eyebrow={t.home.roomsEyebrow} title={t.rooms.title} subtitle={t.rooms.subtitle} />
      <RevealScope>
        <section className="py-24 md:py-32">
          <div className="container-lux">
            <p className="mb-16 max-w-2xl text-charcoal/70">{t.home.roomsText}</p>
            <div className="grid gap-20 md:grid-cols-2 md:gap-12 lg:gap-20">
              {rooms.map((room, i) => (
                <div key={room.id} className={i % 2 === 1 ? "md:mt-24" : ""}>
                  <RoomCard room={room} locale={locale} t={t} index={i} />
                </div>
              ))}
            </div>
            {rooms.length === 0 && <p className="text-mist">{t.rooms.empty}</p>}
          </div>
        </section>
      </RevealScope>
    </>
  );
}
