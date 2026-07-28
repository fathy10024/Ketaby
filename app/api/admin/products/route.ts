import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { prisma, safeDb } from "@/lib/prisma";
import { getCurrentUser } from "@/lib/session";
import { handleApiError } from "@/lib/apiHelpers";

export async function GET() {
  const user = await getCurrentUser();
  if (!user || user.role !== "ADMIN") {
    return NextResponse.json({ error: "غير مسموح" }, { status: 403 });
  }

  try {
    const products = await safeDb(() =>
      prisma.product.findMany({
        where: { type: "BOOK" }, // المنصة دلوقتي للكتب الخارجية بس
        include: {
          book: { include: { subject: { include: { grade: true } }, publisher: true } },
        },
        orderBy: { createdAt: "desc" },
      })
    );

    return NextResponse.json({ products });
  } catch (error) {
    return handleApiError(error, "جلب منتجات الأدمن");
  }
}

const createProductSchema = z.object({
  type: z.literal("BOOK"),
  name: z.string().trim().min(2, "اسم الكتاب لازم يكون حرفين على الأقل").max(200),
  price: z.number({ invalid_type_error: "السعر لازم يكون رقم صحيح" }).positive("السعر لازم يكون أكبر من صفر"),
  stock: z.number({ invalid_type_error: "الكمية لازم تكون رقم صحيح" }).int("الكمية لازم تكون رقم صحيح").min(0, "الكمية متقدرش تكون بالسالب"),
  imageUrl: z.string().trim().url("رابط الصورة غير صحيح").max(1000).optional().or(z.literal("")),
  subjectId: z.string().min(1, "لازم تحدد المادة"),
  publisherId: z.string().min(1, "لازم تحدد دار النشر"),
});

export async function POST(request: NextRequest) {
  const user = await getCurrentUser();
  if (!user || user.role !== "ADMIN") {
    return NextResponse.json({ error: "غير مسموح" }, { status: 403 });
  }

  let body: unknown;
  try {
    body = await request.json();
  } catch {
    return NextResponse.json({ error: "بيانات الطلب غير صحيحة" }, { status: 400 });
  }

  const parsed = createProductSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json({ error: parsed.error.errors[0].message }, { status: 400 });
  }

  const { name, price, stock, imageUrl, subjectId, publisherId } = parsed.data;

  try {
    const product = await safeDb(() =>
      prisma.product.create({
        data: {
          type: "BOOK",
          name,
          price,
          stock,
          imageUrl: imageUrl || null,
          book: { create: { subjectId, publisherId } },
        },
      })
    );

    return NextResponse.json({ product });
  } catch (error) {
    return handleApiError(error, "إنشاء كتاب جديد");
  }
}
