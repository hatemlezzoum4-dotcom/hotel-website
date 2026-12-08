"use client";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { useState } from "react";
import clsx from "clsx";
import { Logo } from "@/components/site/Logo";
import { locales } from "@/lib/i18n/config";

type NavT = { overview: string; bookings: string; rooms: string; restaurant: string; gallery: string; content: string; messages: string; settings: string; viewSite: string; logout: string };

const ICONS: Record<string, string> = {
  overview: "M3 13h8V3H3v10Zm0 8h8v-6H3v6Zm10 0h8V11h-8v10Zm0-18v6h8V3h-8Z",
  bookings: "M7 2v2H5a2 2 0 0 0-2 2v14a2 2 0 0 0 2 2h14a2 2 0 0 0 2-2V6a2 2 0 0 0-2-2h-2V2h-2v2H9V2H7Zm-2 8h14v10H5V10Z",
  rooms: "M3 7v13h2v-3h14v3h2v-8a3 3 0 0 0-3-3h-7v6H5V7H3Zm5 6a2 2 0 1 0 0-4 2 2 0 0 0 0 4Z",
  restaurant: "M7 2v9a3 3 0 0 0 2 2.8V22h2v-8.2A3 3 0 0 0 13 11V2h-1.5v7h-1V2h-1v7h-1V2H7Zm10 0c-1.7 0-3 2.2-3 5v6h2v9h2V2h-1Z",
  gallery: "M21 19V5a2 2 0 0 0-2-2H5a2 2 0 0 0-2 2v14a2 2 0 0 0 2 2h14a2 2 0 0 0 2-2ZM8.5 13.5l2.5 3 3.5-4.5 4.5 6H5l3.5-4.5Z",
  content: "M4 4h16v2H4V4Zm0 4h10v2H4V8Zm0 4h16v2H4v-2Zm0 4h10v2H4v-2Z",
  messages: "M4 4h16a2 2 0 0 1 2 2v12a2 2 0 0 1-2 2H4a2 2 0 0 1-2-2V6a2 2 0 0 1 2-2Zm8 7L4 6v2l8 5 8-5V6l-8 5Z",
  settings: "M19.4 13a7.6 7.6 0 0 0 0-2l2.1-1.6-2-3.5-2.5 1a7.4 7.4 0 0 0-1.7-1L15 3h-4l-.4 2.9a7.4 7.4 0 0 0-1.7 1l-2.5-1-2 3.5L6.6 11a7.6 7.6 0 0 0 0 2l-2.1 1.6 2 3.5 2.5-1a7.4 7.4 0 0 0 1.7 1L11 21h4l.4-2.9a7.4 7.4 0 0 0 1.7-1l2.5 1 2-3.5-2.2-1.6ZM13 15.5a3.5 3.5 0 1 1 0-7 3.5 3.5 0 0 1 0 7Z",
};

export function Sidebar({ locale, t, email, role, roleLabel, signOut }: { locale: string; t: NavT; email: string; role: "admin" | "staff"; roleLabel: string; signOut: () => Promise<void> }) {
  const path = usePathname() ?? "";
  const [open, setOpen] = useState(false);
  const base = `/${locale}/admin`;
  const items = [
    ["", "overview", t.overview, true], ["/reservations", "bookings", t.bookings, true], ["/messages", "messages", t.messages, true],
    ["/chambres", "rooms", t.rooms, role === "admin"], ["/restaurant", "restaurant", t.restaurant, role === "admin"],
    ["/galerie", "gallery", t.gallery, role === "admin"], ["/contenu", "content", t.content, role === "admin"], ["/parametres", "settings", t.settings, role === "admin"],
  ] as const;
  const rest = path.replace(/^\/(fr|ar|en)/, "");
  return (
    <>
      <div className="flex items-center justify-between bg-forest-900 px-4 py-3 lg:hidden">
        <Logo compact />
        <button onClick={() => setOpen(!open)} className="rounded-md px-3 py-2 text-sm text-ivory ring-1 ring-ivory/20" aria-expanded={open} aria-label="Menu">☰</button>
      </div>
      <aside className={clsx("bg-forest-900 text-ivory/80 lg:sticky lg:top-0 lg:flex lg:h-screen lg:w-64 lg:shrink-0 lg:flex-col", open ? "block" : "hidden lg:flex")}>
        <div className="hidden px-6 py-6 lg:block"><Logo compact /></div>
        <nav className="flex-1 space-y-0.5 px-3 py-2">
          {items.filter((i) => i[3]).map(([p, icon, label]) => {
            const active = p === "" ? path === base : path.startsWith(base + p);
            return (
              <Link key={p} href={base + p} onClick={() => setOpen(false)} className={clsx("flex items-center gap-3 rounded-md px-3 py-2 text-sm font-medium transition-colors", active ? "bg-ivory/10 text-gold" : "hover:bg-ivory/5 hover:text-ivory")}>
                <svg viewBox="0 0 24 24" className="h-4 w-4 shrink-0" fill="currentColor" aria-hidden><path d={ICONS[icon]} /></svg>{label}
              </Link>
            );
          })}
        </nav>
        <div className="space-y-3 border-t border-ivory/10 p-4 text-xs">
          <div className="flex gap-1">
            {locales.map((l) => <Link key={l} href={`/${l}${rest.startsWith("/admin") ? rest : "/admin"}`} className={clsx("rounded px-2 py-1", l === locale ? "bg-gold text-forest-900" : "ring-1 ring-ivory/20 hover:text-ivory")}>{l === "ar" ? "ع" : l.toUpperCase()}</Link>)}
          </div>
          <p className="truncate text-ivory/60" title={email}>{email}</p>
          <p className="text-gold/80">{roleLabel}</p>
          <div className="flex flex-wrap gap-2">
            <Link href={`/${locale}`} className="rounded px-2 py-1 ring-1 ring-ivory/20 hover:text-ivory" target="_blank">{t.viewSite} ↗</Link>
            <form action={signOut}><button className="rounded px-2 py-1 ring-1 ring-ivory/20 hover:text-ivory">{t.logout}</button></form>
          </div>
        </div>
      </aside>
    </>
  );
}
