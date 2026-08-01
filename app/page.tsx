import { getCurrentUser } from "@/lib/session";
import { prisma, safeDb, DatabaseUnavailableError } from "@/lib/prisma";
import LogoutButton from "@/components/LogoutButton";
import CartLink from "@/components/CartLink";
import MobileNav from "@/components/MobileNav";
import { redirect } from "next/navigation"; // ضيفها فوق مع باقي الـ imports

const stages = [
  { name: "المرحلة الابتدائية", note: "من الصف الأول حتى السادس", key: "PRIMARY" },
  { name: "المرحلة الإعدادية", note: "من الصف الأول حتى الثالث", key: "PREPARATORY" },
  { name: "المرحلة الثانوية", note: "من الصف الأول حتى الثالث", key: "SECONDARY" },
];

const valueProps = [
  {
    title: "كل الكتب في مكان واحد",
    text: "كل المراحل والمواد ودور النشر مجمّعة في مكان واحد، من غير ما تدور على أكتر من مكتبة.",
  },
  {
    title: "الأسعار واضحة من الأول",
    text: "تعرف سعر كل كتاب وكل أداة قبل ما تطلب، من غير مفاجآت.",
  },
  {
    title: "استلام أو توصيل",
    text: "اختار تستلم طلبك من الفرع، أو يوصلك لحد باب البيت.",
  },
];

const howItWorks = [
  { step: "١", title: "تصفح واختار", text: "ادخل على الكتالوج واختار الكتب اللي محتاجها." },
  { step: "٢", title: "أضف للسلة وأكّد", text: "راجع السلة، واختار الاستلام من الفرع أو التوصيل للمنزل." },
  { step: "٣", title: "ادفع بالطريقة اللي تريحك", text: "إنستا باي أونلاين، أو نقدًا عند الاستلام من الفرع." },
  { step: "٤", title: "تابع طلبك لحد ما يوصلك", text: "من صفحة طلباتي، تشوف حالة طلبك أول بأول." },
];

export default async function HomePage() {
  const user = await getCurrentUser();

if (!user) redirect("/register");
  const recentOrder = user
    ? await safeDb(
        () =>
          prisma.order.findFirst({
            where: { userId: user.id },
            orderBy: { createdAt: "desc" },
            include: { items: { include: { product: true } }, branch: true, deliveryAddress: true },
          }),
        6000
      ).catch((error) => {
        if (error instanceof DatabaseUnavailableError) return null;
        throw error;
      })
    : null;

  return (
    <main className="min-h-screen bg-page">
      {/* الهيدر */}
      <header className="relative mx-auto flex max-w-6xl items-center justify-between px-5 py-5 sm:px-6 sm:py-6">
        <div className="flex items-center gap-3">
          <MobileNav />
          <span className="font-display text-2xl text-brand-700 sm:text-3xl">كتابي</span>
        </div>
        <nav className="hidden gap-8 text-sm font-medium text-ink/80 md:flex">
          <a href="#stages" className="hover:text-brand-700">المراحل الدراسية</a>
          <a href="#how" className="hover:text-brand-700">إزاي تطلب</a>
        </nav>
        <div className="flex items-center gap-3 sm:gap-5">
          <CartLink />
          {user ? (
            <div className="flex items-center gap-3 sm:gap-4">
              <span className="hidden text-sm text-ink/70 sm:inline">أهلاً، {user.name}</span>
              <a href="/dashboard" className="text-sm font-medium text-ink/80 hover:text-brand-700">طلباتي</a>
              <LogoutButton />
            </div>
          ) : (
            <a
              href="/login"
              className="rounded-full bg-brand-600 px-5 py-2 text-sm font-semibold text-white hover:bg-brand-700"
            >
              سجّل دخولك
            </a>
          )}
        </div>
      </header>

      {/* الهيرو - بتصميم صفحة كراسة */}
      <section className="mx-auto max-w-6xl px-5 pb-10 pt-6 sm:px-6 sm:pb-16 sm:pt-8">
        <div className="grid items-center gap-8 md:grid-cols-2 md:gap-10">
          <div>
            <p className="mb-3 text-sm font-semibold tracking-wide text-clay">
              مكتبة العيلة أونلاين
            </p>
            <h1 className="font-display text-3xl leading-[1.3] text-ink sm:text-4xl md:text-5xl">
              كتب ابنك الدراسية الخارجية، من غير زحمة ولا وقوف في الطابور
            </h1>
            <p className="mt-5 max-w-md text-base leading-8 text-ink/70">
              تصفح، اطلب، وادفع أونلاين، واستلم من الفرع أو لحد باب البيت.
              كل حاجة محتاجها لسنة دراسية جديدة، في مكان واحد.
            </p>
            <div className="mt-8 flex flex-wrap gap-3 sm:gap-4">
              <a
                href="/catalog"
                className="rounded-full bg-clay px-6 py-3 text-sm font-semibold text-white hover:opacity-90"
              >
                ابدأ التسوق
              </a>
              <a
                href="#how"
                className="rounded-full border border-ink/20 px-6 py-3 text-sm font-semibold text-ink hover:border-ink/40"
              >
                إزاي المنصة شغالة؟
              </a>
            </div>
          </div>

          {/* كارت على هيئة صفحة كراسة: خطوط سطور + هامش أحمر + ثقوب سلك */}
          <div className="relative overflow-hidden rounded-xl2 border border-ink/10 bg-white p-8 shadow-sm">
            <div
              className="absolute inset-y-6 right-14 w-px bg-clay/50"
              aria-hidden
            />
            <div className="absolute right-6 top-6 flex flex-col gap-6" aria-hidden>
              {Array.from({ length: 6 }).map((_, i) => (
                <span key={i} className="h-2 w-2 rounded-full bg-ink/10" />
              ))}
            </div>

            {recentOrder ? (
              <div className="mr-20">
                <p className="mb-4 text-xs font-semibold text-clay">آخر طلب ليك - #{recentOrder.orderNumber}</p>
                <div className="flex flex-col gap-5">
                  {recentOrder.items.slice(0, 3).map((item) => (
                    <p key={item.id} className="border-b border-dashed border-ink/10 pb-4 text-sm text-ink/70">
                      {item.product.name} × {item.quantity}
                    </p>
                  ))}
                  <p className="pb-1 text-sm font-semibold text-ink">
                    {recentOrder.deliveryMethod === "PICKUP"
                      ? `الاستلام: ${recentOrder.branch?.name}`
                      : `التوصيل: ${recentOrder.deliveryAddress?.area}, ${recentOrder.deliveryAddress?.city}`}
                  </p>
                </div>
                <a href="/dashboard" className="mt-6 inline-block text-sm font-semibold text-brand-700 hover:underline">
                  تابع حالة الطلب ←
                </a>
              </div>
            ) : user ? (
              <div className="mr-20 flex flex-col items-start gap-4">
                <p className="text-sm text-ink/70">لسه معملتش أي طلب. جهّز شنطة المدرسة دلوقتي!</p>
                <a
                  href="/catalog"
                  className="rounded-full bg-brand-600 px-5 py-2 text-sm font-semibold text-white hover:bg-brand-700"
                >
                  ابدأ التسوق
                </a>
              </div>
            ) : (
              <div className="mr-20">
                <p className="mb-4 text-xs font-semibold text-ink/40">مثال لطلب حقيقي</p>
                <div className="flex flex-col gap-5">
                  {[
                    "شهر أغسطس: تجهيز كتب السنة الجديدة",
                    "كتب اللغة الإنجليزية - الصف الرابع",
                    "كتب الرياضيات والعلوم - نفس الصف",
                    "الاستلام: فرع الطرفاية",
                  ].map((line, i) => (
                    <p key={i} className="border-b border-dashed border-ink/10 pb-4 text-sm text-ink/70">
                      {line}
                    </p>
                  ))}
                </div>
              </div>
            )}
          </div>
        </div>
      </section>

      {/* المراحل الدراسية */}
      <section id="stages" className="border-y border-ink/10 bg-white py-10 sm:py-16">
        <div className="mx-auto max-w-6xl px-5 sm:px-6">
          <h2 className="font-display text-2xl text-ink">اختار المرحلة الدراسية</h2>
          <div className="mt-8 grid gap-5 md:grid-cols-3">
            {stages.map((s) => (
              <a
                key={s.name}
                href={`/catalog?stage=${s.key}`}
                className="rounded-xl2 border border-ink/10 bg-white p-6 transition-all duration-150 hover:-translate-y-0.5 hover:border-brand-500 hover:shadow-md"
              >
                <h3 className="text-lg font-semibold text-ink">{s.name}</h3>
                <p className="mt-2 text-sm text-ink/60">{s.note}</p>
              </a>
            ))}
          </div>
        </div>
      </section>



      {/* ليه كتابي */}
      <section className="mx-auto max-w-6xl px-5 py-10 sm:px-6 sm:py-16">
        <div className="grid gap-8 md:grid-cols-3">
          {valueProps.map((v) => (
            <div key={v.title}>
              <h3 className="font-display text-xl text-brand-700">{v.title}</h3>
              <p className="mt-3 text-sm leading-7 text-ink/70">{v.text}</p>
            </div>
          ))}
        </div>
      </section>

      {/* إزاي المنصة شغالة */}
      <section id="how" className="border-t border-ink/10 bg-white py-10 sm:py-16">
        <div className="mx-auto max-w-6xl px-5 sm:px-6">
          <h2 className="font-display text-2xl text-ink">إزاي المنصة شغالة؟</h2>
          <div className="mt-8 grid gap-6 md:grid-cols-4">
            {howItWorks.map((s) => (
              <div key={s.step}>
                <span className="flex h-11 w-11 items-center justify-center rounded-full bg-clay/10 font-display text-xl text-clay">
                  {s.step}
                </span>
                <h3 className="mt-3 text-base font-semibold text-ink">{s.title}</h3>
                <p className="mt-1 text-sm leading-6 text-ink/60">{s.text}</p>
              </div>
            ))}
          </div>
        </div>
      </section>

      <footer className="border-t border-ink/10 py-8 text-center text-sm text-ink/50">
        © {new Date().getFullYear()} كتابي - جميع الحقوق محفوظة
      </footer>
    </main>
  );
}
