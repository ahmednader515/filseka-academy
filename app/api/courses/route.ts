import { NextRequest, NextResponse } from "next/server";
import { getServerSession } from "@/lib/session";
import { authOptions } from "@/lib/auth";
import { saveSiteEntity } from "@/lib/site-content";
import { publicMediaUrl } from "@/lib/public-profile-validation";
import { isAllowedRequestOrigin } from "@/lib/request-origin";
import {
  getCoursesPublished,
  courseExistsBySlug,
  createCourse,
  createLesson,
  createQuiz,
  createQuestion,
  createQuestionOption,
  findCategoryByNameForDashboard,
  createCategory,
  categoryIsManageableOnDashboard,
  getUserById,
} from "@/lib/db";

export async function GET() {
  try {
    const courses = await getCoursesPublished(true);
    return NextResponse.json(courses, { headers: { "Cache-Control": "public, max-age=0, s-maxage=60, stale-while-revalidate=120" } });
  } catch (error) {
    console.error("API courses:", error);
    return NextResponse.json(
      { error: "فشل جلب الكورسات" },
      { status: 500 }
    );
  }
}

type LessonInput = { title: string; titleAr?: string; videoUrl?: string; content?: string; pdfUrl?: string; homeworkImageUrl?: string };
type QuestionOptionInput = { text: string; isCorrect: boolean };
type QuestionInput = { type: "MULTIPLE_CHOICE" | "ESSAY" | "TRUE_FALSE"; questionText: string; questionImageUrl?: string; options?: QuestionOptionInput[] };
type QuizInput = { title: string; timeLimitMinutes?: number | null; questions: QuestionInput[] };

export async function POST(request: NextRequest) {
  const session = await getServerSession(authOptions);
  if (!session || (session.user.role !== "ADMIN" && session.user.role !== "ASSISTANT_ADMIN" && session.user.role !== "TEACHER")) {
    return NextResponse.json({ error: "غير مصرح" }, { status: 403 });
  }
  if (!isAllowedRequestOrigin(request)) return NextResponse.json({ error: "INVALID_ORIGIN" }, { status: 403 });

  let body: {
    teacherId?: string;
    title?: string;
    titleAr?: string;
    titleEn?: string;
    slug: string;
    description?: string;
    descriptionAr?: string;
    descriptionEn?: string;
    shortDesc?: string;
    shortDescAr?: string;
    shortDescEn?: string;
    imageUrl?: string;
    introVideo?: unknown;
    lectureCount?: unknown;
    isPublished?: boolean;
    price?: number;
    maxQuizAttempts?: number | null;
    categoryId?: string | null;
    categoryName?: string;
    categoryNameAr?: string;
    categoryNameEn?: string;
    acceptsHomework?: boolean;
    lessons?: LessonInput[];
    quizzes?: QuizInput[];
    contentOrder?: Array<{ type: "lesson"; index: number } | { type: "quiz"; index: number }>;
  };
  try {
    body = await request.json();
  } catch {
    return NextResponse.json({ error: "طلب غير صالح" }, { status: 400 });
  }

  let creatorId = session.user.id;
  if (body.lectureCount !== undefined && body.lectureCount !== null &&
    (typeof body.lectureCount !== "number" || !Number.isSafeInteger(body.lectureCount) || body.lectureCount < 0 || body.lectureCount > 100000)) {
    return NextResponse.json({ error: "عدد المحاضرات يجب أن يكون عددًا صحيحًا من 0 إلى 100000" }, { status: 400 });
  }
  const introVideo = publicMediaUrl.safeParse(body.introVideo ?? "");
  if (!introVideo.success) return NextResponse.json({ error: "رابط الفيديو التعريفي غير صالح" }, { status: 400 });
  if (session.user.role === "ADMIN" && !body.teacherId?.trim()) return NextResponse.json({ error: "اختر المدرب المسؤول عن الكورس" }, { status: 400 });
  if (body.teacherId != null) {
    if (session.user.role !== "ADMIN") {
      return NextResponse.json({ error: "غير مصرح" }, { status: 403 });
    }
    if (typeof body.teacherId !== "string" || !body.teacherId.trim()) {
      return NextResponse.json({ error: "المدرس غير صالح" }, { status: 400 });
    }
    const teacher = await getUserById(body.teacherId.trim());
    if (!teacher || teacher.role !== "TEACHER") {
      return NextResponse.json({ error: "المدرس غير صالح" }, { status: 400 });
    }
    creatorId = teacher.id;
  }

  const titleAr = (body.titleAr ?? body.title)?.trim();
  const titleEn = (body.titleEn ?? body.title)?.trim();
  const slug = body.slug?.trim();
  const descriptionAr = (body.descriptionAr ?? body.description)?.trim();
  const descriptionEn = (body.descriptionEn ?? "").trim();
  if (!titleAr || !titleEn || !slug || !descriptionAr || !descriptionEn) {
    return NextResponse.json({ error: "العنوان والوصف بالعربية والإنجليزية مطلوبة" }, { status: 400 });
  }

  const exists = await courseExistsBySlug(slug.trim());
  if (exists) {
    return NextResponse.json({ error: "رابط الكورس مستخدم مسبقاً" }, { status: 400 });
  }

  let categoryId: string | null = null;
  const catNameAr = (body.categoryNameAr ?? body.categoryName)?.trim();
  const catNameEn = (body.categoryNameEn ?? body.categoryName)?.trim();
  const role = session.user.role;
  const categoryOwnerRole = creatorId !== session.user.id ? "TEACHER" : role;
  if (catNameAr || catNameEn) {
    let cat =
      (catNameAr ? await findCategoryByNameForDashboard(catNameAr, creatorId, categoryOwnerRole) : null) ??
      (catNameEn ? await findCategoryByNameForDashboard(catNameEn, creatorId, categoryOwnerRole) : null);
    if (!cat) {
      const slugBase = (catNameEn || catNameAr || "cat");
      const slugCat = slugBase.toLowerCase().replace(/\s+/g, "-").replace(/[^\w\u0600-\u06FF-]+/g, "") || "cat";
      const uniqueSlug = slugCat + "-" + Date.now();
      cat = await createCategory({
        name: catNameEn || catNameAr || slugBase,
        name_ar: catNameAr || catNameEn || slugBase,
        slug: uniqueSlug,
        created_by_id: creatorId,
      });
    }
    categoryId = cat.id;
  } else if (body.categoryId?.trim()) {
    const cid = body.categoryId.trim();
    const ok = await categoryIsManageableOnDashboard(cid, session.user.id, role);
    if (!ok) {
      return NextResponse.json({ error: "القسم غير صالح أو غير مسموح" }, { status: 400 });
    }
    categoryId = cid;
  }

  let course;
  try {
    course = await createCourse({
      title: titleEn,
      title_ar: titleAr,
      slug,
      description: descriptionAr,
      description_en: descriptionEn,
      short_desc: (body.shortDescAr ?? body.shortDesc)?.trim() || null,
      short_desc_en: (body.shortDescEn ?? "").trim() || null,
      image_url: body.imageUrl?.trim() || null,
      price: body.price ?? 0,
      is_published: body.isPublished !== false,
      created_by_id: creatorId,
      max_quiz_attempts: body.maxQuizAttempts ?? null,
      category_id: categoryId,
      accepts_homework: !!body.acceptsHomework,
    });
  } catch (err) {
    const msg = err instanceof Error ? err.message : String(err);
    console.error("createCourse error:", err);
    if (msg.includes("foreign key") || msg.includes("فشل إنشاء الكورس")) {
      return NextResponse.json(
        { error: "فشل إنشاء الكورس. جرّب تسجيل الخروج ثم الدخول مرة أخرى (حسابك قد لا يكون في قاعدة البيانات الحالية)." },
        { status: 500 }
      );
    }
    return NextResponse.json(
      { error: msg || "فشل إنشاء الكورس" },
      { status: 500 }
    );
  }

  const lessons = body.lessons ?? [];
  const quizzes = body.quizzes ?? [];
  const contentOrder = body.contentOrder ?? [
    ...lessons.map((_, i) => ({ type: "lesson" as const, index: i })),
    ...quizzes.map((_, i) => ({ type: "quiz" as const, index: i })),
  ];

  for (let i = 0; i < lessons.length; i++) {
    const le = lessons[i];
    const lessonSlug = `${slug.trim()}-${i + 1}`.replace(/\s+/g, "-");
    const order = contentOrder.findIndex((e) => e.type === "lesson" && e.index === i);
    const orderVal = order >= 0 ? order : i;
    await createLesson({
      course_id: course.id,
      title: le.title?.trim() || `حصة ${i + 1}`,
      title_ar: (le as { titleAr?: string }).titleAr?.trim() || null,
      slug: lessonSlug,
      content: le.content?.trim() || null,
      video_url: le.videoUrl?.trim() || null,
      pdf_url: le.pdfUrl?.trim() || null,
      order: orderVal,
      accepts_homework: !!(le as { acceptsHomework?: boolean }).acceptsHomework,
      homework_image_url: le.homeworkImageUrl?.trim() || null,
    });
  }

  for (let qi = 0; qi < quizzes.length; qi++) {
    const q = quizzes[qi];
    const order = contentOrder.findIndex((e) => e.type === "quiz" && e.index === qi);
    const orderVal = order >= 0 ? order : lessons.length + qi;
    const mins = q.timeLimitMinutes;
    const timeLimitMinutes =
      typeof mins === "number" && Number.isFinite(mins) && mins >= 1 ? mins : null;
    const quiz = await createQuiz({
      course_id: course.id,
      title: q.title?.trim() || `اختبار ${qi + 1}`,
      order: orderVal,
      time_limit_minutes: timeLimitMinutes,
    });
    const questions = q.questions ?? [];
    for (let qti = 0; qti < questions.length; qti++) {
      const qt = questions[qti];
      const qType = qt.type === "ESSAY" ? "ESSAY" : qt.type === "TRUE_FALSE" ? "TRUE_FALSE" : "MULTIPLE_CHOICE";
      const question = await createQuestion({
        quiz_id: quiz.id,
        type: qType,
        question_text: qt.questionText?.trim() || "",
        question_image_url: qt.questionImageUrl?.trim() || null,
        order: qti + 1,
      });
      if ((qt.type === "MULTIPLE_CHOICE" || qt.type === "TRUE_FALSE") && Array.isArray(qt.options)) {
        for (const opt of qt.options) {
          await createQuestionOption({
            question_id: question.id,
            text: opt.text?.trim() || "",
            is_correct: !!opt.isCorrect,
          });
        }
      }
    }
  }

  await saveSiteEntity("courseExtras", course.id, { lectureCount: body.lectureCount ?? null, introVideo: introVideo.data, seoTitle: "", seoDescription: "", seoImage: "" });
  return NextResponse.json({ id: course.id, title: course.title, slug: course.slug });
}
