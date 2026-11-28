import "dotenv/config";
import { createHash } from "node:crypto";
import { S3Client, HeadObjectCommand, PutObjectCommand } from "@aws-sdk/client-s3";
import pg from "pg";

const pool = new pg.Pool({ connectionString: process.env.DATABASE_URL });
const maxBytes = 200 * 1024 * 1024;
try {
  for (const key of ["R2_ACCOUNT_ID", "R2_ACCESS_KEY_ID", "R2_SECRET_ACCESS_KEY", "R2_BUCKET_NAME", "R2_PUBLIC_URL"]) {
    if (!process.env[key]?.trim()) throw new Error(`Missing ${key}`);
  }
  const row = (await pool.query('SELECT homepage_text_overrides FROM "HomepageSetting" WHERE id=$1', ["default"])).rows[0];
  const copy = typeof row?.homepage_text_overrides === "string" ? JSON.parse(row.homepage_text_overrides) : row?.homepage_text_overrides || {};
  const source = process.argv[2] || copy.mobileAppUrl?.ar;
  if (!source) throw new Error("Supply the current APK URL as the first argument.");
  let downloadUrl = new URL(source);
  if (downloadUrl.protocol !== "https:") throw new Error("The APK source must use HTTPS.");
  if (/(^|\.)mediafire\.com$/i.test(downloadUrl.hostname)) {
    const fileId = downloadUrl.pathname.match(/\/([a-z0-9]{12,16})\/[^/]+\.apk(?:\/file)?$/i)?.[1];
    if (!fileId) throw new Error("Cannot identify the MediaFire file.");
    const landing = await fetch(`https://www.mediafire.com/file/${fileId}/felseka.apk/file`, { signal: AbortSignal.timeout(30_000) });
    if (!landing.ok) throw new Error(`MediaFire page HTTP ${landing.status}`);
    const html = await landing.text();
    const href = html.match(/<a[^>]+(?:id="downloadButton"[^>]+href="([^"]+)"|href="([^"]+)"[^>]+id="downloadButton")/i)?.slice(1).find(Boolean);
    if (!href) throw new Error("MediaFire did not provide a download link.");
    downloadUrl = new URL(href.replaceAll("&amp;", "&"));
    if (downloadUrl.protocol !== "https:" || !/(^|\.)mediafire\.com$/i.test(downloadUrl.hostname)) throw new Error("Unexpected MediaFire download destination.");
  }
  const response = await fetch(downloadUrl, { signal: AbortSignal.timeout(120_000) });
  if (!response.ok || !response.body) throw new Error(`APK download HTTP ${response.status}`);
  const chunks = []; let size = 0;
  for await (const chunk of response.body) {
    size += chunk.length;
    if (size > maxBytes) throw new Error("APK exceeds the 200 MB limit.");
    chunks.push(chunk);
  }
  const apk = Buffer.concat(chunks);
  if (apk.readUInt32LE(0) !== 0x04034b50 || !apk.includes(Buffer.from("AndroidManifest.xml"))) throw new Error("The downloaded content is not an Android APK archive.");
  const sha256 = createHash("sha256").update(apk).digest("hex");
  const key = `apps/felseka-academy-${sha256.slice(0, 16)}.apk`;
  const client = new S3Client({ region: "auto", endpoint: `https://${process.env.R2_ACCOUNT_ID}.r2.cloudflarestorage.com`,
    credentials: { accessKeyId: process.env.R2_ACCESS_KEY_ID, secretAccessKey: process.env.R2_SECRET_ACCESS_KEY }, forcePathStyle: true });
  let exists = false;
  try {
    const object = await client.send(new HeadObjectCommand({ Bucket: process.env.R2_BUCKET_NAME, Key: key }));
    if (object.Metadata?.sha256 !== sha256 || object.ContentLength !== size) throw new Error("An existing object failed the integrity check.");
    exists = true;
  } catch (error) { if (error.$metadata?.httpStatusCode !== 404) throw error; }
  if (!exists) await client.send(new PutObjectCommand({ Bucket: process.env.R2_BUCKET_NAME, Key: key, Body: apk,
    ContentType: "application/vnd.android.package-archive", ContentDisposition: 'attachment; filename="felseka-academy.apk"',
    CacheControl: "public, max-age=31536000, immutable", Metadata: { sha256 }, IfNoneMatch: "*" }));
  const publicUrl = `${process.env.R2_PUBLIC_URL.replace(/\/$/, "")}/${key}`;
  const probe = await fetch(publicUrl, { headers: { Range: "bytes=0-63" }, signal: AbortSignal.timeout(30_000) });
  const probeBytes = Buffer.from(await probe.arrayBuffer());
  if (![200, 206].includes(probe.status) || !probeBytes.subarray(0, 64).equals(apk.subarray(0, 64))) throw new Error("The public APK URL failed verification.");
  const clientDb = await pool.connect();
  try {
    await clientDb.query("BEGIN");
    const latest = (await clientDb.query('SELECT homepage_text_overrides FROM "HomepageSetting" WHERE id=$1 FOR UPDATE', ["default"])).rows[0];
    const current = typeof latest.homepage_text_overrides === "string" ? JSON.parse(latest.homepage_text_overrides) : latest.homepage_text_overrides || {};
    if (current.mobileAppUrl?.ar !== source && !process.argv[2]) throw new Error("The configured app URL changed during upload; it was preserved.");
    current.mobileAppUrl = { ar: publicUrl, en: publicUrl };
    await clientDb.query('UPDATE "HomepageSetting" SET homepage_text_overrides=$1,updated_at=NOW() WHERE id=$2', [JSON.stringify(current), "default"]);
    await clientDb.query("COMMIT");
  } catch (error) { await clientDb.query("ROLLBACK"); throw error; } finally { clientDb.release(); }
  console.log(JSON.stringify({ url: publicUrl, bytes: size, sha256, uploaded: !exists }));
} finally { await pool.end(); }
