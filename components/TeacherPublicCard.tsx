"use client";
import { useImageAlt } from "@/components/ImageAltProvider";
import { cleanTeacherSubject } from "@/lib/teacher-specialty";
import Link from "next/link";

export type TeacherCardCourse = { id: string; slug: string; title: string };

type Props = {
  teacherId: string;
  name: string;
  teacherSubject: string | null;
  teacherAvatarUrl: string | null;
  courses: TeacherCardCourse[];
  titleTag?: "h2" | "h3";
  variant?: "default" | "spotlight";
  isDemo?: boolean;
  demoAvatarPosition?: string;
  demoLabel?: string;
};

/** بطاقة خبير — التخصص وقائمة كورساته المنشورة داخل البطاقة فقط */
export function TeacherPublicCard({
  teacherId,
  name,
  teacherSubject,
  teacherAvatarUrl,
  courses,
  titleTag: TitleTag = "h3",
  variant = "default",
  isDemo = false,
  demoAvatarPosition,
  demoLabel = "Demo",
}: Props) {
  const getImageAlt = useImageAlt();
  const subject = cleanTeacherSubject(teacherSubject || "") || "خبير على المنصة";
  const profileHref = `/courses?teacher=${encodeURIComponent(teacherId)}`;
  const previewCourses = courses.slice(0, 2);
  const moreCount = courses.length > 2 ? courses.length - 2 : 0;

  if (variant === "spotlight") {
    const content = <>
      {isDemo && demoAvatarPosition ? (
        <span className="academy-trainer-demo-photo" style={{ backgroundImage: `url("${teacherAvatarUrl}")`, backgroundPosition: demoAvatarPosition }} aria-hidden="true" />
      ) : (
        // eslint-disable-next-line @next/next/no-img-element
        <img src={teacherAvatarUrl || "/teacher-avatar.svg"} alt={getImageAlt(`teacher:${teacherId}`, name)} loading="lazy" />
      )}
      {isDemo && <span className="academy-trainer-demo-badge">{demoLabel}</span>}
      <div className="academy-trainer-caption"><TitleTag>{name}</TitleTag><p>{subject}</p></div>
    </>;
    return <article className="academy-trainer-card">
      {isDemo ? <div className="academy-trainer-card-content">{content}</div> : <Link href={profileHref} className="academy-trainer-card-content">{content}</Link>}
    </article>;
  }

  return (
    <article
      dir="rtl"
      className="group flex w-full max-w-[16.5rem] flex-col overflow-hidden rounded-2xl border border-[var(--color-border)] bg-gradient-to-b from-[var(--color-primary)]/10 via-[var(--color-surface)] to-[var(--color-surface)] p-4 shadow-[var(--shadow-card)] ring-1 ring-black/5 transition duration-300 hover:-translate-y-1 hover:border-[var(--color-primary)]/45 hover:shadow-[var(--shadow-hover)] sm:max-w-[17.25rem]"
    >
      <Link
        href={profileHref}
        className="block shrink-0 outline-none focus-visible:ring-2 focus-visible:ring-[var(--color-primary)]/60 focus-visible:ring-offset-2 focus-visible:ring-offset-[var(--color-background)]"
      >
        <div className="relative mx-auto aspect-square w-full max-w-[12.5rem] shrink-0 overflow-hidden rounded-xl bg-[var(--color-background)]/40 ring-1 ring-black/10">
          {teacherAvatarUrl ? (
            // eslint-disable-next-line @next/next/no-img-element
            <img
              src={teacherAvatarUrl}
              alt={getImageAlt(`teacher:${teacherId}`, name)}
              className="h-full w-full object-cover object-center transition duration-500 ease-out group-hover:scale-[1.03]"
            />
          ) : (
            <div className="flex h-full w-full items-center justify-center bg-[var(--color-surface)]">
              <span className="text-5xl font-bold tracking-tight text-[var(--color-muted)]/40 transition group-hover:text-[var(--color-muted)]/60">
                {(name?.trim()[0] ?? "?").toUpperCase()}
              </span>
            </div>
          )}
        </div>
        <div className="mt-5 flex flex-col items-center pb-0.5 pt-1 text-center">
          <TitleTag className="line-clamp-2 text-lg font-bold leading-snug text-[var(--color-foreground)] sm:text-xl">
            {name}
          </TitleTag>
          <p className="mt-2 line-clamp-2 max-w-[14rem] text-sm font-normal leading-relaxed text-[var(--color-muted)]">
            {subject}
          </p>
        </div>
      </Link>

      <div className="mt-4 min-h-[3.25rem] flex-1 border-t border-[var(--color-border)] pt-3">
        {courses.length > 0 ? (
          <>
            <p className="mb-2 text-center text-[0.7rem] font-semibold uppercase tracking-wide text-[var(--color-muted)]/80">
              الكورسات
            </p>
            <ul className="space-y-2 px-1 text-right">
              {previewCourses.map((c) => (
                <li
                  key={c.id}
                  className="text-sm leading-snug text-[var(--color-foreground)] [text-wrap:pretty]"
                >
                  <span className="line-clamp-2">{c.title}</span>
                </li>
              ))}
            </ul>
            {moreCount > 0 ? (
              <p className="mt-2 text-center text-[0.7rem] text-[var(--color-muted)]">
                {moreCount === 1
                  ? "وكورس إضافي…"
                  : `و${moreCount} كورسات إضافية…`}
              </p>
            ) : null}
            <Link
              href={profileHref}
              className="mt-3 block text-center text-xs font-medium text-[var(--color-primary)] underline-offset-2 hover:underline"
            >
              صفحة جميع كورسات الخبير ←
            </Link>
          </>
        ) : (
          <p className="px-1 text-center text-xs leading-relaxed text-[var(--color-muted)]">
            لا توجد كورسات منشورة ضمن بطاقة هذا الخبير حتى الآن.
          </p>
        )}
      </div>
    </article>
  );
}
