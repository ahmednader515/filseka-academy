import { NextRequest, NextResponse } from "next/server";
import { getServerSession } from "@/lib/session";
import { hash, compare } from "bcryptjs";
import { z } from "zod";
import { authOptions } from "@/lib/auth";
import { getUserByEmailExcludingId, updateUser, clearCurrentSessionId, getUserById, deleteUserAccount } from "@/lib/db";

import { isAllowedRequestOrigin } from "@/lib/request-origin";
import { issueAccountToken } from "@/lib/account-tokens";

const ROLES = ["ADMIN", "ASSISTANT_ADMIN", "STUDENT", "TEACHER"] as const;

const updateSchema = z.object({
  currentPassword: z.string().max(128).optional(),
  student_number: z.string().regex(/^\d{11}$/, "رقم الهاتف يجب أن يكون 11 رقماً").optional(),
  name: z.string().min(2, "الاسم حرفين على الأقل").optional(),
  password: z.string().max(128).min(8, "كلمة المرور 8 أحرف على الأقل").optional(),
  email: z.string().email("بريد إلكتروني غير صالح").optional(),
  role: z.enum(ROLES).optional(),
  teacherSubject: z.string().max(500).optional().nullable(),
  teacherAvatarUrl: z.string().max(2000).optional().nullable(),
});

export async function PATCH(request: NextRequest) {
  if (!isAllowedRequestOrigin(request)) return NextResponse.json({ error: "INVALID_ORIGIN" }, { status: 403 });
  const session = await getServerSession(authOptions);
  if (!session?.user?.id) {
    return NextResponse.json({ error: "غير مصرح" }, { status: 401 });
  }

  let body: unknown;
  try {
    body = await request.json();
  } catch {
    return NextResponse.json({ error: "طلب غير صالح" }, { status: 400 });
  }

  const parsed = updateSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json(
      { error: parsed.error.issues[0]?.message ?? "بيانات غير صالحة" },
      { status: 400 }
    );
  }

  const data: {
    name?: string;
    email?: string;
    role?: "ADMIN" | "ASSISTANT_ADMIN" | "STUDENT" | "TEACHER";
    password_hash?: string;
    student_number?: string;
    teacher_subject?: string | null;
    teacher_avatar_url?: string | null;
  } = {};

  const user = await getUserById(session.user.id);
  if (!user) return NextResponse.json({ error: "غير مصرح" }, { status: 401 });
  const emailChanged = parsed.data.email !== undefined && parsed.data.email.trim().toLowerCase() !== user.email.toLowerCase();
  const phoneChanged = parsed.data.student_number !== undefined && parsed.data.student_number !== user.student_number;
  if ((emailChanged || phoneChanged || parsed.data.password) && (!parsed.data.currentPassword || !await compare(parsed.data.currentPassword, user.password_hash))) {
    return NextResponse.json({ error: "أدخل كلمة المرور الحالية الصحيحة" }, { status: 400 });
  }
  if (parsed.data.student_number !== undefined) data.student_number = parsed.data.student_number;
  if (parsed.data.name !== undefined) data.name = parsed.data.name.trim();

  if (emailChanged && parsed.data.email !== undefined) {
    const email = parsed.data.email.trim();
    const existing = await getUserByEmailExcludingId(email, session.user.id);
    if (existing) {
      return NextResponse.json({ error: "البريد الإلكتروني مستخدم لحساب آخر" }, { status: 400 });
    }
    await issueAccountToken({ ...user, email: email.toLowerCase() }, "email-change");
  }

  if (parsed.data.role !== undefined) {
    if (session.user.role !== "ADMIN") {
      return NextResponse.json({ error: "لا يمكنك تغيير الرتبة" }, { status: 403 });
    }
    data.role = parsed.data.role;
  }

  if (parsed.data.password !== undefined) {
    data.password_hash = await hash(parsed.data.password, 12);
  }

  if (parsed.data.teacherSubject !== undefined && session.user.role === "TEACHER") {
    data.teacher_subject = parsed.data.teacherSubject?.trim() || null;
  }
  if (parsed.data.teacherAvatarUrl !== undefined && session.user.role === "TEACHER") {
    const u = parsed.data.teacherAvatarUrl?.trim();
    data.teacher_avatar_url = u === "" ? null : u ?? null;
  }

  if (Object.keys(data).length === 0 && !emailChanged) {
    return NextResponse.json({ error: "لا يوجد شيء للتحديث" }, { status: 400 });
  }

  await updateUser(session.user.id, data);

  const roleChanged = data.role !== undefined;
  if (roleChanged || data.password_hash) {
    await clearCurrentSessionId(session.user.id);
  }

  return NextResponse.json({ success: true, emailPending: emailChanged, roleChanged: !!roleChanged });
}

export async function DELETE(request: NextRequest) {
  if (!isAllowedRequestOrigin(request)) return NextResponse.json({ error: "INVALID_ORIGIN" }, { status: 403 });
  const session = await getServerSession(authOptions);
  if (!session || session.user.role !== "STUDENT") return NextResponse.json({ error: "غير مصرح" }, { status: 403 });
  const body = await request.json().catch(() => ({}));
  const user = await getUserById(session.user.id);
  if (!user || typeof body.password !== "string" || !await compare(body.password, user.password_hash)) return NextResponse.json({ error: "كلمة المرور غير صحيحة" }, { status: 400 });
  await deleteUserAccount(user.id);
  return NextResponse.json({ success: true });
}
