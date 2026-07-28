import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { prisma, safeDb } from "@/lib/prisma";
import { getCurrentUser } from "@/lib/session";
import { handleApiError } from "@/lib/apiHelpers";

const updateSchema = z.object({
  role: z.enum(["CUSTOMER", "ADMIN"]),
});

export async function PATCH(
  request: NextRequest,
  { params }: { params: { id: string } }
) {
  const currentUser = await getCurrentUser();
  if (!currentUser || currentUser.role !== "ADMIN") {
    return NextResponse.json({ error: "غير مسموح" }, { status: 403 });
  }

  // منع الأدمن من تنزيل صلاحيته عن نفسه بالغلط ويقفل نفسه بره
  if (params.id === currentUser.id) {
    return NextResponse.json(
      { error: "متقدرش تغيّر صلاحيتك إنت نفسك" },
      { status: 400 }
    );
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
    const user = await safeDb(() =>
      prisma.user.update({
        where: { id: params.id },
        data: { role: parsed.data.role },
        select: { id: true, name: true, role: true },
      })
    );

    return NextResponse.json({ user });
  } catch (error) {
    return handleApiError(error, "تعديل صلاحية مستخدم");
  }
}
