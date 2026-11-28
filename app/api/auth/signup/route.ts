import { NextRequest, NextResponse } from "next/server";
import { hash } from "bcryptjs";
import { getUserByEmail, createUser } from "@/lib/db";
import { isAllowedRequestOrigin } from "@/lib/request-origin";
import { issueAccountToken } from "@/lib/account-tokens";
import { z } from "zod";

function digitsOnly(s: string): string {
  return s.replace(/\D/g, "");
}

const signupSchema = z
  .object({
    email: z.string().trim().toLowerCase().email("بريد إلكتروني غير صالح"),
    password: z.string().max(128).min(8, "كلمة المرور 8 أحرف على الأقل"),
    name: z.string().min(2, "الاسم حرفين على الأقل"),
    student_number: z.string().min(1, "رقم الهاتف مطلوب"),
    guardian_number: z.string().optional(),
  })
  .refine(
    (data) => digitsOnly(data.student_number).length === 11,
    { message: "رقم الهاتف يجب أن يكون 11 رقماً", path: ["student_number"] }
  );

export async function POST(request: NextRequest) {
  if (!isAllowedRequestOrigin(request)) return NextResponse.json({ error: "INVALID_ORIGIN" }, { status: 403 });
  try {
    const body = await request.json();
    const parsed = signupSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        { error: parsed.error.issues[0]?.message ?? "بيانات غير صالحة" },
        { status: 400 }
      );
    }
    const { email, password, name, student_number, guardian_number } = parsed.data;

    const existing = await getUserByEmail(email);
    if (existing) {
      return NextResponse.json(
        { error: "البريد الإلكتروني مستخدم مسبقاً" },
        { status: 400 }
      );
    }

    const passwordHash = await hash(password, 12);
    const user = await createUser({
      email,
      password_hash: passwordHash,
      name,
      role: "STUDENT",
      email_verification_required: true,
      student_number: student_number.trim(),
      guardian_number: guardian_number?.trim() || null,
    });

    await issueAccountToken(user, "verify");
    return NextResponse.json({ success: true, requiresVerification: true });
  } catch (e) {
    console.error("Signup failed", { code: (e as { code?: string })?.code });
    return NextResponse.json({ error: "تعذر إنشاء الحساب حالياً. حاول مرة أخرى أو تواصل مع الدعم." }, { status: 503 });
  }
}
