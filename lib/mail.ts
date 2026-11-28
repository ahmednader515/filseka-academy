import "server-only";
import { randomUUID } from "node:crypto";
import { sql } from "@/lib/db";
import { getSiteContent, siteUrl, ensureSiteContentSchema } from "@/lib/site-content";

let ready: Promise<void> | undefined;
async function ensureMail() {
  ready ??= (async () => { await sql`CREATE TABLE IF NOT EXISTS "MailOutbox" (
    id TEXT PRIMARY KEY, dedupe_key TEXT UNIQUE NOT NULL, recipient TEXT NOT NULL, subject TEXT NOT NULL,
    body TEXT NOT NULL, status TEXT NOT NULL DEFAULT 'pending', attempts INT NOT NULL DEFAULT 0,
    last_error TEXT, created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(), sent_at TIMESTAMPTZ
  )`;
  await sql`ALTER TABLE "MailOutbox" ADD COLUMN IF NOT EXISTS provider_id TEXT`;
  await sql`ALTER TABLE "MailOutbox" ADD COLUMN IF NOT EXISTS delivery_status TEXT`;
  })().catch(error => { ready = undefined; throw error; });
  await ready;
}
export async function sendOutboxMessage(id: string) {
  await ensureMail();
  const [mail] = await sql`SELECT * FROM "MailOutbox" WHERE id = ${id}`;
  if (!mail) return false;
  if (mail.status === "sent") return true;
  // Reserved .invalid addresses cannot receive mail, including integration fixtures.
  if (String(mail.recipient).toLowerCase().endsWith(".invalid")) {
    await sql`UPDATE "MailOutbox" SET last_error = 'Recipient domain cannot receive mail' WHERE id = ${id}`;
    return false;
  }
  if (!process.env.RESEND_API_KEY || !process.env.MAIL_FROM) {
    await sql`UPDATE "MailOutbox" SET last_error = 'Configure RESEND_API_KEY and MAIL_FROM' WHERE id = ${id}`;
    return false;
  }
  try {
    const response = await fetch("https://api.resend.com/emails", {
      method: "POST", signal: AbortSignal.timeout(15_000),
      headers: { Authorization: `Bearer ${process.env.RESEND_API_KEY}`, "Content-Type": "application/json", "Idempotency-Key": id },
      body: JSON.stringify({ from: process.env.MAIL_FROM, to: [mail.recipient], subject: mail.subject, text: mail.body }),
    });
    if (!response.ok) {
      const failure = await response.json().catch(() => ({})) as { message?: string };
      throw new Error(`Resend HTTP ${response.status}: ${(failure.message || "Delivery rejected").slice(0, 600)}`);
    }
    const result = await response.json() as { id: string };
    await sql`UPDATE "MailOutbox" SET provider_id = ${result.id}, delivery_status = 'sent', status = 'sent', sent_at = NOW(), attempts = attempts + 1, last_error = NULL WHERE id = ${id}`;
    return true;
  } catch (error) {
    await sql`UPDATE "MailOutbox" SET attempts = attempts + 1, last_error = ${error instanceof Error ? error.message : "Delivery failed"} WHERE id = ${id}`;
    return false;
  }
}
export async function queueMail(kind: string, recipient: string, values: Record<string, string>, dedupeKey: string) {
  await ensureMail();
  const settings = await getSiteContent();
  const template = settings.mailTemplates[kind];
  if (!template || !recipient) throw new Error("Missing mail template or recipient");
  const variables = { site: settings.name, ...values };
  const render = (text: string) => text.replace(/\{\{(\w+)\}\}/g, (_, key: string) => variables[key as keyof typeof variables] ?? "");
  const rows = await sql`INSERT INTO "MailOutbox" (id, dedupe_key, recipient, subject, body)
    VALUES (${randomUUID()}, ${dedupeKey}, ${recipient}, ${render(template.subject)}, ${render(template.body)})
    ON CONFLICT (dedupe_key) DO UPDATE SET dedupe_key = EXCLUDED.dedupe_key RETURNING id`;
  return sendOutboxMessage(String(rows[0].id));
}
export async function notifyContactInquiry(id: string, data: { name: string; email: string; phone: string; interest: string; message: string }) {
  // Read routing settings fresh: removing a recipient must take effect immediately.
  await ensureSiteContentSchema();
  const [row] = await sql`SELECT data FROM "SiteContent" WHERE id = 'default'`;
  const routing = row?.data as { notificationEmail?: string; email?: string } | undefined;
  const recipient = routing?.notificationEmail || routing?.email;
  if (!recipient) {
    // Inquiries remain in the dashboard; administrators can retry notifications after configuration.
    return false;
  }
  return queueMail("contact", recipient, { ...data, url: `${siteUrl()}/dashboard/contact` }, `contact:${id}`);
}
export async function listOutbox() {
  await ensureMail();
  return sql`SELECT id, recipient, subject, status, attempts, last_error, created_at, sent_at, delivery_status FROM "MailOutbox" ORDER BY created_at DESC LIMIT 100`;
}

export async function refreshDeliveryStatus(id: string) {
  await ensureMail();
  const [mail] = await sql`SELECT provider_id FROM "MailOutbox" WHERE id = ${id}`;
  if (!mail?.provider_id || !process.env.RESEND_API_KEY) return null;
  const response = await fetch("https://api.resend.com/emails/" + encodeURIComponent(mail.provider_id), { headers: { Authorization: "Bearer " + process.env.RESEND_API_KEY }, signal: AbortSignal.timeout(15_000) });
  if ([401, 403].includes(response.status)) return "status_unavailable";
  if (!response.ok) throw new Error("Resend status HTTP " + response.status);
  const result = await response.json() as { last_event?: string };
  const status = result.last_event || "sent";
  await sql`UPDATE "MailOutbox" SET delivery_status = ${status} WHERE id = ${id}`;
  return status;
}
