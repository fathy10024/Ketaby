import { NextResponse } from "next/server";
import { prisma, safeDb } from "@/lib/prisma";
import { getCurrentUser } from "@/lib/session";
import { handleApiError } from "@/lib/apiHelpers";

export async function GET(
  _request: Request,
  { params }: { params: { id: string } }
) {
  const user = await getCurrentUser();
  if (!user) {
    return NextResponse.json({ error: "لازم تسجل دخولك الأول" }, { status: 401 });
  }

  try {
    const order = await safeDb(() =>
      prisma.order.findUnique({
        where: { id: params.id },
        include: {
          items: { include: { product: true } },
          branch: true,
          deliveryAddress: true,
        },
      })
    );

    // الأدمن يقدر يشوف أي طلب، العميل العادي يشوف طلباته بس
    if (!order || (order.userId !== user.id && user.role !== "ADMIN")) {
      return NextResponse.json({ error: "الطلب غير موجود" }, { status: 404 });
    }

    return NextResponse.json({ order });
  } catch (error) {
    return handleApiError(error, "جلب تفاصيل الطلب");
  }
}
