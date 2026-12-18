"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { X } from "lucide-react";

const STORAGE_KEY = "paperino_free_materials_announcement_v1";

/**
 * Minimal, founder-style notice shown when visitors open Paperino,
 * with clean typographic highlights on the main student takeaways.
 */
export default function FreeLaunchAnnouncement() {
  const pathname = usePathname();
  const [open, setOpen] = useState(false);

  useEffect(() => {
    if (typeof window === "undefined") return;
    if (pathname?.startsWith("/admin")) return;
    try {
      if (!sessionStorage.getItem(STORAGE_KEY)) {
        setOpen(true);
      }
    } catch {
      setOpen(true);
    }
  }, [pathname]);

  const handleClose = () => {
    setOpen(false);
    try {
      sessionStorage.setItem(STORAGE_KEY, "1");
    } catch {}
  };

  if (!open) return null;

  return (
    <div
      className="fixed inset-0 z-[9999] flex items-center justify-center p-4 bg-black/65 backdrop-blur-xs animate-in fade-in duration-150"
      onClick={handleClose}
      role="dialog"
      aria-modal="true"
      aria-label="Paperino free access notice"
    >
      <div
        className="relative w-full max-w-md rounded-2xl border border-[#E5E7EB] bg-[#FFFFFF] p-6 shadow-lg text-[#111827]"
        onClick={(e) => e.stopPropagation()}
      >
        <button
          type="button"
          onClick={handleClose}
          aria-label="Close notice"
          className="absolute top-4 right-4 p-1.5 rounded-lg text-[#52525B] hover:text-[#111827] hover:bg-[#FAFAFA] transition-colors cursor-pointer"
        >
          <X size={16} />
        </button>

        <p className="inline-block text-xs font-semibold uppercase tracking-wider bg-[linear-gradient(110deg,#9E7600_0%,#D4AF37_50%,#A67C00_100%)] bg-clip-text text-transparent mb-2">
          Paperino Update
        </p>

        <h2 className="font-serif text-2xl sm:text-3xl text-[#111827] mb-3 pr-6 leading-snug">
          Study materials are now{" "}
          <span className="italic underline decoration-[#1E3A2F]/30 underline-offset-4">
            <span className="inline-block bg-[linear-gradient(120deg,#A67C00_0%,#E3B92B_32%,#F7D959_50%,#C89A0E_68%,#E8C33C_86%,#997000_100%)] bg-clip-text text-transparent">
              free
            </span>{" "}
            <span className="text-[#111827]">for everyone</span>
          </span>
        </h2>

        <p className="text-sm text-[#52525B] leading-relaxed mb-4">
          All <strong className="text-[#111827] font-medium">notes, previous year question papers, and exam guides</strong> can now be viewed and downloaded at{" "}
          <strong className="text-[#111827] font-medium">₹0 with no login required</strong>.
        </p>

        <div className="space-y-2.5 mb-6 rounded-xl bg-[#FAFAFA] border border-[#E5E7EB] p-3.5 text-xs sm:text-[13px] text-[#52525B]">
          <div className="flex items-start justify-between gap-3">
            <span className="font-medium text-[#111827]">Notes, PYQs &amp; Guides</span>
            <span className="shrink-0 font-semibold text-[#1E3A2F]">
              <span className="bg-[linear-gradient(110deg,#9E7600_0%,#D4AF37_50%,#A67C00_100%)] bg-clip-text text-transparent">Free</span>{" "}
              (No Login)
            </span>
          </div>
          <div className="h-px bg-[#E5E7EB]" />
          <div className="flex items-start justify-between gap-3">
            <span className="font-medium text-[#111827]">GPA/CGPA, Challenges &amp; Pulse</span>
            <span className="shrink-0 font-medium text-[#52525B]">
              <span className="font-semibold bg-[linear-gradient(110deg,#9E7600_0%,#D4AF37_50%,#A67C00_100%)] bg-clip-text text-transparent">Free</span>{" "}
              for all
            </span>
          </div>
          <div className="h-px bg-[#E5E7EB]" />
          <div className="flex items-start justify-between gap-3">
            <span className="font-medium text-[#111827]">AI Study &amp; Career Tools</span>
            <span className="shrink-0 font-medium text-[#52525B]">₹99 Premium</span>
          </div>
        </div>

        <div className="flex items-center gap-2.5">
          <Link
            href="/courses"
            onClick={handleClose}
            className="flex-1 inline-flex items-center justify-center px-4 py-2.5 rounded-lg bg-[#1E3A2F] hover:bg-[#142921] text-white text-sm font-medium transition-colors shadow-xs"
          >
            Browse Materials
          </Link>
          <button
            type="button"
            onClick={handleClose}
            className="px-4 py-2.5 rounded-lg bg-[#FFFFFF] hover:bg-[#FAFAFA] border border-[#E5E7EB] text-[#111827] text-sm font-medium transition-colors cursor-pointer"
          >
            Close
          </button>
        </div>
      </div>
    </div>
  );
}
