import Image from "next/image";
import Link from "next/link";
import clsx from "clsx";
import { ArtPlaceholder } from "./ArtPlaceholder";
import { TiltCard } from "./TiltCard";
import type { Room } from "@/lib/types";
import { fmt, formatPrice, lt, type Locale } from "@/lib/i18n/config";
import type { Dictionary } from "@/lib/i18n";

export function SectionHeading({ eyebrow, title, text, align = "start", dark = false }: { eyebrow: string; title: string; text?: string; align?: "start" | "center"; dark?: boolean }) {
  return (
    <div className={clsx("max-w-3xl", align === "center" && "mx-auto text-center", dark && "on-dark")}>
      <p data-reveal="fade" className={clsx("eyebrow mb-5", align === "center" && "justify-center")}>{eyebrow}</p>
      <h2 data-reveal className={clsx("text-4xl md:text-6xl", dark ? "text-ivory" : "text-forest")}>{title}</h2>
      {text && <p data-reveal data-delay="0.1" className={clsx("mt-6 text-lg", dark ? "text-ivory/70" : "text-charcoal/75")}>{text}</p>}
    </div>
  );
}

export function PriceTag({ amount, verified, locale, t, size = "md", dark = false }: { amount: number | null; verified: boolean; locale: Locale; t: Dictionary; size?: "md" | "lg"; dark?: boolean }) {
  if (amount === null) return <span className="text-sm text-mist">{t.common.priceOnRequest}</span>;
  return (
    <span className="inline-flex flex-col">
      <span className={clsx("font-serif", size === "lg" ? "text-5xl" : "text-3xl", dark ? "text-ivory" : "text-forest")}>
        {formatPrice(amount, locale)} <span className="font-sans text-sm text-mist">{t.common.perNight}</span>
      </span>
      {!verified && (
        <span className="mt-1 inline-flex items-center gap-1.5 text-xs text-gold-dark" title={t.common.indicativePrice}>
          <span aria-hidden className="inline-block h-1.5 w-1.5 rounded-full bg-gold" />{t.common.indicativePrice}
        </span>
      )}
    </span>
  );
}

export function RoomCard({ room, locale, t, index = 0 }: { room: Room; locale: Locale; t: Dictionary; index?: number }) {
  const photo = room.room_images?.find((i) => i.kind === "photo");
  const name = lt(room.name, locale);
  return (
    <article data-reveal data-delay={String(index * 0.12)} className="group">
      <TiltCard className="overflow-hidden bg-forest-900 shadow-[0_40px_80px_-50px_rgba(11,41,35,.8)]">
        <Link href={`/${locale}/chambres/${room.slug}`} className="relative block aspect-[4/5] overflow-hidden" aria-label={name}>
          {photo ? (
            <Image src={photo.url} alt={lt(photo.alt, locale) || name} fill sizes="(min-width: 1024px) 45vw, 100vw"
              className="object-cover transition-transform duration-[1.8s] [transition-timing-function:var(--ease-luxe)] group-hover:scale-105" />
          ) : (
            <ArtPlaceholder label={t.common.photoComing} variant={index % 2 ? "door" : "arch"} className="absolute inset-0" />
          )}
          <span className="absolute start-5 top-5 bg-ivory/95 px-3 py-1.5 text-[0.65rem] font-semibold uppercase tracking-[0.22em] text-forest [:lang(ar)_&]:tracking-normal [:lang(ar)_&]:text-xs">
            {t.rooms.categories[room.category]}
          </span>
        </Link>
      </TiltCard>
      <div className="mt-7 flex flex-wrap items-end justify-between gap-5">
        <div>
          <h3 className="text-3xl text-forest md:text-4xl">{name}</h3>
          <p className="mt-2 max-w-md text-charcoal/70">{lt(room.short_description, locale)}</p>
          {room.capacity && <p className="mt-2 text-sm text-mist">{t.rooms.capacity} · {fmt(t.rooms.persons, { n: room.capacity })}</p>}
        </div>
        <PriceTag amount={room.price_per_night} verified={room.price_verified} locale={locale} t={t} />
      </div>
      <div className="mt-6 flex flex-wrap gap-6">
        <Link href={`/${locale}/chambres/${room.slug}`} className="link-lux">{t.rooms.details}</Link>
        <Link href={`/${locale}/reservation?chambre=${room.slug}`} className="link-lux text-gold-dark">{t.rooms.request}</Link>
      </div>
    </article>
  );
}

const icons: Record<string, string> = {
  restaurant: "M7 2v9a3 3 0 0 0 2 2.8V22h2v-8.2A3 3 0 0 0 13 11V2h-1.5v7h-1V2h-1v7h-1V2H7Zm10 0c-1.7 0-3 2.2-3 5v6h2v9h2V2h-1Z",
  breakfast: "M4 8h13v5a6 6 0 0 1-6 6H10a6 6 0 0 1-6-6V8Zm13 1h1.5a2.5 2.5 0 0 1 0 5H17v-2h1.5a.5.5 0 0 0 0-1H17V9ZM3 21h16v1.5H3V21ZM8 2.5c1 1 1 2 0 3s-1 2 0 3h-1.5c-1-1-1-2 0-3s1-2 0-3H8Zm4 0c1 1 1 2 0 3s-1 2 0 3h-1.5c-1-1-1-2 0-3s1-2 0-3H12Z",
  wifi: "M12 18.5a1.5 1.5 0 1 1 0 3 1.5 1.5 0 0 1 0-3ZM5 12.6a10 10 0 0 1 14 0l-1.4 1.4a8 8 0 0 0-11.2 0L5 12.6Zm-3-3a14 14 0 0 1 20 0l-1.4 1.4a12 12 0 0 0-17.2 0L2 9.6Zm6 6a6 6 0 0 1 8 0l-1.4 1.5a4 4 0 0 0-5.2 0L8 15.6Z",
  parking: "M6 3h7a5 5 0 0 1 0 10H9v8H6V3Zm3 3v4h4a2 2 0 0 0 0-4H9Z",
  default: "M12 2 14.6 8.6 21.5 9 16.2 13.4 18 20.2 12 16.4 6 20.2 7.8 13.4 2.5 9 9.4 8.6 12 2Z",
};
export function FeatureIcon({ name, className }: { name: string; className?: string }) {
  return <svg viewBox="0 0 24 24" className={className} fill="currentColor" aria-hidden><path d={icons[name] ?? icons.default} /></svg>;
}
