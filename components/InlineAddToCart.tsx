"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { CART_UPDATED_EVENT } from "@/components/CartLink";

export default function InlineAddToCart({
  productId,
  stock,
  isLoggedIn,
}: {
  productId: string;
  stock: number;
  isLoggedIn: boolean;
}) {
  const router = useRouter();
  const [quantity, setQuantity] = useState(1);
  const [status, setStatus] = useState<"idle" | "loading" | "added" | "error">("idle");
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  // بنمنع أي ضغطة هنا من إنها "تفتح" رابط المنتج اللي الكارت كله متلفوف فيه
  function stop(e: React.SyntheticEvent) {
    e.preventDefault();
    e.stopPropagation();
  }

  async function handleAdd(e: React.SyntheticEvent) {
    stop(e);

    if (!isLoggedIn) {
      router.push("/login");
      return;
    }

    setStatus("loading");
    setErrorMsg(null);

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
        setErrorMsg(data.error || "حصل خطأ");
        setStatus("error");
        setTimeout(() => setStatus("idle"), 2000);
        return;
      }

      setStatus("added");
      setQuantity(1);
      // بنحدّث عداد السلة فورًا من غير أي Refresh لكل الصفحة (سريع جدًا)
      window.dispatchEvent(new Event(CART_UPDATED_EVENT));
      setTimeout(() => setStatus("idle"), 1200);
    } catch {
      setErrorMsg("مش قادرين نوصل للسيرفر");
      setStatus("error");
      setTimeout(() => setStatus("idle"), 2000);
    } finally {
      clearTimeout(timeoutId);
    }
  }

  if (stock === 0) {
    return (
      <span className="mt-2 block rounded-full bg-ink/5 px-3 py-1.5 text-center text-xs font-semibold text-ink/40">
        غير متوفر
      </span>
    );
  }

  return (
    <div className="mt-2 flex items-center gap-1.5" onClick={stop}>
      <div className="flex items-center gap-1 rounded-full border border-ink/15 px-1.5 py-1">
        <button
          type="button"
          onClick={(e) => { stop(e); setQuantity((q) => Math.max(1, q - 1)); }}
          disabled={quantity <= 1}
          className="flex h-5 w-5 items-center justify-center text-sm text-ink/60 disabled:opacity-30"
          aria-label="إنقاص الكمية"
        >
          −
        </button>
        <span className="w-4 text-center text-xs font-semibold">{quantity}</span>
        <button
          type="button"
          onClick={(e) => { stop(e); setQuantity((q) => Math.min(stock, q + 1)); }}
          disabled={quantity >= stock}
          className="flex h-5 w-5 items-center justify-center text-sm text-ink/60 disabled:opacity-30"
          aria-label="زيادة الكمية"
        >
          +
        </button>
      </div>

      <button
        type="button"
        onClick={handleAdd}
        disabled={status === "loading"}
        className="flex-1 rounded-full bg-clay px-2 py-1.5 text-[11px] font-semibold text-white hover:opacity-90 disabled:opacity-50"
      >
        {status === "added" ? "تمت ✓" : status === "loading" ? "..." : status === "error" ? (errorMsg || "خطأ") : "أضف للسلة"}
      </button>
    </div>
  );
}
