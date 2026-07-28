import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { prisma, safeDb } from "@/lib/prisma";
import { getCurrentUser } from "@/lib/session";
import { handleApiError } from "@/lib/apiHelpers";

const createPublisherSchema = z.object({
  name: z.string().trim().min(2, "اسم دار النشر لازم يكون حرفين على الأقل").max(100),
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

  const parsed = createPublisherSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json({ error: parsed.error.errors[0].message }, { status: 400 });
  }

  try {
    const existing = await safeDb(() =>
      prisma.publisher.findUnique({ where: { name: parsed.data.name } })
    );
    if (existing) {
      return NextResponse.json({ error: "دار النشر دي موجودة بالفعل" }, { status: 409 });
    }

    const publisher = await safeDb(() =>
      prisma.publisher.create({ data: parsed.data })
    );

    return NextResponse.json({ publisher });
  } catch (error) {
    return handleApiError(error, "إضافة دار نشر");
  }
}
