"use client";

import { useEffect, useState, useCallback } from "react";
import Link from "next/link";
import { CART_UPDATED_EVENT } from "@/components/CartLink";

// زرار سلة عائم وثابت أثناء السكرول - بيظهر بس على الموبايل
// (تجنبًا لتكرار أيقونة السلة اللي أصلاً موجودة في الهيدر على الشاشات الكبيرة)
export default function FloatingCartButton() {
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
  <Link
    href="/cart"
    aria-label="السلة"
    className="fixed bottom-6 right-6 z-50 flex h-14 w-14 items-center justify-center rounded-full bg-gradient-to-br from-clay to-clay/80 text-2xl text-white shadow-lg shadow-clay/30 transition-transform duration-200 hover:scale-110 active:scale-95 sm:hidden"
  >
    <span className={count > 0 ? "animate-bounce" : ""}>🛒</span>
    {count > 0 && (
      <span className="absolute -left-1.5 -top-1.5 flex h-6 w-6 animate-pulse items-center justify-center rounded-full bg-brand-600 text-xs font-bold text-white ring-2 ring-white">
        {count}
      </span>
    )}
  </Link>
);
}