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
        className="relative w-full max-w-md rounded-2xl border border-zinc-800 bg-[#111114] p-6 shadow-2xl text-zinc-100"
        onClick={(e) => e.stopPropagation()}
      >
        <button
          type="button"
          onClick={handleClose}
          aria-label="Close notice"
          className="absolute top-4 right-4 p-1.5 rounded-lg text-zinc-400 hover:text-white hover:bg-zinc-800/80 transition-colors cursor-pointer"
        >
          <X size={16} />
        </button>

        <p className="text-xs font-medium text-zinc-400 mb-2">
          Paperino Update
        </p>

        <h2 className="text-xl font-semibold tracking-tight text-white mb-3 pr-6 leading-snug">
          Study materials are now{" "}
          <span className="text-amber-300 underline decoration-amber-400/50 underline-offset-4">
            free for everyone
          </span>
        </h2>

        <p className="text-sm text-zinc-300 leading-relaxed mb-4">
          All <strong className="text-white font-semibold">notes, previous year question papers, and exam guides</strong> can now be viewed and downloaded at{" "}
          <strong className="text-white font-semibold">₹0 with no login required</strong>.
        </p>

        <div className="space-y-2 mb-6 rounded-xl bg-zinc-900/80 border border-zinc-800/90 p-3.5 text-xs sm:text-[13px] text-zinc-300">
          <div className="flex items-start justify-between gap-3">
            <span className="font-medium text-white">Notes, PYQs &amp; Guides</span>
            <span className="shrink-0 font-semibold text-amber-300">Free (No Login)</span>
          </div>
          <div className="h-px bg-zinc-800" />
          <div className="flex items-start justify-between gap-3">
            <span className="font-medium text-white">GPA/CGPA, Challenges &amp; Pulse</span>
            <span className="shrink-0 font-semibold text-zinc-200">Free for all</span>
          </div>
          <div className="h-px bg-zinc-800" />
          <div className="flex items-start justify-between gap-3">
            <span className="font-medium text-zinc-300">AI Study &amp; Career Tools</span>
            <span className="shrink-0 font-semibold text-zinc-200">₹99 Premium</span>
          </div>
        </div>

        <div className="flex items-center gap-2.5">
          <Link
            href="/courses"
            onClick={handleClose}
            className="flex-1 inline-flex items-center justify-center px-4 py-2.5 rounded-xl bg-white hover:bg-zinc-200 text-zinc-950 text-sm font-semibold transition-colors"
          >
            Browse Materials
          </Link>
          <button
            type="button"
            onClick={handleClose}
            className="px-4 py-2.5 rounded-xl bg-zinc-900 hover:bg-zinc-800 border border-zinc-800 text-zinc-300 hover:text-white text-sm font-medium transition-colors cursor-pointer"
          >
            Close
          </button>
        </div>
      </div>
    </div>
  );
}
