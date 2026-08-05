import { NextResponse } from "next/server";
import { prisma, safeDb } from "@/lib/prisma";
import { getCurrentUser } from "@/lib/session";
import { handleApiError } from "@/lib/apiHelpers";

// تقرير الكتب المتاحة ومقدار المباع من كل واحد (لمعرفة الكتب اللي لسه ما اتباعتش)
export async function GET() {
  const user = await getCurrentUser();
  if (!user || user.role !== "ADMIN") return NextResponse.json({ error: "غير مسموح" }, { status: 403 });

  try {
    const [products, soldGroups] = await safeDb(() =>
      Promise.all([
        prisma.product.findMany({
          where: { type: "BOOK" },
          select: { id: true, name: true, stock: true, price: true, isActive: true },
          orderBy: { stock: "desc" },
        }),
        prisma.orderItem.groupBy({
          by: ["productId"],
          _sum: { quantity: true },
        }),
      ])
    );

    const soldMap = new Map(soldGroups.map((g) => [g.productId, g._sum.quantity || 0]));

    const items = products.map((p) => ({
      ...p,
      sold: soldMap.get(p.id) || 0,
    }));

    return NextResponse.json({ items });
  } catch (error) {
    return handleApiError(error, "جلب تقرير المخزون");
  }
}
