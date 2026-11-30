import { NextResponse } from "next/server";
import { getServerSession } from "@/lib/session";
import { authOptions } from "@/lib/auth";
import { isAllowedRequestOrigin } from "@/lib/request-origin";
import { purgePublicCaches } from "@/lib/public-cache";
export async function POST(request: Request) {
  const session = await getServerSession(authOptions);
  if (!session || !["ADMIN", "ASSISTANT_ADMIN"].includes(session.user.role)) return NextResponse.json({ error: "غير مصرح" }, { status: 403 });
  if (!isAllowedRequestOrigin(request)) return NextResponse.json({ error: "INVALID_ORIGIN" }, { status: 403 });
  const paths = purgePublicCaches();
  return NextResponse.json({ success: true, paths });
}
