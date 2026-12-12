"use client";

import { useCallback, useEffect, useMemo, useState } from "react";
import {
  BookOpen,
  CheckCircle2,
  Crown,
  Download,
  FileText,
  Flame,
  Lock,
  Mail,
  RefreshCw,
  Repeat,
  Search,
  ShieldCheck,
  X,
} from "lucide-react";
import { useAuth } from "@/context/AuthContext";
import { useToast } from "@/components/Toast";
import { REPEATED_VAULT_SUBJECTS, VaultSubject } from "@/data/repeatedVaultCatalog";

type Tier = "free" | "plus" | "pro" | "premium";

const IS_DEV = process.env.NODE_ENV === "development";

export default function RepeatedVaultPage() {
  const { user, plan } = useAuth();
  const { showToast } = useToast();

  const [searchQuery, setSearchQuery] = useState("");
  const [usedToday, setUsedToday] = useState(0);
  const [dailyLimit, setDailyLimit] = useState(0);
  const [downloadingCode, setDownloadingCode] = useState<string | null>(null);
  const [checkoutSubject, setCheckoutSubject] = useState<VaultSubject | null>(null);
  const [statusLoading, setStatusLoading] = useState(false);

  const activeTier: Tier =
    plan === "premium" || plan === "pro" || plan === "plus" ? plan : "free";

  const fetchVaultStatus = useCallback(async () => {
    if (!user) {
      setUsedToday(0);
      setDailyLimit(activeTier === "premium" ? 2 : 0);
      return;
    }
    setStatusLoading(true);
    try {
      const token = await user.getIdToken();
      const res = await fetch("/api/vault/download", {
        headers: { Authorization: `Bearer ${token}` },
      });
      if (res.ok) {
        const data = await res.json();
        setUsedToday(data.usedToday ?? 0);
        setDailyLimit(data.dailyLimit ?? 0);
      }
    } catch {
      // Ignore transient status fetch errors
    } finally {
      setStatusLoading(false);
    }
  }, [user, activeTier]);

  useEffect(() => {
    void fetchVaultStatus();
  }, [fetchVaultStatus]);

  const filteredSubjects = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    if (!q) return REPEATED_VAULT_SUBJECTS;
    return REPEATED_VAULT_SUBJECTS.filter(
      (s) => s.code.toLowerCase().includes(q) || s.name.toLowerCase().includes(q)
    );
  }, [searchQuery]);

  const triggerDownload = async (
    subject: VaultSubject,
    paymentAction?: "simulate_paid_20" | "razorpay_paid",
    razorpayData?: {
      razorpayOrderId: string;
      razorpayPaymentId: string;
      razorpaySignature: string;
    }
  ) => {
    if (!user) {
      showToast("Please sign in to download Repeated Q&A Vault PDFs.", "error");
      return;
    }
    setDownloadingCode(subject.code);
    try {
      const token = await user.getIdToken();
      const res = await fetch("/api/vault/download", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify({
          subjectCode: subject.code,
          paymentAction,
          ...razorpayData,
        }),
      });

      if (res.status === 402) {
        setCheckoutSubject(subject);
        return;
      }

      if (!res.ok) {
        const err = await res.json().catch(() => ({}));
        showToast(err?.error || "Failed to download PDF.", "error");
        return;
      }

      const blob = await res.blob();
      const url = URL.createObjectURL(blob);
      const a = document.createElement("a");
      a.href = url;
      a.download = `${subject.code}_${subject.name.replace(/[^A-Z0-9]+/gi, "_")}_2026.pdf`;
      document.body.appendChild(a);
      a.click();
      a.remove();
      URL.revokeObjectURL(url);

      setCheckoutSubject(null);
      showToast(`${subject.code} 2026 PDF downloaded.`, "success");
      await fetchVaultStatus();
    } catch {
      showToast("Network error while downloading PDF.", "error");
    } finally {
      setDownloadingCode(null);
    }
  };

  const handleRazorpayCheckout = async (subject: VaultSubject) => {
    if (!user) {
      showToast("Please sign in first.", "error");
      return;
    }
    try {
      const token = await user.getIdToken();
      const orderRes = await fetch("/api/vault/order", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify({ subjectCode: subject.code }),
      });
      const orderData = await orderRes.json();
      if (!orderRes.ok || !orderData?.orderId) {
        showToast(orderData?.error || "Could not start Razorpay checkout.", "error");
        return;
      }

      if (typeof (window as unknown as { Razorpay?: unknown }).Razorpay === "undefined") {
        await new Promise<void>((resolve, reject) => {
          const script = document.createElement("script");
          script.src = "https://checkout.razorpay.com/v1/checkout.js";
          script.onload = () => resolve();
          script.onerror = () => reject(new Error("Failed to load Razorpay SDK"));
          document.body.appendChild(script);
        });
      }

      const RazorpayCtor = (window as unknown as { Razorpay: new (opts: Record<string, unknown>) => { open: () => void } }).Razorpay;
      const rzp = new RazorpayCtor({
        key: orderData.keyId,
        amount: orderData.amount,
        currency: orderData.currency,
        name: "Paperino",
        description: `${subject.code} - 2026 Repeated Q&A Vault PDF`,
        order_id: orderData.orderId,
        prefill: { email: user.email || "" },
        theme: { color: "#7c3aed" },
        handler: (response: {
          razorpay_order_id: string;
          razorpay_payment_id: string;
          razorpay_signature: string;
        }) => {
          void triggerDownload(subject, "razorpay_paid", {
            razorpayOrderId: response.razorpay_order_id,
            razorpayPaymentId: response.razorpay_payment_id,
            razorpaySignature: response.razorpay_signature,
          });
        },
      });
      rzp.open();
    } catch (err: unknown) {
      const msg = err instanceof Error ? err.message : "Razorpay checkout failed.";
      showToast(msg, "error");
    }
  };

  const remainingFree = activeTier === "premium" ? Math.max(0, 2 - usedToday) : 0;

  return (
    <div className="relative min-h-screen w-full overflow-hidden">
      {/* Pink & Violet Neon Radial Shading (GPU-lightweight, zero blur filters) */}
      <div
        aria-hidden="true"
        className="pointer-events-none fixed inset-0 z-0 bg-[radial-gradient(circle_at_15%_15%,rgba(217,70,239,0.22)_0%,transparent_45%),radial-gradient(circle_at_85%_25%,rgba(139,92,246,0.24)_0%,transparent_48%),radial-gradient(circle_at_50%_85%,rgba(236,72,153,0.16)_0%,transparent_52%)]"
      />
      <div className="relative z-10 px-4 sm:px-6 py-10 md:py-16 max-w-7xl mx-auto">
      {/* Hero + Sample Preview & Trust Methodology */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-center mb-10">
        <div className="lg:col-span-7 flex flex-col items-start text-left">
          <div className="inline-flex items-center gap-2 px-4 py-1.5 rounded-full border border-purple-500/30 bg-purple-500/10 text-purple-300 text-xs font-bold uppercase tracking-widest mb-4">
            <Flame size={14} className="text-purple-400" />
            <span>4-Year Repeated Q&amp;A Vault • 2026</span>
          </div>
          <h1 className="text-3xl sm:text-5xl font-extrabold text-white tracking-tight mb-4 leading-tight">
            Repeated Questions{" "}
            <span className="text-zinc-100 ">
              Vault
            </span>
          </h1>
          <p className="text-gray-400 text-sm sm:text-base leading-relaxed mb-6 max-w-2xl">
            Stop guessing what comes in the exam. We analyzed 4 years of SRM question papers to
            extract only the highest-frequency Part B &amp; Part C questions - formatted like a real
            2026 exam paper.
          </p>

          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 w-full">
            <div className="rounded-xl bg-white/[0.03] border border-white/10 p-3.5">
              <div className="flex items-center gap-2 text-purple-300 text-xs font-bold mb-1">
                <FileText size={14} />
                <span>4 Years of PYQs</span>
              </div>
              <p className="text-[11px] text-gray-400 leading-snug">
                Compiled directly from authentic SRM semester question papers.
              </p>
            </div>
            <div className="rounded-xl bg-white/[0.03] border border-white/10 p-3.5">
              <div className="flex items-center gap-2 text-fuchsia-300 text-xs font-bold mb-1">
                <Repeat size={14} />
                <span>Repeat-Ranked</span>
              </div>
              <p className="text-[11px] text-gray-400 leading-snug">
                Clustered by question similarity &amp; ranked by repeat count.
              </p>
            </div>
            <div className="rounded-xl bg-white/[0.03] border border-white/10 p-3.5">
              <div className="flex items-center gap-2 text-emerald-300 text-xs font-bold mb-1">
                <ShieldCheck size={14} />
                <span>Part B &amp; C Only</span>
              </div>
              <p className="text-[11px] text-gray-400 leading-snug">
                Clean questions-only PDF with Paperino cover &amp; watermark.
              </p>
            </div>
          </div>
        </div>

        {/* Sample PDF Preview Card */}
        <div className="lg:col-span-5">
          <div className="rounded-2xl bg-[#110F1C]/95 border border-purple-500/30 p-4 shadow-2xl">
            <div className="flex items-center justify-between text-[11px] text-gray-400 mb-2.5 px-1">
              <span className="font-semibold text-purple-300 uppercase tracking-wider">
                Sample PDF Preview (Page 2)
              </span>
              <span>2026 Format</span>
            </div>
            <div className="relative rounded-xl bg-white text-gray-900 p-4 overflow-hidden shadow-inner select-none">
              <div className="pointer-events-none absolute inset-0 flex items-center justify-center opacity-10 -rotate-12">
                <span className="text-lg font-extrabold tracking-widest text-gray-800">
                  PAPERINO • paperino.site
                </span>
              </div>
              <p className="text-[10px] font-extrabold text-center tracking-tight text-gray-900">
                B.Tech. / M.Tech. (Integrated) DEGREE EXAMINATION, 2026
              </p>
              <p className="text-[9px] font-bold text-center text-gray-700 mt-0.5 pb-2 border-b border-gray-300">
                21MAB101T - CALCULUS AND LINEAR ALGEBRA
              </p>

              <div className="mt-2.5 space-y-2 text-[9px] leading-snug">
                <div className="flex items-center justify-between font-bold text-gray-900">
                  <span>PART - B</span>
                  <span>Marks</span>
                </div>
                <div className="flex justify-between gap-2 text-gray-800">
                  <span>
                    1. Find the eigenvalues and eigenvectors of the given symmetric matrix.{" "}
                    <strong className="text-purple-700">[Repeated 4x]</strong>
                  </span>
                  <span className="shrink-0 font-semibold">8 / 13</span>
                </div>
                <div className="flex items-center justify-between font-bold text-gray-900 pt-1.5 border-t border-gray-200">
                  <span>PART - C</span>
                  <span>Marks</span>
                </div>
                <div className="flex justify-between gap-2 text-gray-800">
                  <span>
                    2. Diagonalize the matrix using orthogonal transformation and verify Cayley-Hamilton theorem.{" "}
                    <strong className="text-purple-700">[Repeated 3x]</strong>
                  </span>
                  <span className="shrink-0 font-semibold">15</span>
                </div>
              </div>
            </div>
          </div>
        </div>
      </div>

      {/* Tier Status Banner */}
      <div className="liquid-glass rounded-2xl p-5 mb-8 border border-purple-500/25 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4">
        <div className="flex items-center gap-3.5">
          <div className="w-11 h-11 rounded-xl bg-purple-500/15 border border-purple-400/30 flex items-center justify-center text-purple-300 shrink-0">
            {activeTier === "premium" ? <Crown size={20} /> : <ShieldCheck size={20} />}
          </div>
          <div>
            <div className="flex items-center gap-2">
              <span className="text-sm font-bold text-white uppercase tracking-wide">
                Current Tier: {activeTier}
              </span>
              {activeTier === "premium" && (
                <span className="px-2 py-0.5 rounded-full text-[10px] font-bold bg-emerald-500/15 text-emerald-300 border border-emerald-500/30">
                  {remainingFree} / 2 Free Left Today
                </span>
              )}
            </div>
            <p className="text-xs text-gray-400 mt-0.5">
              {activeTier === "premium"
                ? `Used ${usedToday} of ${dailyLimit} free downloads today. Additional PDFs cost ₹20 each.`
                : "Free, Plus & Pro tiers pay ₹20 per subject PDF download. Upgrade to Premium for 2 free PDFs daily."}
            </p>
          </div>
        </div>

        <div className="relative w-full sm:w-72">
          <Search size={15} className="absolute left-3.5 top-1/2 -translate-y-1/2 text-gray-400" />
          <input
            type="text"
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            placeholder="Search code or subject..."
            className="w-full pl-9 pr-4 py-2.5 rounded-xl bg-black/40 border border-white/10 text-sm text-white placeholder-gray-500 focus:outline-none focus:border-purple-500/50"
          />
        </div>
      </div>

      {/* Top Subject Request Banner */}
      <div className="mb-6 rounded-2xl border border-purple-500/25 bg-purple-950/20 backdrop-blur-md p-4 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-3">
        <div className="flex items-center gap-3">
          <div className="p-2 rounded-xl bg-purple-500/15 border border-purple-500/30 text-purple-300 shrink-0">
            <Mail size={16} />
          </div>
          <p className="text-xs text-slate-300">
            <span className="font-semibold text-white">Need repeated questions for another subject?</span>{" "}
            Email{" "}
            <a
              href="mailto:paperino.study@gmail.com?subject=Repeated%20Vault%20Subject%20Request"
              className="text-purple-300 hover:text-purple-200 underline underline-offset-2 font-medium"
            >
              paperino.study@gmail.com
            </a>{" "}
            - we&apos;ll curate and send the PDF right away.
          </p>
        </div>
        <a
          href="mailto:paperino.study@gmail.com?subject=Repeated%20Vault%20Subject%20Request"
          className="shrink-0 inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-purple-600 hover:bg-purple-500 text-white text-xs font-semibold transition-colors"
        >
          <Mail size={13} />
          <span>Request Subject</span>
        </a>
      </div>

      {/* 32 Subjects Grid */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5">
        {filteredSubjects.map((sub) => {
          const isDownloading = downloadingCode === sub.code;
          const isFreeEligible = activeTier === "premium" && remainingFree > 0;
          return (
            <div
              key={sub.code}
              className="rounded-2xl bg-[#110F1C]/95 border border-purple-500/20 hover:border-purple-400/45 p-5 flex flex-col justify-between transition-colors"
            >
              <div>
                <div className="flex items-center justify-between gap-2 mb-3">
                  <span className="px-2.5 py-1 rounded-lg bg-purple-500/15 border border-purple-400/25 text-purple-300 text-xs font-bold tracking-wider">
                    {sub.code}
                  </span>
                  <span className="text-[11px] font-medium text-gray-400">{sub.regulation}</span>
                </div>

                <h2 className="text-base font-bold text-white leading-snug mb-3">{sub.name}</h2>

                <div className="flex flex-wrap items-center gap-2 mb-5">
                  <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full bg-white/5 border border-white/10 text-[11px] text-gray-300">
                    <FileText size={11} className="text-purple-400" />
                    Part B &amp; Part C (2026)
                  </span>
                  {sub.repeatedCount > 0 && (
                    <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full bg-amber-500/10 border border-amber-500/25 text-[11px] text-amber-300 font-semibold">
                      <Repeat size={11} />
                      {sub.repeatedCount} Repeated
                    </span>
                  )}
                </div>
              </div>

              <button
                type="button"
                disabled={sub.totalQuestions === 0 || isDownloading || statusLoading}
                onClick={() => void triggerDownload(sub)}
                className={`w-full py-2.5 px-4 rounded-xl text-xs font-bold flex items-center justify-center gap-2 transition-all ${
                  sub.totalQuestions === 0
                    ? "bg-white/5 border border-white/10 text-gray-400 cursor-not-allowed"
                    : "bg-gradient-to-r from-purple-600 to-violet-600 hover:brightness-110 disabled:opacity-60 text-white cursor-pointer"
                }`}
              >
                {sub.totalQuestions === 0 ? (
                  <>
                    <Lock size={14} />
                    <span>Coming Soon (Curating PYQs)</span>
                  </>
                ) : isDownloading ? (
                  <>
                    <RefreshCw size={14} className="animate-spin" />
                    <span>Preparing Watermarked PDF...</span>
                  </>
                ) : isFreeEligible ? (
                  <>
                    <Download size={14} />
                    <span>Download Free (Premium Quota)</span>
                  </>
                ) : (
                  <>
                    <Lock size={14} />
                    <span>Access &amp; Download PDF (₹20)</span>
                  </>
                )}
              </button>
            </div>
          );
        })}
      </div>

      {/* Subject Request Banner */}
      <div className="mt-10 rounded-2xl border border-purple-500/25 bg-purple-950/20 backdrop-blur-md p-5 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4">
        <div className="flex items-start gap-3">
          <div className="p-2.5 rounded-xl bg-purple-500/15 border border-purple-500/30 text-purple-300 shrink-0">
            <Mail size={18} />
          </div>
          <div>
            <h3 className="text-sm font-semibold text-white">
              Need repeated questions for another subject?
            </h3>
            <p className="text-xs text-slate-300 mt-0.5">
              Send your subject code &amp; name to{" "}
              <a
                href="mailto:paperino.study@gmail.com?subject=Repeated%20Vault%20Subject%20Request"
                className="text-purple-300 hover:text-purple-200 underline underline-offset-2 font-medium"
              >
                paperino.study@gmail.com
              </a>{" "}
              - we&apos;ll curate and send the PDF right away.
            </p>
          </div>
        </div>
        <a
          href="mailto:paperino.study@gmail.com?subject=Repeated%20Vault%20Subject%20Request"
          className="shrink-0 inline-flex items-center gap-2 px-4 py-2 rounded-xl bg-purple-600 hover:bg-purple-500 text-white text-xs font-semibold transition-colors"
        >
          <Mail size={14} />
          <span>Request Subject</span>
        </a>
      </div>

      {/* ₹20 Checkout Modal */}
      {checkoutSubject && (
        <div className="fixed inset-0 z-[9990] bg-black/75 flex items-center justify-center p-4">
          <div className="modal-glass w-full max-w-md p-6 border border-purple-500/35">
            <div className="flex items-center justify-between mb-4">
              <div className="flex items-center gap-2 text-purple-300 font-bold text-sm">
                <BookOpen size={16} />
                <span>Access 2026 Repeated Q&amp;A PDF</span>
              </div>
              <button
                type="button"
                onClick={() => setCheckoutSubject(null)}
                className="p-1 rounded-lg text-gray-400 hover:text-white hover:bg-white/10"
              >
                <X size={16} />
              </button>
            </div>

            <div className="rounded-xl bg-white/5 border border-white/10 p-4 mb-5">
              <p className="text-xs text-purple-300 font-bold">{checkoutSubject.code}</p>
              <p className="text-sm font-bold text-white mt-0.5">{checkoutSubject.name}</p>
              <div className="flex items-center justify-between mt-3 pt-3 border-t border-white/10 text-xs">
                <span className="text-gray-400">Single-use PDF Download</span>
                <span className="text-base font-extrabold text-white">₹20</span>
              </div>
            </div>

            <div className="flex flex-col gap-2.5">
              {IS_DEV && (
                <button
                  type="button"
                  onClick={() => void triggerDownload(checkoutSubject, "simulate_paid_20")}
                  className="w-full py-2.5 px-4 rounded-xl bg-emerald-600 hover:bg-emerald-500 text-white text-xs font-bold flex items-center justify-center gap-2 cursor-pointer"
                >
                  <CheckCircle2 size={15} />
                  <span>Simulate ₹20 Payment Success (Dev)</span>
                </button>
              )}
              <button
                type="button"
                onClick={() => void handleRazorpayCheckout(checkoutSubject)}
                className="w-full py-2.5 px-4 rounded-xl bg-purple-600 hover:bg-purple-500 text-white text-xs font-bold cursor-pointer"
              >
                Pay ₹20 via Razorpay
              </button>
            </div>
          </div>
        </div>
      )}
      </div>
    </div>
  );
}
