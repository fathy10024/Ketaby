"use client";

import { useEffect, useState, FormEvent } from "react";
import Link from "next/link";

type Booking = {
  id: string;
  customerName: string;
  customerPhone: string | null;
  bookDescription: string;
  status: "PAID" | "RESERVED_UNPAID";
  notes: string | null;
  createdAt: string;
  availability: "AVAILABLE" | "NOT_AVAILABLE";
};

export default function AdminBookingsPage() {
  const [bookings, setBookings] = useState<Booking[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [showForm, setShowForm] = useState(false);
  const [form, setForm] = useState({ customerName: "", customerPhone: "", bookDescription: "", status: "RESERVED_UNPAID", notes: "" });
  const [error, setError] = useState<string | null>(null);

  function load() {
    setIsLoading(true);
    fetch("/api/admin/bookings").then((r) => r.json()).then((d) => setBookings(d.bookings || [])).finally(() => setIsLoading(false));
  }
  useEffect(() => { load(); }, []);

  async function handleAdd(e: FormEvent) {
    e.preventDefault();
    setError(null);
    const res = await fetch("/api/admin/bookings", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(form),
    });
    const data = await res.json().catch(() => ({}));
    if (!res.ok) { setError(data.error || "حصل خطأ"); return; }
    setForm({ customerName: "", customerPhone: "", bookDescription: "", status: "RESERVED_UNPAID", notes: "" });
    setShowForm(false);
    load();
  }

async function updateStatus(id: string, field: "status" | "availability", value: string) {
  const previous = bookings;
  setBookings((prev) => prev.map((b) => (b.id === id ? { ...b, [field]: value } : b)));
  const res = await fetch(`/api/admin/bookings/${id}`, {
    method: "PATCH",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ [field]: value }),
  });
  if (!res.ok) setBookings(previous);
}

  async function remove(id: string) {
    if (!confirm("متأكد إنك عايز تمسح الحجز ده؟")) return;
    const previous = bookings;
    setBookings((prev) => prev.filter((b) => b.id !== id));
    const res = await fetch(`/api/admin/bookings/${id}`, { method: "DELETE" });
    if (!res.ok) setBookings(previous);
  }

  return (
    <main className="min-h-screen bg-page">
      <header className="border-b border-ink/10 bg-white">
        <div className="mx-auto max-w-4xl px-6 py-5">
          <Link href="/admin" className="font-display text-2xl text-brand-700">كتابي - حجوزات خارج المنصة</Link>
        </div>
      </header>

      <div className="mx-auto max-w-4xl px-6 py-10">
        <button onClick={() => setShowForm((v) => !v)} className="rounded-full bg-brand-600 px-5 py-2 text-sm font-semibold text-white hover:bg-brand-700">
          {showForm ? "إلغاء" : "+ إضافة حجز جديد"}
        </button>

        {showForm && (
          <form onSubmit={handleAdd} className="mt-4 flex flex-col gap-3 rounded-xl2 border border-ink/10 bg-white p-6">
            <input required placeholder="اسم العميل" value={form.customerName} onChange={(e) => setForm({ ...form, customerName: e.target.value })} className="rounded-lg border border-ink/15 px-3 py-2 text-sm" />
            <input placeholder="رقم موبايل (اختياري)" dir="ltr" value={form.customerPhone} onChange={(e) => setForm({ ...form, customerPhone: e.target.value })} className="rounded-lg border border-ink/15 px-3 py-2 text-sm" />
            <input required placeholder="اسم الكتاب/الكتب المطلوبة" value={form.bookDescription} onChange={(e) => setForm({ ...form, bookDescription: e.target.value })} className="rounded-lg border border-ink/15 px-3 py-2 text-sm" />
            <select value={form.status} onChange={(e) => setForm({ ...form, status: e.target.value })} className="rounded-lg border border-ink/15 px-3 py-2 text-sm">
              <option value="RESERVED_UNPAID">حجز بدون دفع</option>
              <option value="PAID">مدفوع</option>
            </select>
            
            <textarea placeholder="ملاحظات" value={form.notes} onChange={(e) => setForm({ ...form, notes: e.target.value })} className="rounded-lg border border-ink/15 px-3 py-2 text-sm" rows={2} />
            {error && <p className="text-sm text-red-600">{error}</p>}
            <button type="submit" className="self-start rounded-full bg-clay px-6 py-2 text-sm font-semibold text-white">حفظ</button>
          </form>
        )}

        <div className="mt-6 flex flex-col gap-3">
          {isLoading ? <p className="text-sm text-ink/50">جاري التحميل...</p> : bookings.length === 0 ? <p className="text-sm text-ink/50">مفيش حجوزات لسه.</p> : bookings.map((b) => (
            <div key={b.id} className="rounded-xl2 border border-ink/10 bg-white p-4">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div>
                  <span className="font-semibold text-ink">{b.customerName}</span>
                  {b.customerPhone && <span className="mr-2 text-sm text-ink/60" dir="ltr">{b.customerPhone}</span>}
                </div>
                <button onClick={() => remove(b.id)} className="text-xs text-red-600 hover:underline">حذف</button>
              </div>
              <p className="mt-1 text-sm text-ink/70">{b.bookDescription}</p>
              {b.notes && <p className="mt-1 text-xs text-ink/50">ملاحظات: {b.notes}</p>}
              <select value={b.status} onChange={(e) => updateStatus(b.id, "status", e.target.value)} className="mt-2 rounded-lg border border-ink/15 px-3 py-1.5 text-sm">
                <option value="RESERVED_UNPAID">حجز بدون دفع</option>
                <option value="PAID">مدفوع</option>
              </select>
              <select value={b.availability} onChange={(e) => updateStatus(b.id, "availability", e.target.value)} className="mt-2 rounded-lg border border-ink/15 px-3 py-1.5 text-sm">
  <option value="AVAILABLE">الطلب موجود</option>
  <option value="NOT_AVAILABLE">الطلب غير متوفر</option>
</select>
            </div>
          ))}
        </div>
      </div>
    </main>
  );
}
