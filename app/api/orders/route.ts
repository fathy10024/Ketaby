import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { prisma, safeDb, DatabaseUnavailableError } from "@/lib/prisma";
import { getCurrentUser } from "@/lib/session";
import { getEffectivePrice } from "@/lib/pricing";

const DELIVERY_FEE = 15;

const createOrderSchema = z
  .object({
    deliveryMethod: z.enum(["PICKUP", "DELIVERY"]),
    branchId: z.string().optional(),
    deliveryAddressId: z.string().optional(),
   paymentMethod: z.enum(["INSTAPAY", "VODAFONE_CASH", "CASH_ON_PICKUP"]),
    notes: z.string().trim().max(500).optional(),
  })
  .refine((data) => data.deliveryMethod !== "PICKUP" || !!data.branchId, {
    message: "لازم تختار الفرع",
    path: ["branchId"],
  })
  .refine((data) => data.deliveryMethod !== "DELIVERY" || !!data.deliveryAddressId, {
    message: "لازم تختار عنوان التوصيل",
    path: ["deliveryAddressId"],
  });

// خطأ مخصص لما يحصل تضارب على المخزون بين طلبين في نفس اللحظة
class InsufficientStockError extends Error {
  constructor(productName: string) {
    super(`المنتج "${productName}" لم تعد الكمية المطلوبة منه متاحة، حدّث السلة وحاول تاني`);
  }
}

export async function GET() {
  const user = await getCurrentUser();
  if (!user) {
    return NextResponse.json({ error: "لازم تسجل دخولك الأول" }, { status: 401 });
  }

  try {
    const orders = await safeDb(() =>
      prisma.order.findMany({
        where: { userId: user.id },
        include: { items: { include: { product: true } } },
        orderBy: { createdAt: "desc" },
      })
    );

    return NextResponse.json({ orders });
  } catch (error) {
    if (error instanceof DatabaseUnavailableError) {
      return NextResponse.json({ error: error.message }, { status: 503 });
    }
    console.error("خطأ في جلب الطلبات:", error);
    return NextResponse.json({ error: "حصل خطأ غير متوقع، حاول تاني" }, { status: 500 });
  }
}

export async function POST(request: NextRequest) {
  const user = await getCurrentUser();
  if (!user) {
    return NextResponse.json({ error: "لازم تسجل دخولك الأول" }, { status: 401 });
  }

  let body: unknown;
  try {
    body = await request.json();
  } catch {
    return NextResponse.json({ error: "بيانات الطلب غير صحيحة" }, { status: 400 });
  }

  const parsed = createOrderSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json({ error: parsed.error.errors[0].message }, { status: 400 });
  }

  const { deliveryMethod, branchId, deliveryAddressId, paymentMethod, notes } = parsed.data;

  try {
    const cart = await safeDb(() =>
      prisma.cart.findUnique({
        where: { userId: user.id },
        include: { items: { include: { product: true } } },
      })
    );

    if (!cart || cart.items.length === 0) {
      return NextResponse.json({ error: "السلة فاضية" }, { status: 400 });
    }

    // فحص أولي سريع (تجربة مستخدم أفضل)، والفحص الحاسم الفعلي بيحصل جوه الـ transaction
    for (const item of cart.items) {
      if (!item.product.isActive || item.product.stock < item.quantity) {
        return NextResponse.json(
          { error: `المنتج "${item.product.name}" غير متاح بالكمية المطلوبة` },
          { status: 400 }
        );
      }
    }

    const itemsTotal = cart.items.reduce(
      (sum, item) => sum + getEffectivePrice(item.product) * item.quantity,
      0
    );
    const deliveryFee = deliveryMethod === "DELIVERY" ? DELIVERY_FEE : 0;
    const totalPrice = itemsTotal + deliveryFee;

    const order = await safeDb(
      () =>
        prisma.$transaction(async (tx) => {
          // تقليل المخزون بشكل ذرّي (Atomic): الشرط stock >= quantity بيتحقق
          // في نفس لحظة التحديث، فلو طلبين حصلوا في نفس الوقت على آخر قطعة،
          // واحد بس هينجح والتاني هيفشل بدل ما المخزون يبقى بالسالب
          for (const item of cart.items) {
            const updateResult = await tx.product.updateMany({
              where: { id: item.productId, stock: { gte: item.quantity } },
              data: { stock: { decrement: item.quantity } },
            });

            if (updateResult.count === 0) {
              throw new InsufficientStockError(item.product.name);
            }
          }

          const createdOrder = await tx.order.create({
            data: {
              userId: user.id,
              deliveryMethod,
              branchId: deliveryMethod === "PICKUP" ? branchId : null,
              deliveryAddressId: deliveryMethod === "DELIVERY" ? deliveryAddressId : null,
              paymentMethod,
              totalPrice,
              deliveryFee,
              notes,
              items: {
                create: cart.items.map((item) => ({
                  productId: item.productId,
                  quantity: item.quantity,
                  unitPrice: getEffectivePrice(item.product),
                })),
              },
            },
            include: { items: { include: { product: true } } },
          });

          // تفريغ السلة بعد إنشاء الطلب بنجاح
          await tx.cartItem.deleteMany({ where: { cartId: cart.id } });

          return createdOrder;
        }),
      15000 // مهلة أطول شوية لأن ده عملية فيها كذا خطوة مع بعض
    );

    return NextResponse.json({ order });
  } catch (error) {
    if (error instanceof DatabaseUnavailableError) {
      return NextResponse.json({ error: error.message }, { status: 503 });
    }
    if (error instanceof InsufficientStockError) {
      return NextResponse.json({ error: error.message }, { status: 409 });
    }
    console.error("خطأ غير متوقع في إنشاء الطلب:", error);
    return NextResponse.json({ error: "حصل خطأ غير متوقع، حاول تاني" }, { status: 500 });
  }
}
