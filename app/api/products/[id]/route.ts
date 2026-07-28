import { NextResponse } from "next/server";
import { prisma, safeDb } from "@/lib/prisma";
import { handleApiError } from "@/lib/apiHelpers";

export async function GET(
  _request: Request,
  { params }: { params: { id: string } }
) {
  try {
    const product = await safeDb(() =>
      prisma.product.findUnique({
        where: { id: params.id },
        include: {
          book: { include: { subject: { include: { grade: true } }, publisher: true } },
          supply: { include: { category: true } },
        },
      })
    );

    if (!product || !product.isActive) {
      return NextResponse.json({ error: "المنتج غير موجود" }, { status: 404 });
    }

    return NextResponse.json({ item: product });
  } catch (error) {
    return handleApiError(error, "جلب تفاصيل منتج");
  }
}
