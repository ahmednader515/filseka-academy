import "server-only";
import { revalidatePath, revalidateTag } from "next/cache";
export const PUBLIC_CACHE_REVISION = "2026-12-03-public-v3";
export function purgePublicCaches() {
  for (const tag of ["site-content", "homepage-settings", "homepage-content", "public-blog"]) revalidateTag(tag, { expire: 0 });
  revalidatePath("/", "layout");
  const paths = ["/", "/courses", "/teachers", "/store", "/about", "/contact", "/blog", "/support", "/terms", "/privacy", "/refund", "/faq", "/terms-and-conditions", "/privacy-policy", "/refund-policy", "/sitemap.xml", "/manifest.json", "/api/social-image"];
  for (const path of paths) revalidatePath(path);
  for (const asset of ["logo", "favicon", "icon512", "appleIcon", "shareImage", "heroBackground", "aboutBackground", "contactBackground", "teachersBackground", "blogBackground", "mobileApp"]) revalidatePath(`/api/site-assets/${asset}`);
  return paths;
}
