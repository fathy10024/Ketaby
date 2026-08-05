import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { prisma, safeDb } from "@/lib/prisma";
import { getCurrentUser } from "@/lib/session";
import { handleApiError } from "@/lib/apiHelpers";

export async function GET() {
  const user = await getCurrentUser();
  if (!user || user.role !== "ADMIN") return NextResponse.json({ error: "غير مسموح" }, { status: 403 });
  try {
    const invoices = await safeDb(() =>
      prisma.invoice.findMany({ include: { items: true }, orderBy: { createdAt: "desc" } })
    );
    return NextResponse.json({ invoices });
  } catch (error) {
    return handleApiError(error, "جلب الفواتير");
  }
}

const itemSchema = z.object({
  productId: z.string().min(1, "اختار الكتاب"),
  quantity: z.number().int().positive("الكمية لازم تكون أكبر من صفر"),
  costPrice: z.number().positive("سعر الشراء لازم يكون أكبر من صفر"),
});
const schema = z.object({
  notes: z.string().trim().max(500).optional(),
  items: z.array(itemSchema).min(1, "لازم تضيف كتاب واحد على الأقل"),
});

export async function POST(request: NextRequest) {
  const user = await getCurrentUser();
  if (!user || user.role !== "ADMIN") return NextResponse.json({ error: "غير مسموح" }, { status: 403 });
  let body: unknown;
  try { body = await request.json(); } catch { return NextResponse.json({ error: "بيانات غير صحيحة" }, { status: 400 }); }
  const parsed = schema.safeParse(body);
  if (!parsed.success) return NextResponse.json({ error: parsed.error.errors[0].message }, { status: 400 });

  try {
    const products = await safeDb(() =>
      prisma.product.findMany({ where: { id: { in: parsed.data.items.map((i) => i.productId) } } })
    );
    const productMap = new Map(products.map((p) => [p.id, p]));

    for (const item of parsed.data.items) {
      if (!productMap.has(item.productId)) {
        return NextResponse.json({ error: "كتاب غير موجود ضمن الكتب المختارة" }, { status: 400 });
      }
    }

    const invoice = await safeDb(() =>
      prisma.$transaction(async (tx) => {
        const created = await tx.invoice.create({
          data: {
            notes: parsed.data.notes,
            items: {
              create: parsed.data.items.map((item) => {
                const product = productMap.get(item.productId)!;
                return {
                  productId: item.productId,
                  bookName: product.name,
                  quantity: item.quantity,
                  costPrice: item.costPrice,
                  sellingPrice: product.price,
                };
              }),
            },
          },
          include: { items: true },
        });

        // زيادة المخزون تلقائيًا بالكميات اللي اتشرت في الفاتورة
        for (const item of parsed.data.items) {
          await tx.product.update({
            where: { id: item.productId },
            data: { stock: { increment: item.quantity } },
          });
        }

        return created;
      })
    );

    return NextResponse.json({ invoice });
  } catch (error) {
    return handleApiError(error, "إضافة فاتورة");
  }
}
