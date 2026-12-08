"use client";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { useEffect, useState } from "react";
import clsx from "clsx";
import { Logo } from "./Logo";
import type { Dictionary, Locale } from "@/lib/i18n";
import { locales } from "@/lib/i18n/config";

function setLangCookie(l: Locale) {
  document.cookie = `NEXT_LOCALE=${l};path=/;max-age=31536000;samesite=lax`;
}

type Props = { locale: Locale; t: Pick<Dictionary, "nav" | "languages" | "common"> };

export function Nav({ locale, t }: Props) {
  const pathname = usePathname() || `/${locale}`;
  const [scrolled, setScrolled] = useState(false);
  const [open, setOpen] = useState(false);

  useEffect(() => {
    const onScroll = () => setScrolled(window.scrollY > 40);
    onScroll();
    window.addEventListener("scroll", onScroll, { passive: true });
    return () => window.removeEventListener("scroll", onScroll);
  }, []);
  // Close the mobile menu on navigation (render-phase reset, no effect needed).
  const [lastPath, setLastPath] = useState(pathname);
  if (lastPath !== pathname) { setLastPath(pathname); setOpen(false); }
  useEffect(() => {
    document.documentElement.style.overflow = open ? "hidden" : "";
    const onKey = (e: KeyboardEvent) => e.key === "Escape" && setOpen(false);
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [open]);

  const rest = pathname.replace(/^\/(fr|ar|en)(?=\/|$)/, "");
  const links = [
    { href: "", label: t.nav.home },
    { href: "/chambres", label: t.nav.rooms },
    { href: "/restaurant", label: t.nav.restaurant },
    { href: "/galerie", label: t.nav.gallery },
    { href: "/a-propos", label: t.nav.about },
    { href: "/contact", label: t.nav.contact },
  ];
  const isActive = (h: string) => (h === "" ? rest === "" : rest.startsWith(h));

  return (
    <>
      <a href="#main" className="sr-only focus:not-sr-only focus:fixed focus:start-4 focus:top-4 focus:z-[80] focus:bg-gold focus:px-4 focus:py-2 focus:text-forest-900">
        {t.common.skip}
      </a>
      <header
        className={clsx(
          "fixed inset-x-0 top-0 z-50 transition-[background-color,box-shadow,padding] duration-700 [transition-timing-function:var(--ease-luxe)]",
          scrolled || open ? "bg-forest-900/92 py-3 pt-[max(0.75rem,env(safe-area-inset-top))] shadow-[0_10px_40px_-20px_rgba(0,0,0,.6)] backdrop-blur-md" : "bg-gradient-to-b from-forest-950/70 to-transparent py-5 pt-[max(1.25rem,env(safe-area-inset-top))]",
        )}
      >
        <nav className="container-lux flex items-center justify-between gap-6" aria-label="Main">
          <Link href={`/${locale}`} aria-label="Hôtel El Sahel" className="relative z-[60]">
            <Logo />
          </Link>
          <ul className="hidden items-center gap-8 lg:flex">
            {links.map((l) => (
              <li key={l.href}>
                <Link
                  href={`/${locale}${l.href}`}
                  aria-current={isActive(l.href) ? "page" : undefined}
                  className={clsx(
                    "relative text-[0.72rem] font-semibold uppercase tracking-[0.22em] transition-colors [:lang(ar)_&]:text-[0.95rem] [:lang(ar)_&]:tracking-normal",
                    isActive(l.href) ? "text-gold" : "text-ivory/85 hover:text-gold",
                  )}
                >
                  {l.label}
                </Link>
              </li>
            ))}
          </ul>
          <div className="relative z-[60] flex items-center gap-3 sm:gap-5">
            <div className="hidden items-center gap-1 sm:flex" role="group" aria-label={t.common.language}>
              {locales.map((l) => (
                <Link
                  key={l}
                  href={`/${l}${rest}`}
                  onClick={() => setLangCookie(l)}
                  hrefLang={l}
                  lang={l}
                  aria-current={l === locale ? "true" : undefined}
                  className={clsx(
                    "px-1.5 py-1 text-[0.7rem] font-semibold uppercase tracking-[0.15em] transition-colors",
                    l === locale ? "text-gold" : "text-ivory/60 hover:text-ivory",
                  )}
                  title={t.languages[l]}
                >
                  {l === "ar" ? "ع" : l.toUpperCase()}
                </Link>
              ))}
            </div>
            <Link href={`/${locale}/reservation`} className="btn btn-gold hidden min-h-11 px-5 md:inline-flex">
              {t.nav.book}
            </Link>
            <button
              type="button"
              className="flex h-11 w-11 flex-col items-center justify-center gap-1.5 lg:hidden"
              aria-expanded={open}
              aria-controls="mobile-menu"
              aria-label={open ? t.common.close : t.common.menu}
              onClick={() => setOpen((o) => !o)}
            >
              <span className={clsx("h-px w-6 bg-ivory transition-transform duration-500", open && "translate-y-[3.5px] rotate-45")} />
              <span className={clsx("h-px w-6 bg-ivory transition-transform duration-500", open && "-translate-y-[3.5px] -rotate-45")} />
            </button>
          </div>
        </nav>
      </header>

      <div
        id="mobile-menu"
        className={clsx(
          "fixed inset-0 z-40 flex flex-col bg-forest-950 transition-[opacity,visibility] duration-700 lg:hidden",
          open ? "visible opacity-100" : "invisible opacity-0",
        )}
        aria-hidden={!open}
        inert={!open}
      >
        <div className="absolute inset-0 bg-[radial-gradient(ellipse_at_50%_100%,rgba(197,164,109,.18),transparent_60%)]" />
        <ul className="container-lux relative mt-28 flex flex-1 flex-col gap-2">
          {links.map((l, i) => (
            <li key={l.href} style={{ transitionDelay: open ? `${120 + i * 60}ms` : "0ms" }}
                className={clsx("transition-[opacity,transform] duration-700", open ? "translate-y-0 opacity-100" : "translate-y-6 opacity-0")}>
              <Link href={`/${locale}${l.href}`} className={clsx("block py-2 font-serif text-4xl", isActive(l.href) ? "text-gold" : "text-ivory")}>
                {l.label}
              </Link>
            </li>
          ))}
        </ul>
        <div className="container-lux relative flex flex-wrap items-center justify-between gap-4 pb-[max(2rem,env(safe-area-inset-bottom))]">
          <div className="flex gap-2" role="group" aria-label={t.common.language}>
            {locales.map((l) => (
              <Link key={l} href={`/${l}${rest}`} onClick={() => setLangCookie(l)} lang={l}
                className={clsx("border px-3 py-2 text-sm", l === locale ? "border-gold text-gold" : "border-ivory/20 text-ivory/70")}>
                {t.languages[l]}
              </Link>
            ))}
          </div>
          <Link href={`/${locale}/reservation`} className="btn btn-gold">{t.nav.book}</Link>
        </div>
      </div>
    </>
  );
}
