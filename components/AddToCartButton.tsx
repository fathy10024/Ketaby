"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { CART_UPDATED_EVENT } from "@/components/CartLink";

export default function AddToCartButton({
  productId,
  inStock,
  stock,
  isLoggedIn,
}: {
  productId: string;
  inStock: boolean;
  stock: number;
  isLoggedIn: boolean;
}) {
  const router = useRouter();
  const [quantity, setQuantity] = useState(1);
  const [status, setStatus] = useState<"idle" | "loading" | "added">("idle");
  const [error, setError] = useState<string | null>(null);

  async function handleAdd() {
    if (!isLoggedIn) {
      router.push("/login");
      return;
    }

    setStatus("loading");
    setError(null);

    // لو النت بطيء جدًا، منسيبش الزرار "معلّق" للأبد - بنوقف المحاولة بعد 10 ثواني
    const controller = new AbortController();
    const timeoutId = setTimeout(() => controller.abort(), 10000);

    try {
      const res = await fetch("/api/cart/items", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ productId, quantity }),
        signal: controller.signal,
      });

      const data = await res.json().catch(() => ({}));

      if (!res.ok) {
        setError(data.error || "حصل خطأ، حاول تاني");
        setStatus("idle");
        return;
      }

      setStatus("added");
      setQuantity(1);
      // نحدّث عداد السلة فورًا من غير أي Refresh لكل الصفحة
      window.dispatchEvent(new Event(CART_UPDATED_EVENT));
      setTimeout(() => setStatus("idle"), 1500);
    } catch (err) {
      setError(
        err instanceof DOMException && err.name === "AbortError"
          ? "النت بطيء دلوقتي، حاول تاني"
          : "مش قادرين نوصل للسيرفر دلوقتي"
      );
      setStatus("idle");
    } finally {
      clearTimeout(timeoutId);
    }
  }

  if (!inStock) {
    return (
      <div className="mt-8">
        <button
          disabled
          className="w-full rounded-full bg-clay px-6 py-3 text-sm font-semibold text-white opacity-40 md:w-auto"
        >
          غير متوفر حاليًا
        </button>
      </div>
    );
  }

  return (
    <div className="mt-8">
      <div className="flex items-center gap-4">
        {/* عداد الكمية */}
        <div className="flex items-center gap-3 rounded-full border border-ink/15 px-2 py-1.5">
          <button
            type="button"
            onClick={() => setQuantity((q) => Math.max(1, q - 1))}
            disabled={quantity <= 1}
            className="flex h-7 w-7 items-center justify-center rounded-full text-lg text-ink/70 hover:bg-ink/5 disabled:opacity-30"
            aria-label="إنقاص الكمية"
          >
            −
          </button>
          <span className="w-6 text-center text-sm font-semibold text-ink">{quantity}</span>
          <button
            type="button"
            onClick={() => setQuantity((q) => Math.min(stock, q + 1))}
            disabled={quantity >= stock}
            className="flex h-7 w-7 items-center justify-center rounded-full text-lg text-ink/70 hover:bg-ink/5 disabled:opacity-30"
            aria-label="زيادة الكمية"
          >
            +
          </button>
        </div>

        <button
          onClick={handleAdd}
          disabled={status === "loading"}
          className="rounded-full bg-clay px-6 py-3 text-sm font-semibold text-white hover:opacity-90 disabled:cursor-not-allowed disabled:opacity-40"
        >
          {status === "added"
            ? "تمت الإضافة ✓"
            : status === "loading"
            ? "جاري الإضافة..."
            : "أضف إلى السلة"}
        </button>
      </div>

      {stock <= 5 && (
        <p className="mt-2 text-xs text-clay">متبقي بس {stock} قطعة!</p>
      )}
      {error && <p className="mt-2 text-sm text-red-600">{error}</p>}
    </div>
  );
}
