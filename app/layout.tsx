import type { Metadata } from "next";
import { Cairo, Aref_Ruqaa } from "next/font/google";
import "./globals.css";
import WhatsappButton from "@/components/WhatsappButton";
import FloatingCartButton from "@/components/FloatingCartButton";

const bodyFont = Cairo({
  subsets: ["arabic", "latin"],
  weight: ["400", "500", "600", "700"],
  variable: "--font-body",
  display: "swap",
});

const displayFont = Aref_Ruqaa({
  subsets: ["arabic"],
  weight: ["400", "700"],
  variable: "--font-display",
  display: "swap",
});

export const metadata: Metadata = {
  title: "كتابي | كتبك الدراسية الخارجية في مكان واحد",
  description:
    "منصة كتابي لبيع الكتب الدراسية الخارجية أونلاين، مع إمكانية الاستلام من الفرع أو التوصيل للمنزل.",
  icons: {
    icon: "/images/Logo.jpeg",
    shortcut: "/images/Logo.jpeg",
    apple: "/images/Logo.jpeg",
  },
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="ar" dir="rtl" className={`${bodyFont.variable} ${displayFont.variable}`}>
      <body className="font-body antialiased">
        {children}
        <WhatsappButton />
        <FloatingCartButton/>
      </body>
    </html>
  );
}
