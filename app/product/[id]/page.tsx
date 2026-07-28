import Link from "next/link";
import { notFound } from "next/navigation";
import { prisma, safeDb } from "@/lib/prisma";
import { getCurrentUser } from "@/lib/session";
import AddToCartButton from "@/components/AddToCartButton";
import CartLink from "@/components/CartLink";

export default async function ProductPage({ params }: { params: { id: string } }) {
  const product = await safeDb(() =>
    prisma.product.findUnique({
      where: { id: params.id },
      include: {
        book: { include: { subject: { include: { grade: true } }, publisher: true } },
      },
    })
  );
  const user = await getCurrentUser();

  if (!product || !product.isActive) notFound();

  return (
    <main className="min-h-screen bg-page">
      <header className="border-b border-ink/10 bg-white">
        <div className="mx-auto flex max-w-6xl items-center justify-between px-6 py-5">
          <Link href="/" className="font-display text-2xl text-brand-700">كتابي</Link>
          <CartLink />
        </div>
      </header>

      <div className="mx-auto max-w-4xl px-5 py-8 sm:px-6 sm:py-10">
        <Link href="/catalog" className="text-sm text-ink/50 hover:text-ink">
          ← الرجوع للكتالوج
        </Link>

        <div className="mt-6 grid gap-10 md:grid-cols-2">
          <div className="flex h-72 items-center justify-center overflow-hidden rounded-xl2 bg-brand-50 text-7xl">
            {product.imageUrl ? (
              // eslint-disable-next-line @next/next/no-img-element
              <img src={product.imageUrl} alt={product.name} className="h-full w-full object-cover" />
            ) : (
              "📘"
            )}
          </div>

          <div>
            <h1 className="font-display text-2xl text-ink">{product.name}</h1>

            <p className="mt-2 text-sm text-ink/60">
              {product.book?.subject.grade.name} - {product.book?.subject.name} - {product.book?.publisher.name}
            </p>

            {product.discountPrice && Number(product.discountPrice) < Number(product.price) ? (
              <p className="mt-6 flex items-baseline gap-3">
                <span className="font-display text-3xl text-clay">{product.discountPrice.toString()} جنيه</span>
                <span className="text-lg text-ink/40 line-through">{product.price.toString()} جنيه</span>
              </p>
            ) : (
              <p className="mt-6 font-display text-3xl text-brand-700">
                {product.price.toString()} جنيه
              </p>
            )}

            {product.stock > 0 ? (
              <p className="mt-1 text-sm text-brand-600">متوفر</p>
            ) : (
              <p className="mt-1 text-sm text-red-600">غير متوفر حاليًا</p>
            )}

            <AddToCartButton
              productId={product.id}
              inStock={product.stock > 0}
              stock={product.stock}
              isLoggedIn={!!user}
            />
          </div>
        </div>
      </div>
    </main>
  );
}
