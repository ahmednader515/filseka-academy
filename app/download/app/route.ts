import { NextResponse } from "next/server";
import { getHomepageSettings } from "@/lib/db";
import { parseHomepageCopy } from "@/lib/homepage-copy";

/** The public URL stays stable when an administrator replaces the APK in settings. */
export async function GET(request: Request) {
  const settings = await getHomepageSettings();
  const target = parseHomepageCopy(settings.homepageTextOverrides).mobileAppUrl?.ar?.trim();
  try {
    const url = new URL(target || "", request.url);
    if (!target || target === "/courses" || url.pathname === "/download/app" || url.protocol !== "https:" || /(^|\.)mediafire\.com$/i.test(url.hostname)) throw new Error("Unavailable");
    return NextResponse.redirect(url, { status: 307, headers: { "Cache-Control": "no-store" } });
  } catch {
    return NextResponse.json({ error: "التطبيق غير متاح للتحميل حالياً. يمكنك استخدام الموقع من المتصفح." }, { status: 404, headers: { "Cache-Control": "no-store" } });
  }
}
