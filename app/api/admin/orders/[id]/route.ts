import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { prisma, safeDb } from "@/lib/prisma";
import { getCurrentUser } from "@/lib/session";
import { handleApiError } from "@/lib/apiHelpers";

const updateSchema = z.object({
  confirmationStatus: z.enum(["PENDING", "CONFIRMED", "REJECTED"]).optional(),
  fulfillmentStatus: z.enum(["PREPARING", "PACKING", "OUT_FOR_DELIVERY", "DELIVERED"]).optional(),
  isPaid: z.boolean().optional(),
  availability: z.enum(["AVAILABLE", "NOT_AVAILABLE"]).optional()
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
    const order = await safeDb(() =>
      prisma.order.update({
        where: { id: params.id },
        data: parsed.data,
      })
    );

    return NextResponse.json({ order });
  } catch (error) {
    return handleApiError(error, "تحديث حالة الطلب");
  }
}

export async function DELETE(
  _request: NextRequest,
  { params }: { params: { id: string } }
) {
  const user = await getCurrentUser();
  if (!user || user.role !== "ADMIN") {
    return NextResponse.json({ error: "غير مسموح" }, { status: 403 });
  }

  try {
    await safeDb(() => prisma.order.delete({ where: { id: params.id } }));
    return NextResponse.json({ success: true });
  } catch (error) {
    return handleApiError(error, "حذف الطلب");
  }
}
