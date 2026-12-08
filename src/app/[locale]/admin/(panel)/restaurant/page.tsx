import { adminPage } from "@/lib/admin-page";
import { lt } from "@/lib/i18n";
import { AdminForm, Card, LTextField, Toggle } from "@/components/admin/ui";
import { Forbidden } from "@/components/admin/Forbidden";
import { MenuItemRow, OrderButtons } from "@/components/admin/MenuBits";
import { ActionButton } from "@/components/admin/ui";
import { deleteMenuCategory, saveMenuCategory, saveMenuItem, saveRestaurantInfo } from "@/app/actions/admin";
import { getSiteContent } from "@/lib/data";
import type { MenuCategory, MenuItem } from "@/lib/types";

export const dynamic = "force-dynamic";

export default async function RestaurantAdmin({ params }: PageProps<"/[locale]/admin/restaurant">) {
  const { locale, t, db, forbidden, ct } = await adminPage((await params).locale, "admin");
  if (forbidden) return <Forbidden text={t.common.forbidden} />;
  const [{ data: cats }, { data: items }, { settings }] = await Promise.all([
    db.from("menu_categories").select("*").order("sort_order"),
    db.from("restaurant_menu").select("*").order("sort_order"),
    getSiteContent(),
  ]);
  const categories = (cats ?? []) as MenuCategory[];
  const menu = (items ?? []) as MenuItem[];
  const r = settings.restaurant;
  const tr = t.restaurant;
  return (
    <div className="space-y-6">
      <h1 className="text-2xl">{tr.title}</h1>
      <Card title={tr.info}>
        <AdminForm t={ct} action={saveRestaurantInfo}>
          <LTextField name="intro" label={tr.intro} value={r.intro} multiline />
          <div className="grid gap-4 md:grid-cols-2">
            <div><label className="admin-label" htmlFor="lp">{tr.lunchPrice}</label><input id="lp" name="lunch_price" inputMode="decimal" defaultValue={r.lunch_price ?? ""} className="admin-input" /></div>
            <div><label className="admin-label" htmlFor="dp">{tr.dinnerPrice}</label><input id="dp" name="dinner_price" inputMode="decimal" defaultValue={r.dinner_price ?? ""} className="admin-input" /></div>
          </div>
          <Toggle name="prices_verified" label={tr.pricesVerified} defaultChecked={r.prices_verified} />
          <LTextField name="hours" label={tr.hours} value={r.hours} multiline rows={2} />
        </AdminForm>
      </Card>

      <Card title={tr.categories}>
        <div className="space-y-6">
          {categories.map((c, i) => (
            <div key={c.id} className="rounded-lg border border-slate-200 p-4">
              <div className="mb-3 flex items-center justify-between gap-2">
                <h3 className="font-semibold">{lt(c.name, locale)}</h3>
                <div className="flex gap-1">
                  <OrderButtons table="menu_categories" ids={categories.map((x) => x.id)} index={i} t={ct} />
                  <ActionButton t={ct} className="admin-btn-danger px-2 py-1" confirmText={t.common.confirmDelete} run={deleteMenuCategory.bind(null, c.id)}>{t.common.delete}</ActionButton>
                </div>
              </div>
              <details className="mb-4">
                <summary className="cursor-pointer text-sm text-slate-600">{t.common.edit}</summary>
                <AdminForm t={ct} action={saveMenuCategory.bind(null, c.id)} className="mt-3">
                  <LTextField name="name" label={tr.category} value={c.name} required />
                  <LTextField name="description" label={tr.itemDescription} value={c.description} />
                  <input type="hidden" name="slug" value={c.slug} />
                  <Toggle name="is_active" label={t.common.active} defaultChecked={c.is_active} />
                </AdminForm>
              </details>
              <p className="admin-label">{tr.items}</p>
              <ul className="space-y-2">
                {menu.filter((m) => m.category_id === c.id).map((m, j, arr) => (
                  <MenuItemRow key={m.id} item={m} index={j} ids={arr.map((x) => x.id)} categories={categories.map((x) => ({ id: x.id, name: lt(x.name, locale) }))} t={ct} tr={tr} />
                ))}
              </ul>
              <details className="mt-3">
                <summary className="cursor-pointer text-sm font-semibold text-forest">+ {tr.newItem}</summary>
                <AdminForm t={ct} action={saveMenuItem.bind(null, null)} className="mt-3" resetOnSuccess>
                  <input type="hidden" name="category_id" value={c.id} />
                  <LTextField name="name" label={tr.itemName} required />
                  <LTextField name="description" label={tr.itemDescription} />
                  <div><label className="admin-label">{tr.itemPrice}</label><input name="price" inputMode="decimal" className="admin-input md:w-1/3" /></div>
                  <Toggle name="is_available" label={tr.available} defaultChecked />
                </AdminForm>
              </details>
            </div>
          ))}
          <details>
            <summary className="cursor-pointer text-sm font-semibold text-forest">+ {tr.newCategory}</summary>
            <AdminForm t={ct} action={saveMenuCategory.bind(null, null)} className="mt-3" resetOnSuccess>
              <LTextField name="name" label={tr.category} required />
              <Toggle name="is_active" label={t.common.active} defaultChecked />
            </AdminForm>
          </details>
        </div>
      </Card>
    </div>
  );
}
