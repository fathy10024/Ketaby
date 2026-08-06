"use client";

import { useState, FormEvent } from "react";
import { useRouter } from "next/navigation";
import Link from "next/link";

const STEPS = [
  { icon: "📝", title: "1. سجّل بياناتك", text: "اسمك ورقم موبايلك بس، دقيقة واحدة." },
  { icon: "📚", title: "2. اختار المرحلة", text: "من صفحة الكتب، اختار مرحلة ابنك الدراسية." },
  { icon: "🛒", title: "3. ضيف للسلة", text: "اختار الكتب والكمية، وضيفها للسلة." },
  { icon: "✅", title: "4. ادفع واستلم", text: "ادفع أونلاين أو في المقر، واستلم من الفرع أو للمنزل." },
];

export default function RegisterPage() {
  const router = useRouter();
  const [form, setForm] = useState({ name: "", phone: "", password: "" });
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
    <main className="min-h-screen bg-page px-6 py-10">
      <div className="mx-auto grid max-w-4xl gap-10 md:grid-cols-2 md:items-center">
        {/* دليل الاستخدام - أول حاجة أي حد جديد يشوفها */}
        <div className="order-2 md:order-1">
          <span className="font-display text-3xl text-brand-700">كتابي</span>
          <h1 className="mt-4 font-display text-2xl text-ink">إزاي تستخدم المنصة؟</h1>
          <p className="mt-1 text-sm text-ink/60">أربع خطوات بسيطة وطلبك هيكون جاهز.</p>

          <div className="mt-6 flex flex-col gap-4">
            {STEPS.map((s) => (
              <div key={s.title} className="flex items-start gap-3 rounded-xl2 border border-ink/10 bg-white p-4">
                <span className="text-2xl">{s.icon}</span>
                <div>
                  <h3 className="text-sm font-semibold text-ink">{s.title}</h3>
                  <p className="mt-0.5 text-xs text-ink/60">{s.text}</p>
                </div>
              </div>
            ))}
          </div>

          <p className="mt-5 text-xs text-ink/50">
            محتاج مساعدة في أي خطوة؟ دوس على أيقونة الواتساب 💬 تحت في أي وقت وهنساعدك فورًا.
          </p>
        </div>

        {/* فورم التسجيل */}
        <div className="order-1 w-full rounded-xl2 border border-ink/10 bg-white p-8 shadow-sm md:order-2">
          <h2 className="font-display text-2xl text-ink">إنشاء حساب جديد</h2>
          <p className="mt-1 text-sm text-ink/60">خطوة واحدة وتقدر تبدأ تطلب</p>

          <form onSubmit={handleSubmit} className="mt-6 flex flex-col gap-4">
            <div>
              <label className="mb-1 block text-sm font-medium text-ink/80">الاسم بالكامل</label>
              <input
                required
                value={form.name}
                onChange={(e) => setForm({ ...form, phone: e.target.value.replace(/\s+/g, "") })}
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
              {isSubmitting ? "جاري إنشاء الحساب..." : "إنشاء الحساب والبدء"}
            </button>
          </form>

          <p className="mt-6 text-center text-sm text-ink/60">
            عندك حساب بالفعل؟{" "}
            <Link href="/login" className="font-semibold text-brand-700 hover:underline">
              سجّل دخولك
            </Link>
          </p>
        </div>
      </div>
    </main>
  );
}
