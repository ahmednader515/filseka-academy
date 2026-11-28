"use client";
import { BlogBody } from "@/components/BlogBody";
import Link from "next/link";
import { useSearchParams } from "next/navigation";
import { useLocale, useT } from "@/components/LocaleProvider";
import { AcademyIcon } from "@/components/AcademyIcon";
import { pickLocalizedText } from "@/lib/i18n/localized-field";
import { TeacherCoursesSearch, type TeacherCourseListItem } from "./TeacherCoursesSearch";
import type { Category } from "@/lib/types";
import type { getCoursesPublished } from "@/lib/db";
export type CatalogData = { courses: Awaited<ReturnType<typeof getCoursesPublished>>; categories: Category[]; teachers: { id: string; name: string; bio?: { ar: string; en: string }; social?: Record<string, string> }[] };
type Filters = { category?: string; teacher?: string; q?: string; search?: string };
export function CatalogBrowseClient(props: CatalogData) {
  const params = useSearchParams();
  return <CatalogView {...props} filters={{ category: params.get("category") || undefined, teacher: params.get("teacher") || undefined, q: params.get("q") || undefined, search: params.get("search") || undefined }} />;
}
export function CatalogView({ courses, categories, teachers, filters = {} }: CatalogData & { filters?: Filters }) {
  const t = useT(); const locale = useLocale();
  const { category: categorySlug, teacher: teacherId, q: legacyQuery, search } = filters;
  const q = search ?? legacyQuery;
  const selectedCategory = categories.find(category => category.slug === categorySlug?.trim());
  const ar = locale === "ar";
  const localizedCategoryName = (category: Category) => pickLocalizedText(locale, (category as Category & { nameAr?: string | null }).nameAr ?? category.name_ar, category.name);
  const teacher = teachers.find(teacher => teacher.id === teacherId?.trim());
  const teacherName = teacher?.name || null;
  const tid = teacher?.id || "";
  let filtered =
    categorySlug?.trim()
      ? courses.filter((c) => (c as { category?: { slug?: string } }).category?.slug === categorySlug.trim())
      : courses;

  if (tid) {
    filtered = filtered.filter((c) => {
      const row = c as { createdById?: string | null; created_by_id?: string | null };
      const creator = row.createdById ?? row.created_by_id ?? null;
      return creator === tid;
    });
  }

  const categoryName =
    selectedCategory
      ? localizedCategoryName(selectedCategory)
      : null;

  const pageTitle = teacherName
    ? `${t("courses.teacherCoursesPrefix", "Courses by")} ${teacherName}`
    : categoryName
      ? categoryName
      : t("courses.allCoursesTitle", "All courses");

  const pageSubtitle = teacherName
    ? t("courses.teacherCoursesSubtitle", "Published courses by this teacher on the platform")
    : categoryName
      ? t("courses.categoryCoursesSubtitle", "Courses for the selected category only")
      : t("courses.allCoursesSubtitle", "Choose the right course and start learning step by step");

  return (
    <div className="academy-course-catalog" dir={ar ? "rtl" : "ltr"}>
      <nav className="academy-catalog-breadcrumb" aria-label={ar ? "مسار التنقل" : "Breadcrumb"}>
        <Link href="/">{ar ? "الرئيسية" : "Home"}</Link><span aria-hidden="true">/</span>
        {categoryName ? <><Link href="/courses">{ar ? "الكورسات" : "Courses"}</Link><span aria-hidden="true">/</span><span aria-current="page">{categoryName}</span></> : <span aria-current="page">{pageTitle}</span>}
      </nav>
      <header className="academy-catalog-hero">
        <div className="academy-catalog-icon"><AcademyIcon name="book" /></div>
        <div><span className="academy-catalog-eyebrow">{ar ? "تعلّم. أبدع. اصنع تأثيرك." : "Learn. Create. Make an impact."}</span>
          <h1>{pageTitle}</h1><p>{pageSubtitle}</p>
        </div>
        <span className="academy-catalog-count"><strong>{filtered.length}</strong>{ar ? "كورس تدريبي" : "courses"}</span>
      </header>
      {teacher && (teacher.bio?.[locale] || teacher.bio?.ar || Object.values(teacher.social || {}).some(Boolean)) && <section className="mb-6 rounded-xl border border-white/15 p-5"><h2 className="text-xl font-bold">{teacher.name}</h2>{teacher.bio && <BlogBody body={teacher.bio[locale] || teacher.bio.ar} className="site-rich-text" />}<div className="mt-3 flex flex-wrap gap-4">{Object.entries(teacher.social || {}).filter(([,href]) => !!href).map(([name,href]) => <a key={name} href={href} target="_blank" rel="noopener noreferrer" className="underline">{name}</a>)}</div></section>}
      <nav className="academy-catalog-filters" aria-label={ar ? "أقسام الكورسات" : "Course categories"}>
        <Link href={tid ? `/courses?teacher=${encodeURIComponent(tid)}` : "/courses"} aria-current={!selectedCategory ? "page" : undefined}>{ar ? "جميع الكورسات" : "All courses"}</Link>
        {categories.map((category) => <Link key={category.id} href={`/courses?category=${encodeURIComponent(category.slug)}${tid ? `&teacher=${encodeURIComponent(tid)}` : ""}`} aria-current={selectedCategory?.id === category.id ? "page" : undefined}>{localizedCategoryName(category)}</Link>)}
      </nav>

      {filtered.length > 0 ? (
        <TeacherCoursesSearch
          key={JSON.stringify([categorySlug, teacherId, q])}
          initialQuery={q?.trim() ?? ""}
          courses={filtered as TeacherCourseListItem[]}
          groupByCategory={!!tid}
        />
      ) : (
        <div className="rounded-[var(--radius-card)] border border-dashed border-[var(--color-border)] bg-[var(--color-surface)]/50 p-12 text-center">
          <p className="text-[var(--color-muted)]">
            {tid
              ? t("courses.noTeacherCourses", "No published courses for this teacher right now.")
              : categorySlug?.trim()
                ? t("courses.noCategoryCourses", "No courses in this category right now.")
                : t("courses.noCourses", "No published courses yet. Make sure the database is configured and seed is run.")}
          </p>
        </div>
      )}
    </div>
  );
}
