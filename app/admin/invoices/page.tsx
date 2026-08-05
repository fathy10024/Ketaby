"use client";

import { useEffect, useState } from "react";
import Link from "next/link";

type Product = { id: string; name: string; price: string };
type InvoiceItem = { id: string; bookName: string; quantity: number; costPrice: string; sellingPrice: string };
type Invoice = { id: string; notes: string | null; createdAt: string; items: InvoiceItem[] };

type LineDraft = { productId: string; quantity: string; costPrice: string };

function invoiceProfit(inv: Invoice) {
  return inv.items.reduce((sum, i) => sum + (Number(i.sellingPrice) - Number(i.costPrice)) * i.quantity, 0);
}

export default function AdminInvoicesPage() {
  const [invoices, setInvoices] = useState<Invoice[]>([]);
  const [products, setProducts] = useState<Product[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [showForm, setShowForm] = useState(false);
  const [notes, setNotes] = useState("");
  const [lines, setLines] = useState<LineDraft[]>([{ productId: "", quantity: "1", costPrice: "" }]);
  const [error, setError] = useState<string | null>(null);
  const [isSubmitting, setIsSubmitting] = useState(false);

  function load() {
    setIsLoading(true);
    fetch("/api/admin/invoices").then((r) => r.json()).then((d) => setInvoices(d.invoices || [])).finally(() => setIsLoading(false));
  }
  useEffect(() => {
    load();
    fetch("/api/admin/products").then((r) => r.json()).then((d) => setProducts(d.products || []));
  }, []);

  function updateLine(index: number, field: keyof LineDraft, value: string) {
    setLines((prev) => prev.map((l, i) => (i === index ? { ...l, [field]: value } : l)));
  }
  function addLine() { setLines((prev) => [...prev, { productId: "", quantity: "1", costPrice: "" }]); }
  function removeLine(index: number) { setLines((prev) => prev.filter((_, i) => i !== index)); }

  async function handleSubmit() {
    setError(null);
    const items = lines
      .filter((l) => l.productId)
      .map((l) => ({ productId: l.productId, quantity: Number(l.quantity), costPrice: Number(l.costPrice) }));

    if (items.length === 0) { setError("ضيف كتاب واحد على الأقل"); return; }

    setIsSubmitting(true);
    try {
      const res = await fetch("/api/admin/invoices", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ notes, items }),
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok) { setError(data.error || "حصل خطأ"); return; }
      setShowForm(false);
      setNotes("");
      setLines([{ productId: "", quantity: "1", costPrice: "" }]);
      load();
    } finally {
      setIsSubmitting(false);
    }
  }

  async function remove(id: string) {
    if (!confirm("متأكد؟ الفاتورة هتتمسح نهائيًا (المخزون مش هيترجع تلقائيًا).")) return;
    const res = await fetch(`/api/admin/invoices/${id}`, { method: "DELETE" });
    if (res.ok) load();
  }

  const totalProfit = invoices.reduce((sum, inv) => sum + invoiceProfit(inv), 0);

  return (
    <main className="min-h-screen bg-page">
      <header className="border-b border-ink/10 bg-white">
        <div className="mx-auto max-w-4xl px-6 py-5">
          <Link href="/admin" className="font-display text-2xl text-brand-700">كتابي - الفواتير</Link>
        </div>
      </header>

      <div className="mx-auto max-w-4xl px-6 py-10">
        <div className="rounded-xl2 border border-brand-500/30 bg-brand-50 p-5 text-center">
          <p className="text-sm text-ink/60">إجمالي المكسب من كل الفواتير</p>
          <p className="font-display text-3xl text-brand-700">{totalProfit.toFixed(2)} جنيه</p>
        </div>

        <button onClick={() => setShowForm((v) => !v)} className="mt-5 rounded-full bg-brand-600 px-5 py-2 text-sm font-semibold text-white hover:bg-brand-700">
          {showForm ? "إلغاء" : "+ إضافة فاتورة"}
        </button>

        {showForm && (
          <div className="mt-4 rounded-xl2 border border-ink/10 bg-white p-6">
            {lines.map((line, i) => (
              <div key={i} className="mb-3 flex flex-wrap items-center gap-2 border-b border-ink/5 pb-3">
                <select value={line.productId} onChange={(e) => updateLine(i, "productId", e.target.value)} className="flex-1 rounded-lg border border-ink/15 px-2 py-2 text-sm">
                  <option value="">اختار الكتاب</option>
                  {products.map((p) => <option key={p.id} value={p.id}>{p.name} ({p.price} ج)</option>)}
                </select>
                <input type="number" placeholder="الكمية" value={line.quantity} onChange={(e) => updateLine(i, "quantity", e.target.value)} className="w-20 rounded-lg border border-ink/15 px-2 py-2 text-sm" />
                <input type="number" step="0.01" placeholder="سعر الشراء بعد الخصم" value={line.costPrice} onChange={(e) => updateLine(i, "costPrice", e.target.value)} className="w-40 rounded-lg border border-ink/15 px-2 py-2 text-sm" />
                <button onClick={() => removeLine(i)} className="text-xs text-red-600">حذف</button>
              </div>
            ))}
            <button onClick={addLine} className="text-sm font-semibold text-brand-700 hover:underline">+ ضيف كتاب تاني</button>
            <textarea placeholder="ملاحظات (اسم المورد مثلاً)" value={notes} onChange={(e) => setNotes(e.target.value)} className="mt-3 w-full rounded-lg border border-ink/15 px-3 py-2 text-sm" rows={2} />
            {error && <p className="mt-2 text-sm text-red-600">{error}</p>}
            <button onClick={handleSubmit} disabled={isSubmitting} className="mt-3 rounded-full bg-clay px-6 py-2 text-sm font-semibold text-white disabled:opacity-50">
              {isSubmitting ? "جاري الحفظ..." : "حفظ الفاتورة"}
            </button>
          </div>
        )}

        <div className="mt-6 flex flex-col gap-3">
          {isLoading ? <p className="text-sm text-ink/50">جاري التحميل...</p> : invoices.map((inv) => (
            <div key={inv.id} className="rounded-xl2 border border-ink/10 bg-white p-4">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <span className="text-xs text-ink/50">{new Date(inv.createdAt).toLocaleDateString("ar-EG")}</span>
                <div className="flex items-center gap-3">
                  <span className="font-semibold text-brand-700">مكسب: {invoiceProfit(inv).toFixed(2)} ج</span>
                  <button onClick={() => remove(inv.id)} className="text-xs text-red-600 hover:underline">حذف</button>
                </div>
              </div>
              {inv.notes && <p className="mt-1 text-xs text-ink/50">{inv.notes}</p>}
              <div className="mt-2 flex flex-col gap-1">
                {inv.items.map((it) => (
                  <p key={it.id} className="text-sm text-ink/70">
                    {it.bookName} × {it.quantity} — شراء {it.costPrice} / بيع {it.sellingPrice}
                  </p>
                ))}
              </div>
            </div>
          ))}
        </div>
      </div>
    </main>
  );
}
