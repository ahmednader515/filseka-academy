import { getServerSession } from "@/lib/session";
import { redirect } from "next/navigation";
import { authOptions } from "@/lib/auth";
import { getSiteContent } from "@/lib/site-content";
import { getCoursesAll, listTeachersForHomepage, getCategories } from "@/lib/db";
import { listBlogPosts } from "@/lib/blog-db";
import { SITE_COPY_DEFAULTS } from "@/lib/site-copy-defaults";
import { SiteSettingsForm } from "./SiteSettingsForm";
import { TEACHER_SOCIAL_PLATFORMS } from "@/lib/public-profile-validation";
export default async function SiteSettingsPage() {
  const session = await getServerSession(authOptions);
  if (!session || !["ADMIN", "ASSISTANT_ADMIN"].includes(session.user.role)) redirect("/dashboard");
  const [site, courses, teachers, posts, categories] = await Promise.all([getSiteContent(), getCoursesAll(), listTeachersForHomepage(), listBlogPosts(false), getCategories()]);
  const content = structuredClone(site);
  content.copy = { ...SITE_COPY_DEFAULTS, ...content.copy };
  for (const [key, title] of [["home", "الرئيسية"], ["courses", "الكورسات"], ["teachers", "المدربون"], ["about", "من نحن"], ["contact", "تواصل معنا"], ["blog", "المدونة"], ["store", "المكتبة"], ["portfolio", "معرض الأعمال"], ["support", "الدعم"]]) {
    content.pages[key] ??= { title: { ar: title, en: key }, body: { ar: "", en: "" }, seoTitle: "", seoDescription: "", seoImage: "" };
  }
  for (const post of posts) content.pages[`blog/${post.slug}`] ??= { title: { ar: post.title, en: post.titleEn || post.title }, body: { ar: "", en: "" }, seoTitle: "", seoDescription: "", seoImage: "" };
  for (const course of courses.filter(course => !course.id.startsWith("demo-media-course-"))) content.courseExtras[course.id] ??= { introVideo: "", seoTitle: "", seoDescription: "", seoImage: "" };
  for (const teacher of teachers) {
    const extra = content.teacherExtras[teacher.id] ?? { bio: { ar: "", en: "" }, social: {} };
    content.teacherExtras[teacher.id] = { ...extra, social: { ...Object.fromEntries(TEACHER_SOCIAL_PLATFORMS.map(platform => [platform, ""])), ...extra.social } };
  }
  const imageAltLabels: Record<string, string> = { logo: "اللوجو", heroBackground: "هيرو الرئيسية", aboutBackground: "هيرو من نحن", contactBackground: "هيرو التواصل", teachersBackground: "هيرو المدربين", blogBackground: "هيرو المدونة", mobileApp: "صورة تطبيق الأكاديمية" };
  for (const course of courses.filter(course => !course.id.startsWith("demo-"))) imageAltLabels[`course:${course.id}`] = `كورس: ${(course as unknown as { titleAr?: string }).titleAr || course.title}`;
  for (const teacher of teachers) imageAltLabels[`teacher:${teacher.id}`] = `المدرب: ${teacher.name}`;
  for (const category of categories) imageAltLabels[`category:${category.slug}`] = `القسم: ${(category as unknown as { nameAr?: string }).nameAr || category.name}`;
  for (const post of posts) imageAltLabels[`blog:${post.slug}`] = `المقال: ${post.title}`;
  for (const [key, page] of Object.entries(content.pages)) imageAltLabels[`page:${key}`] = `صفحة: ${page.title.ar}`;
  for (const key of Object.keys(imageAltLabels)) content.imageAlts[key] ??= { ar: "", en: "" };
  return <SiteSettingsForm imageAltLabels={imageAltLabels} initial={content} courses={courses.filter(course => !course.id.startsWith("demo-media-course-")).map(course => ({ id: course.id, name: (course as unknown as { titleAr?: string }).titleAr || course.title_ar || course.title }))} teachers={teachers.map(teacher => ({ id: teacher.id, name: teacher.name }))} />;
}
