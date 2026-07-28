"use client";

import { useState } from "react";

const links = [
  { href: "#stages", label: "المراحل الدراسية" },
  { href: "#how", label: "إزاي تطلب" },
];

export default function MobileNav() {
  const [isOpen, setIsOpen] = useState(false);

  return (
    <div className="md:hidden">
      <button
        onClick={() => setIsOpen((v) => !v)}
        aria-label="فتح القائمة"
        aria-expanded={isOpen}
        className="flex h-9 w-9 items-center justify-center rounded-full border border-ink/15 text-ink/70"
      >
        {isOpen ? "✕" : "☰"}
      </button>

      {isOpen && (
        <div className="absolute inset-x-0 top-full z-40 border-b border-ink/10 bg-white px-6 py-4 shadow-sm">
          <nav className="flex flex-col gap-4 text-sm font-medium text-ink/80">
            {links.map((link) => (
              <a
                key={link.href}
                href={link.href}
                onClick={() => setIsOpen(false)}
                className="hover:text-brand-700"
              >
                {link.label}
              </a>
            ))}
          </nav>
        </div>
      )}
    </div>
  );
}
