"use client";

import { useState, useEffect } from "react";
import Link from "next/link";
import { Cookie, X, ShieldCheck } from "lucide-react";

export default function CookieConsent() {
  const [showBanner, setShowBanner] = useState(false);

  useEffect(() => {
    try {
      const consent = localStorage.getItem("paperino_cookie_consent");
      if (!consent) {
        // Small delay so it animates in cleanly after initial render
        const timer = setTimeout(() => setShowBanner(true), 1200);
        return () => clearTimeout(timer);
      }
    } catch {}
  }, []);

  const handleAccept = () => {
    try {
      localStorage.setItem("paperino_cookie_consent", "accepted");
    } catch {}
    setShowBanner(false);
  };

  const handleDecline = () => {
    try {
      localStorage.setItem("paperino_cookie_consent", "declined");
    } catch {}
    setShowBanner(false);
  };

  if (!showBanner) return null;

  return (
    <div className="fixed bottom-4 left-4 right-4 md:left-auto md:right-6 md:max-w-md z-50 animate-in fade-in slide-in-from-bottom-5 duration-500">
      <div className="p-5 rounded-2xl border border-[#E5E7EB] bg-[#FFFFFF] shadow-lg flex flex-col gap-3 relative overflow-hidden">
        <div className="flex items-start gap-3">
          <div className="w-9 h-9 rounded-xl bg-[#F0F4F2] border border-[#E5E7EB] flex items-center justify-center text-[#1E3A2F] shrink-0">
            <Cookie size={18} />
          </div>
          <div className="flex-1 pr-6">
            <h4 className="text-sm font-bold text-[#111827] flex items-center gap-1.5 mb-1">
              Cookie &amp; Privacy Notice
            </h4>
            <p className="text-xs text-[#52525B] leading-relaxed">
              We use cookies to enhance your experience, analyze student traffic, and support Google personalized services. Learn more in our{" "}
              <Link href="/privacy" className="text-[#1E3A2F] hover:underline underline-offset-2 font-medium">
                Privacy Policy
              </Link>.
            </p>
          </div>
          <button
            onClick={handleDecline}
            className="text-[#52525B] hover:text-[#111827] transition-colors p-1 cursor-pointer"
            aria-label="Dismiss cookie notice"
          >
            <X size={16} />
          </button>
        </div>

        <div className="flex items-center justify-end gap-2.5 pt-2 border-t border-[#E5E7EB]">
          <button
            onClick={handleDecline}
            className="px-3.5 py-1.5 rounded-lg text-xs font-semibold text-[#52525B] hover:text-[#111827] hover:bg-[#FAFAFA] transition-colors cursor-pointer"
          >
            Necessary Only
          </button>
          <button
            onClick={handleAccept}
            className="px-4 py-1.5 rounded-lg bg-[#1E3A2F] hover:bg-[#142921] text-white text-xs font-semibold transition-all shadow-sm cursor-pointer"
          >
            Accept All
          </button>
        </div>
      </div>
    </div>
  );
}
