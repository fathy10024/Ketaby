import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { prisma, safeDb } from "@/lib/prisma";
import { getCurrentUser } from "@/lib/session";
import { handleApiError } from "@/lib/apiHelpers";

const updateSchema = z.object({
  price: z.number().positive().optional(),
  stock: z.number().int().min(0).optional(),
  isActive: z.boolean().optional(),
  imageUrl: z.string().trim().url("رابط الصورة غير صحيح").max(1000).optional().or(z.literal("")),
});

export async function PATCH(
  request: NextRequest,
  { params }: { params: { id: string } }
) {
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

  const parsed = updateSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json({ error: "بيانات غير صحيحة" }, { status: 400 });
  }

  try {
    const data = { ...parsed.data };
    if (data.imageUrl === "") data.imageUrl = null as unknown as string;

    const product = await safeDb(() =>
      prisma.product.update({
        where: { id: params.id },
        data,
      })
    );

    return NextResponse.json({ product });
  } catch (error) {
    return handleApiError(error, "تعديل منتج");
  }
}
