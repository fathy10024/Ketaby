import Link from "next/link";
import { notFound, redirect } from "next/navigation";
import { prisma, safeDb } from "@/lib/prisma";
import { getCurrentUser } from "@/lib/session";
import { buildWhatsappOrderLink } from "@/lib/whatsapp";

const STATUS_LABELS: Record<string, string> = {
  PENDING: "قيد الانتظار",
  CONFIRMED: "تم التأكيد",
  REJECTED: "مرفوض",
};

export default async function OrderConfirmationPage({ params }: { params: { id: string } }) {
  const user = await getCurrentUser();
  if (!user) redirect("/login");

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

  if (!order || order.userId !== user.id) notFound();

  const paymentDetails = {
    INSTAPAY: { label: "إنستا باي باسم فتحي مصطفي", number: process.env.NEXT_PUBLIC_INSTAPAY_NUMBER },
    VODAFONE_CASH: { label: "فودافون كاش باسم حبيب سعيد", number: process.env.NEXT_PUBLIC_VODAFONE_CASH_NUMBER },
    CASH_ON_PICKUP: { label: "الدفع عند الاستلام", number: undefined },
  } as const;

  const whatsappLink = buildWhatsappOrderLink({
    orderNumber: order.orderNumber,
    customerName: user.name,
    total: Number(order.totalPrice),
  });

  return (
    <main className="min-h-screen bg-page">
      <header className="border-b border-ink/10 bg-white">
        <div className="mx-auto max-w-2xl px-6 py-5">
          <Link href="/" className="font-display text-2xl text-brand-700">كتابي</Link>
        </div>
      </header>

      <div className="mx-auto max-w-2xl px-5 py-8 sm:px-6 sm:py-10">
        <div className="rounded-xl2 border border-ink/10 bg-white p-6 text-center">
          <p className="text-4xl">✅</p>
          <h1 className="mt-3 font-display text-2xl text-ink">تم استلام طلبك</h1>
          <p className="mt-1 text-sm text-ink/60">رقم الطلب #{order.orderNumber}</p>
          <p className="mt-2 inline-block rounded-full bg-brand-50 px-4 py-1 text-sm font-semibold text-brand-700">
            {STATUS_LABELS[order.confirmationStatus]}
          </p>
        </div>

        {/* تعليمات الدفع أونلاين (إنستا باي أو فودافون كاش) */}
        {order.confirmationStatus === "PENDING" && order.paymentMethod !== "CASH_ON_PICKUP" && (
            <div className="mt-6 rounded-xl2 border border-clay/30 bg-white p-6">
              <h2 className="font-display text-lg text-ink">خطوة أخيرة: تأكيد الدفع</h2>
              <p className="mt-2 text-sm text-ink/70">
                حوّل مبلغ <strong>{Number(order.totalPrice).toFixed(2)} جنيه</strong> على رقم{" "}
                {paymentDetails[order.paymentMethod].label} التالي:
              </p>
              <p dir="ltr" className="mt-3 rounded-lg bg-brand-50 px-4 py-3 text-center font-display text-xl text-brand-700">
                {paymentDetails[order.paymentMethod].number}
              </p>
              <p className="mt-3 text-sm text-ink/70">
                بعد التحويل، دوس على الزرار ده وابعتلنا صورة التحويل على واتساب عشان نأكد طلبك فورًا:
              </p>
              <a
                href={whatsappLink}
                target="_blank"
                rel="noopener noreferrer"
                className="mt-3 block rounded-full bg-brand-600 py-3 text-center text-sm font-semibold text-white hover:bg-brand-700"
              >
                تم التحويل، تواصل معنا على واتساب
              </a>
            </div>
          )}

        {/* تفاصيل الطلب */}
        <div className="mt-6 rounded-xl2 border border-ink/10 bg-white p-6">
          <h2 className="font-display text-lg text-ink">تفاصيل الطلب</h2>
          <div className="mt-3 flex flex-col gap-1.5">
            {order.items.map((item) => (
              <div key={item.id} className="flex justify-between text-sm text-ink/70">
                <span>{item.product.name} × {item.quantity}</span>
                <span>{(Number(item.unitPrice) * item.quantity).toFixed(2)} ج</span>
              </div>
            ))}
            {Number(order.deliveryFee) > 0 && (
              <div className="flex justify-between text-sm text-ink/70">
                <span>رسم التوصيل</span>
                <span>{Number(order.deliveryFee).toFixed(2)} ج</span>
              </div>
            )}
          </div>
          <div className="mt-3 flex justify-between border-t border-ink/10 pt-3 text-sm font-semibold text-ink">
            <span>الإجمالي</span>
            <span>{Number(order.totalPrice).toFixed(2)} جنيه</span>
          </div>

          <p className="mt-4 text-sm text-ink/60">
            {order.deliveryMethod === "PICKUP"
              ? `الاستلام من: ${order.branch?.name} - ${order.branch?.street}`
              : `التوصيل إلى: ${order.deliveryAddress?.city}، ${order.deliveryAddress?.area}، ${order.deliveryAddress?.street}`}
          </p>
        </div>

        <Link
          href="/dashboard"
          className="mt-6 block text-center text-sm font-semibold text-brand-700 hover:underline"
        >
          الرجوع لطلباتي
        </Link>
      </div>
    </main>
  );
}
