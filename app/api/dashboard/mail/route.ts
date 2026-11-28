import { NextRequest, NextResponse } from "next/server";
import { randomUUID } from "node:crypto";
import { getServerSession } from "@/lib/session";
import { authOptions } from "@/lib/auth";
import { listOutbox, sendOutboxMessage, queueMail, notifyContactInquiry, refreshDeliveryStatus } from "@/lib/mail";
import { siteUrl } from "@/lib/site-content";
import { sql } from "@/lib/db";
import { isAllowedRequestOrigin } from "@/lib/request-origin";
export async function GET() {
  const session = await getServerSession(authOptions);
  if (!session || !["ADMIN", "ASSISTANT_ADMIN"].includes(session.user.role)) return NextResponse.json({ error: "غير مصرح" }, { status: 403 });
  return NextResponse.json({ configured: !!(process.env.RESEND_API_KEY && process.env.MAIL_FROM), messages: await listOutbox() });
}
export async function POST(request: NextRequest) {
  const session = await getServerSession(authOptions);
  if (!session || !["ADMIN", "ASSISTANT_ADMIN"].includes(session.user.role)) return NextResponse.json({ error: "غير مصرح" }, { status: 403 });
  if (!isAllowedRequestOrigin(request)) return NextResponse.json({ error: "INVALID_ORIGIN" }, { status: 403 });
  try {
    const body = await request.json();
    if (typeof body.statusId === "string") return NextResponse.json({ deliveryStatus: await refreshDeliveryStatus(body.statusId) });
    if (typeof body.inquiryId === "string") {
      const rows = await sql`SELECT * FROM "ContactInquiry" WHERE id = ${body.inquiryId}`;
      if (!rows.length) return NextResponse.json({ error: "الرسالة غير موجودة" }, { status: 404 });
      const inquiry = rows[0] as { id: string; name: string; email: string; phone: string; interest: string; message: string };
      return NextResponse.json({ sent: await notifyContactInquiry(inquiry.id, inquiry) });
    }
    if (typeof body.id === "string") return NextResponse.json({ sent: await sendOutboxMessage(body.id) });
    if (!["welcome", "purchase", "balance", "contact", "verify", "reset"].includes(body.kind) || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(body.email || "")) return NextResponse.json({ error: "أدخل بريد الاختبار واختر قالباً" }, { status: 400 });
    const sent = await queueMail(body.kind, body.email, { name: "اختبار البريد", item: "كورس اختباري", amount: "100", email: body.email, phone: "", interest: "اختبار", message: "هذه رسالة اختبار من لوحة التحكم", url: siteUrl() }, `test:${randomUUID()}`);
    return NextResponse.json({ sent });
  } catch { return NextResponse.json({ error: "تعذر تنفيذ طلب البريد" }, { status: 503 }); }
}
