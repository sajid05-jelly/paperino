"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { Sparkles, X, CheckCircle2, ArrowRight } from "lucide-react";

const STORAGE_KEY = "paperino_free_materials_announcement_v1";

/**
 * Simple, dismissible launch announcement shown when students open Paperino,
 * highlighting ₹0 unlimited study materials with no login required.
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
      className="fixed inset-0 z-[9999] flex items-center justify-center p-4 bg-black/70 backdrop-blur-sm animate-in fade-in duration-200"
      onClick={handleClose}
      role="dialog"
      aria-modal="true"
      aria-label="Free study materials announcement"
    >
      <div
        className="relative w-full max-w-md rounded-3xl border border-purple-500/35 bg-[#0e091b]/95 p-6 shadow-2xl shadow-purple-950/50 text-white animate-in zoom-in-95 duration-200"
        onClick={(e) => e.stopPropagation()}
      >
        <button
          type="button"
          onClick={handleClose}
          aria-label="Close announcement"
          className="absolute top-4 right-4 p-1.5 rounded-full bg-white/5 hover:bg-white/15 text-gray-400 hover:text-white transition-colors cursor-pointer"
        >
          <X size={16} />
        </button>

        <div className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-emerald-500/15 border border-emerald-400/30 text-emerald-300 text-[10px] font-bold uppercase tracking-widest mb-3">
          <Sparkles size={12} />
          <span>New Update • Now Live</span>
        </div>

        <h2 className="text-xl sm:text-2xl font-extrabold tracking-tight text-white leading-snug mb-2">
          All Study Materials Are Now <span className="text-emerald-400">₹0 Free</span>
        </h2>

        <p className="text-xs sm:text-sm text-gray-300 leading-relaxed mb-4">
          No login. No subscription wall. Open any subject and view or download unlimited materials instantly via Google Drive.
        </p>

        <div className="space-y-2 mb-5 text-xs text-gray-200 bg-white/[0.03] border border-white/10 rounded-2xl p-3.5">
          <div className="flex items-center gap-2">
            <CheckCircle2 size={14} className="text-emerald-400 shrink-0" />
            <span>Unlimited Notes, PYQs &amp; Important Guides — ₹0</span>
          </div>
          <div className="flex items-center gap-2">
            <CheckCircle2 size={14} className="text-emerald-400 shrink-0" />
            <span>Free GPA / CGPA Calculators, Weekly Challenges &amp; Pulse</span>
          </div>
          <div className="flex items-center gap-2">
            <CheckCircle2 size={14} className="text-amber-400 shrink-0" />
            <span>All AI Study &amp; Placement Tools in ₹99 Premium</span>
          </div>
        </div>

        <div className="flex items-center gap-2.5">
          <Link
            href="/courses"
            onClick={handleClose}
            className="flex-1 inline-flex items-center justify-center gap-1.5 px-4 py-2.5 rounded-xl bg-gradient-to-r from-purple-600 to-fuchsia-600 hover:from-purple-500 hover:to-fuchsia-500 text-white text-xs sm:text-sm font-bold transition-all"
          >
            <span>Explore Materials</span>
            <ArrowRight size={15} />
          </Link>
          <button
            type="button"
            onClick={handleClose}
            className="px-4 py-2.5 rounded-xl bg-white/5 hover:bg-white/10 border border-white/10 text-gray-300 hover:text-white text-xs sm:text-sm font-semibold transition-colors cursor-pointer"
          >
            Exit
          </button>
        </div>
      </div>
    </div>
  );
}
