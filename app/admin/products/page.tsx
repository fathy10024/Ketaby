"use client";

import { useEffect, useState, FormEvent } from "react";
import Link from "next/link";

type Grade = { id: string; name: string; stage: string; subjects: { id: string; name: string }[] };
type FiltersData = {
  stages: Record<string, Grade[]>;
  publishers: { id: string; name: string }[];
};

type Product = {
  id: string;
  name: string;
  price: string;
  discountPrice: string | null;
  stock: number;
  isActive: boolean;
  imageUrl: string | null;
  book?: { subject: { name: string; grade: { name: string } }; publisher: { name: string } };
};

const STAGE_LABELS: Record<string, string> = {
  PRIMARY: "المرحلة الابتدائية",
  PREPARATORY: "المرحلة الإعدادية",
  SECONDARY: "المرحلة الثانوية",
};

export default function AdminProductsPage() {
  const [products, setProducts] = useState<Product[]>([]);
  const [filtersData, setFiltersData] = useState<FiltersData | null>(null);
  const [isLoading, setIsLoading] = useState(true);
  const [showAddForm, setShowAddForm] = useState(false);
  const [addError, setAddError] = useState<string | null>(null);
  const [isSubmitting, setIsSubmitting] = useState(false);

  const [showNewSubject, setShowNewSubject] = useState(false);
  const [newSubjectName, setNewSubjectName] = useState("");
  const [subjectError, setSubjectError] = useState<string | null>(null);
  const [isAddingSubject, setIsAddingSubject] = useState(false);

  const [showNewPublisher, setShowNewPublisher] = useState(false);
  const [newPublisherName, setNewPublisherName] = useState("");
  const [publisherError, setPublisherError] = useState<string | null>(null);
  const [isAddingPublisher, setIsAddingPublisher] = useState(false);

  const [discountBoxOpen, setDiscountBoxOpen] = useState(false);
  const [discountPercentage, setDiscountPercentage] = useState("");
  const [discountError, setDiscountError] = useState<string | null>(null);
  const [isApplyingDiscount, setIsApplyingDiscount] = useState(false);

  // الخصم يعتبر "مفعّل" لو أي كتاب عنده discountPrice محدد حاليًا
  const isDiscountActive = products.some((p) => p.discountPrice !== null);

  const [form, setForm] = useState({
    name: "",
    price: "",
    stock: "",
    imageUrl: "",
    stage: "",
    gradeId: "",
    subjectId: "",
    publisherId: "",
  });

  function loadProducts() {
    setIsLoading(true);
    fetch("/api/admin/products")
      .then((r) => r.json())
      .then((data) => setProducts(data.products || []))
      .finally(() => setIsLoading(false));
  }

  function loadFilters() {
    return fetch("/api/catalog/filters").then((r) => r.json()).then(setFiltersData);
  }

  useEffect(() => {
    loadProducts();
    loadFilters();
  }, []);

  async function handleAddSubject() {
    setSubjectError(null);
    if (!newSubjectName.trim()) {
      setSubjectError("اكتب اسم المادة الأول");
      return;
    }
    setIsAddingSubject(true);
    try {
      const res = await fetch("/api/admin/subjects", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ name: newSubjectName.trim(), gradeId: form.gradeId }),
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok) {
        setSubjectError(data.error || "تعذر إضافة المادة");
        return;
      }
      await loadFilters();
      setForm((prev) => ({ ...prev, subjectId: data.subject.id }));
      setNewSubjectName("");
      setShowNewSubject(false);
    } catch {
      setSubjectError("مش قادرين نوصل للسيرفر دلوقتي");
    } finally {
      setIsAddingSubject(false);
    }
  }

  async function handleAddPublisher() {
    setPublisherError(null);
    if (!newPublisherName.trim()) {
      setPublisherError("اكتب اسم دار النشر الأول");
      return;
    }
    setIsAddingPublisher(true);
    try {
      const res = await fetch("/api/admin/publishers", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ name: newPublisherName.trim() }),
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok) {
        setPublisherError(data.error || "تعذر إضافة دار النشر");
        return;
      }
      await loadFilters();
      setForm((prev) => ({ ...prev, publisherId: data.publisher.id }));
      setNewPublisherName("");
      setShowNewPublisher(false);
    } catch {
      setPublisherError("مش قادرين نوصل للسيرفر دلوقتي");
    } finally {
      setIsAddingPublisher(false);
    }
  }

  async function toggleActive(product: Product) {
    const previousProducts = products;
    setProducts((prev) =>
      prev.map((p) => (p.id === product.id ? { ...p, isActive: !p.isActive } : p))
    );
    try {
      const res = await fetch(`/api/admin/products/${product.id}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ isActive: !product.isActive }),
      });
      if (!res.ok) setProducts(previousProducts);
    } catch {
      setProducts(previousProducts);
    }
  }

  async function updateField(productId: string, field: "price" | "stock" | "imageUrl", value: number | string) {
    const previousProducts = products;
    setProducts((prev) =>
      prev.map((p) => {
        if (p.id !== productId) return p;
        if (field === "price") return { ...p, price: String(value) };
        if (field === "stock") return { ...p, stock: Number(value) };
        return { ...p, imageUrl: String(value) || null };
      })
    );
    try {
      const res = await fetch(`/api/admin/products/${productId}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ [field]: value }),
      });
      if (!res.ok) setProducts(previousProducts);
    } catch {
      setProducts(previousProducts);
    }
  }

  async function handleAddProduct(e: FormEvent) {
    e.preventDefault();
    setAddError(null);

    const price = Number(form.price);
    const stock = Number(form.stock);

    if (!Number.isFinite(price) || price <= 0) {
      setAddError("السعر لازم يكون رقم أكبر من صفر");
      return;
    }
    if (!Number.isFinite(stock) || stock < 0) {
      setAddError("الكمية لازم تكون رقم صحيح (صفر أو أكتر)");
      return;
    }

    setIsSubmitting(true);
    try {
      const res = await fetch("/api/admin/products", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          type: "BOOK",
          name: form.name,
          price,
          stock,
          imageUrl: form.imageUrl || undefined,
          subjectId: form.subjectId,
          publisherId: form.publisherId,
        }),
      });

      const data = await res.json().catch(() => ({}));

      if (!res.ok) {
        setAddError(data.error || "حصل خطأ، حاول تاني");
        return;
      }

      setShowAddForm(false);
      setForm({ name: "", price: "", stock: "", imageUrl: "", stage: "", gradeId: "", subjectId: "", publisherId: "" });
      loadProducts();
    } catch {
      setAddError("مش قادرين نوصل للسيرفر دلوقتي");
    } finally {
      setIsSubmitting(false);
    }
  }

  async function handleApplyDiscount() {
    setDiscountError(null);
    const percentage = Number(discountPercentage);

    if (!Number.isFinite(percentage) || percentage <= 0 || percentage > 90) {
      setDiscountError("اكتب نسبة صحيحة بين 1 و 90");
      return;
    }

    setIsApplyingDiscount(true);
    try {
      const res = await fetch("/api/admin/products/discount", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ percentage }),
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok) {
        setDiscountError(data.error || "تعذر تطبيق الخصم");
        return;
      }
      setDiscountBoxOpen(false);
      setDiscountPercentage("");
      loadProducts();
    } catch {
      setDiscountError("مش قادرين نوصل للسيرفر دلوقتي");
    } finally {
      setIsApplyingDiscount(false);
    }
  }

  async function handleClearDiscount() {
    setIsApplyingDiscount(true);
    try {
      const res = await fetch("/api/admin/products/discount", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ percentage: null }),
      });
      if (res.ok) loadProducts();
    } finally {
      setIsApplyingDiscount(false);
    }
  }

  const gradesForStage = form.stage && filtersData ? filtersData.stages[form.stage] || [] : [];
  const subjectsForGrade = gradesForStage.find((g) => g.id === form.gradeId)?.subjects || [];

  return (
    <main className="min-h-screen bg-page">
      <header className="border-b border-ink/10 bg-white">
        <div className="mx-auto max-w-5xl px-6 py-5">
          <Link href="/admin" className="font-display text-2xl text-brand-700">كتابي - الكتب</Link>
        </div>
      </header>

      <div className="mx-auto max-w-5xl px-6 py-10">
        <div className="flex flex-wrap items-center gap-3">
          <button
            onClick={() => setShowAddForm((v) => !v)}
            className="rounded-full bg-brand-600 px-5 py-2 text-sm font-semibold text-white hover:bg-brand-700"
          >
            {showAddForm ? "إلغاء" : "+ إضافة كتاب جديد"}
          </button>

          {isDiscountActive ? (
            <button
              onClick={handleClearDiscount}
              disabled={isApplyingDiscount}
              className="rounded-full bg-red-50 px-5 py-2 text-sm font-semibold text-red-700 hover:bg-red-100 disabled:opacity-50"
            >
              {isApplyingDiscount ? "جاري الإلغاء..." : "✕ إلغاء الخصم عن كل الكتب"}
            </button>
          ) : (
            <button
              onClick={() => setDiscountBoxOpen((v) => !v)}
              className="rounded-full bg-clay px-5 py-2 text-sm font-semibold text-white hover:opacity-90"
            >
              % تفعيل خصم عام على كل الكتب
            </button>
          )}
        </div>

        {discountBoxOpen && !isDiscountActive && (
          <div className="mt-4 flex flex-wrap items-end gap-3 rounded-xl2 border border-clay/30 bg-white p-5">
            <div>
              <label className="mb-1 block text-sm font-medium text-ink/80">نسبة الخصم %</label>
              <input
                type="number"
                min={1}
                max={90}
                placeholder="مثال: 10"
                value={discountPercentage}
                onChange={(e) => setDiscountPercentage(e.target.value)}
                className="w-32 rounded-lg border border-ink/15 px-3 py-2 text-sm"
              />
            </div>
            <button
              onClick={handleApplyDiscount}
              disabled={isApplyingDiscount}
              className="rounded-full bg-clay px-6 py-2.5 text-sm font-semibold text-white disabled:opacity-50"
            >
              {isApplyingDiscount ? "جاري التطبيق..." : "تطبيق الخصم على كل الكتب"}
            </button>
            {discountError && <p className="text-sm text-red-600">{discountError}</p>}
          </div>
        )}

        {isDiscountActive && (
          <p className="mt-3 text-sm text-brand-700">
            ✓ فيه خصم مفعّل دلوقتي على كل الكتب. دوس "إلغاء الخصم" لو عايز ترجع الأسعار الأصلية.
          </p>
        )}

        {showAddForm && filtersData && (
          <form onSubmit={handleAddProduct} className="mt-5 flex flex-col gap-3 rounded-xl2 border border-ink/10 bg-white p-6">
            <input required placeholder="اسم الكتاب" value={form.name}
              onChange={(e) => setForm({ ...form, name: e.target.value })}
              className="rounded-lg border border-ink/15 px-3 py-2 text-sm" />

            <div className="flex gap-3">
              <input required type="number" step="0.01" placeholder="السعر" value={form.price}
                onChange={(e) => setForm({ ...form, price: e.target.value })}
                className="w-1/2 rounded-lg border border-ink/15 px-3 py-2 text-sm" />
              <input required type="number" placeholder="الكمية المتاحة" value={form.stock}
                onChange={(e) => setForm({ ...form, stock: e.target.value })}
                className="w-1/2 rounded-lg border border-ink/15 px-3 py-2 text-sm" />
            </div>

            <div>
              <input placeholder="رابط صورة الكتاب (اختياري)" dir="ltr" value={form.imageUrl}
                onChange={(e) => setForm({ ...form, imageUrl: e.target.value })}
                className="w-full rounded-lg border border-ink/15 px-3 py-2 text-sm" />
              <p className="mt-1 text-xs text-ink/40">
                الصق رابط صورة من الإنترنت (مثلاً من Postimages أو أي موقع استضافة صور مجاني).
              </p>
            </div>

            <select required value={form.stage}
              onChange={(e) => setForm({ ...form, stage: e.target.value, gradeId: "", subjectId: "" })}
              className="rounded-lg border border-ink/15 px-3 py-2 text-sm">
              <option value="">اختار المرحلة</option>
              {Object.keys(filtersData.stages).map((s) => (
                <option key={s} value={s}>{STAGE_LABELS[s] || s}</option>
              ))}
            </select>

            {form.stage && (
              <select required value={form.gradeId}
                onChange={(e) => setForm({ ...form, gradeId: e.target.value, subjectId: "" })}
                className="rounded-lg border border-ink/15 px-3 py-2 text-sm">
                <option value="">اختار الصف</option>
                {gradesForStage.map((g) => (
                  <option key={g.id} value={g.id}>{g.name}</option>
                ))}
              </select>
            )}

            {form.gradeId && (
              <div>
                <select required value={form.subjectId}
                  onChange={(e) => setForm({ ...form, subjectId: e.target.value })}
                  className="w-full rounded-lg border border-ink/15 px-3 py-2 text-sm">
                  <option value="">
                    {subjectsForGrade.length === 0 ? "لا توجد مواد لهذا الصف بعد" : "اختار المادة"}
                  </option>
                  {subjectsForGrade.map((s) => (
                    <option key={s.id} value={s.id}>{s.name}</option>
                  ))}
                </select>

                {!showNewSubject ? (
                  <button
                    type="button"
                    onClick={() => setShowNewSubject(true)}
                    className="mt-1 text-xs font-semibold text-brand-700 hover:underline"
                  >
                    + إضافة مادة جديدة لهذا الصف
                  </button>
                ) : (
                  <div className="mt-2 flex flex-col gap-2 rounded-lg border border-ink/10 bg-brand-50/30 p-3">
                    <input
                      placeholder="اسم المادة (مثال: التربية الدينية)"
                      value={newSubjectName}
                      onChange={(e) => setNewSubjectName(e.target.value)}
                      className="rounded-lg border border-ink/15 px-3 py-2 text-sm"
                    />
                    <div className="flex items-center gap-2">
                      <button
                        type="button"
                        onClick={handleAddSubject}
                        disabled={isAddingSubject}
                        className="rounded-full bg-brand-600 px-4 py-1.5 text-xs font-semibold text-white disabled:opacity-50"
                      >
                        {isAddingSubject ? "جاري الإضافة..." : "إضافة المادة"}
                      </button>
                      <button
                        type="button"
                        onClick={() => { setShowNewSubject(false); setSubjectError(null); }}
                        className="text-xs text-ink/50 hover:underline"
                      >
                        إلغاء
                      </button>
                    </div>
                    {subjectError && <p className="text-xs text-red-600">{subjectError}</p>}
                  </div>
                )}
              </div>
            )}

            <div>
              <select required value={form.publisherId}
                onChange={(e) => setForm({ ...form, publisherId: e.target.value })}
                className="w-full rounded-lg border border-ink/15 px-3 py-2 text-sm">
                <option value="">اختار دار النشر</option>
                {filtersData.publishers.map((p) => (
                  <option key={p.id} value={p.id}>{p.name}</option>
                ))}
              </select>

              {!showNewPublisher ? (
                <button
                  type="button"
                  onClick={() => setShowNewPublisher(true)}
                  className="mt-1 text-xs font-semibold text-brand-700 hover:underline"
                >
                  + إضافة دار نشر جديدة
                </button>
              ) : (
                <div className="mt-2 flex flex-col gap-2 rounded-lg border border-ink/10 bg-brand-50/30 p-3">
                  <input
                    placeholder="اسم دار النشر"
                    value={newPublisherName}
                    onChange={(e) => setNewPublisherName(e.target.value)}
                    className="rounded-lg border border-ink/15 px-3 py-2 text-sm"
                  />
                  <div className="flex items-center gap-2">
                    <button
                      type="button"
                      onClick={handleAddPublisher}
                      disabled={isAddingPublisher}
                      className="rounded-full bg-brand-600 px-4 py-1.5 text-xs font-semibold text-white disabled:opacity-50"
                    >
                      {isAddingPublisher ? "جاري الإضافة..." : "إضافة دار النشر"}
                    </button>
                    <button
                      type="button"
                      onClick={() => { setShowNewPublisher(false); setPublisherError(null); }}
                      className="text-xs text-ink/50 hover:underline"
                    >
                      إلغاء
                    </button>
                  </div>
                  {publisherError && <p className="text-xs text-red-600">{publisherError}</p>}
                </div>
              )}
            </div>

            {addError && (
              <p className="rounded-lg bg-red-50 px-4 py-2 text-sm text-red-700">{addError}</p>
            )}

            <button
              type="submit"
              disabled={isSubmitting}
              className="mt-1 self-start rounded-full bg-clay px-6 py-2.5 text-sm font-semibold text-white disabled:opacity-50"
            >
              {isSubmitting ? "جاري الحفظ..." : "حفظ الكتاب"}
            </button>
          </form>
        )}

        <div className="mt-8">
          {isLoading ? (
            <p className="text-sm text-ink/50">جاري التحميل...</p>
          ) : (
          <div className="overflow-x-auto">
            <table className="w-full min-w-[600px] text-sm">
              <thead>
                <tr className="border-b border-ink/10 text-right text-ink/60">
                  <th className="py-2">الصورة</th>
                  <th className="py-2">الكتاب</th>
                  <th className="py-2">السعر</th>
                  <th className="py-2">المخزون</th>
                  <th className="py-2">الحالة</th>
                </tr>
              </thead>
              <tbody>
                {products.map((p) => (
                  <tr key={p.id} className="border-b border-ink/5">
                    <td className="py-3">
                      <div className="flex h-12 w-12 items-center justify-center overflow-hidden rounded-lg bg-brand-50 text-xl">
                        {p.imageUrl ? (
                          // eslint-disable-next-line @next/next/no-img-element
                          <img src={p.imageUrl} alt={p.name} className="h-full w-full object-cover" />
                        ) : (
                          "📘"
                        )}
                      </div>
                      <input
                        type="text"
                        dir="ltr"
                        placeholder="رابط صورة"
                        defaultValue={p.imageUrl || ""}
                        onBlur={(e) => updateField(p.id, "imageUrl", e.target.value)}
                        className="mt-1 w-28 rounded-lg border border-ink/15 px-2 py-1 text-[10px]"
                      />
                    </td>
                    <td className="py-3">
                      <span className="font-medium text-ink">{p.name}</span>
                      <span className="block text-xs text-ink/50">
                        {p.book?.subject.grade.name} - {p.book?.publisher.name}
                      </span>
                    </td>
                    <td className="py-3">
                      <input
                        type="number"
                        step="0.01"
                        defaultValue={p.price}
                        onBlur={(e) => updateField(p.id, "price", Number(e.target.value))}
                        className="w-20 rounded-lg border border-ink/15 px-2 py-1"
                      />
                      {p.discountPrice && (
                        <span className="mt-1 block text-[11px] font-semibold text-clay">
                          بعد الخصم: {p.discountPrice}
                        </span>
                      )}
                    </td>
                    <td className="py-3">
                      <input
                        type="number"
                        defaultValue={p.stock}
                        onBlur={(e) => updateField(p.id, "stock", Number(e.target.value))}
                        className="w-16 rounded-lg border border-ink/15 px-2 py-1"
                      />
                    </td>
                    <td className="py-3">
                      <button
                        onClick={() => toggleActive(p)}
                        className={`rounded-full px-3 py-1 text-xs font-semibold ${
                          p.isActive ? "bg-brand-50 text-brand-700" : "bg-red-50 text-red-600"
                        }`}
                      >
                        {p.isActive ? "متاح" : "متوقف"}
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
          )}
        </div>
      </div>
    </main>
  );
}
