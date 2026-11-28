import "server-only";
import { createHash, randomBytes } from "node:crypto";
import { hash } from "bcryptjs";
import { sql } from "@/lib/db";
import { queueMail } from "@/lib/mail";
import { siteUrl } from "@/lib/site-content";

let ready: Promise<void> | undefined;
export async function ensureAccountTokens() {
  ready ??= (async () => {
    await sql`ALTER TABLE "User" ADD COLUMN IF NOT EXISTS email_verified_at TIMESTAMPTZ`;
    await sql`ALTER TABLE "User" ADD COLUMN IF NOT EXISTS email_verification_required BOOLEAN NOT NULL DEFAULT FALSE`;
    await sql`CREATE TABLE IF NOT EXISTS "AccountToken" (token_hash TEXT PRIMARY KEY, user_id TEXT NOT NULL REFERENCES "User"(id) ON DELETE CASCADE,
      kind TEXT NOT NULL, email TEXT NOT NULL, expires_at TIMESTAMPTZ NOT NULL, used_at TIMESTAMPTZ, created_at TIMESTAMPTZ NOT NULL DEFAULT NOW())`;
    await sql`CREATE INDEX IF NOT EXISTS account_token_user_kind ON "AccountToken" (user_id, kind, created_at)`;
  })().catch(error => { ready = undefined; throw error; });
  await ready;
}
const digest = (token: string) => createHash("sha256").update(token).digest("hex");
export async function issueAccountToken(user: { id: string; email: string; name: string }, kind: "reset" | "verify" | "email-change") {
  await ensureAccountTokens();
  const token = randomBytes(32).toString("hex");
  const tokenHash = digest(token);
  const expires = new Date(Date.now() + (kind === "reset" ? 30 * 60_000 : 24 * 60 * 60_000));
  const result = await sql.transaction([
    sql`SELECT pg_advisory_xact_lock(hashtext(${`${user.id}:${kind}`}))`,
    sql`INSERT INTO "AccountToken" (token_hash, user_id, kind, email, expires_at)
      SELECT ${tokenHash}, ${user.id}, ${kind}, ${user.email}, ${expires.toISOString()}
      WHERE NOT EXISTS (SELECT 1 FROM "AccountToken" WHERE user_id = ${user.id} AND kind = ${kind} AND created_at > NOW() - INTERVAL '1 minute') RETURNING token_hash`,
  ]);
  if (!result[1].length) return;
  const path = kind === "reset" ? "/login/reset-password" : "/verify-email";
  await queueMail(kind === "email-change" ? "verify" : kind, user.email, { name: user.name, url: `${siteUrl()}${path}?token=${token}` }, `token:${tokenHash}`);
}
export async function consumeAccountToken(token: string, kind: "reset" | "verify" | "email-change", password?: string) {
  if (!/^[a-f0-9]{64}$/.test(token)) return null;
  await ensureAccountTokens();
  const tokenHash = digest(token);
  const passwordHash = kind === "reset" ? await hash(password!, 12) : "";
  // A single statement consumes the token and changes the account atomically.
  const rows = kind === "email-change" ? await sql`
    WITH consumed AS (
      UPDATE "AccountToken" SET used_at = NOW() WHERE token_hash = ${tokenHash} AND kind = 'email-change' AND used_at IS NULL AND expires_at > NOW() RETURNING user_id, email
    ) UPDATE "User" u SET email = c.email, email_verified_at = NOW(), email_verification_required = FALSE, current_session_id = NULL, updated_at = NOW()
      FROM consumed c WHERE u.id = c.user_id RETURNING u.id, u.name, u.email` : kind === "reset" ? await sql`
    WITH consumed AS (
      UPDATE "AccountToken" SET used_at = NOW() WHERE token_hash = ${tokenHash} AND kind = 'reset' AND used_at IS NULL AND expires_at > NOW()
      AND email = (SELECT email FROM "User" WHERE id = user_id) RETURNING user_id
    ) UPDATE "User" SET password_hash = ${passwordHash}, current_session_id = NULL, updated_at = NOW()
      WHERE id IN (SELECT user_id FROM consumed) RETURNING id, name, email` : await sql`
    WITH consumed AS (
      UPDATE "AccountToken" SET used_at = NOW() WHERE token_hash = ${tokenHash} AND kind = 'verify' AND used_at IS NULL AND expires_at > NOW()
      AND email = (SELECT email FROM "User" WHERE id = user_id) RETURNING user_id
    ) UPDATE "User" SET email_verified_at = NOW(), email_verification_required = FALSE, updated_at = NOW()
      WHERE id IN (SELECT user_id FROM consumed) RETURNING id, name, email`;
  return rows[0] as { id: string; name: string; email: string } | undefined;
}
export async function requiresEmailVerification(userId: string) {
  await ensureAccountTokens();
  const rows = await sql`SELECT email_verification_required FROM "User" WHERE id = ${userId}`;
  return rows[0]?.email_verification_required === true;
}
