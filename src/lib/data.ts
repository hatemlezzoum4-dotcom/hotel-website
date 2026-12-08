import "server-only";
import { unstable_cache } from "next/cache";
import { createSupabaseAnon } from "./supabase/server";
import { isSupabaseConfigured } from "./supabase/env";
import { seedGalleryCategories, seedMenuCategories, seedRooms, seedSettings } from "./seed";
import type { GalleryCategory, GalleryImage, MenuCategory, MenuItem, Room, SiteSettings } from "./types";

export const CONTENT_TAG = "site-content";

export interface SiteContent {
  settings: SiteSettings;
  rooms: Room[];
  menuCategories: MenuCategory[];
  menuItems: MenuItem[];
  galleryCategories: GalleryCategory[];
  galleryImages: GalleryImage[];
  source: "database" | "fallback";
}

const fallback: SiteContent = {
  settings: seedSettings,
  rooms: seedRooms,
  menuCategories: seedMenuCategories,
  menuItems: [],
  galleryCategories: seedGalleryCategories,
  galleryImages: [],
  source: "fallback",
};

function mergeSettings(rows: { key: string; value: unknown }[]): SiteSettings {
  const out = structuredClone(seedSettings) as unknown as Record<string, unknown>;
  for (const row of rows) {
    if (row.key in out && row.value && typeof row.value === "object") {
      out[row.key] = { ...(out[row.key] as object), ...(row.value as object) };
    }
  }
  return out as unknown as SiteSettings;
}

async function loadContent(): Promise<SiteContent> {
  const db = createSupabaseAnon();
  const [settings, rooms, cats, items, gcats, gimgs] = await Promise.all([
    db.from("hotel_settings").select("key,value"),
    db.from("rooms").select("*, room_images(*)").eq("is_active", true).order("sort_order"),
    db.from("menu_categories").select("*").eq("is_active", true).order("sort_order"),
    db.from("restaurant_menu").select("*").eq("is_available", true).order("sort_order"),
    db.from("gallery_categories").select("*").order("sort_order"),
    db.from("gallery_images").select("*").eq("is_published", true).order("sort_order").order("created_at"),
  ]);
  const err = settings.error || rooms.error || cats.error || items.error || gcats.error || gimgs.error;
  // Throw instead of returning the fallback so a transient failure is never cached.
  if (err) throw new Error(err.message);
  return {
    settings: mergeSettings(settings.data ?? []),
    rooms: ((rooms.data ?? []) as Room[]).map((r) => ({
      ...r,
      price_per_night: r.price_per_night === null ? null : Number(r.price_per_night),
      room_images: [...(r.room_images ?? [])].sort((a, b) => a.sort_order - b.sort_order),
    })),
    menuCategories: (cats.data ?? []) as MenuCategory[],
    menuItems: ((items.data ?? []) as MenuItem[]).map((m) => ({ ...m, price: m.price === null ? null : Number(m.price) })),
    galleryCategories: (gcats.data ?? []) as GalleryCategory[],
    galleryImages: (gimgs.data ?? []) as GalleryImage[],
    source: "database",
  };
}

const cachedContent = unstable_cache(loadContent, ["site-content-v2", process.env.NEXT_PUBLIC_SUPABASE_URL ?? ""], {
  tags: [CONTENT_TAG],
  revalidate: 300,
});

/**
 * Public website content, cached and invalidated by dashboard edits (tag CONTENT_TAG).
 * The seed fallback (Supabase not configured or unreachable) is never cached.
 */
export async function getSiteContent(): Promise<SiteContent> {
  if (!isSupabaseConfigured()) return fallback;
  try {
    return await cachedContent();
  } catch (e) {
    console.error("[data] Supabase read failed, using fallback content:", (e as Error).message);
    return fallback;
  }
}
