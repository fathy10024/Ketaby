import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { prisma, safeDb, DatabaseUnavailableError } from "@/lib/prisma";
import { getCurrentUser } from "@/lib/session";
import { hashPassword, verifyPassword } from "@/lib/auth";

const updateSchema = z.object({
  name: z.string().trim().min(2, "الاسم لازم يكون حرفين على الأقل").max(100),
  phone: z
    .string()
    .trim()
    .regex(/^01[0-2,5]{1}[0-9]{8}$/, "رقم الموبايل غير صحيح"),
  email: z.string().trim().email("البريد الإلكتروني غير صحيح").max(200).optional().or(z.literal("")),
  currentPassword: z.string().optional(),
  newPassword: z.string().min(8, "الباسورد الجديد لازم يكون 8 حروف على الأقل").max(72).optional().or(z.literal("")),
});

export async function PATCH(request: NextRequest) {
  const currentUser = await getCurrentUser();
  if (!currentUser) {
    return NextResponse.json({ error: "لازم تسجل دخولك الأول" }, { status: 401 });
  }

  let body: unknown;
  try {
    body = await request.json();
  } catch {
    return NextResponse.json({ error: "بيانات الطلب غير صحيحة" }, { status: 400 });
  }

  const parsed = updateSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json({ error: parsed.error.errors[0].message }, { status: 400 });
  }

  const { name, phone, email, currentPassword, newPassword } = parsed.data;

  try {
    // التأكد إن رقم الموبايل الجديد مش مستخدم من حساب تاني
    const phoneOwner = await safeDb(() => prisma.user.findUnique({ where: { phone } }));
    if (phoneOwner && phoneOwner.id !== currentUser.id) {
      return NextResponse.json({ error: "رقم الموبايل ده مستخدم بالفعل" }, { status: 409 });
    }

    const dataToUpdate: { name: string; phone: string; email: string | null; passwordHash?: string } = {
      name,
      phone,
      email: email || null,
    };

    // لو المستخدم حاب يغيّر الباسورد، لازم يتأكد بالباسورد الحالي الأول
    if (newPassword) {
      const fullUser = await safeDb(() => prisma.user.findUnique({ where: { id: currentUser.id } }));
      const isValid =
        fullUser && currentPassword && (await verifyPassword(currentPassword, fullUser.passwordHash));

      if (!isValid) {
        return NextResponse.json({ error: "الباسورد الحالي غير صحيح" }, { status: 401 });
      }

      dataToUpdate.passwordHash = await hashPassword(newPassword);
    }

    const updated = await safeDb(() =>
      prisma.user.update({
        where: { id: currentUser.id },
        data: dataToUpdate,
        select: { id: true, name: true, phone: true, email: true, role: true },
      })
    );

    return NextResponse.json({ user: updated });
  } catch (error) {
    if (error instanceof DatabaseUnavailableError) {
      return NextResponse.json({ error: error.message }, { status: 503 });
    }
    console.error("خطأ غير متوقع في تعديل الحساب:", error);
    return NextResponse.json({ error: "حصل خطأ غير متوقع، حاول تاني" }, { status: 500 });
  }
}
