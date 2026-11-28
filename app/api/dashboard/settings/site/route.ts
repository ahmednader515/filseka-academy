import { NextRequest, NextResponse } from "next/server";
import { getServerSession } from "@/lib/session";
import { authOptions } from "@/lib/auth";
import { getSiteContent, saveSiteContent } from "@/lib/site-content";
import { siteContentSchema } from "@/lib/site-content-validation";
import { isAllowedRequestOrigin } from "@/lib/request-origin";
export async function GET() {
  const session = await getServerSession(authOptions);
  if (!session || !["ADMIN", "ASSISTANT_ADMIN"].includes(session.user.role)) return NextResponse.json({ error: "غير مصرح" }, { status: 403 });
  return NextResponse.json(await getSiteContent());
}
export async function PUT(request: NextRequest) {
  const session = await getServerSession(authOptions);
  if (!session || !["ADMIN", "ASSISTANT_ADMIN"].includes(session.user.role)) return NextResponse.json({ error: "غير مصرح" }, { status: 403 });
  if (!isAllowedRequestOrigin(request)) return NextResponse.json({ error: "INVALID_ORIGIN" }, { status: 403 });
  const raw = await request.text();
  if (raw.length > 2_000_000) return NextResponse.json({ error: "المحتوى كبير جداً" }, { status: 413 });
  let body: unknown; try { body = JSON.parse(raw); } catch { return NextResponse.json({ error: "بيانات غير صالحة" }, { status: 400 }); }
  const parsed = siteContentSchema.safeParse(body);
  if (!parsed.success) return NextResponse.json({ error: parsed.error.issues.map(issue => `${issue.path.join(".")}: ${issue.message}`).join("؛ ") }, { status: 400 });
  await saveSiteContent(parsed.data);
  return NextResponse.json({ success: true });
}
