import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { prisma, safeDb } from "@/lib/prisma";
import { getCurrentUser } from "@/lib/session";
import { handleApiError } from "@/lib/apiHelpers";

const createSubjectSchema = z.object({
  name: z.string().trim().min(2, "اسم المادة لازم يكون حرفين على الأقل").max(100),
  gradeId: z.string().min(1, "لازم تحدد الصف"),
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

  const parsed = createSubjectSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json({ error: parsed.error.errors[0].message }, { status: 400 });
  }

  try {
    const existing = await safeDb(() =>
      prisma.subject.findUnique({
        where: { name_gradeId: { name: parsed.data.name, gradeId: parsed.data.gradeId } },
      })
    );
    if (existing) {
      return NextResponse.json({ error: "المادة دي موجودة بالفعل لنفس الصف" }, { status: 409 });
    }

    const subject = await safeDb(() =>
      prisma.subject.create({ data: parsed.data })
    );

    return NextResponse.json({ subject });
  } catch (error) {
    return handleApiError(error, "إضافة مادة دراسية");
  }
}
