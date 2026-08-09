"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { buildWhatsappReadyLink } from "@/lib/whatsapp";

type Order = {
  id: string;
  orderNumber: number;
  totalPrice: string;
  confirmationStatus: "PENDING" | "CONFIRMED" | "REJECTED";
  fulfillmentStatus: "PREPARING" | "PACKING" | "OUT_FOR_DELIVERY" | "DELIVERED" | null;
  deliveryMethod: "PICKUP" | "DELIVERY";
  paymentMethod: "INSTAPAY" | "VODAFONE_CASH" | "CASH_ON_PICKUP";
  branch: { name: string } | null;
  user: { name: string; phone: string };
  items: { id: string; quantity: number; product: { name: string } }[];
  isPaid: boolean;
  availability: "AVAILABLE" | "NOT_AVAILABLE";
};

const PAYMENT_LABELS: Record<Order["paymentMethod"], string> = {
  INSTAPAY: "دفع أونلاين (إنستا باي)",
  VODAFONE_CASH: "دفع أونلاين (فودافون كاش)",
  CASH_ON_PICKUP: "دفع عند الاستلام (نظام قديم)",
};

const CONFIRMATION_OPTIONS = [
  { value: "PENDING", label: "قيد الانتظار" },
  { value: "CONFIRMED", label: "تم التأكيد" },
  { value: "REJECTED", label: "مرفوض" },
];

const FULFILLMENT_OPTIONS = [
  { value: "PREPARING", label: "يتم تجهيز الطلب" },
  { value: "PACKING", label: "يتم التغليف" },
  { value: "OUT_FOR_DELIVERY", label: "خرج مع المندوب" },
  { value: "DELIVERED", label: "تم التسليم" },
];

export default function AdminOrdersPage() {
  const [orders, setOrders] = useState<Order[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [deletingId, setDeletingId] = useState<string | null>(null);

  function loadOrders() {
    setIsLoading(true);
    fetch("/api/admin/orders")
      .then((r) => r.json())
      // بنعرض كل الطلبات من الأقدم للأحدث (من طلب رقم 1 لآخر طلب) زي ما هو مطلوب
      .then((data) => setOrders((data.orders || []).sort((a: Order, b: Order) => a.orderNumber - b.orderNumber)))
      .finally(() => setIsLoading(false));
  }

  useEffect(() => {
    loadOrders();
  }, []);

async function updateStatus(orderId: string, field: "confirmationStatus" | "fulfillmentStatus" | "isPaid", value: string | boolean) {
      const previousOrders = orders;
    setOrders((prev) =>
      prev.map((o) => (o.id === orderId ? { ...o, [field]: value } : o))
    );

    try {
      const res = await fetch(`/api/admin/orders/${orderId}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ [field]: value }),
      });
      if (!res.ok) {
        setOrders(previousOrders);
      }
    } catch {
      setOrders(previousOrders);
    }
  }

  async function deleteOrder(order: Order) {
    const confirmed = confirm(`متأكد إنك عايز تمسح طلب #${order.orderNumber}؟ الإجراء ده نهائي.`);
    if (!confirmed) return;

    setDeletingId(order.id);
    const previousOrders = orders;
    setOrders((prev) => prev.filter((o) => o.id !== order.id));

    try {
      const res = await fetch(`/api/admin/orders/${order.id}`, { method: "DELETE" });
      if (!res.ok) {
        setOrders(previousOrders);
        alert("تعذر حذف الطلب");
      }
    } catch {
      setOrders(previousOrders);
      alert("تعذر حذف الطلب");
    } finally {
      setDeletingId(null);
    }
  }

  return (
    <main className="min-h-screen bg-page">
      <header className="border-b border-ink/10 bg-white">
        <div className="mx-auto max-w-5xl px-6 py-5">
          <Link href="/admin" className="font-display text-2xl text-brand-700">كتابي - الطلبات</Link>
        </div>
      </header>

      <div className="mx-auto max-w-5xl px-6 py-10">
        <p className="mb-4 text-sm text-ink/50">إجمالي الطلبات: {orders.length}</p>

        {isLoading ? (
          <p className="text-sm text-ink/50">جاري التحميل...</p>
        ) : orders.length === 0 ? (
          <p className="text-sm text-ink/50">مفيش طلبات لسه.</p>
        ) : (
          <div className="flex flex-col gap-4">
            {orders.map((order) => {
              const whatsappReadyLink = buildWhatsappReadyLink({
                customerPhone: order.user.phone,
                orderNumber: order.orderNumber,
                deliveryMethod: order.deliveryMethod,
                branchName: order.branch?.name,
              });

              return (
                <div key={order.id} className="rounded-xl2 border border-ink/10 bg-white p-5">
                  <div className="flex flex-wrap items-center justify-between gap-3">
                    <div>
                      <span className="font-semibold text-ink">طلب #{order.orderNumber}</span>
                      <span className="mr-3 text-sm text-ink/60" dir="ltr">{order.user.name} - {order.user.phone}</span>
                    </div>
                    <div className="flex items-center gap-3">
                      <span className="font-semibold text-brand-700">{Number(order.totalPrice).toFixed(2)} جنيه</span>
                      <button
                        onClick={() => deleteOrder(order)}
                        disabled={deletingId === order.id}
                        className="text-xs text-red-600 hover:underline disabled:opacity-50"
                      >
                        {deletingId === order.id ? "جاري الحذف..." : "حذف"}
                      </button>
                    </div>
                  </div>

                  <div className="mt-2 text-xs text-ink/50">
                    {order.items.map((i) => `${i.product.name} × ${i.quantity}`).join("، ")}
                  </div>

                  <p className="mt-1 text-xs text-ink/50">
                    {order.deliveryMethod === "PICKUP" ? "استلام من الفرع" : "توصيل للمنزل"} -{" "}
                    {PAYMENT_LABELS[order.paymentMethod]}
                  </p>

                  <div className="mt-4 flex flex-wrap items-end gap-4">
                    <div>
                      <label className="mb-1 block text-xs font-semibold text-ink/60">حالة التأكيد</label>
                      <select
                        value={order.confirmationStatus}
                        onChange={(e) => updateStatus(order.id, "confirmationStatus", e.target.value)}
                        className="rounded-lg border border-ink/15 px-3 py-1.5 text-sm"
                      >
                        {CONFIRMATION_OPTIONS.map((o) => (
                          <option key={o.value} value={o.value}>{o.label}</option>
                        ))}
                      </select>
                    </div>
                    <div>
  <label className="mb-1 block text-xs font-semibold text-ink/60">توفر الكتاب</label>
  <select
    value={order.availability}
    onChange={(e) => updateStatus(order.id, "availability", e.target.value)}
    className="rounded-lg border border-ink/15 px-3 py-1.5 text-sm"
  >
    <option value="AVAILABLE">الطلب موجود</option>
    <option value="NOT_AVAILABLE">الطلب غير متوفر</option>
  </select>
</div>

                    {order.confirmationStatus === "CONFIRMED" && (
                      <div>
                        <label className="mb-1 block text-xs font-semibold text-ink/60">حالة التنفيذ</label>
                        <select
                          value={order.fulfillmentStatus || "PREPARING"}
                          onChange={(e) => updateStatus(order.id, "fulfillmentStatus", e.target.value)}
                          className="rounded-lg border border-ink/15 px-3 py-1.5 text-sm"
                        >
                          {FULFILLMENT_OPTIONS.map((o) => (
                            <option key={o.value} value={o.value}>{o.label}</option>
                          ))}
                        </select>
                      </div>
                    )}
                    
                    <div>
  <label className="mb-1 block text-xs font-semibold text-ink/60">حالة الدفع</label>
  <select
    value={order.isPaid ? "PAID" : "UNPAID"}
    onChange={(e) => updateStatus(order.id, "isPaid", e.target.value === "PAID")}
    className="rounded-lg border border-ink/15 px-3 py-1.5 text-sm"
  >
    <option value="UNPAID">لسه هيدفع</option>
    <option value="PAID">دفع</option>
  </select>
</div>
                    {order.confirmationStatus === "CONFIRMED" && (
                      <a
                        href={whatsappReadyLink}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="flex items-center gap-1.5 rounded-full bg-green-600 px-4 py-1.5 text-xs font-semibold text-white hover:bg-green-700"
                      >
                        💬 إبلاغ العميل إن الطلب جاهز
                      </a>
                    )}
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </div>
    </main>
  );
}
