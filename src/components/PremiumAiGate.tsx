"use client";

import React from "react";
import Link from "next/link";
import { BadgeIndianRupee, Loader2, Lock, LogIn } from "lucide-react";
import { useAuth } from "@/context/AuthContext";

export default function PremiumAiGate({
  toolName,
  children,
}: {
  toolName: string;
  children: React.ReactNode;
}) {
  const { user, plan, isAdmin, loading: authLoading } = useAuth();

  if (authLoading) {
    return (
      <div className="min-h-[60vh] flex flex-col items-center justify-center gap-3 text-[#52525B] bg-transparent">
        <Loader2 size={26} className="animate-spin text-[#1E3A2F]" />
        <p className="text-sm font-medium">Checking access...</p>
      </div>
    );
  }

  if (!user) {
    return (
      <div className="min-h-[65vh] flex items-center justify-center px-4 py-16 bg-transparent">
        <div className="max-w-md w-full rounded-2xl border border-[#E5E7EB] bg-[#FFFFFF] p-8 text-center shadow-sm">
          <div className="w-12 h-12 rounded-xl bg-[#F0F4F2] border border-[#1E3A2F]/15 flex items-center justify-center mx-auto mb-5">
            <LogIn size={20} className="text-[#1E3A2F]" />
          </div>
          <h1 className="font-serif text-2xl sm:text-3xl text-[#111827] mb-2">
            Log in required
          </h1>
          <p className="text-sm text-[#52525B] mb-6 leading-relaxed">
            Please log in to access <span className="text-[#111827] font-medium">{toolName}</span>. Study tools are included in Paperino Premium (₹99).
          </p>
          <Link
            href="/login"
            className="inline-flex items-center justify-center gap-2 w-full py-3 px-5 rounded-lg bg-[#1E3A2F] hover:bg-[#142921] text-white font-medium text-sm transition-colors shadow-xs"
          >
            <LogIn size={16} />
            <span>Log in to Continue</span>
          </Link>
        </div>
      </div>
    );
  }

  if (!isAdmin && plan !== "premium") {
    return (
      <div className="min-h-[65vh] flex items-center justify-center px-4 py-16 bg-transparent">
        <div className="max-w-md w-full rounded-2xl border border-[#E5E7EB] bg-[#FFFFFF] p-8 text-center shadow-sm">
          <div className="w-12 h-12 rounded-xl bg-[#F0F4F2] border border-[#1E3A2F]/15 flex items-center justify-center mx-auto mb-5">
            <Lock size={20} className="text-[#1E3A2F]" />
          </div>
          <div className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-[#F0F4F2] border border-[#1E3A2F]/15 text-[#1E3A2F] text-[11px] font-semibold uppercase tracking-wider mb-3">
            <BadgeIndianRupee size={13} className="text-[#B8890D]" />
            <span>Premium Only</span>
          </div>
          <h1 className="font-serif text-2xl sm:text-3xl text-[#111827] mb-2">
            Upgrade to Paperino Premium (₹99)
          </h1>
          <p className="text-sm text-[#52525B] mb-6 leading-relaxed">
            <span className="text-[#111827] font-medium">{toolName}</span> and other study tools are included in the ₹99 Premium plan. Study materials, GPA/CGPA, Challenges, and Pulse remain free for everyone.
          </p>
          <Link
            href="/pricing"
            className="inline-flex items-center justify-center gap-2 w-full py-3 px-5 rounded-lg bg-[#1E3A2F] hover:bg-[#142921] text-white font-medium text-sm transition-colors shadow-xs"
          >
            <BadgeIndianRupee size={16} className="text-[#F7D959]" />
            <span>Upgrade to Premium - ₹99/mo</span>
          </Link>
        </div>
      </div>
    );
  }

  return <>{children}</>;
}