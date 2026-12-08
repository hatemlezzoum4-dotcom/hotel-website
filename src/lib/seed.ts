/**
 * Fallback content used when Supabase is not configured (local preview / first
 * build). Mirrors supabase/seed.sql. Prices are historical reference values and
 * are flagged unverified.
 */
import type { GalleryCategory, MenuCategory, Room, SiteSettings } from "./types";

const breakfastNote = {
  fr: "Petit-déjeuner annoncé comme inclus (à confirmer).",
  ar: "الفطور معلن عنه كمشمول (يُرجى التأكيد).",
  en: "Breakfast advertised as included (to be confirmed).",
};
const detailPlaceholder = {
  fr: "Description détaillée à compléter par l’hôtel depuis le tableau de bord.",
  ar: "الوصف المفصل يُستكمل من طرف الفندق عبر لوحة التحكم.",
  en: "Detailed description to be completed by the hotel from the dashboard.",
};

export const seedRooms: Room[] = [
  {
    id: "seed-single", slug: "chambre-single", category: "single",
    name: { fr: "Chambre Single", ar: "غرفة فردية", en: "Single Room" },
    short_description: {
      fr: "Une chambre individuelle pour un séjour au calme à Douéra.",
      ar: "غرفة فردية لإقامة هادئة في الدويرة.",
      en: "A single room for a quiet stay in Douéra.",
    },
    description: detailPlaceholder, amenities: [], capacity: 1, bed_info: {},
    price_per_night: 4500, currency: "DZD", price_verified: false, breakfast_included: true,
    breakfast_info: breakfastNote, panorama_url: null, model_url: null, is_active: true, sort_order: 1, room_images: [],
  },
  {
    id: "seed-double", slug: "chambre-double", category: "double",
    name: { fr: "Chambre Double", ar: "غرفة مزدوجة", en: "Double Room" },
    short_description: {
      fr: "Une chambre pour deux personnes, pensée pour le confort et le repos.",
      ar: "غرفة لشخصين، مصممة للراحة والاسترخاء.",
      en: "A room for two, designed for comfort and rest.",
    },
    description: detailPlaceholder, amenities: [], capacity: 2, bed_info: {},
    price_per_night: 7000, currency: "DZD", price_verified: false, breakfast_included: true,
    breakfast_info: breakfastNote, panorama_url: null, model_url: null, is_active: true, sort_order: 2, room_images: [],
  },
];

export const seedMenuCategories: MenuCategory[] = [
  { id: "seed-lunch", slug: "dejeuner", name: { fr: "Déjeuner", ar: "الغداء", en: "Lunch" }, description: {}, is_active: true, sort_order: 1 },
  { id: "seed-dinner", slug: "diner", name: { fr: "Dîner", ar: "العشاء", en: "Dinner" }, description: {}, is_active: true, sort_order: 2 },
];

export const seedGalleryCategories: GalleryCategory[] = [
  ["exterieur", "Extérieur", "الواجهة", "Exterior"],
  ["reception", "Réception", "الاستقبال", "Reception"],
  ["chambres", "Chambres", "الغرف", "Rooms"],
  ["restaurant", "Restaurant", "المطعم", "Restaurant"],
  ["cuisine", "Cuisine", "الأطباق", "Food"],
  ["equipements", "Équipements", "المرافق", "Facilities"],
].map(([slug, fr, ar, en], i) => ({ id: `seed-${slug}`, slug, name: { fr, ar, en }, sort_order: i + 1 }));

export const seedSettings: SiteSettings = {
  hotel: {
    name: "Hôtel El Sahel", name_ar: "فندق الساحل",
    address: { fr: "01 Rue Mohamed Lazzouni, Douéra, Algérie", ar: "01 شارع محمد لزوني، الدويرة، الجزائر", en: "01 Rue Mohamed Lazzouni, Douéra, Algeria" },
    phone: "+21323144640", phone_display: "023 14 46 40", email: "elsahelhotel@gmail.com", whatsapp: "",
    contact_verified: false, maps_query: "Hôtel El Sahel, 01 Rue Mohamed Lazzouni, Douéra, Algérie",
    opening_info: { fr: "", ar: "", en: "" }, classification: "",
  },
  social: { facebook: "", instagram: "", tiktok: "", tripadvisor: "" },
  home: {
    hero_title: { fr: "L’élégance de l’hospitalité à Douéra.", ar: "أناقة الضيافة في الدويرة.", en: "The elegance of hospitality in Douéra." },
    hero_subtitle: {
      fr: "Découvrez une expérience de confort et d’accueil au cœur de Douéra.",
      ar: "اكتشفوا تجربة من الراحة وحسن الاستقبال في قلب الدويرة.",
      en: "Discover an experience of comfort and welcome in the heart of Douéra.",
    },
    intro_title: { fr: "Une adresse d’accueil à Douéra", ar: "عنوان للضيافة في الدويرة", en: "A welcoming address in Douéra" },
    intro_text: {
      fr: "Hôtel El Sahel vous accueille au 01 Rue Mohamed Lazzouni, à Douéra. Chambres, restaurant et accueil : tout est pensé pour que votre séjour soit simple et reposant.",
      ar: "يرحب بكم فندق الساحل في 01 شارع محمد لزوني بالدويرة. الغرف والمطعم والاستقبال: كل شيء مهيأ لتكون إقامتكم بسيطة ومريحة.",
      en: "Hôtel El Sahel welcomes you at 01 Rue Mohamed Lazzouni, Douéra. Rooms, restaurant and reception: everything is designed to make your stay simple and restful.",
    },
  },
  about: {
    welcome: { fr: "Bienvenue à l’Hôtel El Sahel, à Douéra, dans la wilaya d’Alger.", ar: "مرحبا بكم في فندق الساحل بالدويرة، ولاية الجزائر.", en: "Welcome to Hôtel El Sahel in Douéra, in the province of Algiers." },
    philosophy: { fr: "Texte à rédiger par la direction : la vision et les valeurs de l’hôtel.", ar: "نص تحرره الإدارة: رؤية الفندق وقيمه.", en: "Text to be written by management: the hotel’s vision and values." },
    hospitality: { fr: "Texte à rédiger par la direction : l’accueil et le service.", ar: "نص تحرره الإدارة: الاستقبال والخدمة.", en: "Text to be written by management: welcome and service." },
    comfort: { fr: "Texte à rédiger par la direction : le confort des chambres.", ar: "نص تحرره الإدارة: راحة الغرف.", en: "Text to be written by management: room comfort." },
    location: { fr: "L’hôtel est situé 01 Rue Mohamed Lazzouni, à Douéra.", ar: "يقع الفندق في 01 شارع محمد لزوني بالدويرة.", en: "The hotel is located at 01 Rue Mohamed Lazzouni, Douéra." },
    experience: { fr: "Texte à rédiger par la direction : l’expérience des clients.", ar: "نص تحرره الإدارة: تجربة النزلاء.", en: "Text to be written by management: the guest experience." },
  },
  restaurant: {
    intro: { fr: "Le restaurant de l’hôtel propose le déjeuner et le dîner.", ar: "يقدم مطعم الفندق وجبتي الغداء والعشاء.", en: "The hotel restaurant serves lunch and dinner." },
    lunch_price: 1500, dinner_price: 1500, currency: "DZD", prices_verified: false, hours: { fr: "", ar: "", en: "" },
  },
  features: {
    items: [
      { id: "restaurant", icon: "restaurant", label: { fr: "Restaurant sur place", ar: "مطعم داخل الفندق", en: "On-site restaurant" }, verified: true },
      { id: "breakfast", icon: "breakfast", label: { fr: "Petit-déjeuner inclus", ar: "الفطور مشمول", en: "Breakfast included" }, verified: false },
    ],
  },
  booking: { enabled: true, max_guests: 10, max_rooms: 5, max_nights: 30, response_time: { fr: "", ar: "", en: "" } },
  languages: { enabled: ["fr", "ar", "en"], default: "fr" },
};
