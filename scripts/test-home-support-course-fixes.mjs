import assert from "node:assert/strict";
import { readFileSync, existsSync } from "node:fs";
import path from "node:path";
import Module from "node:module";
import ts from "typescript";
import React from "react";
import { renderToStaticMarkup } from "react-dom/server";

// Isolated tests: no writes to the connected database.
const root = path.resolve(import.meta.dirname, "..");
function load(relative, mocks = {}) {
  const filename = path.join(root, relative);
  const mod = new Module(filename);
  mod.filename = filename;
  mod.paths = Module._nodeModulePaths(path.dirname(filename));
  const fallback = mod.require.bind(mod);
  mod.require = name => {
    if (Object.hasOwn(mocks, name)) return mocks[name];
    if (name.endsWith(".module.css")) return { __esModule: true, default: {} };
    if (name.startsWith("@/") || name.startsWith("./")) {
      const base = name.startsWith("@/") ? name.slice(2) : path.relative(root, path.resolve(path.dirname(filename), name));
      for (const extension of [".ts", ".tsx"]) if (existsSync(path.join(root, base + extension))) return load(base + extension, mocks);
    }
    return fallback(name);
  };
  mod._compile(ts.transpileModule(readFileSync(filename, "utf8"), { compilerOptions: { target: ts.ScriptTarget.ES2020, module: ts.ModuleKind.CommonJS, jsx: ts.JsxEmit.ReactJSX, esModuleInterop: true } }).outputText, filename);
  return mod.exports;
}
const link = { __esModule: true, default: ({ children, ...props }) => React.createElement("a", props, children) };
const image = { __esModule: true, default: input => {
  const props = { ...input };
  delete props.unoptimized; delete props.fill; delete props.priority;
  return React.createElement("img", props);
} };
const render = element => renderToStaticMarkup(element);
const locale = { getLocaleFromCookie: async () => "ar" };
const { MobileHomeEntry } = load("components/MobileHomeEntry.tsx", {
  "next-auth/react": { useSession: () => ({ status: "loading" }) },
  "next/navigation": { useRouter: () => ({ replace() {} }) },
});
assert(render(React.createElement(MobileHomeEntry, null, React.createElement("h1", null, "SSR heading"))).includes("<h1>SSR heading</h1>"));
console.log("PASS homepage content survives the initial loading session during SSR");

const { HomeReviewsSection } = load("components/HomeReviewsSection.tsx", { "next/image": image });
const review = { id: "review", text: "تجربة الطالب", textEn: "Student experience", authorName: "اسم الطالب", authorTitle: "متدرب", imageUrl: "/student.jpg" };
const reviewHtml = render(React.createElement(HomeReviewsSection, { title: "عنوان من الإعدادات", subtitle: "وصف من الإعدادات", emptyText: "No reviews", locale: "ar", initialReviews: [review] }));
for (const text of ["عنوان من الإعدادات", "وصف من الإعدادات", "تجربة الطالب", "اسم الطالب", "/student.jpg"]) assert(reviewHtml.includes(text));
assert(render(React.createElement(HomeReviewsSection, { title: "Reviews", subtitle: "", emptyText: "No reviews", locale: "en", initialReviews: [] })).includes("No reviews"));
console.log("PASS reviews SSR includes configured copy, names, text, photos and empty state");

let session = null, failSession = false, failConversations = false;
const site = { copy: {}, whatsapp: "", social: { Telegram: "" } };
const logs = [], realError = console.error;
const { default: SupportPage } = load("app/support/page.tsx", {
  "next/link": link, "next/image": image,
  "@/lib/i18n/server": locale,
  "@/lib/seo": { pageMetadata: async () => ({}) },
  "@/lib/auth": { authOptions: {} },
  "@/lib/session": { getServerSession: async () => { if (failSession) throw new Error("fixture session failure"); return session; } },
  "@/lib/site-content": { getSiteContent: async () => site },
  "@/app/dashboard/messages/MessagesView": { MessagesView: () => React.createElement("div", null, "Message composer") },
  "@/lib/db": { getConversationsByStudentId: async () => { if (failConversations) throw new Error("fixture conversations failure"); return []; } },
});
try {
  console.error = (...args) => logs.push(args);
  assert(render(await SupportPage()).includes("الدعم الفني"));
  // Legacy/null CMS data must use page defaults rather than crash rendering.
  site.copy = null; site.whatsapp = 123;
  assert(render(await SupportPage()).includes("الدعم الفني"));
  failSession = true;
  assert(render(await SupportPage()).includes("الدعم الفني"));
  assert(logs.some(args => args[0].includes("Session lookup failed")));
  failSession = false; failConversations = true;
  session = { user: { id: "student", role: "STUDENT", name: "Student" } };
  assert(render(await SupportPage()).includes("Message composer"));
  assert(logs.some(args => args[0].includes("Conversation lookup failed")));
} finally { console.error = realError; }
console.log("PASS public support survives malformed optional CMS fields and logged session/conversation failures");

const { generateStaticParams } = load("app/[page]/page.tsx", {
  "@/lib/structured-data": {}, "@/lib/image-alt": {}, "next/navigation": {},
  "@/lib/seo": {}, "@/lib/i18n/server": locale,
  "@/components/BlogBody": {},
  "@/lib/site-content": { getSiteContent: async () => ({ pages: { support: {}, courses: {}, teachers: {}, home: {}, terms: {}, "custom-page": {} } }) },
});
const staticPages = (await generateStaticParams()).map(entry => entry.page);
for (const reserved of ["support", "courses", "teachers", "home"]) assert(!staticPages.includes(reserved));
for (const cmsPage of ["terms", "custom-page", "privacy-policy"]) assert(staticPages.includes(cmsPage));
console.log("PASS CMS static generation excludes support and other independent routes while retaining CMS pages and aliases");

let saved = {}, writes = 0;
const course = { id: "course", slug: "course", created_by_id: "teacher" };
const db = {
  courseExistsBySlug: async () => false,
  createCourse: async () => { writes++; return course; },
  getCourseById: async () => course,
  updateCourse: async () => { writes++; },
  saveCourseLessons: async () => {}, deleteQuizzesByCourseId: async () => {},
};
const mocks = {
  "@/lib/session": { getServerSession: async () => ({ user: { id: "teacher", role: "TEACHER" } }) },
  "@/lib/auth": { authOptions: {} },
  "@/lib/permissions": { canManageCourse: () => true },
  "@/lib/request-origin": { isAllowedRequestOrigin: () => true },
  "@/lib/site-content": { saveSiteEntity: async (section, id, entry) => { saved = { ...saved, ...entry }; } },
  "@/lib/db": db,
};
const create = load("app/api/courses/route.ts", mocks).POST;
const update = load("app/api/dashboard/courses/[id]/route.ts", mocks).PUT;
const data = { titleAr: "تدريب", titleEn: "Training", descriptionAr: "وصف", descriptionEn: "Description", slug: "course", lessons: [], quizzes: [] };
const request = body => new Request("http://localhost:3001/api/courses", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify(body) });
const params = { params: Promise.resolve({ id: "course" }) };
for (const handler of [body => create(request(body)), body => update(request(body), params)]) {
  for (const value of [-1, 1.5, "12", 100001, {}]) {
    const before = writes;
    assert.equal((await handler({ ...data, lectureCount: value })).status, 400);
    assert.equal(writes, before);
  }
  assert.equal((await handler({ ...data, lectureCount: 12 })).status, 200);
  assert.equal(saved.lectureCount, 12); // independent of zero online lessons
}
await update(request({ ...data }), params);
assert.equal(saved.lectureCount, 12, "omitted field preserves existing lecture count");
await update(request({ ...data, lectureCount: null }), params);
assert.equal(saved.lectureCount, null, "explicit empty field clears lecture count");
const { siteContentSchema } = load("lib/site-content-validation.ts");
const extras = siteContentSchema.shape.courseExtras.parse({ course: { lectureCount: 12, introVideo: "", seoTitle: "", seoDescription: "", seoImage: "" } });
assert.equal(extras.course.lectureCount, 12, "general settings save must preserve lecture count");
console.log("PASS create/edit APIs persist lecture count independently, reject invalid input and preserve/clear it correctly");

// Optional read-only verification against a production-mode local server.
if (process.env.TEST_BASE_URL) {
  const base = process.env.TEST_BASE_URL;
  assert(["localhost", "127.0.0.1"].includes(new URL(base).hostname));
  const response = await fetch(base);
  assert.equal(response.status, 200);
  const html = (await response.text()).replace(/<script\b[^>]*>[\s\S]*?<\/script>/g, "");
  const h1 = html.match(/<h1\b[^>]*>[\s\S]*?<\/h1>/g) || [];
  assert.equal(h1.length, 1); assert(h1[0].includes("كورسات"));
  const reviewsResponse = await fetch(base + "/api/reviews"); assert.equal(reviewsResponse.status, 200);
  const reviews = await reviewsResponse.json();
  for (const row of reviews) { assert(html.includes(row.authorName)); assert(html.includes(row.text)); }
  assert(html.indexOf("متدربونا") < html.indexOf('id="student-reviews"'));
  for (const route of ["/support", "/courses/radio-course", "/courses/dubbing"]) {
    const res = await fetch(base + route); assert.equal(res.status, 200, route);
    const body = await res.text();
    assert(!body.includes("عدد الدروس الإلكترونية"));
    if (route === "/support") assert(body.includes('id="contact-title"'), "must render the real support page, not CMS static HTML");
  }
  const manifest = JSON.parse(readFileSync(path.join(root, ".next/prerender-manifest.json"), "utf8"));
  assert(!manifest.routes["/support"], "dynamic support must not have a CMS prerender entry");
  console.log(`PASS production HTTP: keyword H1, ${reviews.length} reviews after graduates, support 200, course counts hidden`);
}
