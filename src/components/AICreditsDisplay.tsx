"use client";

import { useAuth } from "@/context/AuthContext";
import { ShieldCheck, Lock } from "lucide-react";
import Link from "next/link";
import { getMonthlyLimit, getCurrentMonthKey } from "@/lib/subscription";

interface AICreditsDisplayProps {
  tool: "pyq" | "ats" | "github";
}

export default function AICreditsDisplay({ tool }: AICreditsDisplayProps) {
  const { user, isAdmin, plan, userCredits } = useAuth();

  if (!user) return null;

  if (isAdmin) {
    return (
      <div className="flex items-center gap-2 px-4 py-1.5 rounded-lg bg-[#FFFFFF] border border-[#E5E7EB] text-[#1E3A2F] font-semibold text-xs shadow-xs w-fit mx-auto mt-3">
        <ShieldCheck size={13} className="text-[#D4AF37]" />
        <span>Admin Access · Unlimited Usage</span>
      </div>
    );
  }

  const featureKey = tool === "pyq" ? "pyqAnalyzer" : tool === "github" ? "githubIntelligence" : "ats";
  const limit = getMonthlyLimit(plan, featureKey);

  // Unlimited plans (Pro/Premium)
  if (limit === Infinity) {
    return (
      <div className="flex flex-col items-center mt-3 space-y-1">
        <div className="flex items-center gap-2 px-4 py-1.5 rounded-lg bg-[#FFFFFF] border border-[#E5E7EB] text-[#1E3A2F] font-semibold text-xs shadow-xs w-fit mx-auto">
          <ShieldCheck size={13} className="text-[#D4AF37]" />
          <span>{plan.toUpperCase()}: Unlimited Monthly Access</span>
        </div>
      </div>
    );
  }

  // Feature disabled for plan (e.g. PYQ on Free)
  if (limit <= 0) {
    return (
      <div className="flex flex-col items-center mt-3 space-y-2">
        <Link
          href="/pricing"
          className="flex items-center gap-2 px-4 py-1.5 rounded-full bg-[#FFFFFF] hover:border-[#1E3A2F] border border-[#E5E7EB] text-[#1E3A2F] font-semibold text-xs shadow-xs transition-all group"
        >
          <Lock size={13} className="text-[#1E3A2F]" />
          <span>Requires Paperino Premium (₹99)</span>
        </Link>
      </div>
    );
  }

  let used = 0;
  if (userCredits) {
    const currentMonth = getCurrentMonthKey();
    if (userCredits.lastResetDate === currentMonth) {
      used = tool === "pyq" ? (userCredits.pyqUsed || 0) : tool === "github" ? (userCredits.githubUsed || 0) : (userCredits.atsUsed || 0);
    }
  }

  const remaining = Math.max(0, limit - used);
  const isOutOfCredits = remaining === 0;

  return (
    <div className="flex flex-col items-center mt-3 space-y-2">
      <div
        className={`flex items-center gap-2 px-4 py-1.5 rounded-full border text-xs font-semibold transition-all shadow-xs ${
          isOutOfCredits
            ? "bg-red-50 border-red-200 text-red-700"
            : "bg-[#FFFFFF] border-[#E5E7EB] text-[#1E3A2F]"
        }`}
      >
        <span>
          {remaining} of {limit} monthly uses remaining ({plan.toUpperCase()})
        </span>
      </div>

      {isOutOfCredits && (
        <Link
          href="/pricing"
          className="text-[11px] text-[#1E3A2F] hover:text-[#B8890D] underline font-medium"
        >
          Need unlimited access? Upgrade to Premium
        </Link>
      )}
    </div>
  );
}
