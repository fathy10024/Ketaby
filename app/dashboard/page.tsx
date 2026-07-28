import Link from "next/link";
import { redirect } from "next/navigation";
import { prisma, safeDb } from "@/lib/prisma";
import { getCurrentUser } from "@/lib/session";

const CONFIRMATION_LABELS: Record<string, string> = {
  PENDING: "قيد الانتظار",
  CONFIRMED: "تم التأكيد",
  REJECTED: "مرفوض",
};

const CONFIRMATION_COLORS: Record<string, string> = {
  PENDING: "bg-amber-50 text-amber-700",
  CONFIRMED: "bg-brand-50 text-brand-700",
  REJECTED: "bg-red-50 text-red-700",
};

const FULFILLMENT_LABELS: Record<string, string> = {
  PREPARING: "يتم تجهيز الطلب",
  PACKING: "يتم التغليف",
  OUT_FOR_DELIVERY: "خرج مع المندوب",
  DELIVERED: "تم التسليم",
};

export default async function DashboardPage() {
  const user = await getCurrentUser();
  if (!user) redirect("/login");

  const orders = await safeDb(() =>
    prisma.order.findMany({
      where: { userId: user.id },
      include: { items: true },
      orderBy: { createdAt: "desc" },
    })
  );

  const pendingCount = orders.filter((o) => o.confirmationStatus === "PENDING").length;
  const activeCount = orders.filter(
    (o) => o.confirmationStatus === "CONFIRMED" && o.fulfillmentStatus !== "DELIVERED"
  ).length;
  const deliveredCount = orders.filter((o) => o.fulfillmentStatus === "DELIVERED").length;

  const recentOrders = orders.slice(0, 5);

  return (
    <main className="min-h-screen bg-page">
      <header className="border-b border-ink/10 bg-white">
        <div className="mx-auto flex max-w-4xl items-center justify-between px-6 py-5">
          <Link href="/" className="font-display text-2xl text-brand-700">كتابي</Link>
          <Link href="/account" className="text-sm font-medium text-ink/80 hover:text-brand-700">
            تعديل بياناتي
          </Link>
        </div>
      </header>

      <div className="mx-auto max-w-4xl px-6 py-10">
        <h1 className="font-display text-2xl text-ink">أهلاً، {user.name} 👋</h1>
        <p className="mt-1 text-sm text-ink/60">دي صفحة طلباتي، تقدر تتابع منها حالة كل طلب.</p>

        {/* إحصائيات سريعة */}
        <div className="mt-6 grid grid-cols-3 gap-4">
          <div className="rounded-xl2 border border-ink/10 bg-white p-5 text-center">
            <p className="font-display text-3xl text-amber-600">{pendingCount}</p>
            <p className="mt-1 text-xs text-ink/60">قيد الانتظار</p>
          </div>
          <div className="rounded-xl2 border border-ink/10 bg-white p-5 text-center">
            <p className="font-display text-3xl text-brand-600">{activeCount}</p>
            <p className="mt-1 text-xs text-ink/60">قيد التنفيذ</p>
          </div>
          <div className="rounded-xl2 border border-ink/10 bg-white p-5 text-center">
            <p className="font-display text-3xl text-ink">{deliveredCount}</p>
            <p className="mt-1 text-xs text-ink/60">تم التسليم</p>
          </div>
        </div>

        {/* آخر الطلبات */}
        <div className="mt-8 flex items-center justify-between">
          <h2 className="font-display text-lg text-ink">آخر طلباتك</h2>
          {orders.length > 5 && (
            <Link href="/orders" className="text-sm font-semibold text-brand-700 hover:underline">
              عرض كل الطلبات
            </Link>
          )}
        </div>

        {orders.length === 0 ? (
          <div className="mt-4 rounded-xl2 border border-dashed border-ink/20 p-8 text-center">
            <p className="text-sm text-ink/60">لسه معملتش أي طلب.</p>
            <Link
              href="/catalog"
              className="mt-4 inline-block rounded-full bg-clay px-6 py-2.5 text-sm font-semibold text-white hover:opacity-90"
            >
              ابدأ التسوق
            </Link>
          </div>
        ) : (
          <div className="mt-4 flex flex-col gap-3">
            {recentOrders.map((order) => (
              <Link
                key={order.id}
                href={`/orders/${order.id}`}
                className="flex items-center justify-between rounded-xl2 border border-ink/10 bg-white p-4 hover:border-brand-500"
              >
                <div>
                  <span className="font-semibold text-ink">طلب #{order.orderNumber}</span>
                  <span className="mr-2 text-sm text-ink/50">
                    {order.items.length} منتج - {Number(order.totalPrice).toFixed(2)} جنيه
                  </span>
                  {order.fulfillmentStatus && (
                    <span className="mr-2 text-xs text-ink/40">
                      {FULFILLMENT_LABELS[order.fulfillmentStatus]}
                    </span>
                  )}
                </div>
                <span
                  className={`rounded-full px-3 py-1 text-xs font-semibold ${
                    CONFIRMATION_COLORS[order.confirmationStatus]
                  }`}
                >
                  {CONFIRMATION_LABELS[order.confirmationStatus]}
                </span>
              </Link>
            ))}
          </div>
        )}
      </div>
    </main>
  );
}
