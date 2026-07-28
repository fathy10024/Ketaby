// السعر الفعلي للمنتج: لو فيه خصم مفعّل (discountPrice) بيتحسب بيه،
// غير كده بيترجع السعر العادي. الدالة دي المرجع الوحيد لحساب السعر
// في كل مكان (السلة، الطلبات، العرض) عشان محدش ينسى يطبق الخصم بالغلط.
export function getEffectivePrice(product: { price: unknown; discountPrice: unknown | null }): number {
  if (product.discountPrice !== null && product.discountPrice !== undefined) {
    return Number(product.discountPrice);
  }
  return Number(product.price);
}
