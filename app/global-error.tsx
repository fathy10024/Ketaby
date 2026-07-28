"use client";

import { useEffect } from "react";

// global-error بيتفعّل بس لو الخطأ حصل في الـ layout الرئيسي نفسه (نادر جدًا)،
// ولازم يكون فيه <html> و <body> بتاعته لأنه بيستبدل الـ layout بالكامل وقتها
export default function GlobalError({
  error,
  reset,
}: {
  error: Error & { digest?: string };
  reset: () => void;
}) {
  useEffect(() => {
    console.error("خطأ جذري غير متوقع:", error);
  }, [error]);

  return (
    <html lang="ar" dir="rtl">
      <body style={{ fontFamily: "sans-serif" }}>
        <main
          style={{
            minHeight: "100vh",
            display: "flex",
            flexDirection: "column",
            alignItems: "center",
            justifyContent: "center",
            textAlign: "center",
            padding: "24px",
            backgroundColor: "#FBF8F1",
          }}
        >
          <p style={{ fontSize: "40px" }}>⚠️</p>
          <h1 style={{ fontSize: "22px", marginTop: "16px", color: "#1F2A24" }}>
            حصلت مشكلة غير متوقعة في الموقع
          </h1>
          <p style={{ marginTop: "8px", color: "#1F2A24AA", maxWidth: "320px" }}>
            جرب تحدّث الصفحة بعد شوية.
          </p>
          <button
            onClick={reset}
            style={{
              marginTop: "24px",
              borderRadius: "999px",
              backgroundColor: "#3C6231",
              color: "white",
              padding: "10px 24px",
              fontWeight: 600,
              border: "none",
              cursor: "pointer",
            }}
          >
            حاول تاني
          </button>
        </main>
      </body>
    </html>
  );
}
