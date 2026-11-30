import { jsonLd } from "@/lib/seo";
import { siteUrl } from "@/lib/site-content";
import { getSiteContent } from "@/lib/site-content";
import { Suspense } from "react";
import { getCategories, getCoursesPublished, listTeachersForHomepage } from "@/lib/db";
import { pageMetadata } from "@/lib/seo";
import { CatalogBrowseClient, CatalogView } from "./CatalogBrowseClient";
export const revalidate = 60;
export async function generateMetadata() { return pageMetadata("/courses", { title: "الكورسات | في السكة أكاديمي", description: "اختر كورسك في الإعلام والإذاعة والبودكاست وصناعة المحتوى." }); }
export default async function CoursesPage() {
  const [courses, categories, records] = await Promise.all([getCoursesPublished(true), getCategories(), listTeachersForHomepage()]);
  const site = await getSiteContent();
  const data = { courses, categories, teachers: records.map(teacher => ({ id: teacher.id, name: teacher.name, bio: site.teacherExtras[teacher.id]?.bio, social: site.teacherExtras[teacher.id]?.social })) };
  return <><script type="application/ld+json" dangerouslySetInnerHTML={{ __html: jsonLd({ "@context": "https://schema.org", "@type": "ItemList", itemListElement: courses.map((course, index) => ({ "@type": "ListItem", position: index + 1, url: `${siteUrl()}/courses/${encodeURIComponent(course.slug)}`, item: { "@type": "Course", name: (course as unknown as { titleAr?: string }).titleAr || course.title, description: course.description, provider: { "@type": "EducationalOrganization", name: site.name, url: siteUrl() } } })) }) }} /><Suspense fallback={<CatalogView {...data} />}><CatalogBrowseClient {...data} /></Suspense></>;
}
