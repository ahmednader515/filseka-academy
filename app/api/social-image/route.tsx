import { ImageResponse } from "next/og";
import { readFile } from "node:fs/promises";
import path from "node:path";
import { defaultSiteContent, getSiteContent, siteUrl } from "@/lib/site-content";
export const runtime = "nodejs";
export const revalidate = 60;
export async function GET() {
  const site = await getSiteContent().catch(() => defaultSiteContent);
  const headers = { "Content-Type": "image/png", "Cache-Control": "public, max-age=0, s-maxage=60" };
  try {
    const font = await readFile(path.join(process.cwd(), "public/fonts/static/Cairo-Bold.ttf"));
    const name = site.name.replace(/\p{Extended_Pictographic}/gu, "").slice(0, 100);
    const image = new ImageResponse(<div style={{ width: "100%", height: "100%", display: "flex", flexDirection: "column", justifyContent: "center", padding: 90, color: "white", fontFamily: "Cairo", background: "linear-gradient(135deg,#080808,#290c14)", borderBottom: "18px solid #e11d2e" }}><div style={{ fontSize: name.length > 35 ? 62 : 88, fontWeight: 700, display: "flex", flexWrap: "wrap" }}>{name}</div><div style={{ fontSize: 30, marginTop: 36, color: "#fda4af", display: "flex" }}>{new URL(siteUrl()).hostname}</div></div>, { width: 1200, height: 630, fonts: [{ name: "Cairo", data: font, style: "normal", weight: 700 }] });
    // Materialize the response so rendering/font errors can use the local PNG fallback.
    return new Response(await image.arrayBuffer(), { headers });
  } catch (error) {
    console.error("Social image fallback", error instanceof Error ? error.message : "Render failed");
    const fallback = await readFile(path.join(process.cwd(), "public/default-share-image.png"));
    return new Response(new Uint8Array(fallback), { headers });
  }
}
