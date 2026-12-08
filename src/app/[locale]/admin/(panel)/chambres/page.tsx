import Link from "next/link";
import Image from "next/image";
import { adminPage } from "@/lib/admin-page";
import { formatPrice, lt } from "@/lib/i18n";
import { Forbidden } from "@/components/admin/Forbidden";
import type { Room } from "@/lib/types";

export const dynamic = "force-dynamic";

export default async function RoomsAdmin({ params }: PageProps<"/[locale]/admin/chambres">) {
  const { locale, t, db, forbidden } = await adminPage((await params).locale, "admin");
  if (forbidden) return <Forbidden text={t.common.forbidden} />;
  const { data } = await db.from("rooms").select("*, room_images(url,kind,sort_order)").order("sort_order");
  const rooms = (data ?? []) as Room[];
  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between"><h1 className="text-2xl">{t.rooms.title}</h1><Link href={`/${locale}/admin/chambres/new`} className="admin-btn admin-btn-primary">+ {t.rooms.new}</Link></div>
      <div className="grid gap-4 md:grid-cols-2 xl:grid-cols-3">
        {rooms.map((r) => {
          const img = r.room_images?.filter((i) => i.kind === "photo").sort((a, b) => a.sort_order - b.sort_order)[0];
          return (
            <Link key={r.id} href={`/${locale}/admin/chambres/${r.id}`} className="admin-card group overflow-hidden transition-shadow hover:shadow-md">
              <div className="relative aspect-[16/9] bg-forest-900">
                {img && <Image src={img.url} alt="" fill sizes="400px" className="object-cover" />}
                <span className={`absolute end-3 top-3 rounded-full px-2 py-0.5 text-xs font-semibold ${r.is_active ? "bg-emerald-100 text-emerald-800" : "bg-slate-200 text-slate-600"}`}>{r.is_active ? t.common.active : t.common.inactive}</span>
              </div>
              <div className="p-4">
                <p className="font-semibold">{lt(r.name, locale)}</p>
                <p className="text-sm text-slate-500">{r.price_per_night !== null ? formatPrice(Number(r.price_per_night), locale) : "—"} {!r.price_verified && <span className="text-amber-700">· {getUnverified(locale)}</span>}</p>
              </div>
            </Link>
          );
        })}
      </div>
    </div>
  );
}
const getUnverified = (l: string) => (l === "ar" ? "غير مؤكد" : l === "en" ? "unverified" : "non vérifié");
