// زرار تواصل واتساب عام - ثابت في كل صفحات الموقع (مش بس وقت الدفع)
export default function WhatsappButton() {
  const phone = process.env.NEXT_PUBLIC_WHATSAPP_NUMBER;
  const message = "السلام عليكم، عندي استفسار بخصوص كتابي";
  const link = `https://wa.me/${phone}?text=${encodeURIComponent(message)}`;

  return (
    <a
      href={link}
      target="_blank"
      rel="noopener noreferrer"
      aria-label="تواصل معنا عبر واتساب"
      className="fixed bottom-6 left-6 z-50 flex h-14 w-14 items-center justify-center rounded-full bg-brand-600 text-2xl text-white shadow-lg transition hover:bg-brand-700"
    >
      💬
    </a>
  );
}
