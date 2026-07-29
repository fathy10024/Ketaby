import { NextResponse } from "next/server";
import { prisma, safeDb } from "@/lib/prisma";
import { handleApiError } from "@/lib/apiHelpers";

// مهم جدًا: بدون السطر ده، Next.js بيعتبر الـ route ده "ثابت" لأنه مش بيقرأ
// أي كوكيز أو بيانات ديناميكية، فبيحفظ أول استجابة ويرجّعها دايمًا حتى
// لو البيانات اتغيرت فعليًا في قاعدة البيانات (زي إضافة مادة جديدة).
// السطر ده بيجبره يجيب بيانات جديدة من قاعدة البيانات في كل مرة.
export const dynamic = "force-dynamic";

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
