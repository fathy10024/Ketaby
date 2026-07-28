"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { fetchWithTimeout } from "@/lib/fetchWithTimeout";

type CartItem = {
  id: string;
  quantity: number;
  product: {
    id: string;
    name: string;
    price: string;
    stock: number;
    imageUrl: string | null;
  };
};

export default function CartPage() {
  const router = useRouter();
  const [items, setItems] = useState<CartItem[]>([]);
  const [total, setTotal] = useState(0);
  const [isLoading, setIsLoading] = useState(true);
  const [notLoggedIn, setNotLoggedIn] = useState(false);
  const [loadError, setLoadError] = useState<string | null>(null);
  const [actionError, setActionError] = useState<string | null>(null);

  function loadCart() {
    setIsLoading(true);
    setLoadError(null);
    fetchWithTimeout("/api/cart")
      .then(async (res) => {
        if (res.status === 401) {
          setNotLoggedIn(true);
          return null;
        }
        if (!res.ok) {
          throw new Error("تعذر تحميل السلة دلوقتي");
        }
        return res.json();
      })
      .then((data) => {
        if (!data) return;
        setItems(data.items || []);
        setTotal(data.total || 0);
      })
      .catch((err) => {
        setLoadError(err instanceof Error ? err.message : "تعذر تحميل السلة دلوقتي");
      })
      .finally(() => setIsLoading(false));
  }

  useEffect(() => {
    loadCart();
  }, []);

  // بنحسب الإجمالي محليًا من غير ما نحتاج نرجع نطلب السلة كاملة تاني من السيرفر
  function recalculateTotal(list: CartItem[]) {
    return list.reduce((sum, item) => sum + Number(item.product.price) * item.quantity, 0);
  }

  async function updateQuantity(itemId: string, quantity: number) {
    if (quantity < 1) return;
    setActionError(null);

    // نحدّث الشاشة فورًا (Optimistic Update) من غير أي "ريفريش" أو فلاش
    const previousItems = items;
    const updatedItems = items.map((item) =>
      item.id === itemId ? { ...item, quantity } : item
    );
    setItems(updatedItems);
    setTotal(recalculateTotal(updatedItems));

    try {
      const res = await fetchWithTimeout(`/api/cart/items/${itemId}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ quantity }),
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok) {
        // فشل التعديل: نرجع الشاشة لحالتها الأصلية قبل التغيير
        setItems(previousItems);
        setTotal(recalculateTotal(previousItems));
        setActionError(data.error || "تعذر تعديل الكمية");
      }
    } catch (err) {
      setItems(previousItems);
      setTotal(recalculateTotal(previousItems));
      setActionError(err instanceof Error ? err.message : "تعذر تعديل الكمية");
    }
  }

  async function removeItem(itemId: string) {
    setActionError(null);

    const previousItems = items;
    const updatedItems = items.filter((item) => item.id !== itemId);
    setItems(updatedItems);
    setTotal(recalculateTotal(updatedItems));

    try {
      const res = await fetchWithTimeout(`/api/cart/items/${itemId}`, { method: "DELETE" });
      if (!res.ok) {
        setItems(previousItems);
        setTotal(recalculateTotal(previousItems));
        setActionError("تعذر حذف المنتج");
      }
    } catch (err) {
      setItems(previousItems);
      setTotal(recalculateTotal(previousItems));
      setActionError(err instanceof Error ? err.message : "تعذر حذف المنتج");
    }
  }

  if (notLoggedIn) {
    return (
      <main className="flex min-h-screen items-center justify-center bg-page px-6">
        <div className="text-center">
          <p className="text-ink/70">لازم تسجل دخولك الأول عشان تشوف سلتك</p>
          <Link
            href="/login"
            className="mt-4 inline-block rounded-full bg-brand-600 px-6 py-3 text-sm font-semibold text-white hover:bg-brand-700"
          >
            تسجيل الدخول
          </Link>
        </div>
      </main>
    );
  }

  return (
    <main className="min-h-screen bg-page">
      <header className="border-b border-ink/10 bg-white">
        <div className="mx-auto max-w-4xl px-6 py-5">
          <Link href="/" className="font-display text-2xl text-brand-700">كتابي</Link>
        </div>
      </header>

      <div className="mx-auto max-w-4xl px-6 py-10">
        <h1 className="font-display text-2xl text-ink">سلة المشتريات</h1>

        {isLoading ? (
          <p className="mt-6 text-sm text-ink/50">جاري التحميل...</p>
        ) : loadError ? (
          <div className="mt-8 rounded-xl2 border border-red-100 bg-red-50 p-6 text-center">
            <p className="text-sm text-red-700">{loadError}</p>
            <button
              onClick={loadCart}
              className="mt-3 rounded-full bg-brand-600 px-5 py-2 text-sm font-semibold text-white hover:bg-brand-700"
            >
              حاول تاني
            </button>
          </div>
        ) : items.length === 0 ? (
          <div className="mt-8 text-center">
            <p className="text-ink/60">سلتك فاضية دلوقتي.</p>
            <Link
              href="/catalog"
              className="mt-4 inline-block rounded-full bg-clay px-6 py-3 text-sm font-semibold text-white hover:opacity-90"
            >
              ابدأ التسوق
            </Link>
          </div>
        ) : (
          <>
            {actionError && (
              <p className="mt-4 rounded-lg bg-red-50 px-4 py-2 text-sm text-red-700">{actionError}</p>
            )}
            <div className="mt-6 flex flex-col gap-4">
              {items.map((item) => (
                <div
                  key={item.id}
                  className="flex flex-wrap items-center gap-4 rounded-xl2 border border-ink/10 bg-white p-4"
                >
                  <div className="flex h-14 w-14 shrink-0 items-center justify-center overflow-hidden rounded-lg bg-brand-50 text-xl sm:h-16 sm:w-16 sm:text-2xl">
                    {item.product.imageUrl ? (
                      // eslint-disable-next-line @next/next/no-img-element
                      <img src={item.product.imageUrl} alt={item.product.name} className="h-full w-full object-cover" />
                    ) : (
                      "📘"
                    )}
                  </div>

                  <div className="min-w-[140px] flex-1">
                    <h3 className="text-sm font-semibold text-ink">{item.product.name}</h3>
                    <p className="mt-1 text-sm text-ink/60">{item.product.price} جنيه</p>
                  </div>

                  <button
                    onClick={() => removeItem(item.id)}
                    className="text-sm text-red-600 hover:underline sm:order-last"
                  >
                    حذف
                  </button>

                  <div className="flex w-full items-center justify-between gap-4 border-t border-ink/5 pt-3 sm:w-auto sm:border-0 sm:pt-0">
                    <div className="flex items-center gap-2">
                      <button
                        onClick={() => updateQuantity(item.id, item.quantity - 1)}
                        disabled={item.quantity <= 1}
                        className="h-8 w-8 rounded-full border border-ink/15 text-sm disabled:opacity-30"
                      >
                        −
                      </button>
                      <span className="w-6 text-center text-sm">{item.quantity}</span>
                      <button
                        onClick={() => updateQuantity(item.id, item.quantity + 1)}
                        disabled={item.quantity >= item.product.stock}
                        className="h-8 w-8 rounded-full border border-ink/15 text-sm disabled:opacity-30"
                      >
                        +
                      </button>
                    </div>

                    <p className="text-left text-sm font-semibold text-brand-700">
                      {(Number(item.product.price) * item.quantity).toFixed(2)} ج
                    </p>
                  </div>
                </div>
              ))}
            </div>

            <div className="mt-8 flex items-center justify-between rounded-xl2 border border-ink/10 bg-white p-6">
              <span className="text-sm text-ink/60">الإجمالي</span>
              <span className="font-display text-2xl text-brand-700">{total.toFixed(2)} جنيه</span>
            </div>

            <button
              onClick={() => router.push("/checkout")}
              className="mt-6 w-full rounded-full bg-clay px-6 py-3 text-sm font-semibold text-white hover:opacity-90"
            >
              المتابعة لإتمام الطلب
            </button>
          </>
        )}
      </div>
    </main>
  );
}
