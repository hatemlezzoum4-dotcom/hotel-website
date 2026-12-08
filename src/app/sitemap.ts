import type { MetadataRoute } from "next";
import { locales } from "@/lib/i18n/config";
import { siteUrl } from "@/lib/site";
import { getSiteContent } from "@/lib/data";

export const revalidate = 3600;

export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  const base = siteUrl();
  const { rooms } = await getSiteContent();
  const paths = ["", "/chambres", "/restaurant", "/galerie", "/a-propos", "/contact", "/reservation", ...rooms.map((r) => `/chambres/${r.slug}`)];
  return paths.map((p) => ({
    url: `${base}/fr${p}`,
    changeFrequency: "weekly",
    priority: p === "" ? 1 : 0.7,
    alternates: { languages: Object.fromEntries(locales.map((l) => [l, `${base}/${l}${p}`])) },
  }));
}
