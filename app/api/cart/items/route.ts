import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { prisma, safeDb, DatabaseUnavailableError } from "@/lib/prisma";
import { getCurrentUser } from "@/lib/session";
import { getOrCreateCart, getCartWithDetails } from "@/lib/cart";

const addItemSchema = z.object({
  productId: z.string().min(1),
  quantity: z.number().int().min(1).max(50).default(1),
});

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

  const parsed = addItemSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json({ error: "بيانات غير صحيحة" }, { status: 400 });
  }

  const { productId, quantity } = parsed.data;

  try {
    const product = await safeDb(() => prisma.product.findUnique({ where: { id: productId } }));
    if (!product || !product.isActive) {
      return NextResponse.json({ error: "المنتج غير متاح" }, { status: 404 });
    }

    const cart = await getOrCreateCart(user.id);

    // لو المنتج موجود بالفعل في السلة، بنزود الكمية بدل ما نكرر السطر
    const existingItem = await safeDb(() =>
      prisma.cartItem.findUnique({
        where: { cartId_productId: { cartId: cart.id, productId } },
      })
    );

    const newQuantity = (existingItem?.quantity || 0) + quantity;

    // منع إضافة كمية أكتر من المخزون المتاح فعليًا
    if (newQuantity > product.stock) {
      return NextResponse.json(
        {
          error:
            product.stock > 0
              ? `متبقي بس ${product.stock} قطعة من المنتج ده`
              : "المنتج ده غير متوفر حاليًا",
        },
        { status: 409 }
      );
    }

    if (existingItem) {
      await safeDb(() =>
        prisma.cartItem.update({
          where: { id: existingItem.id },
          data: { quantity: newQuantity },
        })
      );
    } else {
      await safeDb(() =>
        prisma.cartItem.create({
          data: { cartId: cart.id, productId, quantity },
        })
      );
    }

    const updatedCart = await getCartWithDetails(user.id);
    return NextResponse.json(updatedCart);
  } catch (error) {
    if (error instanceof DatabaseUnavailableError) {
      return NextResponse.json({ error: error.message }, { status: 503 });
    }
    console.error("خطأ غير متوقع في إضافة عنصر للسلة:", error);
    return NextResponse.json({ error: "حصل خطأ غير متوقع، حاول تاني" }, { status: 500 });
  }
}
