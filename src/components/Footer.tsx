"use client";

import Link from "next/link";
import Logo, { SantaLogoCap } from "@/components/Logo";

export default function Footer() {
  return (
    <footer className="w-full relative mt-auto border-t border-[#E5E7EB] bg-[#FFFFFF] z-10 py-10 px-4 sm:px-6 lg:px-8">
      <div className="mx-auto flex max-w-7xl flex-col items-center justify-between gap-8 md:flex-row relative z-10">
        <div className="flex flex-col items-center md:items-start gap-2.5">
          <div className="text-lg font-semibold tracking-tight text-[#111827] flex items-center gap-2.5">
            <span className="relative shrink-0">
              <SantaLogoCap className="w-8 h-[22px] absolute -top-2.5 -left-1 -rotate-12 z-20 drop-shadow-xs" />
              <span className="w-9 h-9 rounded-full bg-[#1E3A2F] text-white flex items-center justify-center shadow-xs overflow-hidden shrink-0 border border-[#D4AF37]/40">
                <Logo className="w-full h-full object-cover scale-[1.25] rounded-full" aria-hidden="true" />
              </span>
            </span>
            <span>Paperino</span>
          </div>
          <p className="text-xs text-[#52525B] max-w-xs text-center md:text-left leading-relaxed">
            Free study materials, previous year question papers, and academic utilities for university students.
          </p>
        </div>

        <div className="flex flex-wrap justify-center gap-5 md:gap-7 text-xs font-medium">
          {[
            { label: "About", href: "/about" },
            { label: "Blog", href: "/blog" },
            { label: "Advertise", href: "/advertise" },
            { label: "Contact", href: "/contact" },
            { label: "Privacy Policy", href: "/privacy" },
            { label: "Terms", href: "/terms" },
            { label: "Disclaimer", href: "/disclaimer" },
            { label: "Developer", href: "/developer" },
          ].map((link, i) => (
            <Link
              key={i}
              href={link.href}
              className="py-1 text-[#52525B] hover:text-[#B8890D] transition-colors duration-200 cursor-pointer"
            >
              {link.label}
            </Link>
          ))}
        </div>
      </div>

      {/* Copyright */}
      <div className="mx-auto max-w-7xl mt-8 pt-6 border-t border-[#E5E7EB] flex flex-col sm:flex-row items-center justify-between gap-3 relative z-10">
        <p className="text-xs text-[#52525B]">
          © {new Date().getFullYear()} Paperino Academic Portal. Built for university students.
        </p>
        <div className="flex items-center gap-5 text-xs text-[#52525B]">
          <span>2021 Regulation</span>
          <span>2026 Regulation</span>
        </div>
      </div>
    </footer>
  );
}
