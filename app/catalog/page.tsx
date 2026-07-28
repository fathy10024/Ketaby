"use client";

import { useEffect, useState, useCallback, Suspense } from "react";
import { useSearchParams } from "next/navigation";
import Link from "next/link";
import CartLink from "@/components/CartLink";
import InlineAddToCart from "@/components/InlineAddToCart";
import { fetchWithTimeout } from "@/lib/fetchWithTimeout";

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
  imageUrl: string | null;
  book?: { subject: { name: string; grade: { name: string } }; publisher: { name: string } };
};

const STAGE_LABELS: Record<string, string> = {
  PRIMARY: "المرحلة الابتدائية",
  PREPARATORY: "المرحلة الإعدادية",
  SECONDARY: "المرحلة الثانوية",
};

export default function CatalogPage() {
  return (
    <Suspense fallback={null}>
      <CatalogContent />
    </Suspense>
  );
}

function CatalogContent() {
  const searchParams = useSearchParams();

  const [filtersData, setFiltersData] = useState<FiltersData | null>(null);
  const [products, setProducts] = useState<Product[]>([]);
  const [isLoading, setIsLoading] = useState(false);
  const [isLoggedIn, setIsLoggedIn] = useState(false);

  const [stage, setStage] = useState(searchParams.get("stage") || "");
  const [gradeId, setGradeId] = useState("");
  const [subjectId, setSubjectId] = useState("");
  const [search, setSearch] = useState("");
  const [filtersError, setFiltersError] = useState(false);
  const [productsError, setProductsError] = useState(false);

  // تحميل بيانات الفلاتر + التحقق من تسجيل الدخول مرة واحدة عند فتح الصفحة
  useEffect(() => {
    fetchWithTimeout("/api/catalog/filters")
      .then((res) => {
        if (!res.ok) throw new Error();
        return res.json();
      })
      .then(setFiltersData)
      .catch(() => setFiltersError(true));

    fetch("/api/auth/me")
      .then((r) => r.json())
      .then((d) => setIsLoggedIn(!!d.user))
      .catch(() => setIsLoggedIn(false));
  }, []);

  // مفيش كتب تظهر إلا لما المستخدم يختار مرحلة دراسية (أو يبحث بالاسم)
  const shouldShowProducts = !!stage || !!search;

  const fetchProducts = useCallback(() => {
    if (!shouldShowProducts) {
      setProducts([]);
      return;
    }

    setIsLoading(true);
    setProductsError(false);
    const params = new URLSearchParams();
    params.set("type", "BOOK");
    if (stage) params.set("stage", stage);
    if (gradeId) params.set("gradeId", gradeId);
    if (subjectId) params.set("subjectId", subjectId);
    if (search) params.set("search", search);

    fetchWithTimeout(`/api/products?${params.toString()}`)
      .then((res) => {
        if (!res.ok) throw new Error();
        return res.json();
      })
      .then((data) => setProducts(data.items || []))
      .catch(() => setProductsError(true))
      .finally(() => setIsLoading(false));
  }, [shouldShowProducts, stage, gradeId, subjectId, search]);

  useEffect(() => {
    fetchProducts();
  }, [fetchProducts]);

  const gradesForStage = stage && filtersData ? filtersData.stages[stage] || [] : [];
  const [filtersOpen, setFiltersOpen] = useState(true);
  const subjectsForGrade = gradesForStage.find((g) => g.id === gradeId)?.subjects || [];

  return (
    <main className="min-h-screen bg-page">
      <header className="border-b border-ink/10 bg-white">
        <div className="mx-auto flex max-w-6xl flex-col gap-3 px-6 py-4 sm:flex-row sm:items-center sm:justify-between sm:py-5">
          <Link href="/" className="font-display text-2xl text-brand-700">كتابي</Link>
          <div className="flex items-center gap-4">
            <input
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="ابحث عن كتاب..."
              className="w-full rounded-full border border-ink/15 px-4 py-2 text-sm outline-none focus:border-brand-500 sm:w-72"
            />
            <CartLink />
          </div>
        </div>
      </header>

      <div className="mx-auto flex max-w-6xl flex-col gap-8 px-6 py-8 md:flex-row">
        {/* الفلاتر */}
        <aside className="w-full shrink-0 md:w-64">
          <button
            onClick={() => setFiltersOpen((v) => !v)}
            className="mb-4 flex w-full items-center justify-between rounded-xl2 border border-ink/10 bg-white px-4 py-3 text-sm font-semibold text-ink md:hidden"
          >
            <span>الفلاتر</span>
            <span className="text-ink/40">{filtersOpen ? "▲" : "▼"}</span>
          </button>

          <h2 className="mb-4 hidden font-display text-lg text-ink md:block">الفلاتر</h2>

          <div className={`${filtersOpen ? "block" : "hidden"} md:block`}>
            {filtersData && (
              <>
                <div className="mb-5">
                  <p className="mb-2 text-sm font-semibold text-ink/70">المرحلة *</p>
                  <select
                    value={stage}
                    onChange={(e) => {
                      setStage(e.target.value);
                      setGradeId("");
                      setSubjectId("");
                    }}
                    className="w-full rounded-lg border border-ink/15 px-3 py-2 text-sm"
                  >
                    <option value="">اختار المرحلة أولاً</option>
                    {Object.keys(filtersData.stages).map((s) => (
                      <option key={s} value={s}>{STAGE_LABELS[s] || s}</option>
                    ))}
                  </select>
                </div>

                {stage && (
                  <div className="mb-5">
                    <p className="mb-2 text-sm font-semibold text-ink/70">الصف</p>
                    <select
                      value={gradeId}
                      onChange={(e) => {
                        setGradeId(e.target.value);
                        setSubjectId("");
                      }}
                      className="w-full rounded-lg border border-ink/15 px-3 py-2 text-sm"
                    >
                      <option value="">كل الصفوف</option>
                      {gradesForStage.map((g) => (
                        <option key={g.id} value={g.id}>{g.name}</option>
                      ))}
                    </select>
                  </div>
                )}

                {gradeId && subjectsForGrade.length > 0 && (
                  <div className="mb-5">
                    <p className="mb-2 text-sm font-semibold text-ink/70">المادة</p>
                    <select
                      value={subjectId}
                      onChange={(e) => setSubjectId(e.target.value)}
                      className="w-full rounded-lg border border-ink/15 px-3 py-2 text-sm"
                    >
                      <option value="">كل المواد</option>
                      {subjectsForGrade.map((s) => (
                        <option key={s.id} value={s.id}>{s.name}</option>
                      ))}
                    </select>
                  </div>
                )}
              </>
            )}
          </div>
        </aside>

        {/* شبكة المنتجات */}
        <section className="flex-1">
          {!shouldShowProducts ? (
            <div className="rounded-xl2 border border-dashed border-ink/20 bg-white p-10 text-center">
              <p className="text-3xl">📚</p>
              <p className="mt-3 text-sm text-ink/60">
                اختار المرحلة الدراسية من الفلاتر (أو ابحث بالاسم) عشان تشوف الكتب المتاحة.
              </p>
            </div>
          ) : isLoading ? (
            <p className="text-sm text-ink/50">جاري التحميل...</p>
          ) : productsError ? (
            <div className="rounded-xl2 border border-red-100 bg-red-50 p-6 text-center">
              <p className="text-sm text-red-700">تعذر تحميل المنتجات، ممكن يكون النت بطيء دلوقتي.</p>
              <button
                onClick={fetchProducts}
                className="mt-3 rounded-full bg-brand-600 px-5 py-2 text-sm font-semibold text-white hover:bg-brand-700"
              >
                حاول تاني
              </button>
            </div>
          ) : products.length === 0 ? (
            <p className="text-sm text-ink/50">مفيش كتب مطابقة للفلاتر دي دلوقتي.</p>
          ) : (
            <div className="grid grid-cols-2 gap-3 sm:gap-5 md:grid-cols-3">
              {products.map((p) => {
                const hasDiscount = p.discountPrice !== null && Number(p.discountPrice) < Number(p.price);
                return (
                  <div
                    key={p.id}
                    className="group relative rounded-xl2 border border-ink/10 bg-white p-4 transition-all duration-150 hover:-translate-y-0.5 hover:border-brand-500 hover:shadow-md"
                  >
                    <Link href={`/product/${p.id}`}>
                      <div className="mb-3 flex h-32 items-center justify-center overflow-hidden rounded-lg bg-brand-50 text-4xl">
                        {p.imageUrl ? (
                          // eslint-disable-next-line @next/next/no-img-element
                          <img src={p.imageUrl} alt={p.name} className="h-full w-full object-cover" />
                        ) : (
                          "📘"
                        )}
                      </div>
                      <h3 className="text-sm font-semibold text-ink line-clamp-2">{p.name}</h3>
                      <p className="mt-1 text-xs text-ink/50">
                        {p.book?.subject.grade.name} - {p.book?.publisher.name}
                      </p>
                      {hasDiscount ? (
                        <p className="mt-2 flex items-baseline gap-2">
                          <span className="font-semibold text-clay">{p.discountPrice} جنيه</span>
                          <span className="text-xs text-ink/40 line-through">{p.price} جنيه</span>
                        </p>
                      ) : (
                        <p className="mt-2 font-semibold text-brand-700">{p.price} جنيه</p>
                      )}
                    </Link>

                    <InlineAddToCart productId={p.id} stock={p.stock} isLoggedIn={isLoggedIn} />
                  </div>
                );
              })}
            </div>
          )}
        </section>
      </div>
    </main>
  );
}
