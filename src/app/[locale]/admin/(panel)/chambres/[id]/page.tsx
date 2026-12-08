import Link from "next/link";
import { notFound } from "next/navigation";
import { adminPage } from "@/lib/admin-page";
import { ActionButton, AdminForm, Card, LTextField, Toggle } from "@/components/admin/ui";
import { Forbidden } from "@/components/admin/Forbidden";
import { AmenitiesEditor } from "@/components/admin/AmenitiesEditor";
import { RoomImagesManager } from "@/components/admin/RoomImagesManager";
import { deleteRoom, saveRoom } from "@/app/actions/admin";
import type { Room, RoomImage } from "@/lib/types";

export const dynamic = "force-dynamic";

export default async function RoomEdit({ params }: PageProps<"/[locale]/admin/chambres/[id]">) {
  const { id, locale: l } = await params;
  const { locale, t, db, forbidden, ct, full } = await adminPage(l, "admin");
  if (forbidden) return <Forbidden text={t.common.forbidden} />;
  const isNew = id === "new";
  let room: Room | null = null;
  if (!isNew) {
    if (!/^[0-9a-f-]{36}$/.test(id)) notFound();
    const { data } = await db.from("rooms").select("*, room_images(*)").eq("id", id).maybeSingle();
    if (!data) notFound();
    room = data as Room;
  }
  const r = room;
  const images = ([...(r?.room_images ?? [])] as RoomImage[]).sort((a, b) => a.sort_order - b.sort_order);
  const tr = t.rooms;
  return (
    <div className="space-y-6">
      <Link href={`/${locale}/admin/chambres`} className="text-sm text-slate-500 hover:text-slate-900">← {t.common.backToList}</Link>
      <h1 className="text-2xl">{isNew ? tr.new : r!.name.fr}</h1>
      <div className="grid gap-6 xl:grid-cols-5">
        <Card className="xl:col-span-3">
          <AdminForm t={ct} action={saveRoom.bind(null, r?.id ?? null, locale)}>
            <div className="grid gap-4 md:grid-cols-3">
              <div><label className="admin-label" htmlFor="slug">{tr.slug}</label><input id="slug" name="slug" required pattern="[a-z0-9]+(-[a-z0-9]+)*" defaultValue={r?.slug ?? ""} className="admin-input font-mono" dir="ltr" /></div>
              <div><label className="admin-label" htmlFor="cat">{tr.category}</label>
                <select id="cat" name="category" defaultValue={r?.category ?? "single"} className="admin-input">
                  {(["single", "double", "other"] as const).map((c) => <option key={c} value={c}>{full.rooms.categories[c]}</option>)}
                </select></div>
              <div><label className="admin-label" htmlFor="so">{t.common.order}</label><input id="so" name="sort_order" type="number" defaultValue={r?.sort_order ?? 0} className="admin-input" /></div>
            </div>
            <LTextField name="name" label={tr.name} value={r?.name} required />
            <LTextField name="short_description" label={tr.shortDescription} value={r?.short_description} multiline rows={2} />
            <LTextField name="description" label={tr.description} value={r?.description} multiline rows={5} />
            <div className="grid gap-4 md:grid-cols-2">
              <div><label className="admin-label" htmlFor="price">{tr.price}</label><input id="price" name="price_per_night" inputMode="decimal" defaultValue={r?.price_per_night ?? ""} className="admin-input" /></div>
              <div><label className="admin-label" htmlFor="cap">{tr.capacity}</label><input id="cap" name="capacity" type="number" min={1} max={20} defaultValue={r?.capacity ?? ""} className="admin-input" /></div>
            </div>
            <Toggle name="price_verified" label={tr.priceVerified} defaultChecked={r?.price_verified ?? false} />
            <LTextField name="bed_info" label={tr.bedInfo} value={r?.bed_info} />
            <div><label className="admin-label" htmlFor="bf">{tr.breakfastIncluded}</label>
              <select id="bf" name="breakfast_included" defaultValue={r?.breakfast_included === null || r === null ? "" : r.breakfast_included ? "yes" : "no"} className="admin-input md:w-1/3">
                <option value="">{tr.breakfastUnknown}</option><option value="yes">{t.common.yes}</option><option value="no">{t.common.no}</option>
              </select></div>
            <LTextField name="breakfast_info" label={tr.breakfastInfo} value={r?.breakfast_info} />
            <AmenitiesEditor initial={r?.amenities ?? []} label={tr.amenities} addLabel={tr.addAmenity} removeLabel={t.common.delete} />
            <div className="grid gap-4 md:grid-cols-2">
              <div><label className="admin-label" htmlFor="pano">{tr.panoramaUrl}</label><input id="pano" name="panorama_url" type="url" defaultValue={r?.panorama_url ?? ""} className="admin-input" dir="ltr" /></div>
              <div><label className="admin-label" htmlFor="model">{tr.modelUrl}</label><input id="model" name="model_url" type="url" defaultValue={r?.model_url ?? ""} className="admin-input" dir="ltr" /></div>
            </div>
            <Toggle name="is_active" label={tr.isActive} defaultChecked={r?.is_active ?? true} />
          </AdminForm>
        </Card>
        <div className="space-y-6 xl:col-span-2">
          <Card title={tr.photos}>
            {r ? <RoomImagesManager roomId={r.id} images={images} locale={locale} t={ct} labels={tr} /> : <p className="text-sm text-slate-500">{tr.saveFirst}</p>}
          </Card>
          {r && (
            <ActionButton t={ct} className="admin-btn-danger" confirmText={t.common.confirmDelete} run={deleteRoom.bind(null, r.id, locale)}>{t.common.delete}</ActionButton>
          )}
        </div>
      </div>
    </div>
  );
}
