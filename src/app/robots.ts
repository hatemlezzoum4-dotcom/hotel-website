import type { MetadataRoute } from "next";
import { siteUrl } from "@/lib/site";

export default function robots(): MetadataRoute.Robots {
  return {
    rules: [{ userAgent: "*", allow: "/", disallow: ["/fr/admin", "/ar/admin", "/en/admin", "/api/"] }],
    sitemap: `${siteUrl()}/sitemap.xml`,
  };
}
