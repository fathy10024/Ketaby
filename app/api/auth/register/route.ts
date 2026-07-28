import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { prisma, safeDb, DatabaseUnavailableError } from "@/lib/prisma";
import { createSessionToken, hashPassword, SESSION_COOKIE } from "@/lib/auth";
import { isRateLimited, getRequestIp } from "@/lib/rateLimit";

// قواعد التحقق من بيانات التسجيل
const registerSchema = z.object({
  name: z.string().trim().min(2, "الاسم لازم يكون حرفين على الأقل").max(100),
  phone: z
    .string()
    .trim()
    .regex(/^01[0-2,5]{1}[0-9]{8}$/, "رقم الموبايل غير صحيح"),
  email: z.string().trim().email("البريد الإلكتروني غير صحيح").max(200).optional().or(z.literal("")),
  password: z.string().min(8, "الباسورد لازم يكون 8 حروف/أرقام على الأقل").max(72),
});

export async function POST(request: NextRequest) {
  const ip = getRequestIp(request);
  if (isRateLimited(`register:${ip}`)) {
    return NextResponse.json(
      { error: "محاولات كتير في وقت قصير، حاول تاني بعد شوية" },
      { status: 429 }
    );
  }

  let body: unknown;
  try {
    body = await request.json();
  } catch {
    return NextResponse.json({ error: "بيانات الطلب غير صحيحة" }, { status: 400 });
  }

  const parsed = registerSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json(
      { error: parsed.error.errors[0].message },
      { status: 400 }
    );
  }

  const { name, phone, email, password } = parsed.data;

  try {
    // التأكد إن رقم الموبايل مش مستخدم قبل كده
    const existingUser = await safeDb(() => prisma.user.findUnique({ where: { phone } }));
    if (existingUser) {
      return NextResponse.json(
        { error: "رقم الموبايل ده مسجل بالفعل، جرب تسجيل الدخول" },
        { status: 409 }
      );
    }

    const passwordHash = await hashPassword(password);

    const user = await safeDb(() =>
      prisma.user.create({
        data: {
          name,
          phone,
          email: email || null,
          passwordHash,
        },
      })
    );

    // إنشاء جلسة مباشرة بعد التسجيل (تسجيل دخول تلقائي)
    const token = createSessionToken({ userId: user.id, role: user.role });

    const response = NextResponse.json({
      id: user.id,
      name: user.name,
      phone: user.phone,
      role: user.role,
    });

    response.cookies.set(SESSION_COOKIE.name, token, {
      httpOnly: true,
      secure: process.env.NODE_ENV === "production",
      sameSite: "strict",
      path: "/",
      maxAge: SESSION_COOKIE.maxAge,
    });

    return response;
  } catch (error) {
    if (error instanceof DatabaseUnavailableError) {
      return NextResponse.json({ error: error.message }, { status: 503 });
    }
    // خطأ نادر: لو حصل تسابق (Race condition) وحد سجل بنفس الرقم في نفس اللحظة
    if (
      error instanceof Error &&
      "code" in error &&
      (error as { code?: string }).code === "P2002"
    ) {
      return NextResponse.json(
        { error: "رقم الموبايل ده مسجل بالفعل، جرب تسجيل الدخول" },
        { status: 409 }
      );
    }
    console.error("خطأ غير متوقع في التسجيل:", error);
    return NextResponse.json({ error: "حصل خطأ غير متوقع، حاول تاني" }, { status: 500 });
  }
}
