import { NextRequest, NextResponse } from "next/server";
import { getUserByEmailOrPhone } from "@/lib/db";
import { issueAccountToken } from "@/lib/account-tokens";
import { isAllowedRequestOrigin } from "@/lib/request-origin";
export async function POST(request: NextRequest) {
  if (!isAllowedRequestOrigin(request)) return NextResponse.json({ error: "INVALID_ORIGIN" }, { status: 403 });
  try {
    const body = await request.json();
    const identifier = String(body.email ?? body.emailOrPhone ?? "").trim().slice(0, 254);
    if (!identifier) return NextResponse.json({ error: "أدخل بريدك الإلكتروني" }, { status: 400 });
    const user = await getUserByEmailOrPhone(identifier);
    if (user) await issueAccountToken(user, "reset");
    return NextResponse.json({ success: true, message: "إذا كان الحساب مسجلاً، سيصلك رابط استرجاع كلمة المرور عبر البريد." });
  } catch { return NextResponse.json({ error: "تعذر إرسال الطلب. حاول لاحقاً." }, { status: 503 }); }
}
