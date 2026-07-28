import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { prisma, safeDb } from "@/lib/prisma";
import { getCurrentUser } from "@/lib/session";
import { handleApiError } from "@/lib/apiHelpers";

const addressSchema = z.object({
  city: z.string().trim().min(2, "المدينة مطلوبة").max(100),
  area: z.string().trim().min(2, "المنطقة مطلوبة").max(100),
  street: z.string().trim().min(2, "الشارع مطلوب").max(200),
  building: z.string().trim().max(100).optional(),
  notes: z.string().trim().max(300).optional(),
});

export async function GET() {
  const user = await getCurrentUser();
  if (!user) {
    return NextResponse.json({ error: "لازم تسجل دخولك الأول" }, { status: 401 });
  }

  try {
    const addresses = await safeDb(() =>
      prisma.address.findMany({
        where: { userId: user.id },
        orderBy: { createdAt: "desc" },
      })
    );

    return NextResponse.json({ addresses });
  } catch (error) {
    return handleApiError(error, "جلب العناوين");
  }
}

export async function POST(request: NextRequest) {
  const user = await getCurrentUser();
  if (!user) {
    return NextResponse.json({ error: "لازم تسجل دخولك الأول" }, { status: 401 });
  }

  let body: unknown;
  try {
    body = await request.json();
  } catch {
    return NextResponse.json({ error: "بيانات الطلب غير صحيحة" }, { status: 400 });
  }

  const parsed = addressSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json({ error: parsed.error.errors[0].message }, { status: 400 });
  }

  try {
    const address = await safeDb(() =>
      prisma.address.create({
        data: { ...parsed.data, userId: user.id },
      })
    );

    return NextResponse.json({ address });
  } catch (error) {
    return handleApiError(error, "إضافة عنوان");
  }
}
