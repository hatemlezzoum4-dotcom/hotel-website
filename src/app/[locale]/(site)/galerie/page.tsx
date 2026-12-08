import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { PageHero } from "@/components/site/PageHero";
import { Gallery } from "@/components/site/Gallery";
import { ArtPlaceholder } from "@/components/site/ArtPlaceholder";
import { getDictionary, isLocale } from "@/lib/i18n";
import { getSiteContent } from "@/lib/data";

export const revalidate = 300;

export async function generateMetadata({ params }: PageProps<"/[locale]/galerie">): Promise<Metadata> {
  const { locale } = await params;
  if (!isLocale(locale)) return {};
  const t = getDictionary(locale);
  return { title: t.gallery.title, description: t.gallery.subtitle, alternates: { canonical: `/${locale}/galerie` } };
}

export default async function GalleryPage({ params }: PageProps<"/[locale]/galerie">) {
  const { locale } = await params;
  if (!isLocale(locale)) notFound();
  const t = getDictionary(locale);
  const { galleryImages, galleryCategories } = await getSiteContent();
  return (
    <>
      <PageHero eyebrow={t.home.galleryEyebrow} title={t.gallery.title} subtitle={t.gallery.subtitle} />
      <section className="py-20 md:py-28">
        <div className="container-lux">
          {galleryImages.length ? (
            <Gallery images={galleryImages} categories={galleryCategories} locale={locale}
              labels={{ all: t.gallery.all, open: t.gallery.open, close: t.common.close, previous: t.common.previous, next: t.common.next, counter: t.gallery.counter }} />
          ) : (
            <div className="grid gap-6 md:grid-cols-3">
              <ArtPlaceholder label={t.gallery.empty} className="aspect-[4/5] md:col-span-2 md:aspect-auto md:min-h-[28rem]" />
              <ArtPlaceholder label={t.common.photoComing} variant="door" className="aspect-[4/5]" />
            </div>
          )}
        </div>
      </section>
    </>
  );
}
