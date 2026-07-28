import { NextResponse } from "next/server";
import { prisma, safeDb } from "@/lib/prisma";
import { getCurrentUser } from "@/lib/session";
import { handleApiError } from "@/lib/apiHelpers";

export async function GET() {
  const user = await getCurrentUser();
  if (!user || user.role !== "ADMIN") {
    return NextResponse.json({ error: "غير مسموح" }, { status: 403 });
  }

  try {
    const orders = await safeDb(() =>
      prisma.order.findMany({
        include: { items: { include: { product: true } }, user: true, branch: true, deliveryAddress: true },
        orderBy: { orderNumber: "asc" },
      })
    );

    return NextResponse.json({ orders });
  } catch (error) {
    return handleApiError(error, "جلب طلبات الأدمن");
  }
}
