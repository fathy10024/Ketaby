import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { prisma, safeDb, DatabaseUnavailableError } from "@/lib/prisma";
import { getCurrentUser } from "@/lib/session";
import { getCartWithDetails } from "@/lib/cart";

const updateSchema = z.object({
  quantity: z.number().int().min(1).max(50),
});

// التأكد إن عنصر السلة ده فعلاً بتاع المستخدم الحالي، قبل أي تعديل أو حذف
async function ensureItemBelongsToUser(itemId: string, userId: string) {
  const item = await safeDb(() =>
    prisma.cartItem.findUnique({
      where: { id: itemId },
      include: { cart: true, product: true },
    })
  );
  if (!item || item.cart.userId !== userId) return null;
  return item;
}

export async function PATCH(
  request: NextRequest,
  { params }: { params: { itemId: string } }
) {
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

  const parsed = updateSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json({ error: "كمية غير صحيحة" }, { status: 400 });
  }

  try {
    const item = await ensureItemBelongsToUser(params.itemId, user.id);
    if (!item) {
      return NextResponse.json({ error: "العنصر غير موجود" }, { status: 404 });
    }

    if (parsed.data.quantity > item.product.stock) {
      return NextResponse.json(
        { error: `متبقي بس ${item.product.stock} قطعة من المنتج ده` },
        { status: 409 }
      );
    }

    await safeDb(() =>
      prisma.cartItem.update({
        where: { id: item.id },
        data: { quantity: parsed.data.quantity },
      })
    );

    const updatedCart = await getCartWithDetails(user.id);
    return NextResponse.json(updatedCart);
  } catch (error) {
    if (error instanceof DatabaseUnavailableError) {
      return NextResponse.json({ error: error.message }, { status: 503 });
    }
    console.error("خطأ غير متوقع في تعديل كمية السلة:", error);
    return NextResponse.json({ error: "حصل خطأ غير متوقع، حاول تاني" }, { status: 500 });
  }
}

export async function DELETE(
  _request: NextRequest,
  { params }: { params: { itemId: string } }
) {
  const user = await getCurrentUser();
  if (!user) {
    return NextResponse.json({ error: "لازم تسجل دخولك الأول" }, { status: 401 });
  }

  try {
    const item = await ensureItemBelongsToUser(params.itemId, user.id);
    if (!item) {
      return NextResponse.json({ error: "العنصر غير موجود" }, { status: 404 });
    }

    await safeDb(() => prisma.cartItem.delete({ where: { id: item.id } }));

    const updatedCart = await getCartWithDetails(user.id);
    return NextResponse.json(updatedCart);
  } catch (error) {
    if (error instanceof DatabaseUnavailableError) {
      return NextResponse.json({ error: error.message }, { status: 503 });
    }
    console.error("خطأ غير متوقع في حذف عنصر من السلة:", error);
    return NextResponse.json({ error: "حصل خطأ غير متوقع، حاول تاني" }, { status: 500 });
  }
}
