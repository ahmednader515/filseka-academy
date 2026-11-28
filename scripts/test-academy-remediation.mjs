import "dotenv/config";
import assert from "node:assert/strict";
import { randomUUID } from "node:crypto";
import { hash, compare } from "bcryptjs";
import { encode } from "next-auth/jwt";
import pg from "pg";

const base = process.env.TEST_BASE_URL || "http://localhost:3000";
assert(["localhost", "127.0.0.1"].includes(new URL(base).hostname), "Run against a local server only");

const pool = new pg.Pool({ connectionString: process.env.DATABASE_URL });
const suffix = randomUUID(); const email = `qa-${suffix}@example.invalid`; const adminId = `qa-admin-${suffix}`;
const changedEmail = `qa-changed-${suffix}@example.invalid`;
const oldPassword = "QaOldPassword!2026"; const newPassword = "QaNewPassword!2026";
const headers = { "Content-Type": "application/json", Origin: "https://www.felseka-academy.com" };
let adminCookie;
let count = 0;
function check(label) { count++; console.log(`PASS ${label}`); }
async function post(path, body, extra = {}) { return fetch(base + path, { method: "POST", headers: { ...headers, ...extra }, body: JSON.stringify(body) }); }
async function mailToken(kind) {
  const { rows } = await pool.query('SELECT body FROM "MailOutbox" WHERE recipient = $1 AND dedupe_key LIKE \'token:%\' ORDER BY created_at DESC LIMIT 1', [email]);
  const token = new URL(rows[0].body.match(/https?:\/\/\S+/)[0]).searchParams.get("token");
  assert(token); const { rows: tokens } = await pool.query('SELECT kind FROM "AccountToken" WHERE user_id = (SELECT id FROM "User" WHERE email=$1) ORDER BY created_at DESC LIMIT 1', [email]); assert.equal(tokens[0].kind, kind); return token;
}
try {
  for (const path of ["/robots.txt", "/sitemap.xml", "/manifest.json", "/terms", "/privacy", "/refund", "/faq", "/about", "/contact", "/courses?search=test"]) {
    const response = await fetch(base + path); assert.equal(response.status, 200, path); await response.text();
  } check("public pages, SEO endpoints and search alias return 200");
  const manifest = await (await fetch(base + "/manifest.json")).json(); assert.equal(manifest.icons[0].sizes, "512x512"); check("manifest uses managed 512 icon");
  const contact = { name: "اختبار تكامل التواصل", email, phone: "", interest: "general", message: "هذه رسالة اختبار للتأكد من حفظ نموذج التواصل ووصوله إلى لوحة التحكم." };
  assert.equal((await post("/api/contact", contact, { Origin: "https://attacker.invalid" })).status, 403); check("foreign contact origin rejected");
  const accepted = await post("/api/contact", contact); assert.equal(accepted.status, 201, await accepted.text());
  assert.equal((await pool.query('SELECT COUNT(*) FROM "ContactInquiry" WHERE email=$1', [email])).rows[0].count, "1"); check("production origin accepted behind local proxy and inquiry saved");
  assert.equal((await post("/api/contact", contact)).status, 429); check("contact duplicates rate limited");
  const catalog = await (await fetch(base + "/api/courses")).json(); const published = (await pool.query('SELECT id FROM "Course" WHERE is_published = TRUE')).rows;
  assert.deepEqual(new Set(catalog.map(course => course.id)), new Set(published.map(course => course.id))); check("catalog contains every published course including teacher courses");
  assert(!catalog.some(course => course.id.startsWith("demo-media-course-"))); check("demo courses excluded from public catalog");
  const signup = await post("/api/auth/signup", { name: "اختبار حساب مؤقت", email, password: oldPassword, student_number: "01000000000" }); assert.equal(signup.status, 200, await signup.text());
  let user = (await pool.query('SELECT * FROM "User" WHERE email=$1', [email])).rows[0]; assert(user.email_verification_required); assert(await compare(oldPassword, user.password_hash)); check("signup requires verification and hashes password");
  const csrf = await fetch(base + "/api/auth/csrf"); const csrfData = await csrf.json();
  const csrfCookie = csrf.headers.getSetCookie().map(cookie => cookie.split(";")[0]).join("; ");
  const deniedLogin = await fetch(base + "/api/auth/callback/credentials", { method: "POST", headers: { "Content-Type": "application/x-www-form-urlencoded", Cookie: csrfCookie }, body: new URLSearchParams({ csrfToken: csrfData.csrfToken, email, password: oldPassword, callbackUrl: base + "/dashboard", json: "true" }) });
  assert((await deniedLogin.text()).includes("EMAIL_NOT_VERIFIED")); check("unverified user cannot log in");
  const verifyToken = await mailToken("verify");
  assert.equal((await post("/api/auth/verify-email", { token: verifyToken })).status, 200);
  assert.equal((await post("/api/auth/verify-email", { token: verifyToken })).status, 400);
  user = (await pool.query('SELECT * FROM "User" WHERE email=$1', [email])).rows[0]; assert(!user.email_verification_required); assert(user.email_verified_at); check("email verification works once and enables account");
  assert.equal((await pool.query('SELECT COUNT(*) FROM "MailOutbox" WHERE recipient=$1 AND dedupe_key LIKE \'welcome:%\'', [email])).rows[0].count, "1"); check("welcome email queued after verification");
  await pool.query('UPDATE "User" SET current_session_id=\'qa-old-session\' WHERE email=$1', [email]);
  const studentJwt = await encode({ token: { id: user.id, sub: user.id, role: "STUDENT", sessionId: "qa-old-session" }, secret: process.env.NEXTAUTH_SECRET || process.env.AUTH_SECRET, maxAge: 300 });
  const studentHeaders = { Cookie: "next-auth.session-token=" + studentJwt };
  const reset = await post("/api/auth/request-password-change", { email, oldPassword: "NEVER_STORE_CURRENT", newPassword: "NEVER_STORE_NEW" }); assert.equal(reset.status, 200);
  const resetToken = await mailToken("reset"); await pool.query('UPDATE "User" SET current_session_id=\'qa-old-session\' WHERE email=$1', [email]);
  assert.equal((await post("/api/auth/reset-password", { token: resetToken, password: newPassword })).status, 200);
  assert.equal((await post("/api/auth/reset-password", { token: resetToken, password: newPassword })).status, 400);
  user = (await pool.query('SELECT * FROM "User" WHERE email=$1', [email])).rows[0]; assert(await compare(newPassword, user.password_hash)); assert.equal(user.current_session_id, null); check("reset link changes hashed password once and invalidates sessions");
  assert.equal((await fetch(base + "/api/user/profile", { method: "PATCH", headers: { ...headers, ...studentHeaders }, body: JSON.stringify({ name: "QA revoked" }) })).status, 401); check("revoked token is rejected by protected APIs");
  assert.equal((await pool.query('SELECT COUNT(*) FROM "PasswordChangeRequest" WHERE requested_old_password IS NOT NULL OR requested_new_password_plain IS NOT NULL')).rows[0].count, "0"); check("legacy plaintext passwords cleared");
  assert.equal((await fetch(base + "/api/dashboard/settings/site")).status, 403); check("site editor API denies anonymous access");
  await pool.query('INSERT INTO "User" (id,email,password_hash,name,role,current_session_id) VALUES ($1,$2,$3,$4,\'ADMIN\',\'qa-session\')', [adminId, `qa-admin-${suffix}@example.invalid`, await hash(randomUUID(), 12), "QA temporary admin"]);
  const jwt = await encode({ token: { id: adminId, sub: adminId, role: "ADMIN", name: "QA", email: `qa-admin-${suffix}@example.invalid`, sessionId: "qa-session" }, secret: process.env.NEXTAUTH_SECRET || process.env.AUTH_SECRET, maxAge: 300 });
  adminCookie = `next-auth.session-token=${jwt}`;
  const adminHeaders = { Cookie: adminCookie };
  const siteResponse = await fetch(base + "/api/dashboard/settings/site", { headers: adminHeaders }); assert.equal(siteResponse.status, 200); const site = await siteResponse.json();
  const invalid = await fetch(base + "/api/dashboard/settings/site", { method: "PUT", headers: { ...headers, ...adminHeaders }, body: JSON.stringify({ ...site, logo: "javascript:alert(1)" }) }); assert.equal(invalid.status, 400); check("authenticated site settings validate unsafe URLs");
  const editor = await fetch(base + "/dashboard/settings/site", { headers: adminHeaders }); assert.equal(editor.status, 200); const markup = await editor.text(); assert(markup.includes("المحتوى والهوية")); check("site editor renders for admin");
  const mail = await post("/api/dashboard/mail", { kind: "purchase", email }, adminHeaders); assert.equal(mail.status, 200); assert.equal((await mail.json()).sent, false); check("non-deliverable fixture mail stays queued without external delivery");
  await pool.query('UPDATE "User" SET current_session_id=\'qa-old-session\' WHERE email=$1', [email]);
  const badChange = await fetch(base + "/api/user/profile", { method: "PATCH", headers: { ...headers, ...studentHeaders }, body: JSON.stringify({ email: changedEmail }) }); assert.equal(badChange.status, 400);
  const change = await fetch(base + "/api/user/profile", { method: "PATCH", headers: { ...headers, ...studentHeaders }, body: JSON.stringify({ email: changedEmail, currentPassword: newPassword, student_number: "01012345678" }) }); assert.equal(change.status, 200); assert((await change.json()).emailPending);
  const pending = (await pool.query('SELECT email, student_number FROM "User" WHERE id=$1', [user.id])).rows[0]; assert.equal(pending.email, email); assert.equal(pending.student_number, "01012345678");
  const changeMail = (await pool.query('SELECT body FROM "MailOutbox" WHERE recipient=$1 ORDER BY created_at DESC LIMIT 1', [changedEmail])).rows[0]; const changeToken = new URL(changeMail.body.match(/https?:\/\/\S+/)[0]).searchParams.get("token");
  assert.equal((await post("/api/auth/verify-email", { token: changeToken })).status, 200);
  assert.equal((await pool.query('SELECT email FROM "User" WHERE id=$1', [user.id])).rows[0].email, changedEmail); check("profile changes phone and confirms new email with password and email link");
  await pool.query('UPDATE "User" SET current_session_id=\'qa-old-session\' WHERE id=$1', [user.id]);
  assert.equal((await fetch(base + "/api/user/profile", { method: "DELETE", headers: { ...headers, ...studentHeaders }, body: JSON.stringify({ password: "wrong" }) })).status, 400);
  assert.equal((await fetch(base + "/api/user/profile", { method: "DELETE", headers: { ...headers, ...studentHeaders }, body: JSON.stringify({ password: newPassword }) })).status, 200);
  assert.equal((await pool.query('SELECT id FROM "User" WHERE id=$1', [user.id])).rows.length, 0); check("student account deletion requires password and removes own account");
  const contactPage = await (await fetch(base + "/contact")).text(); assert(contactPage.includes('property="og:title"')); assert(contactPage.includes('rel="canonical"')); assert(contactPage.includes('name="twitter:card"')); check("contact renders canonical, Open Graph and Twitter metadata");
  console.log(`Completed ${count} integration checks.`);
} finally {
  await pool.query('DELETE FROM "MailOutbox" WHERE recipient=$1 OR recipient=$2 OR recipient=$3', [email, `qa-admin-${suffix}@example.invalid`, changedEmail]);
  await pool.query('DELETE FROM "ContactInquiry" WHERE email=$1', [email]);
  await pool.query('DELETE FROM "User" WHERE email=$1 OR id=$2 OR email=$3', [email, adminId, changedEmail]);
  await pool.end();
}
