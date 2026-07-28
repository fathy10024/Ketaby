"use client";

import { useEffect, useState, useCallback } from "react";
import Link from "next/link";

// حدث عام: أي مكان في الموقع يضيف/يعدّل السلة يبعت الحدث ده،
// فالعداد يتحدّث فورًا من غير ما نحتاج نعمل Refresh لكل الصفحة (أسرع بكتير)
export const CART_UPDATED_EVENT = "ketaby:cart-updated";

export default function CartLink() {
  const [count, setCount] = useState(0);

  const loadCount = useCallback(() => {
    fetch("/api/cart")
      .then((res) => (res.ok ? res.json() : { items: [] }))
      .then((data) => {
        const total = (data.items || []).reduce(
          (sum: number, item: { quantity: number }) => sum + item.quantity,
          0
        );
        setCount(total);
      })
      .catch(() => setCount(0));
  }, []);

  useEffect(() => {
    loadCount();
    window.addEventListener(CART_UPDATED_EVENT, loadCount);
    return () => window.removeEventListener(CART_UPDATED_EVENT, loadCount);
  }, [loadCount]);

  return (
    <Link href="/cart" className="relative text-2xl" aria-label="السلة">
      🛒
      {count > 0 && (
        <span className="absolute -left-2 -top-2 flex h-5 w-5 items-center justify-center rounded-full bg-clay text-[11px] font-bold text-white">
          {count}
        </span>
      )}
    </Link>
  );
}
