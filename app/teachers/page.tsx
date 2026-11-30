import { teacherSchema } from "@/lib/structured-data";
import { jsonLd } from "@/lib/seo";
import { siteUrl } from "@/lib/site-content";
import { teacherSpecialty } from "@/lib/teacher-specialty";
import { getSiteContent } from "@/lib/site-content";
import { pageMetadata } from "@/lib/seo";
import { listTeachersForHomepage } from "@/lib/db";
import { getLocaleFromCookie } from "@/lib/i18n/server";
import { TeachersBrowseClient } from "./TeachersBrowseClient";

export const revalidate = 60;


async function originalMetadata() {
  const ar = (await getLocaleFromCookie()) === "ar";
  return {
    title: ar ? "المدربون | في السكة أكاديمي" : "Trainers | Filsaka Academy",
    description: ar ? "تعرّف على مدربي الأكاديمية واكتشف تخصصاتهم وكورساتهم المتاحة." : "Meet the academy trainers and explore their specialties and available courses.",
  };
}

export default async function TeachersPage() {
  const teachers = await listTeachersForHomepage().catch(() => []);

  const site = await getSiteContent();
  const enriched = teachers.map(teacher => ({ ...teacher, specialty: teacherSpecialty(teacher.teacherSubject, site.teacherExtras[teacher.id]?.specialty, site.specialties), bio: site.teacherExtras[teacher.id]?.bio, social: site.teacherExtras[teacher.id]?.social }));
  return <><script type="application/ld+json" dangerouslySetInnerHTML={{ __html: jsonLd({ "@context": "https://schema.org", "@type": "ItemList", itemListElement: enriched.map((teacher, index) => ({ "@type": "ListItem", position: index + 1, item: teacherSchema(siteUrl(), { ...teacher, bio: teacher.bio?.ar }, site.name) })) }) }} /><TeachersBrowseClient initialTeachers={enriched} specialtyOptions={site.specialties} /></>;
}

export async function generateMetadata() { const metadata = await originalMetadata(); return pageMetadata("/teachers", { title: String(metadata.title || "Filseka Academy"), description: String(metadata.description || "") }); }
