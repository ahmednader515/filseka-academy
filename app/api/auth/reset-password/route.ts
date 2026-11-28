import { NextRequest, NextResponse } from "next/server";
import { consumeAccountToken } from "@/lib/account-tokens";
import { isAllowedRequestOrigin } from "@/lib/request-origin";
export async function POST(request: NextRequest) {
  if (!isAllowedRequestOrigin(request)) return NextResponse.json({ error: "INVALID_ORIGIN" }, { status: 403 });
  try {
    const { token, password } = await request.json();
    if (typeof token !== "string" || typeof password !== "string" || password.length < 8 || password.length > 128) return NextResponse.json({ error: "كلمة المرور من 8 إلى 128 حرفاً" }, { status: 400 });
    const user = await consumeAccountToken(token, "reset", password);
    if (!user) return NextResponse.json({ error: "الرابط منتهي أو مستخدم. اطلب رابطاً جديداً." }, { status: 400 });
    return NextResponse.json({ success: true });
  } catch { return NextResponse.json({ error: "تعذر تحديث كلمة المرور" }, { status: 503 }); }
}
