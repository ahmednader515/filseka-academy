import type { MetadataRoute } from "next";
import { getCoursesPublished } from "@/lib/db";
import { listBlogPosts } from "@/lib/blog-db";
import { getSiteContent, siteUrl } from "@/lib/site-content";
export const revalidate = 300;
export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  const [courses, posts, site] = await Promise.all([getCoursesPublished(), listBlogPosts().catch(() => []), getSiteContent()]);
  const paths = ["", "about", "contact", "courses", "teachers", "blog", "store", "portfolio", ...Object.keys(site.pages).filter(key => !["home", "about", "contact"].includes(key))];
  return [ ...[...new Set(paths)].map(path => ({ url: `${siteUrl()}/${path}`, changeFrequency: "weekly" as const })),
    ...courses.map(course => ({ url: `${siteUrl()}/courses/${encodeURIComponent(course.slug)}` })),
    ...posts.filter(post => post.isPublished && !post.isDemo).map(post => ({ url: `${siteUrl()}/blog/${encodeURIComponent(post.slug)}`, lastModified: new Date(post.updatedAt) })),
  ];
}
