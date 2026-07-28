"use client";

import { useEffect } from "react";

export default function Error({
  error,
  reset,
}: {
  error: Error & { digest?: string };
  reset: () => void;
}) {
  useEffect(() => {
    // تسجيل الخطأ في الـ logs (متاح في لوحة تحكم Vercel) عشان تقدر تراجعه بعدين
    console.error("خطأ غير متوقع في الصفحة:", error);
  }, [error]);

  return (
    <main className="flex min-h-screen flex-col items-center justify-center bg-page px-6 text-center">
      <p className="text-4xl">⚠️</p>
      <h1 className="mt-4 font-display text-2xl text-ink">حصلت مشكلة غير متوقعة</h1>
      <p className="mt-2 max-w-sm text-sm text-ink/60">
        {error.message && error.message.length < 120
          ? error.message
          : "ممكن يكون النت بطيء أو فيه مشكلة مؤقتة عندنا. جرب تاني بعد شوية."}
      </p>
      <div className="mt-6 flex gap-3">
        <button
          onClick={reset}
          className="rounded-full bg-brand-600 px-6 py-2.5 text-sm font-semibold text-white hover:bg-brand-700"
        >
          حاول تاني
        </button>
        <a
          href="/"
          className="rounded-full border border-ink/20 px-6 py-2.5 text-sm font-semibold text-ink hover:border-ink/40"
        >
          الرجوع للرئيسية
        </a>
      </div>
    </main>
  );
}
