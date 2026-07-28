import Link from "next/link";
import { redirect } from "next/navigation";
import { prisma, safeDb } from "@/lib/prisma";
import { getCurrentUser } from "@/lib/session";

const CONFIRMATION_LABELS: Record<string, string> = {
  PENDING: "قيد الانتظار",
  CONFIRMED: "تم التأكيد",
  REJECTED: "مرفوض",
};

const FULFILLMENT_LABELS: Record<string, string> = {
  PREPARING: "يتم تجهيز الطلب",
  PACKING: "يتم التغليف",
  OUT_FOR_DELIVERY: "خرج مع المندوب",
  DELIVERED: "تم التسليم",
};

export default async function OrdersPage() {
  const user = await getCurrentUser();
  if (!user) redirect("/login");

  const orders = await safeDb(() =>
    prisma.order.findMany({
      where: { userId: user.id },
      include: { items: true },
      orderBy: { createdAt: "desc" },
    })
  );

  return (
    <main className="min-h-screen bg-page">
      <header className="border-b border-ink/10 bg-white">
        <div className="mx-auto flex max-w-3xl items-center justify-between px-6 py-5">
          <Link href="/" className="font-display text-2xl text-brand-700">كتابي</Link>
          <Link href="/dashboard" className="text-sm font-medium text-ink/80 hover:text-brand-700">طلباتي</Link>
        </div>
      </header>

      <div className="mx-auto max-w-3xl px-5 py-8 sm:px-6 sm:py-10">
        <h1 className="font-display text-2xl text-ink">طلباتي</h1>

        {orders.length === 0 ? (
          <p className="mt-6 text-sm text-ink/60">لسه معملتش أي طلب.</p>
        ) : (
          <div className="mt-6 flex flex-col gap-4">
            {orders.map((order) => (
              <Link
                key={order.id}
                href={`/orders/${order.id}`}
                className="block rounded-xl2 border border-ink/10 bg-white p-5 hover:border-brand-500"
              >
                <div className="flex items-center justify-between">
                  <span className="font-semibold text-ink">طلب #{order.orderNumber}</span>
                  <span className="rounded-full bg-brand-50 px-3 py-1 text-xs font-semibold text-brand-700">
                    {CONFIRMATION_LABELS[order.confirmationStatus]}
                  </span>
                </div>
                <p className="mt-1 text-sm text-ink/60">
                  {order.items.length} منتج - {Number(order.totalPrice).toFixed(2)} جنيه
                </p>
                {order.fulfillmentStatus && (
                  <p className="mt-1 text-xs text-ink/50">{FULFILLMENT_LABELS[order.fulfillmentStatus]}</p>
                )}
              </Link>
            ))}
          </div>
        )}
      </div>
    </main>
  );
}
