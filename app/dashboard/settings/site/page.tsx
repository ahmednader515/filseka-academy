import { getServerSession } from "@/lib/session";
import { redirect } from "next/navigation";
import { authOptions } from "@/lib/auth";
import { getSiteContent } from "@/lib/site-content";
import { getCoursesAll, listTeachersForHomepage } from "@/lib/db";
import { listBlogPosts } from "@/lib/blog-db";
import { SITE_COPY_DEFAULTS } from "@/lib/site-copy-defaults";
import { SiteSettingsForm } from "./SiteSettingsForm";
export default async function SiteSettingsPage() {
  const session = await getServerSession(authOptions);
  if (!session || !["ADMIN", "ASSISTANT_ADMIN"].includes(session.user.role)) redirect("/dashboard");
  const [site, courses, teachers, posts] = await Promise.all([getSiteContent(), getCoursesAll(), listTeachersForHomepage(), listBlogPosts(false)]);
  const content = structuredClone(site);
  content.copy = { ...SITE_COPY_DEFAULTS, ...content.copy };
  for (const [key, title] of [["home", "الرئيسية"], ["courses", "الكورسات"], ["teachers", "المدربون"], ["about", "من نحن"], ["contact", "تواصل معنا"], ["blog", "المدونة"], ["store", "المكتبة"], ["portfolio", "معرض الأعمال"], ["support", "الدعم"]]) {
    content.pages[key] ??= { title: { ar: title, en: key }, body: { ar: "", en: "" }, seoTitle: "", seoDescription: "", seoImage: "" };
  }
  for (const post of posts) content.pages[`blog/${post.slug}`] ??= { title: { ar: post.title, en: post.titleEn || post.title }, body: { ar: "", en: "" }, seoTitle: "", seoDescription: "", seoImage: "" };
  for (const course of courses.filter(course => !course.id.startsWith("demo-media-course-"))) content.courseExtras[course.id] ??= { introVideo: "", seoTitle: "", seoDescription: "", seoImage: "" };
  for (const teacher of teachers) content.teacherExtras[teacher.id] ??= { bio: { ar: "", en: "" }, social: { Facebook: "", Instagram: "", TikTok: "", YouTube: "", LinkedIn: "", Telegram: "" } };
  return <SiteSettingsForm initial={content} courses={courses.filter(course => !course.id.startsWith("demo-media-course-")).map(course => ({ id: course.id, name: (course as unknown as { titleAr?: string }).titleAr || course.title_ar || course.title }))} teachers={teachers.map(teacher => ({ id: teacher.id, name: teacher.name }))} />;
}
