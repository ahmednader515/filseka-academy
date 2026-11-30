import { buildPublicSitemap } from "@/lib/public-sitemap";
import type { MetadataRoute } from "next";
import { getCoursesPublished } from "@/lib/db";
import { listBlogPosts } from "@/lib/blog-db";
import { getSiteContent, siteUrl } from "@/lib/site-content";
export const revalidate = 300;
export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  const [courses, posts, site] = await Promise.all([getCoursesPublished(), listBlogPosts(), getSiteContent()]);
  return buildPublicSitemap(siteUrl(), courses, posts, Object.keys(site.pages));
}
