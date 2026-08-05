import Link from "next/link";
import { redirect } from "next/navigation";
import { getCurrentUser } from "@/lib/session";

export default async function AdminHomePage() {
  const user = await getCurrentUser();
  if (!user || user.role !== "ADMIN") redirect("/");

  return (
    <main className="min-h-screen bg-page">
      <header className="border-b border-ink/10 bg-white">
        <div className="mx-auto max-w-4xl px-6 py-5">
          <Link href="/" className="font-display text-2xl text-brand-700">كتابي - لوحة التحكم</Link>
        </div>
      </header>

      <div className="mx-auto max-w-4xl px-6 py-10">
        <div className="grid gap-5 md:grid-cols-3">
          <Link href="/admin/orders" className="rounded-xl2 border border-ink/10 bg-white p-6 hover:border-brand-500">
            <h2 className="font-display text-lg text-ink">إدارة الطلبات</h2>
            <p className="mt-2 text-sm text-ink/60">تأكيد الطلبات ومتابعة حالة التنفيذ.</p>
          </Link>
          <Link href="/admin/products" className="rounded-xl2 border border-ink/10 bg-white p-6 hover:border-brand-500">
            <h2 className="font-display text-lg text-ink">إدارة المنتجات</h2>
            <p className="mt-2 text-sm text-ink/60">إضافة كتب وأدوات، وتعديل الأسعار والمخزون.</p>
          </Link>
          <Link href="/admin/users" className="rounded-xl2 border border-ink/10 bg-white p-6 hover:border-brand-500">
            <h2 className="font-display text-lg text-ink">إدارة المستخدمين</h2>
            <p className="mt-2 text-sm text-ink/60">عرض كل العملاء وعدد طلباتهم، وتعيين مديرين.</p>
          </Link>


          <Link href="/admin/bookings" className="rounded-xl2 border border-ink/10 bg-white p-6 hover:border-brand-500">
            <h2 className="font-display text-lg text-ink">إدارة الطبات المحجوزة</h2>
            <p className="mt-2 text-sm text-ink/60">عرض كل العملاء وعدد طلباتهم، وتعيين مديرين.</p>
          </Link>
          <Link href="/admin/inventory" className="rounded-xl2 border border-ink/10 bg-white p-6 hover:border-brand-500">
            <h2 className="font-display text-lg text-ink">قائمة الجرد</h2>
          </Link>

          <Link href="/admin/invoices" className="rounded-xl2 border border-ink/10 bg-white p-6 hover:border-brand-500">
            <h2 className="font-display text-lg text-ink">الفواتير</h2>
          </Link>
        </div>
      </div>
    </main>
  );
}
