import "dotenv/config";
import assert from "node:assert/strict";
import { randomUUID } from "node:crypto";
import pg from "pg";
import sharp from "sharp";
import { encode } from "next-auth/jwt";

const base = process.env.TEST_BASE_URL || "http://localhost:3000";
assert(["localhost", "127.0.0.1"].includes(new URL(base).hostname));
const pool = new pg.Pool({ connectionString: process.env.DATABASE_URL });
const id = `qa-public-${randomUUID()}`;
let count = 0;
let adminHeaders;
let settingsFixtureWritten = false;
const pass = label => { count++; console.log(`PASS ${label}`); };
async function html(path, headers) { const r = await fetch(base + path, { headers }); assert.equal(r.status, 200, path); return r.text(); }
function schemas(markup) { return [...markup.matchAll(/<script[^>]*type="application\/ld\+json"[^>]*>([\s\S]*?)<\/script>/g)].map(m => JSON.parse(m[1])); }
try {
  const og = await fetch(base + "/api/social-image");
  assert.equal(og.status, 200); assert.match(og.headers.get("content-type"), /image\/png/);
  const size = await sharp(Buffer.from(await og.arrayBuffer())).metadata();
  assert.equal(size.width, 1200); assert.equal(size.height, 630);
  pass("social image renders a valid 1200x630 PNG");
  for (const asset of ["logo", "favicon", "icon512", "appleIcon", "heroBackground", "aboutBackground", "contactBackground", "teachersBackground", "blogBackground", "mobileApp", "shareImage"]) {
    const r = await fetch(base + `/api/site-assets/${asset}`, { redirect: "manual", headers: { "X-Forwarded-Host": "localhost:3013", "X-Forwarded-Proto": "https" } });
    assert.equal(r.status, 307, asset); const location = r.headers.get("location");
    assert(!location.includes("localhost:3013"), asset); assert.equal(r.headers.get("cache-control"), "no-store");
    const final = await fetch(new URL(location, base)); assert.equal(final.status, 200, asset); assert.match(final.headers.get("content-type"), /image\//, asset);
    if (asset === "icon512") { const s = await sharp(Buffer.from(await final.arrayBuffer())).metadata(); assert.equal(s.width, 512); assert.equal(s.height, 512); }
  }
  assert.equal((await fetch(base + "/api/site-assets/does-not-exist")).status, 404);
  pass("all 11 managed assets load; proxy headers cannot inject an internal redirect");
  const faq = schemas(await html("/faq")).find(s => s["@type"] === "FAQPage");
  assert(faq?.mainEntity.length); assert(faq.mainEntity.every(q => q.name && q.acceptedAnswer.text));
  pass("FAQ schema has actual questions and answers");
  const teachers = schemas(await html("/teachers")).find(s => s["@type"] === "ItemList");
  assert(teachers?.itemListElement.length); assert(teachers.itemListElement.every(e => e.item["@type"] === "Person" && e.item.name && !e.item.email && !e.item.telephone && !e.item.knowsAbout?.includes("_")));
  pass("teacher Person schemas are clean and do not expose private contacts");
  const courses = await (await fetch(base + "/api/courses")).json();
  for (const course of courses) { const schema = schemas(await html(`/courses/${encodeURIComponent(course.slug)}`)).find(s => s["@type"] === "Course"); assert(schema?.name); if (schema.author) { assert(schema.author.name); assert.equal(schema.hasCourseInstance.instructor.name, schema.author.name); } else console.log(`INFO ${course.slug}: no linked teacher; organization provider only`); }
  pass(`all ${courses.length} public course pages have Course schema; linked instructors have Person schema`);
  const sitemap = await html("/sitemap.xml");
  assert(!sitemap.includes("demo-media-course-")); assert(courses.every(c => sitemap.includes(`/courses/${encodeURIComponent(c.slug)}`)));
  pass("sitemap contains all public courses and excludes demos");
  await pool.query('INSERT INTO "User" (id,email,password_hash,name,role,current_session_id) VALUES ($1,$2,$3,$4,\'ADMIN\',\'qa-public-session\')', [id, `${id}@example.invalid`, "unused-test-hash", "QA temporary admin"]);
  const jwt = await encode({ token: { id, sub: id, role: "ADMIN", sessionId: "qa-public-session" }, secret: process.env.NEXTAUTH_SECRET || process.env.AUTH_SECRET, maxAge: 300 });
  const headers = { Cookie: `next-auth.session-token=${jwt}` };
  adminHeaders = headers;
  const site = await (await fetch(base + "/api/dashboard/settings/site", { headers })).json();
  assert.equal(typeof site.googleSiteVerification, "string"); assert.equal(typeof site.imageAlts, "object"); assert(Array.isArray(site.faqs));
  const editor = await html("/dashboard/settings/site", headers);
  for (const text of ["النصوص البديلة للصور", "Search Console", "الأسئلة الشائعة", "متدربونا", "الكورسات", "المدربون"]) assert(editor.includes(text), text);
  pass("CMS exposes alt, FAQ, Search Console, teacher, intro video and graduate settings");
  // Unreferenced fixture keys exercise persistence without changing live business content.
  const fixture = { ...site, imageAlts: { ...site.imageAlts, [id]: { ar: "وصف اختبار", en: "QA image" } },
    courseExtras: { ...site.courseExtras, [id]: { introVideo: "https://academy.example/intro.mp4", seoTitle: "", seoDescription: "", seoImage: "" } },
    teacherExtras: { ...site.teacherExtras, [id]: { bio: { ar: "نبذة اختبار", en: "QA bio" }, social: { Instagram: "https://instagram.com/example" } } } };
  const write = await fetch(base + "/api/dashboard/settings/site", { method: "PUT", headers: { ...headers, Origin: base, "Content-Type": "application/json" }, body: JSON.stringify(fixture) });
  assert.equal(write.status, 200, await write.text()); settingsFixtureWritten = true;
  const stored = await (await fetch(base + "/api/dashboard/settings/site", { headers })).json();
  assert.equal(stored.imageAlts[id].ar, "وصف اختبار"); assert.equal(stored.courseExtras[id].introVideo, "https://academy.example/intro.mp4"); assert.equal(stored.teacherExtras[id].bio.ar, "نبذة اختبار");
  pass("CMS save/read roundtrip preserves editable alt, teacher bio/socials and intro video");
  assert.equal((await fetch(base + "/api/dashboard/settings/cache", { method: "POST" })).status, 403);
  assert.equal((await fetch(base + "/api/dashboard/settings/cache", { method: "POST", headers: { ...headers, Origin: "https://attacker.invalid" } })).status, 403);
  const purge = await fetch(base + "/api/dashboard/settings/cache", { method: "POST", headers: { ...headers, Origin: base } });
  assert.equal(purge.status, 200, await purge.text());
  for (const page of ["/terms", "/privacy", "/refund", "/faq"]) await html(page);
  pass("cache purge requires admin and valid origin; static pages regenerate successfully");
  console.log(`Completed ${count} public remediation checks.`);
} finally {
  try {
    if (settingsFixtureWritten) {
      const current = await (await fetch(base + "/api/dashboard/settings/site", { headers: adminHeaders })).json();
      delete current.imageAlts[id]; delete current.courseExtras[id]; delete current.teacherExtras[id];
      const restored = await fetch(base + "/api/dashboard/settings/site", { method: "PUT", headers: { ...adminHeaders, Origin: base, "Content-Type": "application/json" }, body: JSON.stringify(current) });
      assert.equal(restored.status, 200, "remove unreferenced settings fixtures");
    }
  } finally { await pool.query('DELETE FROM "User" WHERE id=$1', [id]); await pool.end(); }
}
