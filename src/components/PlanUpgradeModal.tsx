"use client";

import { useEffect, useCallback } from "react";
import { usePlanGate, RequiredPlan } from "@/context/PlanGateContext";
import { BadgeIndianRupee, X, Lock, ArrowRight } from "lucide-react";
import Link from "next/link";

const PLAN_CONFIG: Record<RequiredPlan, {
  label: string;
  gradient: string;
  glow: string;
  border: string;
  iconBg: string;
  accessText: string;
}> = {
  plus: {
    label: "Plus",
    gradient: "from-purple-600 to-pink-500",
    glow: "shadow-sm",
    border: "border-purple-500/30",
    iconBg: "bg-purple-500/20",
    accessText: "Available with Plus, Pro, or Premium.",
  },
  pro: {
    label: "Pro",
    gradient: "from-blue-600 to-cyan-500",
    glow: "shadow-sm",
    border: "border-blue-500/30",
    iconBg: "bg-blue-500/20",
    accessText: "Available with Pro or Premium.",
  },
  premium: {
    label: "Premium",
    gradient: "from-amber-500 to-yellow-400",
    glow: "shadow-sm",
    border: "border-amber-500/30",
    iconBg: "bg-amber-500/20",
    accessText: "Available with Premium.",
  },
};

export default function PlanUpgradeModal() {
  const { gate, closePlanGate } = usePlanGate();
  const { isOpen, type, featureName, requiredPlan, currentPlan, limit, description } = gate;

  const handleKeyDown = useCallback((e: KeyboardEvent) => {
    if (e.key === "Escape") closePlanGate();
  }, [closePlanGate]);

  useEffect(() => {
    if (isOpen) {
      document.addEventListener("keydown", handleKeyDown);
      document.body.style.overflow = "hidden";
    }
    return () => {
      document.removeEventListener("keydown", handleKeyDown);
      document.body.style.overflow = "";
    };
  }, [isOpen, handleKeyDown]);

  if (!isOpen) return null;

  // Determine styling based on type and plan
  const config = type === "feature_lock" ? PLAN_CONFIG[requiredPlan] : PLAN_CONFIG["plus"]; // fallback style
  const limitBorder = "border-red-500/30";
  const limitGlow = "shadow-sm";
  const limitIconBg = "bg-red-500/20";
  const limitGradient = "from-red-500 to-orange-400";
  const displayPlanName = currentPlan ? currentPlan.toUpperCase() : "FREE";

  return (
    <div className="fixed inset-0 z-[9999] flex items-center justify-center p-4">
      {/* Backdrop */}
      <div
        className="absolute inset-0 bg-black/70 backdrop-blur-sm animate-[fadeIn_0.2s_ease-out]"
        onClick={closePlanGate}
      />

      {/* Modal */}
      <div
        className="relative w-full max-w-[380px] rounded-2xl border border-[#E5E7EB] bg-[#FFFFFF] shadow-lg animate-[modalIn_0.2s_ease-out]"
      >
        {/* Close Button */}
        <button
          onClick={closePlanGate}
          className="absolute top-3 right-3 p-1.5 rounded-full bg-[#FAFAFA] hover:bg-[#E5E7EB]/50 text-[#52525B] hover:text-[#111827] transition-all z-10 cursor-pointer"
          aria-label="Close"
        >
          <X size={16} />
        </button>

        {/* Content */}
        <div className="px-6 pt-7 pb-6 text-center">
          {/* Lock Icon */}
          <div className="inline-flex items-center justify-center w-14 h-14 rounded-full bg-[#F0F4F2] border border-[#1E3A2F]/15 mb-4">
            <Lock size={22} className="text-[#1E3A2F]" />
          </div>

          {/* Header */}
          {type === "limit_reached" ? (
            <>
              <div className="mb-2">
                <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-[#F0F4F2] border border-[#1E3A2F]/15 text-[#1E3A2F] text-xs font-semibold uppercase tracking-wider">
                  {displayPlanName} PLAN LIMIT REACHED
                </span>
              </div>
              <h3 className="font-serif text-2xl text-[#111827] mt-3 mb-2">
                Monthly Limit Exhausted
              </h3>
              <p className="text-sm text-[#52525B] leading-relaxed mb-6">
                You've used all {limit} {featureName} uses available on the {displayPlanName} plan this month. Upgrade your plan to continue using this feature.
              </p>
            </>
          ) : (
            <>
              <div className="mb-2">
                <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-[#F0F4F2] border border-[#1E3A2F]/15 text-[#1E3A2F] text-xs font-semibold">
                  <BadgeIndianRupee size={13} className="text-[#B8890D]" />
                  Paperino {config.label}
                </span>
              </div>
              <h3 className="font-serif text-2xl text-[#111827] mt-3 mb-1">
                {featureName}
              </h3>
              <p className="text-sm text-[#52525B] leading-relaxed mb-1">
                {description || `${featureName} is a ${config.label}-tier feature.`}
              </p>
              <p className="text-sm text-[#52525B] mb-6">
                {config.accessText}
              </p>
            </>
          )}

          {/* Buttons */}
          <div className="flex gap-3">
            <button
              onClick={closePlanGate}
              className="flex-1 px-4 py-2.5 rounded-lg bg-[#FFFFFF] hover:bg-[#FAFAFA] border border-[#E5E7EB] text-sm text-[#111827] font-medium transition-all cursor-pointer"
            >
              Maybe Later
            </button>
            <Link
              href="/pricing"
              onClick={closePlanGate}
              className="flex-1 inline-flex items-center justify-center gap-1.5 px-4 py-2.5 rounded-lg bg-[#1E3A2F] hover:bg-[#142921] text-white text-sm font-medium transition-all shadow-xs"
            >
              View Plans
              <ArrowRight size={14} />
            </Link>
          </div>
        </div>
      </div>

      {/* Animations */}
      <style jsx global>{`
        @keyframes fadeIn {
          from { opacity: 0; }
          to { opacity: 1; }
        }
        @keyframes modalIn {
          from {
            opacity: 0;
            transform: scale(0.95) translateY(10px);
          }
          to {
            opacity: 1;
            transform: scale(1) translateY(0);
          }
        }
      `}</style>
    </div>
  );
}
