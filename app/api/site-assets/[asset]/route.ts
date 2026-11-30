import { NextResponse } from "next/server";
import { defaultSiteContent, getSiteContent, publicUrl } from "@/lib/site-content";
export const dynamic = "force-dynamic";
export async function GET(_: Request, { params }: { params: Promise<{ asset: string }> }) {
  const { asset } = await params;
  const site = await getSiteContent().catch(() => defaultSiteContent);
  const builtins = ["logo", "favicon", "icon512", "appleIcon", "shareImage"] as const;
  const key = builtins.find(key => key === asset);
  const raw = Object.hasOwn(site.images, asset) ? site.images[asset] : key ? site[key] : undefined;
  const fallback = defaultSiteContent.images[asset] || (key ? defaultSiteContent[key] : undefined);
  const target = publicUrl(raw || "") || fallback;
  if (!target || target.startsWith("/api/site-assets/")) return new NextResponse(null, { status: 404 });
  // A relative Location survives TLS termination and internal upstream ports in Nginx.
  const location = target.startsWith("/") ? new URL(target, "https://assets.invalid").pathname + new URL(target, "https://assets.invalid").search : target;
  return new NextResponse(null, { status: 307, headers: { Location: location, "Cache-Control": "no-store" } });
}
