import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { prisma, safeDb, DatabaseUnavailableError } from "@/lib/prisma";
import { createSessionToken, verifyPassword, SESSION_COOKIE } from "@/lib/auth";
import { isRateLimited, getRequestIp } from "@/lib/rateLimit";

const loginSchema = z.object({
phone: z.string().trim().transform((val) => val.replace(/\s+/g, "")).pipe(z.string().min(1, "أدخل رقم الموبايل")),
  password: z.string().min(1, "أدخل الباسورد"),
});

export async function POST(request: NextRequest) {
  // حماية من محاولات تخمين الباسورد المتكررة
  const ip = getRequestIp(request);
  if (isRateLimited(`login:${ip}`)) {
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

  const parsed = loginSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json(
      { error: parsed.error.errors[0].message },
      { status: 400 }
    );
  }

  const { phone, password } = parsed.data;

  // رسالة خطأ عامة (من غير تحديد إن رقم الموبايل غلط أو الباسورد غلط)
  // ده أفضل أمنيًا عشان محدش يقدر يتأكد إن رقم موبايل معين مسجل عندنا أو لأ
  const genericError = { error: "رقم الموبايل أو الباسورد غير صحيح" };

  try {
    const user = await safeDb(() => prisma.user.findUnique({ where: { phone } }));

    if (!user) {
      return NextResponse.json(genericError, { status: 401 });
    }

    const isPasswordValid = await verifyPassword(password, user.passwordHash);
    if (!isPasswordValid) {
      return NextResponse.json(genericError, { status: 401 });
    }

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
      sameSite: "lax",
      path: "/",
      maxAge: SESSION_COOKIE.maxAge,
    });

    return response;
  } catch (error) {
    if (error instanceof DatabaseUnavailableError) {
      return NextResponse.json({ error: error.message }, { status: 503 });
    }
    console.error("خطأ غير متوقع في تسجيل الدخول:", error);
    return NextResponse.json({ error: "حصل خطأ غير متوقع، حاول تاني" }, { status: 500 });
  }
}
