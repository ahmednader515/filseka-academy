import { randomUUID } from "node:crypto";
import { queueMail } from "@/lib/mail";
import { siteUrl } from "@/lib/site-content";
import { NextRequest, NextResponse } from "next/server";
import { getServerSession } from "@/lib/session";
import { authOptions } from "@/lib/auth";
import { getUserById, updateUser } from "@/lib/db";

export async function POST(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  const session = await getServerSession(authOptions);
  if (!session || (session.user.role !== "ADMIN" && session.user.role !== "ASSISTANT_ADMIN")) {
    return NextResponse.json({ error: "غير مصرح" }, { status: 403 });
  }

  const { id: studentId } = await params;
  let body: { amount?: number };
  try {
    body = await request.json();
  } catch {
    return NextResponse.json({ error: "طلب غير صالح" }, { status: 400 });
  }

  const amount = Number(body.amount);
  if (Number.isNaN(amount) || amount <= 0) {
    return NextResponse.json({ error: "المبلغ غير صالح" }, { status: 400 });
  }

  const student = await getUserById(studentId);
  if (!student || student.role !== "STUDENT") {
    return NextResponse.json({ error: "الطالب غير موجود" }, { status: 404 });
  }

  const newBalance = String(Math.max(0, Number(student.balance) + amount));
  await updateUser(studentId, { balance: newBalance });
  await queueMail("balance", student.email, { name: student.name, amount: String(amount), url: `${siteUrl()}/dashboard/add-balance` }, `balance:${studentId}:${randomUUID()}`).catch(() => console.error("Balance receipt email pending"));

  return NextResponse.json({ success: true });
}
