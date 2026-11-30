type CourseEntry = { slug: string; updatedAt?: unknown; updated_at?: unknown };
type PostEntry = { slug: string; isPublished: boolean; isDemo?: boolean; updatedAt: string };
export function buildPublicSitemap(base: string, courses: CourseEntry[], posts: PostEntry[], pageKeys: string[]) {
  // SEO entries for drafts live under blog/slug; they are not standalone public pages.
  const custom = pageKeys.filter(key => /^[a-z0-9-]+$/.test(key) && key !== "home");
  const paths = ["", "about", "contact", "courses", "teachers", "blog", "store", "portfolio", ...custom];
  const entries: { url: string; lastModified?: Date; changeFrequency?: "weekly" }[] = [...new Set(paths)].map(path => ({ url: `${base}/${path}`, changeFrequency: "weekly" }));
  for (const course of courses) {
    const value = course.updatedAt ?? course.updated_at; const date = value ? new Date(String(value)) : null;
    entries.push({ url: `${base}/courses/${encodeURIComponent(course.slug)}`, ...(date && !Number.isNaN(date.getTime()) ? { lastModified: date } : {}) });
  }
  for (const post of posts.filter(post => post.isPublished && !post.isDemo)) {
    const date = new Date(post.updatedAt);
    entries.push({ url: `${base}/blog/${encodeURIComponent(post.slug)}`, ...(!Number.isNaN(date.getTime()) ? { lastModified: date } : {}) });
  }
  return [...new Map(entries.map(entry => [entry.url, entry])).values()];
}
