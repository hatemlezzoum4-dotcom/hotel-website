import { adminPage } from "@/lib/admin-page";
import { lt } from "@/lib/i18n";
import { ActionButton, AdminForm, Card, LTextField } from "@/components/admin/ui";
import { Forbidden } from "@/components/admin/Forbidden";
import { GalleryManager } from "@/components/admin/GalleryManager";
import { deleteGalleryCategory, saveGalleryCategory } from "@/app/actions/admin";
import type { GalleryCategory, GalleryImage } from "@/lib/types";

export const dynamic = "force-dynamic";

export default async function GalleryAdmin({ params }: PageProps<"/[locale]/admin/galerie">) {
  const { locale, t, db, forbidden, ct } = await adminPage((await params).locale, "admin");
  if (forbidden) return <Forbidden text={t.common.forbidden} />;
  const [{ data: cats }, { data: imgs }] = await Promise.all([
    db.from("gallery_categories").select("*").order("sort_order"),
    db.from("gallery_images").select("*").order("sort_order").order("created_at"),
  ]);
  const categories = (cats ?? []) as GalleryCategory[];
  const tg = t.gallery;
  return (
    <div className="space-y-6">
      <h1 className="text-2xl">{tg.title}</h1>
      <p className="rounded-md bg-amber-50 p-3 text-sm text-amber-900">{tg.rightsNotice}</p>
      <Card title={tg.images}>
        <GalleryManager images={(imgs ?? []) as GalleryImage[]} categories={categories.map((c) => ({ id: c.id, name: lt(c.name, locale) }))} t={ct} labels={tg} />
      </Card>
      <Card title={tg.categories}>
        <ul className="space-y-3">
          {categories.map((c) => (
            <li key={c.id} className="rounded-md border border-slate-200 p-3">
              <AdminForm t={ct} action={saveGalleryCategory.bind(null, c.id)}><LTextField name="name" label={lt(c.name, locale)} value={c.name} required /></AdminForm>
              <div className="mt-2"><ActionButton t={ct} className="admin-btn-danger px-2 py-1" confirmText={t.common.confirmDelete} run={deleteGalleryCategory.bind(null, c.id)}>{t.common.delete}</ActionButton></div>
            </li>
          ))}
        </ul>
        <details className="mt-4"><summary className="cursor-pointer text-sm font-semibold text-forest">+ {tg.newCategory}</summary>
          <AdminForm t={ct} action={saveGalleryCategory.bind(null, null)} className="mt-3" resetOnSuccess><LTextField name="name" label={tg.newCategory} required /></AdminForm>
        </details>
      </Card>
    </div>
  );
}
