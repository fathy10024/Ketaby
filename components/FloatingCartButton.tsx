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
      className="fixed bottom-6 right-6 z-50 flex h-14 w-14 items-center justify-center rounded-full bg-clay text-2xl text-white shadow-lg sm:hidden"
    >
      🛒
      {count > 0 && (
        <span className="absolute -left-1 -top-1 flex h-5 w-5 items-center justify-center rounded-full bg-brand-600 text-[11px] font-bold text-white">
          {count}
        </span>
      )}
    </Link>
  );
}