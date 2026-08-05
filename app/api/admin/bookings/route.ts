import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { prisma, safeDb } from "@/lib/prisma";
import { getCurrentUser } from "@/lib/session";
import { handleApiError } from "@/lib/apiHelpers";

export async function GET() {
  const user = await getCurrentUser();
  if (!user || user.role !== "ADMIN") return NextResponse.json({ error: "غير مسموح" }, { status: 403 });
  try {
    const bookings = await safeDb(() => prisma.manualBooking.findMany({ orderBy: { createdAt: "desc" } }));
    return NextResponse.json({ bookings });
  } catch (error) {
    return handleApiError(error, "جلب الحجوزات اليدوية");
  }
}

const schema = z.object({
  customerName: z.string().trim().min(2, "اكتب اسم العميل"),
  customerPhone: z.string().trim().max(20).optional(),
  bookDescription: z.string().trim().min(2, "اكتب اسم الكتاب/الكتب"),
  status: z.enum(["PAID", "RESERVED_UNPAID"]).default("RESERVED_UNPAID"),
  notes: z.string().trim().max(500).optional(),
});

export async function POST(request: NextRequest) {
  const user = await getCurrentUser();
  if (!user || user.role !== "ADMIN") return NextResponse.json({ error: "غير مسموح" }, { status: 403 });
  let body: unknown;
  try { body = await request.json(); } catch { return NextResponse.json({ error: "بيانات غير صحيحة" }, { status: 400 }); }
  const parsed = schema.safeParse(body);
  if (!parsed.success) return NextResponse.json({ error: parsed.error.errors[0].message }, { status: 400 });
  try {
    const booking = await safeDb(() => prisma.manualBooking.create({ data: parsed.data }));
    return NextResponse.json({ booking });
  } catch (error) {
    return handleApiError(error, "إضافة حجز يدوي");
  }
}
