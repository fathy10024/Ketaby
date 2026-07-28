import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { prisma, safeDb } from "@/lib/prisma";
import { getCurrentUser } from "@/lib/session";
import { handleApiError } from "@/lib/apiHelpers";

const applySchema = z.object({
  // percentage = null معناها إلغاء الخصم عن كل الكتب
  percentage: z.number().min(1, "النسبة لازم تكون أكبر من صفر").max(90, "أقصى نسبة خصم مسموحة 90%").nullable(),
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

  const parsed = applySchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json({ error: parsed.error.errors[0].message }, { status: 400 });
  }

  const { percentage } = parsed.data;

  try {
    if (percentage === null) {
      // إلغاء الخصم عن كل الكتب
      await safeDb(() =>
        prisma.product.updateMany({
          where: { type: "BOOK" },
          data: { discountPrice: null },
        })
      );
      return NextResponse.json({ active: false });
    }

    // تطبيق نسبة الخصم على كل الكتب: بنجيبهم، نحسب السعر الجديد لكل واحد، ونحدّثهم مرة واحدة
    const books = await safeDb(() =>
      prisma.product.findMany({ where: { type: "BOOK" }, select: { id: true, price: true } })
    );

    // بنقسم التحديث لمجموعات صغيرة (50 كتاب في كل مجموعة) بدل معاملة واحدة ضخمة
    // بكل الكتب مع بعض - ده أسرع وأضمن ومش بيصطدم بحد المهلة الزمنية لقاعدة البيانات
    const BATCH_SIZE = 50;
    for (let i = 0; i < books.length; i += BATCH_SIZE) {
      const batch = books.slice(i, i + BATCH_SIZE);
      await safeDb(
        () =>
          prisma.$transaction(
            async (tx) => {
              for (const b of batch) {
                const rawPrice = Number(b.price) * (1 - percentage / 100);
                // تقريب لأعلى لأقرب رقم يقبل القسمة على 5 (مثال: 167.12 → 170)
                const roundedPrice = Math.ceil(rawPrice / 5) * 5;

                await tx.product.update({
                  where: { id: b.id },
                  data: { discountPrice: roundedPrice },
                });
              }
            },
            { timeout: 15000, maxWait: 10000 }
          ),
        20000
      );
    }

    return NextResponse.json({ active: true, percentage });
  } catch (error) {
    return handleApiError(error, "تطبيق الخصم العام");
  }
}