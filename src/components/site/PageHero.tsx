import { Emblem } from "./Logo";

/** Dark editorial header used by inner pages (keeps the transparent nav legible). */
export function PageHero({ eyebrow, title, subtitle }: { eyebrow?: string; title: string; subtitle?: string }) {
  return (
    <section className="on-dark relative isolate overflow-hidden bg-forest-900 pt-40 pb-20 text-ivory md:pt-48 md:pb-28 grain">
      <div className="absolute inset-0 -z-10 bg-[radial-gradient(ellipse_at_80%_0%,rgba(197,164,109,.22),transparent_55%),radial-gradient(ellipse_at_0%_100%,rgba(27,84,68,.9),transparent_60%)]" />
      <Emblem className="pointer-events-none absolute -bottom-24 end-[-4rem] -z-10 h-[30rem] w-[26rem] text-gold/[0.07]" />
      <div className="container-lux">
        {eyebrow && <p className="eyebrow mb-6" data-hero-line>{eyebrow}</p>}
        <h1 className="max-w-4xl text-5xl md:text-7xl lg:text-8xl">{title}</h1>
        {subtitle && <p className="mt-6 max-w-xl text-lg text-ivory/75">{subtitle}</p>}
      </div>
    </section>
  );
}
