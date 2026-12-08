"use server";
import { revalidatePath, revalidateTag } from "next/cache";
import { redirect } from "next/navigation";
import { z } from "zod";
import { createSupabaseServer } from "@/lib/supabase/server";
import { getAdminContext } from "@/lib/admin";
import { CONTENT_TAG } from "@/lib/data";
import { MEDIA_BUCKET } from "@/lib/supabase/env";
import type { BookingStatus, Hotspot } from "@/lib/types";
import type { LText } from "@/lib/i18n/config";

export interface ActionResult { ok: boolean; error?: string; message?: string }
const OK: ActionResult = { ok: true, message: "saved" };
const fail = (error: string): ActionResult => ({ ok: false, error });

async function requireRole(role: "staff" | "admin") {
  const ctx = await getAdminContext();
  if (!ctx) throw new Error("unauthenticated");
  if (role === "admin" && ctx.role !== "admin") return { ctx, db: null };
  return { ctx, db: await createSupabaseServer() };
}

function contentChanged() {
  revalidateTag(CONTENT_TAG, "max");
  revalidatePath("/", "layout");
}

/* ---------------------------------------------------------------- helpers */
const str = (f: FormData, k: string) => String(f.get(k) ?? "").trim();
const lText = (f: FormData, k: string): LText => ({ fr: str(f, `${k}.fr`), ar: str(f, `${k}.ar`), en: str(f, `${k}.en`) });
const bool = (f: FormData, k: string) => f.get(k) === "on" || f.get(k) === "true";
const numOrNull = (f: FormData, k: string) => {
  const v = str(f, k).replace(",", ".");
  if (v === "") return null;
  const n = Number(v);
  return Number.isFinite(n) && n >= 0 ? n : NaN;
};
const lList = (f: FormData, k: string): LText[] => {
  const fr = f.getAll(`${k}.fr`).map(String), ar = f.getAll(`${k}.ar`).map(String), en = f.getAll(`${k}.en`).map(String);
  return fr.map((_, i) => ({ fr: fr[i].trim(), ar: (ar[i] ?? "").trim(), en: (en[i] ?? "").trim() })).filter((x) => x.fr || x.ar || x.en);
};
function dbError(e: { message: string; code?: string } | null): ActionResult | null {
  if (!e) return null;
  console.error("[admin]", e.code, e.message);
  if (e.code === "23505") return fail("duplicate");
  if (e.code === "42501") return fail("forbidden");
  return fail(e.message);
}

/* ---------------------------------------------------------------- auth */
export async function signOut(locale: string) {
  const db = await createSupabaseServer();
  await db.auth.signOut();
  redirect(`/${locale}/admin/login`);
}

/* ---------------------------------------------------------------- bookings */
const STATUSES: BookingStatus[] = ["pending", "confirmed", "rejected", "cancelled"];

export async function setBookingStatus(id: string, status: BookingStatus): Promise<ActionResult> {
  if (!STATUSES.includes(status)) return fail("invalid");
  const { db } = await requireRole("staff");
  const { error } = await db!.from("booking_requests").update({ status }).eq("id", id);
  revalidatePath("/[locale]/admin", "layout");
  return dbError(error) ?? OK;
}

const bookingEdit = z.object({
  check_in: z.string().regex(/^\d{4}-\d{2}-\d{2}$/),
  check_out: z.string().regex(/^\d{4}-\d{2}-\d{2}$/),
  guests: z.coerce.number().int().min(1).max(50),
  rooms_count: z.coerce.number().int().min(1).max(20),
  full_name: z.string().trim().min(2).max(120),
  phone: z.string().trim().min(6).max(30),
  email: z.string().trim().email().max(254),
  special_requests: z.string().trim().max(2000),
  admin_notes: z.string().trim().max(4000),
  room_id: z.string().trim(),
}).refine((v) => v.check_out > v.check_in, { message: "checkoutAfter", path: ["check_out"] });

export async function updateBooking(id: string, _p: ActionResult, f: FormData): Promise<ActionResult> {
  const { db } = await requireRole("staff");
  const parsed = bookingEdit.safeParse(Object.fromEntries(["check_in", "check_out", "guests", "rooms_count", "full_name", "phone", "email", "special_requests", "admin_notes", "room_id"].map((k) => [k, str(f, k)])));
  if (!parsed.success) return fail(parsed.error.issues.map((i) => `${String(i.path[0])}: ${i.message}`).join(" · "));
  const v = parsed.data;
  let room: { category: string; name: LText } | null = null;
  if (v.room_id) {
    const { data } = await db!.from("rooms").select("category,name").eq("id", v.room_id).maybeSingle();
    room = data;
  }
  const { error } = await db!.from("booking_requests").update({
    ...v, room_id: v.room_id || null, special_requests: v.special_requests || null, admin_notes: v.admin_notes || null,
    ...(room ? { room_category: room.category, room_name_snapshot: room.name.fr ?? null } : {}),
  }).eq("id", id);
  revalidatePath("/[locale]/admin", "layout");
  return dbError(error) ?? OK;
}

export async function deleteBooking(id: string, locale: string) {
  const { db } = await requireRole("admin");
  if (!db) return fail("forbidden");
  const { error } = await db.from("booking_requests").delete().eq("id", id);
  if (error) return dbError(error)!;
  redirect(`/${locale}/admin/reservations`);
}

/* ---------------------------------------------------------------- messages */
export async function setMessageStatus(id: string, status: "new" | "read" | "archived"): Promise<ActionResult> {
  const { db } = await requireRole("staff");
  const { error } = await db!.from("contact_messages").update({ status }).eq("id", id);
  revalidatePath("/[locale]/admin", "layout");
  return dbError(error) ?? OK;
}

/* ---------------------------------------------------------------- rooms */
export async function saveRoom(id: string | null, locale: string, _p: ActionResult, f: FormData): Promise<ActionResult> {
  const { db } = await requireRole("admin");
  if (!db) return fail("forbidden");
  const slug = str(f, "slug").toLowerCase();
  if (!/^[a-z0-9]+(-[a-z0-9]+)*$/.test(slug)) return fail("slug");
  const price = numOrNull(f, "price_per_night");
  const capacity = numOrNull(f, "capacity");
  if (Number.isNaN(price) || Number.isNaN(capacity) || (capacity !== null && (capacity < 1 || capacity > 20 || !Number.isInteger(capacity)))) return fail("number");
  const category = str(f, "category");
  if (!["single", "double", "other"].includes(category)) return fail("category");
  const bf = str(f, "breakfast_included");
  const row = {
    slug, category, name: lText(f, "name"), short_description: lText(f, "short_description"), description: lText(f, "description"),
    amenities: lList(f, "amenities"), capacity, bed_info: lText(f, "bed_info"), price_per_night: price,
    price_verified: bool(f, "price_verified"), breakfast_included: bf === "" ? null : bf === "yes",
    breakfast_info: lText(f, "breakfast_info"), panorama_url: str(f, "panorama_url") || null, model_url: str(f, "model_url") || null,
    is_active: bool(f, "is_active"), sort_order: Number(str(f, "sort_order") || 0) || 0,
  };
  if (!row.name.fr) return fail("name");
  if (id) {
    const { error } = await db.from("rooms").update(row).eq("id", id);
    const e = dbError(error); if (e) return e;
    contentChanged();
    return OK;
  }
  const { data, error } = await db.from("rooms").insert(row).select("id").single();
  const e = dbError(error); if (e) return e;
  contentChanged();
  redirect(`/${locale}/admin/chambres/${data!.id}`);
}

export async function deleteRoom(id: string, locale: string) {
  const { db } = await requireRole("admin");
  if (!db) return fail("forbidden");
  const { data: imgs } = await db.from("room_images").select("storage_path").eq("room_id", id);
  const paths = (imgs ?? []).map((i) => i.storage_path).filter(Boolean) as string[];
  if (paths.length) await db.storage.from(MEDIA_BUCKET).remove(paths);
  const { error } = await db.from("rooms").delete().eq("id", id);
  if (error) return dbError(error)!;
  contentChanged();
  redirect(`/${locale}/admin/chambres`);
}

export async function addRoomImage(roomId: string, url: string, storagePath: string, kind: "photo" | "panorama"): Promise<ActionResult> {
  const { db } = await requireRole("admin");
  if (!db) return fail("forbidden");
  const { count } = await db.from("room_images").select("id", { count: "exact", head: true }).eq("room_id", roomId);
  const { error } = await db.from("room_images").insert({ room_id: roomId, url, storage_path: storagePath, kind, sort_order: count ?? 0 });
  contentChanged();
  return dbError(error) ?? OK;
}

export async function updateRoomImage(id: string, patch: { alt?: LText; kind?: "photo" | "panorama"; hotspots?: Hotspot[] }): Promise<ActionResult> {
  const { db } = await requireRole("admin");
  if (!db) return fail("forbidden");
  if (patch.hotspots) patch.hotspots = patch.hotspots.map((h) => ({ x: Math.min(100, Math.max(0, h.x)), y: Math.min(100, Math.max(0, h.y)), label: h.label }));
  const { error } = await db.from("room_images").update(patch).eq("id", id);
  contentChanged();
  return dbError(error) ?? OK;
}

/* ---------------------------------------------------------------- generic ordered media helpers */
type MediaTable = "room_images" | "gallery_images" | "restaurant_menu";
export async function deleteMedia(table: MediaTable, id: string): Promise<ActionResult> {
  const { db } = await requireRole("admin");
  if (!db) return fail("forbidden");
  const { data } = await db.from(table).select("storage_path").eq("id", id).maybeSingle();
  if (table === "restaurant_menu") {
    const { error } = await db.from(table).delete().eq("id", id);
    if (data?.storage_path) await db.storage.from(MEDIA_BUCKET).remove([data.storage_path]);
    contentChanged();
    return dbError(error) ?? OK;
  }
  const { error } = await db.from(table).delete().eq("id", id);
  if (!error && data?.storage_path) await db.storage.from(MEDIA_BUCKET).remove([data.storage_path]);
  contentChanged();
  return dbError(error) ?? OK;
}

export async function reorder(table: "room_images" | "gallery_images" | "restaurant_menu" | "menu_categories" | "gallery_categories" | "rooms", ids: string[]): Promise<ActionResult> {
  const { db } = await requireRole("admin");
  if (!db) return fail("forbidden");
  for (let i = 0; i < ids.length; i++) {
    const { error } = await db.from(table).update({ sort_order: i }).eq("id", ids[i]);
    if (error) return dbError(error)!;
  }
  contentChanged();
  return OK;
}

/* ---------------------------------------------------------------- restaurant */
export async function saveMenuCategory(id: string | null, _p: ActionResult, f: FormData): Promise<ActionResult> {
  const { db } = await requireRole("admin");
  if (!db) return fail("forbidden");
  const name = lText(f, "name");
  if (!name.fr) return fail("name");
  const slug = (str(f, "slug") || name.fr).toLowerCase().normalize("NFD").replace(/[̀-ͯ]/g, "").replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "");
  const row = { name, description: lText(f, "description"), is_active: bool(f, "is_active"), slug };
  const { error } = id ? await db.from("menu_categories").update(row).eq("id", id) : await db.from("menu_categories").insert({ ...row, sort_order: 99 });
  contentChanged();
  return dbError(error) ?? OK;
}
export async function deleteMenuCategory(id: string): Promise<ActionResult> {
  const { db } = await requireRole("admin");
  if (!db) return fail("forbidden");
  const { error } = await db.from("menu_categories").delete().eq("id", id);
  contentChanged();
  return dbError(error) ?? OK;
}
export async function saveMenuItem(id: string | null, _p: ActionResult, f: FormData): Promise<ActionResult> {
  const { db } = await requireRole("admin");
  if (!db) return fail("forbidden");
  const price = numOrNull(f, "price");
  if (Number.isNaN(price)) return fail("number");
  const row = {
    category_id: str(f, "category_id"), name: lText(f, "name"), description: lText(f, "description"), price,
    is_available: bool(f, "is_available"),
    ...(str(f, "image_url") ? { image_url: str(f, "image_url"), storage_path: str(f, "storage_path") || null } : {}),
  };
  if (!row.name.fr || !row.category_id) return fail("name");
  const { error } = id ? await db.from("restaurant_menu").update(row).eq("id", id) : await db.from("restaurant_menu").insert({ ...row, sort_order: 99 });
  contentChanged();
  return dbError(error) ?? OK;
}

/* ---------------------------------------------------------------- gallery */
export async function addGalleryImage(url: string, storagePath: string, categoryId: string | null, width: number, height: number): Promise<ActionResult> {
  const { db } = await requireRole("admin");
  if (!db) return fail("forbidden");
  const { count } = await db.from("gallery_images").select("id", { count: "exact", head: true });
  const { error } = await db.from("gallery_images").insert({ url, storage_path: storagePath, category_id: categoryId, width, height, sort_order: count ?? 0 });
  contentChanged();
  return dbError(error) ?? OK;
}
export async function updateGalleryImage(id: string, _p: ActionResult, f: FormData): Promise<ActionResult> {
  const { db } = await requireRole("admin");
  if (!db) return fail("forbidden");
  const { error } = await db.from("gallery_images").update({
    alt: lText(f, "alt"), caption: lText(f, "caption"), category_id: str(f, "category_id") || null, is_published: bool(f, "is_published"),
  }).eq("id", id);
  contentChanged();
  return dbError(error) ?? OK;
}
export async function saveGalleryCategory(id: string | null, _p: ActionResult, f: FormData): Promise<ActionResult> {
  const { db } = await requireRole("admin");
  if (!db) return fail("forbidden");
  const name = lText(f, "name");
  if (!name.fr) return fail("name");
  const slug = name.fr.toLowerCase().normalize("NFD").replace(/[̀-ͯ]/g, "").replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "");
  const { error } = id ? await db.from("gallery_categories").update({ name }).eq("id", id) : await db.from("gallery_categories").insert({ name, slug, sort_order: 99 });
  contentChanged();
  return dbError(error) ?? OK;
}
export async function deleteGalleryCategory(id: string): Promise<ActionResult> {
  const { db } = await requireRole("admin");
  if (!db) return fail("forbidden");
  const { error } = await db.from("gallery_categories").delete().eq("id", id);
  contentChanged();
  return dbError(error) ?? OK;
}

/* ---------------------------------------------------------------- settings / content */
async function mergeSetting(key: string, patch: Record<string, unknown>, isPublic = true): Promise<ActionResult> {
  const { ctx, db } = await requireRole("admin");
  if (!db) return fail("forbidden");
  const { data } = await db.from("hotel_settings").select("value").eq("key", key).maybeSingle();
  const value = { ...((data?.value as object) ?? {}), ...patch };
  const { error } = await db.from("hotel_settings").upsert({ key, value, is_public: isPublic, updated_by: ctx.userId });
  contentChanged();
  return dbError(error) ?? OK;
}

export async function saveHotelSettings(_p: ActionResult, f: FormData) {
  const email = str(f, "email");
  if (email && !/^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(email)) return fail("email");
  const wa = str(f, "whatsapp").replace(/[^\d+]/g, "");
  return mergeSetting("hotel", {
    name: str(f, "name"), name_ar: str(f, "name_ar"), address: lText(f, "address"), phone: str(f, "phone").replace(/[^\d+]/g, ""),
    phone_display: str(f, "phone_display"), email, whatsapp: wa, contact_verified: bool(f, "contact_verified"),
    maps_query: str(f, "maps_query"), opening_info: lText(f, "opening_info"),
  });
}
export async function saveBookingSettings(_p: ActionResult, f: FormData) {
  const n = (k: string, min: number, max: number) => Math.min(max, Math.max(min, Math.round(Number(str(f, k)) || min)));
  return mergeSetting("booking", {
    enabled: bool(f, "enabled"), max_guests: n("max_guests", 1, 50), max_rooms: n("max_rooms", 1, 20), max_nights: n("max_nights", 1, 90),
    response_time: lText(f, "response_time"),
  });
}
export async function saveNotificationSettings(_p: ActionResult, f: FormData) {
  const recipients = str(f, "email_recipients").split(/[\s,;]+/).map((s) => s.trim()).filter(Boolean);
  if (recipients.some((r) => !/^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(r))) return fail("email");
  return mergeSetting("notifications", { email_enabled: bool(f, "email_enabled"), email_recipients: recipients, webhook_enabled: bool(f, "webhook_enabled") }, false);
}
export async function saveHomeContent(_p: ActionResult, f: FormData) {
  return mergeSetting("home", { hero_title: lText(f, "hero_title"), hero_subtitle: lText(f, "hero_subtitle"), intro_title: lText(f, "intro_title"), intro_text: lText(f, "intro_text") });
}
export async function saveAboutContent(_p: ActionResult, f: FormData) {
  const keys = ["welcome", "philosophy", "hospitality", "comfort", "location", "experience"];
  return mergeSetting("about", Object.fromEntries(keys.map((k) => [k, lText(f, k)])));
}
export async function saveRestaurantInfo(_p: ActionResult, f: FormData) {
  const lunch = numOrNull(f, "lunch_price"), dinner = numOrNull(f, "dinner_price");
  if (Number.isNaN(lunch) || Number.isNaN(dinner)) return fail("number");
  return mergeSetting("restaurant", { intro: lText(f, "intro"), lunch_price: lunch, dinner_price: dinner, prices_verified: bool(f, "prices_verified"), hours: lText(f, "hours") });
}
export async function saveFeatures(_p: ActionResult, f: FormData) {
  const ids = f.getAll("feature.id").map(String);
  const icons = f.getAll("feature.icon").map(String);
  const labels = lList(f, "feature.label");
  const verified = new Set(f.getAll("feature.verified").map(String));
  const items = ids.map((id, i) => ({ id, icon: icons[i] || "default", label: labels[i], verified: verified.has(id) })).filter((x) => x.label);
  return mergeSetting("features", { items });
}
export async function saveSocial(_p: ActionResult, f: FormData) {
  const keys = ["facebook", "instagram", "tiktok", "tripadvisor"];
  const vals = Object.fromEntries(keys.map((k) => [k, str(f, k)]));
  if (Object.values(vals).some((v) => v && !/^https:\/\/\S+$/.test(v))) return fail("url");
  return mergeSetting("social", vals);
}

/* ---------------------------------------------------------------- team */
export async function addTeamMember(_p: ActionResult, f: FormData): Promise<ActionResult> {
  const { db } = await requireRole("admin");
  if (!db) return fail("forbidden");
  const email = str(f, "email").toLowerCase();
  const role = str(f, "role") === "admin" ? "admin" : "staff";
  const { data: uid, error: e1 } = await db.rpc("admin_find_user_id", { p_email: email });
  if (e1) return dbError(e1)!;
  if (!uid) return fail("userNotFound");
  const { error } = await db.from("admins").upsert({ user_id: uid, email, role, full_name: str(f, "full_name") || null });
  revalidatePath("/[locale]/admin", "layout");
  return dbError(error) ?? OK;
}
export async function removeTeamMember(userId: string): Promise<ActionResult> {
  const { ctx, db } = await requireRole("admin");
  if (!db) return fail("forbidden");
  if (userId === ctx.userId) return fail("self");
  const { error } = await db.from("admins").delete().eq("user_id", userId);
  revalidatePath("/[locale]/admin", "layout");
  return dbError(error) ?? OK;
}
