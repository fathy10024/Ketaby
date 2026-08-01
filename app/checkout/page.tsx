"use client";

import { useEffect, useState, FormEvent } from "react";
import { useRouter } from "next/navigation";
import Link from "next/link";
import { fetchWithTimeout } from "@/lib/fetchWithTimeout";
import { getEffectivePrice } from "@/lib/pricing";
type CartItem = {
  id: string;
  quantity: number;
  product: { id: string; name: string; price: string; discountPrice: string | null };
};
type Branch = { id: string; name: string; street: string; landmark: string | null };
type Address = { id: string; city: string; area: string; street: string; building: string | null };

export default function CheckoutPage() {
  const router = useRouter();

  const [items, setItems] = useState<CartItem[]>([]);
  const [total, setTotal] = useState(0);
  const [branches, setBranches] = useState<Branch[]>([]);
  const [addresses, setAddresses] = useState<Address[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [loadError, setLoadError] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [addressError, setAddressError] = useState<string | null>(null);

  const [deliveryMethod, setDeliveryMethod] = useState<"PICKUP" | "DELIVERY">("PICKUP");
  const [branchId, setBranchId] = useState("");
  const [deliveryAddressId, setDeliveryAddressId] = useState("");
  const [paymentMethod, setPaymentMethod] = useState<"INSTAPAY" | "VODAFONE_CASH" | "CASH_ON_PICKUP">("INSTAPAY") ;
  const [notes, setNotes] = useState("");

  // فورم إضافة عنوان جديد
  const [showNewAddress, setShowNewAddress] = useState(false);
  const [newAddress, setNewAddress] = useState({ city: "", area: "", street: "", building: "" });

  function loadCheckoutData() {
    setIsLoading(true);
    setLoadError(null);
    Promise.all([
      fetchWithTimeout("/api/cart").then((r) => (r.ok ? r.json() : { items: [], total: 0 })),
      fetchWithTimeout("/api/branches").then((r) => r.json()),
      fetchWithTimeout("/api/addresses").then((r) => (r.ok ? r.json() : { addresses: [] })),
    ])
      .then(([cart, branchesData, addressesData]) => {
        setItems(cart.items || []);
        setTotal(cart.total || 0);
        setBranches(branchesData.branches || []);
        setAddresses(addressesData.addresses || []);
        if (branchesData.branches?.[0]) setBranchId(branchesData.branches[0].id);
      })
      .catch((err) => {
        setLoadError(err instanceof Error ? err.message : "تعذر تحميل بيانات الطلب");
      })
      .finally(() => setIsLoading(false));
  }

  useEffect(() => {
    loadCheckoutData();
  }, []);

  async function handleAddAddress(e: FormEvent) {
    e.preventDefault();
    setAddressError(null);
    try {
      const res = await fetchWithTimeout("/api/addresses", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(newAddress),
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok) {
        setAddressError(data.error || "تعذر حفظ العنوان");
        return;
      }
      setAddresses((prev) => [data.address, ...prev]);
      setDeliveryAddressId(data.address.id);
      setShowNewAddress(false);
      setNewAddress({ city: "", area: "", street: "", building: "" });
    } catch (err) {
      setAddressError(err instanceof Error ? err.message : "تعذر حفظ العنوان");
    }
  }

  async function handleSubmit() {
    setError(null);
    setIsSubmitting(true);
    try {
      const res = await fetchWithTimeout(
        "/api/orders",
        {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            deliveryMethod,
            branchId: deliveryMethod === "PICKUP" ? branchId : undefined,
            deliveryAddressId: deliveryMethod === "DELIVERY" ? deliveryAddressId : undefined,
            paymentMethod,
            notes,
          }),
        },
        20000 // مهلة أطول لأن إنشاء الطلب فيه أكتر من خطوة في السيرفر
      );
      const data = await res.json().catch(() => ({}));
      if (!res.ok) {
        setError(data.error || "حصل خطأ، حاول تاني");
        return;
      }
      router.push(`/orders/${data.order.id}`);
    } catch (err) {
      setError(err instanceof Error ? err.message : "مش قادرين نوصل للسيرفر دلوقتي");
    } finally {
      setIsSubmitting(false);
    }
  }

  if (isLoading) {
    return <main className="min-h-screen bg-page p-10 text-center text-ink/50">جاري التحميل...</main>;
  }

  if (loadError) {
    return (
      <main className="flex min-h-screen items-center justify-center bg-page px-6">
        <div className="text-center">
          <p className="text-sm text-red-700">{loadError}</p>
          <button
            onClick={loadCheckoutData}
            className="mt-4 rounded-full bg-brand-600 px-6 py-2.5 text-sm font-semibold text-white hover:bg-brand-700"
          >
            حاول تاني
          </button>
        </div>
      </main>
    );
  }

  if (items.length === 0) {
    return (
      <main className="flex min-h-screen items-center justify-center bg-page">
        <div className="text-center">
          <p className="text-ink/60">سلتك فاضية.</p>
          <Link href="/catalog" className="mt-4 inline-block text-brand-700 hover:underline">
            ارجع للكتالوج
          </Link>
        </div>
      </main>
    );
  }

  return (
    <main className="min-h-screen bg-page">
      <header className="border-b border-ink/10 bg-white">
        <div className="mx-auto max-w-3xl px-6 py-5">
          <Link href="/" className="font-display text-2xl text-brand-700">كتابي</Link>
        </div>
      </header>

      <div className="mx-auto max-w-3xl px-5 py-8 sm:px-6 sm:py-10">
        <h1 className="font-display text-2xl text-ink">إتمام الطلب</h1>

        {/* ملخص السلة */}
        <div className="mt-6 rounded-xl2 border border-ink/10 bg-white p-5">
          {items.map((item) => (
            <div key={item.id} className="flex justify-between py-1.5 text-sm text-ink/70">
              <span>{item.product.name} × {item.quantity}</span>
<span>{(getEffectivePrice(item.product) * item.quantity).toFixed(2)} ج</span>     
       </div>
          ))}
          {deliveryMethod === "DELIVERY" && (
            <div className="flex justify-between py-1.5 text-sm text-ink/70">
              <span>رسم التوصيل</span>
              <span>15.00 ج</span>
            </div>
          )}
          <div className="mt-2 flex justify-between border-t border-ink/10 pt-2 font-semibold text-ink">
            <span>الإجمالي</span>
            <span>{(total + (deliveryMethod === "DELIVERY" ? 15 : 0)).toFixed(2)} جنيه</span>
          </div>
        </div>

        {/* طريقة الاستلام */}
        <div className="mt-8">
          <h2 className="mb-3 font-display text-lg text-ink">طريقة الاستلام</h2>
          <div className="grid grid-cols-2 gap-4">
            <button
              onClick={() => setDeliveryMethod("PICKUP")}
              className={`rounded-xl2 border p-4 text-sm font-semibold ${
                deliveryMethod === "PICKUP" ? "border-brand-600 bg-brand-50" : "border-ink/15"
              }`}
            >
              الاستلام من الفرع
            </button>
            <button
              onClick={() => setDeliveryMethod("DELIVERY")}
              className={`rounded-xl2 border p-4 text-sm font-semibold ${
                deliveryMethod === "DELIVERY" ? "border-brand-600 bg-brand-50" : "border-ink/15"
              }`}
            >
              التوصيل للمنزل
            </button>
          </div>

          {deliveryMethod === "PICKUP" && (
            <div className="mt-4 flex flex-col gap-2">
              {branches.map((b) => (
                <label
                  key={b.id}
                  className="flex cursor-pointer items-start gap-3 rounded-lg border border-ink/10 p-3 text-sm"
                >
                  <input
                    type="radio"
                    name="branch"
                    checked={branchId === b.id}
                    onChange={() => setBranchId(b.id)}
                    className="mt-1"
                  />
                  <span>
                    <span className="block font-semibold text-ink">{b.name}</span>
                    <span className="block text-ink/60">{b.street}{b.landmark ? ` - ${b.landmark}` : ""}</span>
                  </span>
                </label>
              ))}
            </div>
          )}

          {deliveryMethod === "DELIVERY" && (
            <div className="mt-4 flex flex-col gap-2">
              {addresses.map((a) => (
                <label
                  key={a.id}
                  className="flex cursor-pointer items-start gap-3 rounded-lg border border-ink/10 p-3 text-sm"
                >
                  <input
                    type="radio"
                    name="address"
                    checked={deliveryAddressId === a.id}
                    onChange={() => setDeliveryAddressId(a.id)}
                    className="mt-1"
                  />
                  <span className="text-ink/80">{a.city}، {a.area}، {a.street}{a.building ? `، ${a.building}` : ""}</span>
                </label>
              ))}

              {!showNewAddress ? (
                <button
                  onClick={() => setShowNewAddress(true)}
                  className="mt-1 self-start text-sm font-semibold text-brand-700 hover:underline"
                >
                  + إضافة عنوان جديد
                </button>
              ) : (
                <form onSubmit={handleAddAddress} className="mt-2 flex flex-col gap-2 rounded-lg border border-ink/10 p-4">
                  <input required placeholder="المدينة" value={newAddress.city}
                    onChange={(e) => setNewAddress({ ...newAddress, city: e.target.value })}
                    className="rounded-lg border border-ink/15 px-3 py-2 text-sm" />
                  <input required placeholder="المنطقة" value={newAddress.area}
                    onChange={(e) => setNewAddress({ ...newAddress, area: e.target.value })}
                    className="rounded-lg border border-ink/15 px-3 py-2 text-sm" />
                  <input required placeholder="الشارع" value={newAddress.street}
                    onChange={(e) => setNewAddress({ ...newAddress, street: e.target.value })}
                    className="rounded-lg border border-ink/15 px-3 py-2 text-sm" />
                  <input placeholder="رقم العمارة / علامة مميزة (اختياري)" value={newAddress.building}
                    onChange={(e) => setNewAddress({ ...newAddress, building: e.target.value })}
                    className="rounded-lg border border-ink/15 px-3 py-2 text-sm" />
                  <button type="submit" className="mt-1 self-start rounded-full bg-brand-600 px-5 py-2 text-sm font-semibold text-white">
                    حفظ العنوان
                  </button>
                  {addressError && <p className="text-sm text-red-600">{addressError}</p>}
                </form>
              )}
            </div>
          )}
        </div>

        {/* طريقة الدفع */}
        <div className="mt-8">
          <h2 className="mb-3 font-display text-lg text-ink">طريقة الدفع</h2>

          <p className="mb-3 text-xs text-ink/50">
            بما إن كل طلب بنجيبه خصيصًا من المورد، الدفع أونلاين مقدمًا مطلوب لتأكيد أي طلب (استلام أو توصيل).
          </p>
          <div className="flex flex-col gap-2">
            <label className="flex cursor-pointer items-center gap-3 rounded-lg border border-ink/10 p-3 text-sm">
              <input
                type="radio"
                checked={paymentMethod === "INSTAPAY"}
                onChange={() => setPaymentMethod("INSTAPAY")}
              />
              الدفع أونلاين (إنستا باي)
            </label>
            <label className="flex cursor-pointer items-center gap-3 rounded-lg border border-ink/10 p-3 text-sm">
              <input
                type="radio"
                checked={paymentMethod === "VODAFONE_CASH"}
                onChange={() => setPaymentMethod("VODAFONE_CASH")}
              />
              الدفع أونلاين (فودافون كاش)
            </label>
            <label className="flex cursor-pointer items-center gap-3 rounded-lg border border-ink/10 p-3 text-sm">
  <input
    type="radio"
    checked={paymentMethod === "CASH_ON_PICKUP"}
    onChange={() => setPaymentMethod("CASH_ON_PICKUP")}
  />
  الدفع كاش في المقر
</label>
{paymentMethod === "CASH_ON_PICKUP" && (
  <p className="mt-2 rounded-lg bg-brand-50 px-4 py-3 text-sm text-ink/70">
    العنوان: {process.env.NEXT_PUBLIC_OFFICE_ADDRESS}
  </p>
)}
            
          </div>
        </div>

        {/* ملاحظات */}

        {error && (
          <p className="mt-4 rounded-lg bg-red-50 px-4 py-2 text-sm text-red-700">{error}</p>
        )}

        <button
          onClick={handleSubmit}
          disabled={
            isSubmitting ||
            (deliveryMethod === "DELIVERY" && !deliveryAddressId) ||
            (deliveryMethod === "PICKUP" && !branchId)
          }
          className="mt-6 w-full rounded-full bg-clay px-6 py-3 text-sm font-semibold text-white hover:opacity-90 disabled:opacity-40"
        >
          {isSubmitting ? "جاري تأكيد الطلب..." : "تأكيد الطلب"}
        </button>
        {deliveryMethod === "PICKUP" && branches.length === 0 && (
          <p className="mt-2 text-center text-xs text-red-600">
            مفيش فروع متاحة دلوقتي، جرب اختار "التوصيل للمنزل" بدل كده.
          </p>
        )}
      </div>
    </main>
  );
}
