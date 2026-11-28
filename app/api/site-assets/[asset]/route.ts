import { NextResponse } from "next/server";
import { defaultSiteContent, getSiteContent, publicUrl } from "@/lib/site-content";
export async function GET(request: Request, { params }: { params: Promise<{ asset: string }> }) {
  const { asset } = await params;
  const site = await getSiteContent();
  if (site.images[asset]) return NextResponse.redirect(new URL(publicUrl(site.images[asset]) || "/background.png", request.url), { status: 307, headers: { "Cache-Control": "public, max-age=0, s-maxage=60" } });
  if (!["logo", "favicon", "icon512", "appleIcon", "shareImage"].includes(asset)) return new NextResponse(null, { status: 404 });
  const key = asset as "logo" | "favicon" | "icon512" | "appleIcon" | "shareImage";
  const target = publicUrl(site[key]) || defaultSiteContent[key];
  if (target.startsWith("/api/site-assets/")) return new NextResponse(null, { status: 400 });
  return NextResponse.redirect(new URL(target, request.url), { status: 307, headers: { "Cache-Control": "public, max-age=0, s-maxage=60" } });
}
