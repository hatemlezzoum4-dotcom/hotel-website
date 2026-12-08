import type { LText } from "./i18n/config";

export type RoomCategory = "single" | "double" | "other";
export type BookingStatus = "pending" | "confirmed" | "rejected" | "cancelled";

export interface Hotspot { x: number; y: number; label: LText }

export interface RoomImage {
  id: string;
  room_id: string;
  url: string;
  storage_path: string | null;
  alt: LText;
  kind: "photo" | "panorama";
  hotspots: Hotspot[];
  sort_order: number;
}

export interface Room {
  id: string;
  slug: string;
  category: RoomCategory;
  name: LText;
  short_description: LText;
  description: LText;
  amenities: LText[];
  capacity: number | null;
  bed_info: LText;
  price_per_night: number | null;
  currency: string;
  price_verified: boolean;
  breakfast_included: boolean | null;
  breakfast_info: LText;
  panorama_url: string | null;
  model_url: string | null;
  is_active: boolean;
  sort_order: number;
  room_images?: RoomImage[];
}

export interface MenuCategory { id: string; slug: string; name: LText; description: LText; is_active: boolean; sort_order: number }
export interface MenuItem {
  id: string; category_id: string; name: LText; description: LText; price: number | null;
  image_url: string | null; storage_path: string | null; is_available: boolean; sort_order: number;
}
export interface GalleryCategory { id: string; slug: string; name: LText; sort_order: number }
export interface GalleryImage {
  id: string; category_id: string | null; url: string; storage_path: string | null; alt: LText; caption: LText;
  width: number | null; height: number | null; is_published: boolean; sort_order: number;
}

export interface HotelInfo {
  name: string; name_ar: string; address: LText; phone: string; phone_display: string; email: string;
  whatsapp: string; contact_verified: boolean; maps_query: string; opening_info: LText; classification: string;
}
export interface Feature { id: string; icon: string; label: LText; verified: boolean }
export interface SiteSettings {
  hotel: HotelInfo;
  social: Record<"facebook" | "instagram" | "tiktok" | "tripadvisor", string>;
  home: { hero_title: LText; hero_subtitle: LText; intro_title: LText; intro_text: LText };
  about: Record<"welcome" | "philosophy" | "hospitality" | "comfort" | "location" | "experience", LText>;
  restaurant: { intro: LText; lunch_price: number | null; dinner_price: number | null; currency: string; prices_verified: boolean; hours: LText };
  features: { items: Feature[] };
  booking: { enabled: boolean; max_guests: number; max_rooms: number; max_nights: number; response_time: LText };
  languages: { enabled: string[]; default: string };
}
export interface NotificationSettings { email_enabled: boolean; email_recipients: string[]; webhook_enabled: boolean }

export interface BookingRequest {
  id: string; reference: string; check_in: string; check_out: string; room_id: string | null;
  room_category: RoomCategory; room_name_snapshot: string | null; guests: number; rooms_count: number;
  full_name: string; phone: string; email: string; special_requests: string | null; locale: string;
  status: BookingStatus; admin_notes: string | null; source: string; created_at: string; updated_at: string;
}
export interface BookingEvent {
  id: number; booking_id: string; event: "created" | "status_changed" | "updated"; from_status: string | null;
  to_status: string | null; changes: Record<string, { from: unknown; to: unknown }>; actor_id: string | null;
  actor_email: string | null; created_at: string;
}
export interface ContactMessage {
  id: string; full_name: string; email: string; phone: string | null; subject: string | null; message: string;
  locale: string; status: "new" | "read" | "archived"; created_at: string;
}
