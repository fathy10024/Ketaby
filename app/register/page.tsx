"use client";

import { useState, FormEvent } from "react";
import { useRouter } from "next/navigation";
import Link from "next/link";

export default function RegisterPage() {
  const router = useRouter();
  const [form, setForm] = useState({ name: "", phone: "", email: "", password: "" });
  const [error, setError] = useState<string | null>(null);
  const [isSubmitting, setIsSubmitting] = useState(false);

  async function handleSubmit(e: FormEvent) {
    e.preventDefault();
    setError(null);
    setIsSubmitting(true);

    try {
      const res = await fetch("/api/auth/register", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(form),
      });

      const data = await res.json();

      if (!res.ok) {
        setError(data.error || "حصل خطأ، حاول تاني");
        return;
      }

      router.push("/");
      router.refresh();
    } catch {
      setError("مش قادرين نوصل للسيرفر دلوقتي، حاول تاني");
    } finally {
      setIsSubmitting(false);
    }
  }

  return (
    <main className="flex min-h-screen items-center justify-center bg-page px-6">
      <div className="w-full max-w-md rounded-xl2 border border-ink/10 bg-white p-8 shadow-sm">
        <h1 className="font-display text-2xl text-ink">إنشاء حساب جديد</h1>
        <p className="mt-1 text-sm text-ink/60">سجّل عشان تقدر تطلب وتتابع طلباتك</p>

        <form onSubmit={handleSubmit} className="mt-6 flex flex-col gap-4">
          <div>
            <label className="mb-1 block text-sm font-medium text-ink/80">الاسم بالكامل</label>
            <input
              required
              value={form.name}
              onChange={(e) => setForm({ ...form, name: e.target.value })}
              className="w-full rounded-lg border border-ink/15 px-4 py-2.5 text-sm outline-none focus:border-brand-500"
              placeholder="مثال: أحمد محمد"
            />
          </div>

          <div>
            <label className="mb-1 block text-sm font-medium text-ink/80">رقم الموبايل</label>
            <input
              required
              dir="ltr"
              value={form.phone}
              onChange={(e) => setForm({ ...form, phone: e.target.value })}
              className="w-full rounded-lg border border-ink/15 px-4 py-2.5 text-sm outline-none focus:border-brand-500"
              placeholder="01xxxxxxxxx"
            />
          </div>

          <div>
            <label className="mb-1 block text-sm font-medium text-ink/80">
              البريد الإلكتروني <span className="text-ink/40">(اختياري)</span>
            </label>
            <input
              type="email"
              dir="ltr"
              value={form.email}
              onChange={(e) => setForm({ ...form, email: e.target.value })}
              className="w-full rounded-lg border border-ink/15 px-4 py-2.5 text-sm outline-none focus:border-brand-500"
              placeholder="example@mail.com"
            />
          </div>

          <div>
            <label className="mb-1 block text-sm font-medium text-ink/80">الباسورد</label>
            <input
              required
              type="password"
              minLength={8}
              value={form.password}
              onChange={(e) => setForm({ ...form, password: e.target.value })}
              className="w-full rounded-lg border border-ink/15 px-4 py-2.5 text-sm outline-none focus:border-brand-500"
              placeholder="8 حروف أو أرقام على الأقل"
            />
          </div>

          {error && (
            <p className="rounded-lg bg-red-50 px-4 py-2 text-sm text-red-700">{error}</p>
          )}

          <button
            type="submit"
            disabled={isSubmitting}
            className="mt-2 rounded-full bg-brand-600 px-6 py-3 text-sm font-semibold text-white hover:bg-brand-700 disabled:opacity-60"
          >
            {isSubmitting ? "جاري إنشاء الحساب..." : "إنشاء الحساب"}
          </button>
        </form>

        <p className="mt-6 text-center text-sm text-ink/60">
          عندك حساب بالفعل؟{" "}
          <Link href="/login" className="font-semibold text-brand-700 hover:underline">
            سجّل دخولك
          </Link>
        </p>
      </div>
    </main>
  );
}
