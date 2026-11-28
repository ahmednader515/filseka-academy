import { NextRequest, NextResponse } from "next/server";
import { consumeAccountToken, issueAccountToken, requiresEmailVerification } from "@/lib/account-tokens";
import { getUserByEmail } from "@/lib/db";
import { queueMail } from "@/lib/mail";
import { siteUrl } from "@/lib/site-content";
import { isAllowedRequestOrigin } from "@/lib/request-origin";
export async function POST(request: NextRequest) {
  if (!isAllowedRequestOrigin(request)) return NextResponse.json({ error: "INVALID_ORIGIN" }, { status: 403 });
  try {
    const body = await request.json();
    if (typeof body.token === "string") {
      const user = await consumeAccountToken(body.token, "verify") || await consumeAccountToken(body.token, "email-change");
      if (!user) return NextResponse.json({ error: "الرابط منتهي أو مستخدم. اطلب رابطاً جديداً." }, { status: 400 });
      await queueMail("welcome", user.email, { name: user.name, url: siteUrl() + "/courses" }, "welcome:" + user.id).catch(() => console.error("Welcome mail delivery pending"));
      return NextResponse.json({ success: true });
    }
    if (typeof body.email !== "string" || body.email.length > 254) return NextResponse.json({ error: "أدخل بريدك الإلكتروني" }, { status: 400 });
    const user = await getUserByEmail(body.email.trim().toLowerCase());
    if (user && await requiresEmailVerification(user.id)) await issueAccountToken(user, "verify");
    return NextResponse.json({ success: true });
  } catch { return NextResponse.json({ error: "تعذر إتمام الطلب" }, { status: 503 }); }
}
