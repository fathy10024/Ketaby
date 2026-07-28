import { NextRequest, NextResponse } from "next/server";
import { Prisma, ProductType, EduStage } from "@prisma/client";
import { prisma, safeDb } from "@/lib/prisma";
import { handleApiError } from "@/lib/apiHelpers";

const PAGE_SIZE = 24;
const VALID_TYPES: ProductType[] = ["BOOK", "SUPPLY"];
const VALID_STAGES: EduStage[] = ["PRIMARY", "PREPARATORY", "SECONDARY"];

export async function GET(request: NextRequest) {
  const params = request.nextUrl.searchParams;

  // بنتأكد إن القيم القادمة من الرابط فعلاً من ضمن القيم المسموح بيها،
  // بدل ما نمررها زي ما هي لـ Prisma وتتسبب في خطأ لو حد بعت قيمة غريبة
  const rawType = params.get("type");
  const type = VALID_TYPES.includes(rawType as ProductType) ? (rawType as ProductType) : null;

  const rawStage = params.get("stage");
  const stage = VALID_STAGES.includes(rawStage as EduStage) ? (rawStage as EduStage) : null;

  const gradeId = params.get("gradeId");
  const subjectId = params.get("subjectId");
  const publisherId = params.get("publisherId");
  const supplyCategoryId = params.get("supplyCategoryId");
  const search = params.get("search")?.trim().slice(0, 100); // حد أقصى لطول البحث
  const page = Math.max(1, Math.min(1000, Number(params.get("page")) || 1));

  // بناء شرط الفلترة ديناميكيًا حسب اللي اتبعت في الرابط
  const where: Prisma.ProductWhereInput = {
    isActive: true,
  };

  if (type) where.type = type;

  if (search) {
    where.name = { contains: search, mode: "insensitive" };
  }

  // فلاتر خاصة بالكتب
  if (type === "BOOK" || gradeId || subjectId || publisherId || stage) {
    where.book = {
      ...(publisherId ? { publisherId } : {}),
      ...(subjectId ? { subjectId } : {}),
      ...(gradeId || stage
        ? {
            subject: {
              grade: {
                ...(gradeId ? { id: gradeId } : {}),
                ...(stage ? { stage } : {}),
              },
            },
          }
        : {}),
    };
  }

  // فلاتر خاصة بالأدوات المدرسية
  if (type === "SUPPLY" && supplyCategoryId) {
    where.supply = { categoryId: supplyCategoryId };
  }

  try {
    const [items, total] = await safeDb(() =>
      Promise.all([
        prisma.product.findMany({
          where,
          include: {
            book: { include: { subject: { include: { grade: true } }, publisher: true } },
            supply: { include: { category: true } },
          },
          orderBy: { createdAt: "desc" },
          skip: (page - 1) * PAGE_SIZE,
          take: PAGE_SIZE,
        }),
        prisma.product.count({ where }),
      ])
    );

    return NextResponse.json({
      items,
      total,
      page,
      pageCount: Math.ceil(total / PAGE_SIZE),
    });
  } catch (error) {
    return handleApiError(error, "جلب المنتجات");
  }
}
