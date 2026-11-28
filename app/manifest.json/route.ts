import { NextResponse } from "next/server";
import { getSiteContent } from "@/lib/site-content";
export async function GET() {
  const site = await getSiteContent();
  return NextResponse.json({ name: site.name, short_name: site.name, description: site.description, start_url: "/", display: "standalone", background_color: "#080808", theme_color: "#080808", icons: [{ src: "/api/site-assets/icon512", sizes: "512x512", purpose: "any" }] }, { headers: { "Content-Type": "application/manifest+json", "Cache-Control": "public, max-age=0, s-maxage=60" } });
}
