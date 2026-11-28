import "dotenv/config";
import { readFile } from "node:fs/promises";
import pg from "pg";
const pool = new pg.Pool({ connectionString: process.env.DATABASE_URL });
try {
  await pool.query(await readFile(new URL("./academy-remediation.sql", import.meta.url), "utf8"));
  const client = await pool.connect();
  try {
    await client.query("BEGIN");
    await client.query("SELECT pg_advisory_xact_lock(hashtext('academy-legacy-content-import'))");
    const marker = await client.query('SELECT id FROM "SiteContent" WHERE id = $1', ['legacy-contact-import-v1']);
    if (!marker.rows.length) {
      const legacy = (await client.query('SELECT * FROM "HomepageSetting" WHERE id = $1', ['default'])).rows[0] || {};
      const saved = (await client.query('SELECT data FROM "SiteContent" WHERE id = $1', ['default'])).rows[0]?.data || {};
      const whatsappUrl = legacy.team_whatsapp_url || legacy.whatsapp_url || "";
      const whatsapp = whatsappUrl.match(/(?:wa.me\/|phone=)([+\d]+)/)?.[1]?.replace(/\D/g, "") || "";
      const address = legacy.footer_tagline?.includes("شارع") ? legacy.footer_tagline : "";
      const next = { ...saved };
      if (!next.whatsapp) next.whatsapp = whatsapp;
      if (!next.phone && whatsapp) next.phone = "+" + whatsapp;
      if (!next.address?.ar && address) next.address = { ar: address, en: next.address?.en || "" };
      if (!next.mapUrl && address) next.mapUrl = "https://www.google.com/maps/search/?api=1&query=" + encodeURIComponent(address);
      const links = { Facebook: legacy.facebook_url, YouTube: legacy.youtube_url, LinkedIn: legacy.linkedin_url, Telegram: legacy.telegram_url };
      next.social = { ...next.social };
      for (const [key, url] of Object.entries(links)) if (!next.social[key] && url) next.social[key] = url;
      await client.query('INSERT INTO "SiteContent" (id,data) VALUES ($1,$2) ON CONFLICT (id) DO UPDATE SET data=EXCLUDED.data,updated_at=NOW()', ['default', JSON.stringify(next)]);
      await client.query('INSERT INTO "SiteContent" (id,data) VALUES ($1,$2)', ['legacy-contact-import-v1', '{}']);
    }
    await client.query("COMMIT");
  } catch (error) { await client.query("ROLLBACK"); throw error; } finally { client.release(); }
  console.log("Academy schema updated; exposed legacy passwords cleared; demo courses archived.");
} finally { await pool.end(); }
