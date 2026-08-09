import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { prisma, safeDb } from "@/lib/prisma";
import { getCurrentUser } from "@/lib/session";
import { handleApiError } from "@/lib/apiHelpers";

const schema = z.object({
  status: z.enum(["PAID", "RESERVED_UNPAID"]).optional(),
  notes: z.string().trim().max(500).optional(),
  availability: z.enum(["AVAILABLE", "NOT_AVAILABLE"]).optional()
});

export async function PATCH(request: NextRequest, { params }: { params: { id: string } }) {
  const user = await getCurrentUser();
  if (!user || user.role !== "ADMIN") return NextResponse.json({ error: "غير مسموح" }, { status: 403 });
  let body: unknown;
  try { body = await request.json(); } catch { return NextResponse.json({ error: "بيانات غير صحيحة" }, { status: 400 }); }
  const parsed = schema.safeParse(body);
  if (!parsed.success) return NextResponse.json({ error: "بيانات غير صحيحة" }, { status: 400 });
  try {
    const booking = await safeDb(() => prisma.manualBooking.update({ where: { id: params.id }, data: parsed.data }));
    return NextResponse.json({ booking });
  } catch (error) {
    return handleApiError(error, "تعديل حجز يدوي");
  }
}

export async function DELETE(_request: NextRequest, { params }: { params: { id: string } }) {
  const user = await getCurrentUser();
  if (!user || user.role !== "ADMIN") return NextResponse.json({ error: "غير مسموح" }, { status: 403 });
  try {
    await safeDb(() => prisma.manualBooking.delete({ where: { id: params.id } }));
    return NextResponse.json({ success: true });
  } catch (error) {
    return handleApiError(error, "حذف حجز يدوي");
  }
}
