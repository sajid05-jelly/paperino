"use client";

import React, { useState, useEffect } from "react";
import Link from "next/link";
import { useAuth } from "@/context/AuthContext";
import { 
  Check, 
  X, 
  Heart, 
  ShieldCheck, 
  Crown, 
  Zap, 
  ArrowRight,
  HelpCircle,
  Clock,
  Layers
} from "lucide-react";
import { PlanType } from "@/lib/subscription";
import { isSpecialOfferActive, getOfferRemainingTime, PREMIUM_OFFER } from "@/lib/premiumOffer";
import AlpineContourSvg from "@/components/AlpineContourSvg";

interface PlanItem {
  id: PlanType;
  name: string;
  price: string;
  period: string;
  badge?: string;
  tagline: string;
  popular?: boolean;
  features: { name: string; enabled: boolean; highlight?: boolean }[];
  cta: string;
}

let razorpayPromise: Promise<boolean> | null = null;

export default function PricingPage() {
  const { user, plan, isContributorPlus, uploads } = useAuth();
  const [billingNotice, setBillingNotice] = useState<string | null>(null);

  const [now, setNow] = useState<number>(Date.now());
  useEffect(() => {
    const timer = setInterval(() => setNow(Date.now()), 1000);
    return () => clearInterval(timer);
  }, []);

  const offerActive = isSpecialOfferActive(now);
  const remaining = getOfferRemainingTime(now);

  const plans: PlanItem[] = [
    {
      id: "free",
      name: "Free",
      price: "₹0",
      period: "forever",
      tagline: "Unlimited study material & PYQ downloads for every student, plus essential tools.",
      features: [
        { name: "Downloads: UNLIMITED (Free Forever)", enabled: true, highlight: true },
        { name: "In-browser PDF Preview", enabled: true },
        { name: "GPA Calculator", enabled: true },
        { name: "CGPA Calculator", enabled: true },
        { name: "Challenges & Weekly Leaderboards", enabled: true },
        { name: "Paperino Pulse", enabled: true },
        { name: "Attendance Shield (Paperino Labs)", enabled: true },
        { name: "Upload Materials: UNLIMITED", enabled: true },
        { name: "ATS Resume Checker (Premium ₹99)", enabled: false },
        { name: "GitHub Intelligence (Premium ₹99)", enabled: false },
        { name: "PYQ Analyzer", enabled: false },
        { name: "Exam Emergency Mode", enabled: false },
        { name: "Internship DNA", enabled: false },
        { name: "YouTube Study AI", enabled: false },
      ],
      cta: plan === "free" ? "Current Plan" : "Included",
    },
    {
      id: "premium",
      name: "Paperino Premium",
      price: offerActive ? "₹79" : "₹99",
      period: "per month",
      badge: offerActive ? PREMIUM_OFFER.BADGE_TEXT : "ALL UNLOCKED",
      tagline: "The complete Paperino experience with zero limits on all features.",
      features: [
        { name: "ALL Features UNLOCKED", enabled: true, highlight: true },
        { name: "ALL Usage Limits UNLIMITED", enabled: true, highlight: true },
        { name: "Downloads: UNLIMITED", enabled: true },
        { name: "PYQ Analyzer: UNLIMITED", enabled: true },
        { name: "ATS Resume Checker: UNLIMITED", enabled: true },
        { name: "Exam Emergency: UNLIMITED", enabled: true },
        { name: "GitHub Intelligence: UNLIMITED", enabled: true },
        { name: "Internship DNA: UNLIMITED", enabled: true },
        { name: "YouTube Study AI: UNLIMITED", enabled: true },
        { name: "Profile Companions: ENABLED", enabled: true, highlight: true },
        { name: "Premium Avatar Badges: ENABLED", enabled: true, highlight: true },
        { name: "Profile Frames & Themes: UNLOCKED", enabled: true },
        { name: "Priority Support & Early Access", enabled: true },
      ],
      cta: plan === "premium" ? "Current Plan" : offerActive ? "Claim Special Offer (₹79)" : "Choose Premium",
    },
  ];

  const [isLoadingPlan, setIsLoadingPlan] = useState<string | null>(null);
  const loadRazorpay = () => {
    if (typeof window !== "undefined" && (window as any).Razorpay) {
      return Promise.resolve(true);
    }
    
    if (razorpayPromise) {
      return razorpayPromise;
    }

    razorpayPromise = new Promise((resolve) => {
      const script = document.createElement("script");
      script.src = "https://checkout.razorpay.com/v1/checkout.js";
      script.onload = () => resolve(true);
      script.onerror = () => {
        razorpayPromise = null; // allow retrying if it fails
        resolve(false);
      };
      document.body.appendChild(script);
    });

    return razorpayPromise;
  };

  const handlePlanClick = async (selectedPlan: PlanItem) => {
    if (isLoadingPlan !== null) {
      return;
    }
    if (selectedPlan.id === plan) {
      setBillingNotice("You are already on this plan!");
      window.scrollTo({ top: 0, behavior: 'smooth' });
      return;
    }
    if (selectedPlan.id === "plus" && isContributorPlus) {
      setBillingNotice("You already have Plus features for free as a Contributor!");
      window.scrollTo({ top: 0, behavior: 'smooth' });
      return;
    }
    if (selectedPlan.id === "free") return; // cannot subscribe to free

    if (!user) {
      setBillingNotice("Please login to subscribe to a plan.");
      window.scrollTo({ top: 0, behavior: 'smooth' });
      return;
    }

    setIsLoadingPlan(selectedPlan.id);
    setBillingNotice(null);

    try {
      const isLoaded = await loadRazorpay();
      if (!isLoaded) {
        setBillingNotice("Failed to load Razorpay SDK. Please check your connection.");
        setIsLoadingPlan(null);
        return;
      }

      const idToken = await user.getIdToken();
      const res = await fetch("/api/razorpay/subscription", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          "Authorization": `Bearer ${idToken}`
        },
        body: JSON.stringify({ plan: selectedPlan.id })
      });

      const data = await res.json();
      if (!res.ok) {
        throw new Error(data.error || "Failed to create subscription");
      }

      const options = {
        key: data.keyId,
        subscription_id: data.subscriptionId,
        name: "Paperino",
        description: selectedPlan.name,
        image: "https://www.paperino.site/logo-final.png",
        handler: async function (response: any) {
          setBillingNotice(`Payment successful! Activating your ${selectedPlan.name} plan... Please wait.`);
          try {
            const idToken = await user.getIdToken();
            const verifyRes = await fetch("/api/razorpay/verify", {
              method: "POST",
              headers: {
                "Content-Type": "application/json",
                "Authorization": `Bearer ${idToken}`
              },
              body: JSON.stringify({
                razorpay_payment_id: response.razorpay_payment_id,
                razorpay_subscription_id: response.razorpay_subscription_id || data.subscriptionId,
                razorpay_signature: response.razorpay_signature,
                plan: selectedPlan.id
              })
            });
            // Force refresh token to get latest claims if Firestore failed
            await user.getIdToken(true);
            
            if (verifyRes.ok) {
              setBillingNotice(`Activation complete! Welcome to Paperino ${selectedPlan.name}.`);
            } else {
               setBillingNotice(`Activation verified. Reloading...`);
            }
          } catch(e) {
             console.error("Verification error", e);
          }
          setTimeout(() => window.location.reload(), 2000);
        },
        prefill: {
          name: user.displayName || "",
          email: user.email || "",
          contact: user.phoneNumber || "",
        },
        theme: {
          color: "#8b5cf6"
        }
      };

      const rzp = new (window as any).Razorpay(options);
      rzp.on("payment.failed", function (response: any) {
        setBillingNotice("Payment failed or was cancelled. Please try again.");
        window.scrollTo({ top: 0, behavior: 'smooth' });
      });
      rzp.open();
    } catch (err: any) {
      console.error("Subscription Error:", err);
      const msg = err.message || "Something went wrong.";
      setBillingNotice(msg);
      window.scrollTo({ top: 0, behavior: 'smooth' });
    } finally {
      setIsLoadingPlan(null);
    }
  };

  return (
    <div className="min-h-screen bg-transparent text-[#111827] pt-16 pb-20 px-4 sm:px-6 relative overflow-hidden">
      <div className="relative z-10 max-w-6xl mx-auto space-y-14">
        <div className="text-center max-w-3xl mx-auto space-y-4">
          <p className="text-[11px] font-semibold uppercase tracking-[0.16em] bg-[linear-gradient(110deg,#9E7600_0%,#D4AF37_50%,#A67C00_100%)] bg-clip-text text-transparent">
            Transparent, Student-Friendly Plans
          </p>

          <h1 className="font-serif text-4xl sm:text-5xl md:text-6xl text-[#111827] tracking-tight leading-tight">
            Student Plans Built for <span className="italic inline-block pr-1.5 bg-[linear-gradient(120deg,#A67C00_0%,#E3B92B_32%,#F7D959_50%,#C89A0E_68%,#E8C33C_86%,#997000_100%)] bg-clip-text text-transparent">Semester Exams &amp; Placements</span>
          </h1>

          <p className="text-sm sm:text-base text-[#52525B] leading-relaxed max-w-xl mx-auto">
            Choose a plan that fits your semester. Free forever for essential tools, or upgrade for unlimited AI tools and emergency exam assistance.
          </p>

          {user && (
            <div className="pt-2">
              <span className="text-xs text-[#52525B] bg-[#FFFFFF] border border-[#E5E7EB] px-4 py-1.5 rounded-full inline-flex items-center gap-2 shadow-xs">
                <span>Signed in as <strong className="text-[#111827]">{user.email}</strong></span>
                <span className="w-1.5 h-1.5 rounded-full bg-[#1E3A2F]" />
                <span className="capitalize text-[#1E3A2F] font-semibold">Current Plan: {plan === "free" ? "Free" : `Paperino ${plan.toUpperCase()}`}</span>
                {isContributorPlus && (
                  <span className="text-[#1E3A2F] font-semibold">(Free Plus Contributor)</span>
                )}
              </span>
            </div>
          )}
        </div>

        {billingNotice && (
          <div className="max-w-2xl mx-auto p-4 rounded-xl bg-[#F0F4F2] border border-[#1E3A2F]/20 text-[#1E3A2F] text-sm text-center shadow-xs animate-in fade-in duration-200 flex items-center justify-between gap-4">
            <div className="flex items-center gap-2 mx-auto">
              <Clock size={16} className="text-[#1E3A2F] shrink-0" />
              <span>{billingNotice}</span>
            </div>
            <button
              onClick={() => setBillingNotice(null)}
              className="text-[#52525B] hover:text-[#111827] text-xs font-semibold px-2 py-1 bg-[#FFFFFF] rounded-md border border-[#E5E7EB]"
            >
              ✕
            </button>
          </div>
        )}

        <div className="grid grid-cols-1 md:grid-cols-2 gap-6 max-w-4xl mx-auto">
          {plans.map((p) => {
            const isCurrent = plan === p.id;
            const isContribPlusCard = p.id === "plus" && isContributorPlus && plan === "plus";
            const isSpecialOffer = p.id === "premium" && offerActive;
            const isPremiumCard = p.id === "premium";

            return (
              <div
                key={p.id}
                className={`relative rounded-2xl p-6 sm:p-8 flex flex-col justify-between transition-colors duration-200 overflow-hidden ${
                  isPremiumCard
                    ? "bg-[#1E3A2F] text-white border border-[#142921] shadow-md"
                    : "bg-[#FFFFFF] text-[#111827] border border-[#E5E7EB] hover:border-gray-300 shadow-xs"
                }`}
              >
                {p.badge && (
                  <div className="relative z-10 mb-4 flex justify-start">
                    <span
                      className="text-[10px] font-semibold uppercase tracking-wider px-3 py-1 rounded-full flex items-center gap-1.5 bg-[#FFFFFF]/15 text-white border border-white/20"
                    >
                      {isSpecialOffer ? (
                        <span>SPECIAL OFFER – 48 HOURS ONLY</span>
                      ) : (
                        <span>{p.badge}</span>
                      )}
                    </span>
                  </div>
                )}

                <div className="relative z-10">
                  <div className="mb-4">
                    <h3 className={`text-xl font-semibold mb-1 flex items-center justify-between ${isPremiumCard ? "text-white" : "text-[#111827]"}`}>
                      <span>{p.name}</span>
                      {isSpecialOffer && (
                        <span className="text-[10px] font-semibold text-[#1E3A2F] bg-[#FFFFFF] px-2 py-0.5 rounded-full">
                          48H ONLY
                        </span>
                      )}
                    </h3>
                    <p className={`text-xs min-h-[32px] leading-relaxed ${isPremiumCard ? "text-white/80" : "text-[#52525B]"}`}>{p.tagline}</p>
                  </div>

                  {isSpecialOffer ? (
                    <div className="mb-6 pb-6 border-b border-white/15">
                      <div className="flex items-baseline gap-2">
                        <span className="font-serif text-5xl text-white tracking-tight">
                          ₹79
                        </span>
                        <span className="text-lg text-white/50 line-through font-normal">
                          ₹99
                        </span>
                        <span className="text-xs text-white/75 font-medium">/{p.period}</span>
                      </div>
                      <div className="mt-2 flex items-center gap-1.5">
                        <span className="px-2 py-0.5 rounded-full bg-white/15 text-white text-[10px] font-semibold uppercase tracking-wide border border-white/20">
                          Save ₹20 (20% OFF)
                        </span>
                      </div>

                      {/* Live Countdown Timer */}
                      <div className="mt-3.5 p-2.5 rounded-xl bg-[#142921] border border-white/15 flex items-center justify-between">
                        <div className="flex items-center gap-1.5 text-white/90 text-[11px] font-medium">
                          <Clock size={13} className="text-white/80 shrink-0" />
                          <span>Ends in:</span>
                        </div>
                        <div className="flex items-center gap-1 font-mono text-xs font-semibold text-white">
                          <span className="bg-[#1E3A2F] px-1.5 py-0.5 rounded border border-white/15">{String(remaining.hours).padStart(2, "0")}h</span>
                          <span>:</span>
                          <span className="bg-[#1E3A2F] px-1.5 py-0.5 rounded border border-white/15">{String(remaining.minutes).padStart(2, "0")}m</span>
                          <span>:</span>
                          <span className="bg-[#1E3A2F] px-1.5 py-0.5 rounded border border-white/15">{String(remaining.seconds).padStart(2, "0")}s</span>
                        </div>
                      </div>
                    </div>
                  ) : (
                    <div className={`mb-6 flex items-baseline gap-1.5 pb-6 border-b ${isPremiumCard ? "border-white/15" : "border-[#E5E7EB]"}`}>
                      <span className={`font-serif text-5xl tracking-tight ${isPremiumCard ? "text-white" : "text-[#111827]"}`}>{p.price}</span>
                      <span className={`text-xs font-medium ${isPremiumCard ? "text-white/75" : "text-[#52525B]"}`}>/{p.period}</span>
                    </div>
                  )}

                  <ul className="space-y-3 mb-8 text-xs">
                    {p.features.map((feat, idx) => (
                      <li
                        key={idx}
                        className={`flex items-start gap-2.5 ${
                          feat.enabled
                            ? feat.highlight
                              ? isPremiumCard
                                ? "text-white font-semibold"
                                : "text-[#1E3A2F] font-semibold"
                              : isPremiumCard
                                ? "text-white/90"
                                : "text-[#111827]"
                            : isPremiumCard
                              ? "text-white/40 line-through"
                              : "text-[#52525B]/60 line-through"
                        }`}
                      >
                        {feat.enabled ? (
                          <div className={`w-4 h-4 rounded-full flex items-center justify-center shrink-0 mt-0.5 ${
                            isPremiumCard
                              ? "bg-white/20 text-white"
                              : "bg-[#F0F4F2] text-[#1E3A2F]"
                          }`}>
                            <Check size={11} strokeWidth={3} />
                          </div>
                        ) : (
                          <div className={`w-4 h-4 rounded-full flex items-center justify-center shrink-0 mt-0.5 ${isPremiumCard ? "bg-white/10 text-white/40" : "bg-[#FAFAFA] border border-[#E5E7EB] text-[#52525B]/60"}`}>
                            <X size={11} />
                          </div>
                        )}
                        <span>{feat.name}</span>
                      </li>
                    ))}
                  </ul>
                </div>

                <div className="relative z-10">
                  <button
                    onClick={() => handlePlanClick(p)}
                    disabled={isCurrent || p.id === "free" || isLoadingPlan !== null}
                    className={`w-full py-3 px-4 rounded-lg text-xs font-semibold transition-colors flex items-center justify-center gap-2 ${
                      isCurrent || p.id === "free" || isLoadingPlan !== null
                        ? isPremiumCard
                          ? "bg-white/15 text-white/80 cursor-default border border-white/20"
                          : "bg-[#FAFAFA] text-[#52525B] cursor-default border border-[#E5E7EB]"
                        : isPremiumCard
                        ? "bg-[#FFFFFF] hover:bg-[#F0F4F2] text-[#1E3A2F] shadow-xs cursor-pointer"
                        : "bg-[#1E3A2F] hover:bg-[#142921] text-white cursor-pointer"
                    }`}
                  >
                    {isLoadingPlan === p.id ? (
                      <>
                        <svg className="animate-spin h-3.5 w-3.5 text-current" xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24"><circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4"></circle><path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z"></path></svg>
                        <span>Processing...</span>
                      </>
                    ) : isContribPlusCard ? (
                      <>
                        <ShieldCheck size={14} className="text-white" />
                        <span>Active (Contributor)</span>
                      </>
                    ) : isCurrent ? (
                      <>
                        <ShieldCheck size={14} className={isPremiumCard ? "text-white" : "text-[#1E3A2F]"} />
                        <span>Current Plan</span>
                      </>
                    ) : p.id === "free" ? (
                      <span>Free Tier</span>
                    ) : (
                      <>
                        <span>{p.cta}</span>
                        <ArrowRight size={13} />
                      </>
                    )}
                  </button>
                </div>
              </div>
            );
          })}
        </div>

        {/* ── CONTRIBUTOR BENEFIT & HEARTFELT MESSAGE CARD ── */}
        <div className="relative rounded-2xl p-8 sm:p-12 overflow-hidden border border-[#E5E7EB] bg-[#FFFFFF] shadow-xs">
          <div className="relative z-10 max-w-3xl mx-auto text-center space-y-6">
            <div className="w-11 h-11 rounded-xl bg-[#F0F4F2] border border-[#1E3A2F]/15 flex items-center justify-center mx-auto text-[#1E3A2F]">
              <Heart size={20} />
            </div>

            <h2 className="font-serif text-3xl sm:text-4xl text-[#111827] tracking-tight">
              A Personal Note from the Paperino Team
            </h2>

            <div className="space-y-4 text-sm sm:text-base text-[#52525B] leading-relaxed font-normal text-left sm:text-center">
              <p>
                “Please don’t think of Paperino as just another paid platform.
              </p>
              <p>
                We work day and night to build and maintain Paperino for you. We constantly search for useful study materials, collect them, verify them, and organize them so that you can access the resources you need every day.
              </p>
              <p>
                Study materials and question papers are completely free and unlimited for every student, and Paperino Premium at just ₹99/month unlocks unlimited smart tools.
              </p>
              <p className="p-4 rounded-xl bg-[#F0F4F2] border border-[#1E3A2F]/15 text-[#1E3A2F] font-medium">
                And for our contributors: Share 10+ genuine and approved materials with the Paperino community and get the Plus plan Free.
              </p>
              <p className="text-xs text-[#52525B]">
                Fake or low-quality materials won’t count - only genuine, useful contributions will qualify.
              </p>
              <p className="font-serif italic text-[#1E3A2F] text-lg sm:text-xl pt-2">
                Study. Share. Grow. — Paperino
              </p>
            </div>

            <div className="pt-4 flex flex-col sm:flex-row items-center justify-center gap-3.5">
              <Link
                href="/contributor/upload"
                className="w-full sm:w-auto px-6 py-3 rounded-lg bg-[#1E3A2F] hover:bg-[#142921] text-white font-medium text-xs shadow-xs flex items-center justify-center gap-2 transition-colors"
              >
                <span>Upload Materials &amp; Earn Free Plus</span>
              </Link>
              <Link
                href="/contributor"
                className="w-full sm:w-auto px-6 py-3 rounded-lg bg-[#FFFFFF] hover:bg-[#FAFAFA] border border-[#E5E7EB] text-[#111827] font-medium text-xs transition-colors text-center shadow-xs"
              >
                View My Contributions ({uploads} Approved)
              </Link>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}