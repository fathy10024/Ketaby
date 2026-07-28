import Link from "next/link";

export default function NotFound() {
  return (
    <main className="flex min-h-screen flex-col items-center justify-center bg-page px-6 text-center">
      <p className="font-display text-6xl text-brand-700">٤٠٤</p>
      <h1 className="mt-4 font-display text-2xl text-ink">الصفحة دي مش موجودة</h1>
      <p className="mt-2 max-w-sm text-sm text-ink/60">
        ممكن الرابط غلط أو الصفحة اتشالت.
      </p>
      <Link
        href="/"
        className="mt-6 rounded-full bg-brand-600 px-6 py-2.5 text-sm font-semibold text-white hover:bg-brand-700"
      >
        الرجوع للرئيسية
      </Link>
    </main>
  );
}
