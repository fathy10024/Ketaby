import { NextResponse } from "next/server";
import { prisma, safeDb } from "@/lib/prisma";
import { handleApiError } from "@/lib/apiHelpers";

// بيرجع كل بيانات الفلاتر مرة واحدة عشان نبني بيها واجهة التصفح
export async function GET() {
  try {
    const [grades, publishers] = await safeDb(() =>
      Promise.all([
        prisma.grade.findMany({
          orderBy: [{ stage: "asc" }, { sortOrder: "asc" }],
          include: {
            subjects: {
              orderBy: { name: "asc" },
            },
          },
        }),
        prisma.publisher.findMany({ orderBy: { name: "asc" } }),
      ])
    );

    // تجميع الصفوف تحت كل مرحلة عشان تسهل بناء قائمة منسدلة على مرحلتين
    const stagesMap: Record<string, typeof grades> = {};
    for (const grade of grades) {
      if (!stagesMap[grade.stage]) stagesMap[grade.stage] = [];
      stagesMap[grade.stage].push(grade);
    }

    return NextResponse.json({
      stages: stagesMap,
      publishers,
    });
  } catch (error) {
    return handleApiError(error, "جلب فلاتر الكتالوج");
  }
}
