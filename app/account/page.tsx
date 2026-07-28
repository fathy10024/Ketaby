"use client";

import { useEffect, useState, FormEvent } from "react";
import { useRouter } from "next/navigation";
import Link from "next/link";

export default function AccountPage() {
  const router = useRouter();
  const [form, setForm] = useState({ name: "", phone: "", email: "" });
  const [currentPassword, setCurrentPassword] = useState("");
  const [newPassword, setNewPassword] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [success, setSuccess] = useState(false);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [isLoading, setIsLoading] = useState(true);

  useEffect(() => {
    fetch("/api/auth/me")
      .then((r) => r.json())
      .then((data) => {
        if (!data.user) {
          router.push("/login");
          return;
        }
        setForm({ name: data.user.name, phone: data.user.phone, email: data.user.email || "" });
      })
      .finally(() => setIsLoading(false));
  }, [router]);

  async function handleSubmit(e: FormEvent) {
    e.preventDefault();
    setError(null);
    setSuccess(false);
    setIsSubmitting(true);

    try {
      const res = await fetch("/api/account", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          ...form,
          currentPassword: currentPassword || undefined,
          newPassword: newPassword || undefined,
        }),
      });

      const data = await res.json();
      if (!res.ok) {
        setError(data.error || "حصل خطأ، حاول تاني");
        return;
      }

      setSuccess(true);
      setCurrentPassword("");
      setNewPassword("");
      router.refresh();
    } catch {
      setError("مش قادرين نوصل للسيرفر دلوقتي");
    } finally {
      setIsSubmitting(false);
    }
  }

  if (isLoading) {
    return <main className="min-h-screen bg-page p-10 text-center text-ink/50">جاري التحميل...</main>;
  }

  return (
    <main className="min-h-screen bg-page">
      <header className="border-b border-ink/10 bg-white">
        <div className="mx-auto flex max-w-md items-center justify-between px-6 py-5">
          <Link href="/" className="font-display text-2xl text-brand-700">كتابي</Link>
          <Link href="/dashboard" className="text-sm font-medium text-ink/80 hover:text-brand-700">طلباتي</Link>
        </div>
      </header>

      <div className="mx-auto max-w-md px-6 py-10">
        <h1 className="font-display text-2xl text-ink">بياناتي</h1>

        <form onSubmit={handleSubmit} className="mt-6 flex flex-col gap-4">
          <div>
            <label className="mb-1 block text-sm font-medium text-ink/80">الاسم بالكامل</label>
            <input
              required
              value={form.name}
              onChange={(e) => setForm({ ...form, name: e.target.value })}
              className="w-full rounded-lg border border-ink/15 px-4 py-2.5 text-sm outline-none focus:border-brand-500"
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
            />
          </div>

          <div className="mt-2 rounded-xl2 border border-ink/10 p-4">
            <p className="mb-3 text-sm font-semibold text-ink/70">تغيير الباسورد (اختياري)</p>
            <div className="flex flex-col gap-3">
              <input
                type="password"
                placeholder="الباسورد الحالي"
                value={currentPassword}
                onChange={(e) => setCurrentPassword(e.target.value)}
                className="w-full rounded-lg border border-ink/15 px-4 py-2.5 text-sm outline-none focus:border-brand-500"
              />
              <input
                type="password"
                placeholder="الباسورد الجديد"
                value={newPassword}
                onChange={(e) => setNewPassword(e.target.value)}
                className="w-full rounded-lg border border-ink/15 px-4 py-2.5 text-sm outline-none focus:border-brand-500"
              />
            </div>
          </div>

          {error && (
            <p className="rounded-lg bg-red-50 px-4 py-2 text-sm text-red-700">{error}</p>
          )}
          {success && (
            <p className="rounded-lg bg-brand-50 px-4 py-2 text-sm text-brand-700">تم حفظ التعديلات بنجاح ✓</p>
          )}

          <button
            type="submit"
            disabled={isSubmitting}
            className="mt-2 rounded-full bg-brand-600 px-6 py-3 text-sm font-semibold text-white hover:bg-brand-700 disabled:opacity-60"
          >
            {isSubmitting ? "جاري الحفظ..." : "حفظ التعديلات"}
          </button>
        </form>
      </div>
    </main>
  );
}
