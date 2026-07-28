import { prisma, safeDb } from "@/lib/prisma";
import { getEffectivePrice } from "@/lib/pricing";

// كل مستخدم له سلة واحدة بس - لو مش موجودة بننشئها أول ما يحتاجها
export async function getOrCreateCart(userId: string) {
  const existing = await safeDb(() => prisma.cart.findUnique({ where: { userId } }));
  if (existing) return existing;

  return safeDb(() => prisma.cart.create({ data: { userId } }));
}

// بترجع محتويات السلة كاملة مع تفاصيل كل منتج والإجمالي
export async function getCartWithDetails(userId: string) {
  const cart = await safeDb(() =>
    prisma.cart.findUnique({
      where: { userId },
      include: {
        items: {
          include: {
            product: {
              include: {
                book: { include: { subject: { include: { grade: true } }, publisher: true } },
                supply: { include: { category: true } },
              },
            },
          },
          orderBy: { id: "asc" },
        },
      },
    })
  );

  if (!cart) {
    return { id: null, items: [], total: 0 };
  }

  const total = cart.items.reduce(
    (sum, item) => sum + getEffectivePrice(item.product) * item.quantity,
    0
  );

  return { id: cart.id, items: cart.items, total };
}
