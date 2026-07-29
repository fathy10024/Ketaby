import { NextResponse } from "next/server";
import { prisma, safeDb } from "@/lib/prisma";
import { handleApiError } from "@/lib/apiHelpers";

// نفس سبب الإصلاح في /api/catalog/filters: منع Next.js من تخزين نسخة ثابتة
export const dynamic = "force-dynamic";

export async function GET() {
  try {
    const branches = await safeDb(() =>
      prisma.branch.findMany({
        where: { isActive: true },
        orderBy: { name: "asc" },
      })
    );
    return NextResponse.json({ branches });
  } catch (error) {
    return handleApiError(error, "جلب الفروع");
  }
}
