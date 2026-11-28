import type { MetadataRoute } from "next";
import { siteUrl } from "@/lib/site-content";
export default function robots(): MetadataRoute.Robots {
  return { rules: [{ userAgent: "*", allow: ["/", "/api/site-assets/", "/api/social-image"], disallow: ["/dashboard/", "/api/", "/login/", "/verify-email"] }], sitemap: `${siteUrl()}/sitemap.xml`, host: siteUrl() };
}
