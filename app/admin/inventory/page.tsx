"use client";

import { useEffect, useState } from "react";
import Link from "next/link";

type Item = { id: string; name: string; stock: number; price: string; isActive: boolean; sold: number };

export default function AdminInventoryPage() {
  const [items, setItems] = useState<Item[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [onlyUnsold, setOnlyUnsold] = useState(false);

  useEffect(() => {
    fetch("/api/admin/inventory").then((r) => r.json()).then((d) => setItems(d.items || [])).finally(() => setIsLoading(false));
  }, []);

  const visible = onlyUnsold ? items.filter((i) => i.sold === 0) : items;

  return (
    <main className="min-h-screen bg-page">
      <header className="border-b border-ink/10 bg-white">
        <div className="mx-auto max-w-4xl px-6 py-5">
          <Link href="/admin" className="font-display text-2xl text-brand-700">كتابي - المخزون</Link>
        </div>
      </header>

      <div className="mx-auto max-w-4xl px-6 py-10">
        <label className="mb-4 flex items-center gap-2 text-sm text-ink/70">
          <input type="checkbox" checked={onlyUnsold} onChange={(e) => setOnlyUnsold(e.target.checked)} />
          إظهار الكتب اللي لسه ماتباعتش خالص بس
        </label>

        {isLoading ? <p className="text-sm text-ink/50">جاري التحميل...</p> : (
          <div className="overflow-x-auto">
            <table className="w-full min-w-[500px] text-sm">
              <thead>
                <tr className="border-b border-ink/10 text-right text-ink/60">
                  <th className="py-2">الكتاب</th>
                  <th className="py-2">المخزون المتاح</th>
                  <th className="py-2">اللي اتباع</th>
                  <th className="py-2">الحالة</th>
                </tr>
              </thead>
              <tbody>
                {visible.map((i) => (
                  <tr key={i.id} className="border-b border-ink/5">
                    <td className="py-3 font-medium text-ink">{i.name}</td>
                    <td className="py-3">{i.stock}</td>
                    <td className="py-3">
                      {i.sold === 0 ? <span className="rounded-full bg-red-50 px-2 py-1 text-xs text-red-600">لسه ما اتباعش</span> : i.sold}
                    </td>
                    <td className="py-3">{i.isActive ? "متاح" : "متوقف"}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>
    </main>
  );
}
