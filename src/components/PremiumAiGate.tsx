"use client";

import React from "react";
import Link from "next/link";
import { Crown, Loader2, Lock, LogIn } from "lucide-react";
import { useAuth } from "@/context/AuthContext";

export default function PremiumAiGate({
  toolName,
  children,
}: {
  toolName: string;
  children: React.ReactNode;
}) {
  const { user, plan, loading: authLoading } = useAuth();

  if (authLoading) {
    return (
      <div className="min-h-[60vh] flex flex-col items-center justify-center gap-3 text-gray-400">
        <Loader2 size={28} className="animate-spin text-purple-400" />
        <p className="text-sm">Checking access...</p>
      </div>
    );
  }

  if (!user) {
    return (
      <div className="min-h-[65vh] flex items-center justify-center px-4 py-16">
        <div className="max-w-md w-full rounded-3xl border border-white/10 bg-[#0d0818]/90 backdrop-blur-xl p-8 text-center shadow-sm">
          <div className="w-14 h-14 rounded-2xl bg-purple-500/15 border border-purple-400/30 flex items-center justify-center mx-auto mb-5">
            <LogIn size={24} className="text-purple-300" />
          </div>
          <h1 className="text-xl sm:text-2xl font-bold text-zinc-100 mb-2">
            Log in required
          </h1>
          <p className="text-sm text-gray-400 mb-6 leading-relaxed">
            Please log in to access <span className="text-white font-semibold">{toolName}</span>. AI tools are available exclusively for Paperino Premium (₹99) members.
          </p>
          <Link
            href="/login"
            className="inline-flex items-center justify-center gap-2 w-full py-3 px-5 rounded-xl bg-purple-600 hover:bg-purple-500 text-white font-bold text-sm transition-colors"
          >
            <LogIn size={16} />
            <span>Log in to Continue</span>
          </Link>
        </div>
      </div>
    );
  }

  if (plan !== "premium") {
    return (
      <div className="min-h-[65vh] flex items-center justify-center px-4 py-16">
        <div className="max-w-md w-full rounded-3xl border border-amber-400/30 bg-[#0d0818]/90 backdrop-blur-xl p-8 text-center shadow-sm">
          <div className="w-14 h-14 rounded-2xl bg-amber-500/15 border border-amber-400/30 flex items-center justify-center mx-auto mb-5">
            <Lock size={24} className="text-amber-300" />
          </div>
          <div className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-amber-500/15 border border-amber-400/30 text-amber-300 text-[11px] font-bold uppercase tracking-wider mb-3">
            <Crown size={12} />
            <span>Premium Only</span>
          </div>
          <h1 className="text-xl sm:text-2xl font-bold text-zinc-100 mb-2">
            Upgrade to Paperino Premium (₹99)
          </h1>
          <p className="text-sm text-gray-400 mb-6 leading-relaxed">
            <span className="text-white font-semibold">{toolName}</span> and all other AI tools are reserved for ₹99 Premium members with unlimited access. Study materials, GPA/CGPA, Challenges, and Pulse remain free for everyone.
          </p>
          <Link
            href="/pricing"
            className="inline-flex items-center justify-center gap-2 w-full py-3 px-5 rounded-xl bg-amber-400 hover:bg-amber-300 text-black font-extrabold text-sm transition-colors"
            style={{ color: "#000000" }}
          >
            <Crown size={16} className="text-black" />
            <span>Upgrade to Premium - ₹99/mo</span>
          </Link>
        </div>
      </div>
    );
  }

  return <>{children}</>;
}
