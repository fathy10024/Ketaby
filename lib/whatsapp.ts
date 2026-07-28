// بناء رابط واتساب بيفتح شات مباشر مع رسالة جاهزة فيها تفاصيل الطلب
export function buildWhatsappOrderLink(params: {
  orderNumber: number;
  customerName: string;
  total: number;
}) {
  const phone = process.env.NEXT_PUBLIC_WHATSAPP_NUMBER;
  const message = `السلام عليكم، معايا طلب رقم #${params.orderNumber}\nالاسم: ${params.customerName}\nالإجمالي: ${params.total} جنيه\nهبعتلكم صورة التحويل دلوقتي.`;

  return `https://wa.me/${phone}?text=${encodeURIComponent(message)}`;
}

// تحويل رقم موبايل مصري محلي (01xxxxxxxxx) لصيغة دولية (20xxxxxxxxxx) مطلوبة لروابط واتساب
export function toEgyptInternationalPhone(localPhone: string): string {
  const digitsOnly = localPhone.replace(/\D/g, "");
  if (digitsOnly.startsWith("20")) return digitsOnly;
  if (digitsOnly.startsWith("0")) return `20${digitsOnly.slice(1)}`;
  return `20${digitsOnly}`;
}

// رابط واتساب لإبلاغ العميل إن طلبه بقى جاهز (للاستلام أو للتوصيل)
export function buildWhatsappReadyLink(params: {
  customerPhone: string;
  orderNumber: number;
  deliveryMethod: "PICKUP" | "DELIVERY";
  branchName?: string;
}) {
  const phone = toEgyptInternationalPhone(params.customerPhone);
  const message =
    params.deliveryMethod === "PICKUP"
      ? `السلام عليكم، طلبك رقم #${params.orderNumber} جاهز! تقدر تيجي تستلمه من ${params.branchName || "الفرع"} في أي وقت يناسبك.`
      : `السلام عليكم، طلبك رقم #${params.orderNumber} جاهز وهو في الطريق ليك دلوقتي.`;

  return `https://wa.me/${phone}?text=${encodeURIComponent(message)}`;
}
