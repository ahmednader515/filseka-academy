import env from "@next/env";
import assert from "node:assert/strict";
import { randomUUID } from "node:crypto";
import { encode } from "next-auth/jwt";
import pg from "pg";
env.loadEnvConfig(process.cwd(), true);
const base = process.env.TEST_BASE_URL || "http://localhost:3000";
assert(["localhost", "127.0.0.1"].includes(new URL(base).hostname));
const pool = new pg.Pool({ connectionString: process.env.DATABASE_URL });
const suffix = randomUUID(), adminId = `qa-forms-${suffix}`, teacherEmail = `qa-teacher-${suffix}@example.invalid`;
let teacherId, courseId, productId, count = 0;
const pass = message => { count++; console.log(`PASS ${message}`); };
let headers;
async function request(path, method, body, extra = {}) {
  return fetch(base + path, { method, headers: { ...headers, ...extra }, ...(body !== undefined ? { body: JSON.stringify(body) } : {}) });
}
async function site() { return (await pool.query('SELECT data FROM "SiteContent" WHERE id=$1', ["default"])).rows[0].data; }
try {
  await pool.query('INSERT INTO "User" (id,email,password_hash,name,role,current_session_id) VALUES ($1,$2,$3,$4,\'ADMIN\',\'qa-forms-session\')', [adminId, `${adminId}@example.invalid`, "unused-fixture-hash", "QA forms temporary"]);
  const jwt = await encode({ token: { id: adminId, sub: adminId, role: "ADMIN", sessionId: "qa-forms-session" }, secret: process.env.NEXTAUTH_SECRET || process.env.AUTH_SECRET, maxAge: 600 });
  headers = { Cookie: `next-auth.session-token=${jwt}`, Origin: base, "Content-Type": "application/json" };
  const teacher = { name: "مدرب اختبار مؤقت", email: teacherEmail, password: randomUUID() + "!Qa", teacherSubject: "اختبار", publicProfile: { bio: { ar: "نبذة اختبار", en: "QA bio" }, social: { Instagram: "https://instagram.com/example" } } };
  const created = await request("/api/dashboard/teachers", "POST", teacher); assert.equal(created.status, 200, await created.clone().text()); teacherId = (await created.json()).id;
  const rows = await (await request("/api/dashboard/teachers", "GET")).json(); assert.equal(rows.teachers.find(t => t.id === teacherId).publicProfile.bio.ar, "نبذة اختبار");
  assert.equal((await site()).teacherExtras[teacherId].social.Instagram, teacher.publicProfile.social.Instagram);
  pass("teacher creation persists bio and social links in the shared CMS");
  await pool.query('UPDATE "SiteContent" SET data=jsonb_set(data,$1::text[],$2::jsonb) WHERE id=\'default\'', [["teacherExtras", teacherId, "specialty"], JSON.stringify("الإذاعة والتقديم")]);
  const changedProfile = { bio: { ar: "نبذة معدلة", en: "Updated" }, social: { YouTube: "https://youtube.com/@example" } };
  assert.equal((await request(`/api/dashboard/teachers/${teacherId}`, "PATCH", { publicProfile: changedProfile })).status, 200);
  const savedTeacher = (await site()).teacherExtras[teacherId]; assert.equal(savedTeacher.bio.ar, "نبذة معدلة"); assert.equal(savedTeacher.specialty, "الإذاعة والتقديم");
  assert.equal((await request(`/api/dashboard/teachers/${teacherId}`, "PATCH", { publicProfile: { ...changedProfile, social: { Facebook: "javascript:alert(1)" } } })).status, 400);
  pass("teacher edit preserves specialty and rejects unsafe social URLs");
  const course = { titleAr: "اختبار نموذج الكورس", titleEn: "QA course form", slug: `qa-forms-${suffix}`, descriptionAr: "وصف اختبار للكورس", descriptionEn: "Test course description", teacherId, introVideo: "https://youtu.be/dQw4w9WgXcQ", isPublished: false, lessons: [], quizzes: [] };
  assert.equal((await request("/api/courses", "POST", { ...course, introVideo: "javascript:alert(1)" })).status, 400);
  const newCourse = await request("/api/courses", "POST", course); assert.equal(newCourse.status, 200, await newCourse.clone().text()); courseId = (await newCourse.json()).id;
  const dbCourse = (await pool.query('SELECT is_published,created_by_id FROM "Course" WHERE id=$1', [courseId])).rows[0]; assert.equal(dbCourse.is_published, false); assert.equal(dbCourse.created_by_id, teacherId);
  assert.equal((await site()).courseExtras[courseId].introVideo, course.introVideo);
  pass("course creation saves standalone intro video and teacher; fixture remains unpublished");
  await pool.query('UPDATE "SiteContent" SET data=jsonb_set(data,$1::text[],$2::jsonb) WHERE id=\'default\'', [["courseExtras", courseId, "seoTitle"], JSON.stringify("QA SEO preserved")]);
  assert.equal((await request(`/api/dashboard/courses/${courseId}`, "PUT", { ...course, introVideo: "https://academy.example/intro.mp4" })).status, 200);
  const savedCourse = (await site()).courseExtras[courseId]; assert.equal(savedCourse.introVideo, "https://academy.example/intro.mp4"); assert.equal(savedCourse.seoTitle, "QA SEO preserved");
  pass("course edit updates intro while preserving existing SEO");
  for (const path of ["/dashboard/courses/new", `/dashboard/courses/${courseId}/edit`]) { const response = await request(path, "GET"); assert.equal(response.status, 200); assert((await response.text()).includes("فيديو تعريفي للكورس")); }
  const teacherForm = await request("/dashboard/teachers", "GET"); assert.equal(teacherForm.status, 200); assert((await teacherForm.text()).includes("نبذة المدرب — عربي"));
  pass("actual create/edit course and teacher pages render the new fields");
  const product = { title: "منتج اختبار مؤقت", description: "وصف واضح لمنتج الاختبار المؤقت ولا يمثل منتجًا حقيقيًا", imageUrl: "/default-share-image.png", pdfUrl: "https://academy.example/fixture.pdf", price: 0, isActive: false };
  assert.equal((await request("/api/dashboard/store-products", "POST", { ...product, imageUrl: "" })).status, 400);
  assert.equal((await request("/api/dashboard/store-products", "POST", { ...product, description: product.title })).status, 400);
  const newProduct = await request("/api/dashboard/store-products", "POST", product); assert.equal(newProduct.status, 200, await newProduct.clone().text()); productId = (await newProduct.json()).id;
  assert.equal((await request(`/api/dashboard/store-products/${productId}`, "PATCH", { imageUrl: null })).status, 400);
  pass("library create/edit APIs require an image and a meaningful distinct description");
  for (const slug of ["radio-course", "dubbing"]) {
    const response = await fetch(`${base}/courses/${slug}`); assert.equal(response.status, 200); const html = await response.text();
    assert(!/<img\b[^>]*\balt=""/.test(html), slug); assert(!html.includes("بواسطة <!-- -->" + "Filseka Academy"));
    if (slug === "radio-course") { assert(html.includes("شادي محمد")); assert(html.includes("عدد الدروس الإلكترونية")); }
    else assert(!html.includes("عدد الدروس الإلكترونية"));
  }
  pass("real course pages have image alt; linked instructor is shown and empty lesson count is hidden");
  console.log(`Completed ${count} final form integration checks.`);
} finally {
  try {
    if (courseId) await pool.query('DELETE FROM "Course" WHERE id=$1 AND created_by_id=$2', [courseId, teacherId]);
    if (productId) await pool.query('DELETE FROM "StoreProduct" WHERE id=$1 AND title=$2', [productId, "منتج اختبار مؤقت"]);
    if (teacherId || courseId) await pool.query('UPDATE "SiteContent" SET data=jsonb_set(jsonb_set(data,\'{teacherExtras}\',COALESCE(data->\'teacherExtras\',\'{}\') - $1::text),\'{courseExtras}\',COALESCE(data->\'courseExtras\',\'{}\') - $2::text) WHERE id=\'default\'', [teacherId || "unused", courseId || "unused"]);
    await pool.query('DELETE FROM "User" WHERE id=$1 AND email=$2', [teacherId || "unused", teacherEmail]);
    if (headers) assert.equal((await request("/api/dashboard/settings/cache", "POST")).status, 200);
  } finally {
    await pool.query('DELETE FROM "User" WHERE id=$1 AND email=$2', [adminId, `${adminId}@example.invalid`]);
    await pool.end();
  }
}
