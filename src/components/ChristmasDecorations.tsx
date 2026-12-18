"use client";

import React, { useState, useEffect } from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { Gift, X, ArrowRight, Snowflake, TreePine } from "lucide-react";

interface SnowflakeSpec {
  id: number;
  leftPct: number;
  sizePx: number;
  durationSec: number;
  delaySec: number;
  opacity: number;
  driftPx: number;
  color: string;
}

const SNOWFLAKES: SnowflakeSpec[] = [
  { id: 1, leftPct: 6, sizePx: 11, durationSec: 15, delaySec: 0, opacity: 0.34, driftPx: 16, color: "#64748B" },
  { id: 2, leftPct: 16, sizePx: 9, durationSec: 18, delaySec: -4, opacity: 0.30, driftPx: -18, color: "#B8890D" },
  { id: 3, leftPct: 28, sizePx: 12, durationSec: 14, delaySec: -2, opacity: 0.32, driftPx: 14, color: "#1E3A2F" },
  { id: 4, leftPct: 41, sizePx: 10, durationSec: 17, delaySec: -7, opacity: 0.28, driftPx: -15, color: "#64748B" },
  { id: 5, leftPct: 54, sizePx: 9, durationSec: 16, delaySec: -3, opacity: 0.32, driftPx: 15, color: "#B8890D" },
  { id: 6, leftPct: 66, sizePx: 12, durationSec: 19, delaySec: -9, opacity: 0.28, driftPx: -18, color: "#1E3A2F" },
  { id: 7, leftPct: 78, sizePx: 10, durationSec: 14.5, delaySec: -1.5, opacity: 0.34, driftPx: 12, color: "#64748B" },
  { id: 8, leftPct: 88, sizePx: 9, durationSec: 16.5, delaySec: -6, opacity: 0.30, driftPx: -14, color: "#B8890D" },
  { id: 9, leftPct: 95, sizePx: 11, durationSec: 15.5, delaySec: -10, opacity: 0.28, driftPx: 12, color: "#1E3A2F" },
];

// Editorial Alpine Pine, Metallic Gold, and Classic Crimson bulbs
const FAIRY_BULBS = [
  "#1E3A2F", "#D4AF37", "#B91C1C", "#1E3A2F",
  "#D4AF37", "#B91C1C", "#1E3A2F", "#D4AF37",
  "#B91C1C", "#1E3A2F", "#D4AF37", "#B91C1C",
  "#1E3A2F", "#D4AF37", "#B91C1C", "#D4AF37",
];

const SANTA_GIFTS = [
  {
    tag: "Gift 1 of 3 · Free For Students",
    title: "Paperino is 100% Free for Students!",
    message:
      "Download unlimited study materials, previous year papers, GPA/CGPA calculators, Weekly Challenges, and Paperino Updates at ₹0 — no login or payment required.",
    ctaLabel: "Browse Free Materials",
    ctaHref: "/courses",
  },
  {
    tag: "Gift 2 of 3 · Repeated Vault",
    title: "4x Repeated Question Vault is Live!",
    message:
      "Get 4-year frequency-ranked Part B & Part C repeated questions across 34+ SRM subjects in clean exam format — ready for instant download!",
    ctaLabel: "Open Repeated Vault",
    ctaHref: "/repeated-vault",
  },
  {
    tag: "Gift 3 of 3 · 2026 Regulation",
    title: "2026 Regulation Materials Added!",
    message:
      "Fresh 2026 Regulation syllabus notes, question banks, and SRM semester study materials are uploaded cleanly. Explore your semester folder now!",
    ctaLabel: "Check 2026 Materials",
    ctaHref: "/courses",
  },
];

function SnowflakeGlyph({ size, color }: { size: number; color: string }) {
  return (
    <svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke={color} strokeWidth="1.75" strokeLinecap="round" aria-hidden="true">
      <line x1="12" y1="2" x2="12" y2="22" />
      <line x1="3.34" y1="7" x2="20.66" y2="17" />
      <line x1="20.66" y1="7" x2="3.34" y2="17" />
      <path d="M9.5 4.5 12 7l2.5-2.5" />
      <path d="M9.5 19.5 12 17l2.5 2.5" />
    </svg>
  );
}

export default function ChristmasDecorations() {
  const pathname = usePathname();
  const isHomePage = pathname === "/";
  const [mounted, setMounted] = useState(false);
  const [santaHidden, setSantaHidden] = useState(false);
  const [giftModalOpen, setGiftModalOpen] = useState(true);
  const [giftIndex, setGiftIndex] = useState(0);
  const [bursting, setBursting] = useState(false);

  useEffect(() => {
    setMounted(true);
    try {
      sessionStorage.removeItem("paperino_xmas_santa_hidden");
      sessionStorage.removeItem("paperino_xmas_santa_card_closed");
    } catch {}
  }, []);

  if (!mounted) return null;

  const activeGift = SANTA_GIFTS[giftIndex % SANTA_GIFTS.length];

  const handleOpenGift = () => {
    setBursting(true);
    setGiftIndex((prev) => (giftModalOpen ? prev + 1 : prev));
    setGiftModalOpen(true);
    setTimeout(() => setBursting(false), 850);
  };

  const handleCloseGiftCard = () => {
    setGiftModalOpen(false);
  };

  const handleHideSanta = (e: React.MouseEvent) => {
    e.stopPropagation();
    setGiftModalOpen(false);
    setSantaHidden(true);
  };

  const handleShowSanta = () => {
    setSantaHidden(false);
    handleOpenGift();
  };

  return (
    <>
      {/* 1. Ambient Gentle Snowfall across viewport */}
      <div
        aria-hidden="true"
        className="fixed inset-0 pointer-events-none overflow-hidden z-[35] motion-reduce:hidden"
      >
        {SNOWFLAKES.map((flake) => (
          <span
            key={flake.id}
            className="paperino-snowflake absolute -top-4 inline-flex items-center justify-center"
            style={
              {
                left: `${flake.leftPct}%`,
                opacity: flake.opacity,
                animationDuration: `${flake.durationSec}s`,
                animationDelay: `${flake.delaySec}s`,
                "--snow-drift": `${flake.driftPx}px`,
              } as React.CSSProperties
            }
          >
            <SnowflakeGlyph size={flake.sizePx} color={flake.color} />
          </span>
        ))}
      </div>

      {/* 2. Top Neat Festive Fairy Garland */}
      <div
        aria-hidden="true"
        className="fixed top-0 left-0 right-0 h-5 pointer-events-none z-[50] flex items-start justify-around px-3 overflow-hidden motion-reduce:hidden"
      >
        <div className="absolute top-0 left-0 right-0 h-[1.5px] bg-gradient-to-r from-transparent via-[#1E3A2F]/35 to-transparent" />
        {FAIRY_BULBS.map((color, idx) => (
          <div
            key={idx}
            className={`flex flex-col items-center ${idx % 2 === 1 ? "hidden sm:flex" : "flex"}`}
          >
            <div className="w-[1px] h-1.5 bg-[#1E3A2F]/45" />
            <span
              className="paperino-fairy-bulb w-2 h-2.5 rounded-full block border border-black/15"
              style={{
                backgroundColor: color,
                boxShadow: `0 1px 4px ${color}55`,
                animationDelay: `${(idx * 0.23).toFixed(2)}s`,
              }}
            />
          </div>
        ))}
      </div>

      {/* 3. Subtle Santa Sleigh Gliding Across Upper Edge Periodically */}
      <div
        aria-hidden="true"
        className="fixed top-[66px] left-0 right-0 pointer-events-none z-[36] overflow-hidden h-10 motion-reduce:hidden"
      >
        <div className="paperino-sleigh-glide inline-flex items-center opacity-75">
          <svg width="58" height="26" viewBox="0 0 64 28" fill="none" className="drop-shadow-xs">
            <path d="M8 23 H36 C41 23 44 20 45 17" stroke="#B8890D" strokeWidth="2" strokeLinecap="round" />
            <path d="M10 13 H34 L38 20 H12 Z" fill="#B91C1C" stroke="#D4AF37" strokeWidth="1.2" />
            <circle cx="17" cy="11" r="4.5" fill="#78350F" />
            <rect x="19" y="8" width="5" height="5" rx="1" fill="#1E3A2F" />
            <circle cx="27" cy="9" r="3.2" fill="#FDE68A" />
            <path d="M24 8 C24 4.5 30 4.5 30 8 Z" fill="#DC2626" />
            <circle cx="30" cy="5.5" r="1.3" fill="#FFFFFF" />
            <line x1="36" y1="15" x2="48" y2="14" stroke="#B8890D" strokeWidth="1" strokeDasharray="2 1" />
            <ellipse cx="52" cy="15" rx="5" ry="3" fill="#92400E" />
            <circle cx="57" cy="11" r="2.3" fill="#92400E" />
            <circle cx="59.4" cy="11.2" r="1.1" fill="#DC2626" />
            <path d="M56 9 L55 5 M57.5 9 L59 5.5" stroke="#B8890D" strokeWidth="1" strokeLinecap="round" />
          </svg>
        </div>
      </div>

      {/* 4. Interactive Santa Giving Gifts Widget - Home Page Only */}
      {isHomePage && (santaHidden ? (
        <button
          type="button"
          onClick={handleShowSanta}
          aria-label="Open Santa's Student Gifts"
          title="Open Santa's Student Gifts"
          className="fixed bottom-5 left-4 md:bottom-8 md:left-6 z-[48] flex items-center gap-2 px-3.5 py-2 rounded-full bg-[#FFFFFF] border border-[#E5E7EB] hover:border-[#1E3A2F] text-xs font-semibold text-[#111827] shadow-md hover:scale-105 transition-all cursor-pointer"
        >
          <Gift size={14} className="text-[#B91C1C]" />
          <span>Santa&apos;s Gifts</span>
        </button>
      ) : (
        <div className="fixed bottom-5 left-4 md:bottom-8 md:left-6 z-[48] flex flex-col items-start gap-2.5 max-w-[calc(100vw-2rem)]">
          {/* Clean Editorial Santa Gift Popover Card */}
          {giftModalOpen && (
            <div className="w-[300px] sm:w-[350px] rounded-2xl bg-[#FFFFFF] border border-[#E5E7EB] border-t-4 border-t-[#1E3A2F] p-5 shadow-xl animate-in fade-in slide-in-from-bottom-4 duration-200 relative overflow-hidden">
              <div className="flex items-center justify-between gap-2 mb-2.5">
                <span className="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full bg-[#FFFBEB] border border-[#D4AF37]/50 text-[#B8890D] text-[10px] font-bold uppercase tracking-wider">
                  {activeGift.tag}
                </span>
                <button
                  type="button"
                  onClick={handleCloseGiftCard}
                  aria-label="Close gift message"
                  className="p-1 rounded-lg text-[#52525B] hover:text-[#111827] hover:bg-[#FAFAFA] transition-colors cursor-pointer"
                >
                  <X size={14} />
                </button>
              </div>

              <h4 className="font-serif text-lg text-[#111827] mb-1.5 flex items-center gap-2">
                <Gift size={17} className="text-[#B91C1C] shrink-0" />
                <span>{activeGift.title}</span>
              </h4>
              <p className="text-xs text-[#52525B] leading-relaxed mb-4">
                {activeGift.message}
              </p>

              <div className="flex items-center justify-between gap-2">
                <Link
                  href={activeGift.ctaHref}
                  className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-[#1E3A2F] hover:bg-[#142921] text-white text-xs font-semibold transition-colors shadow-xs"
                >
                  <span>{activeGift.ctaLabel}</span>
                  <ArrowRight size={13} />
                </Link>
                <button
                  type="button"
                  onClick={handleOpenGift}
                  className="px-3 py-2 rounded-xl bg-[#FAFAFA] hover:bg-[#F0F4F2] border border-[#E5E7EB] hover:border-[#1E3A2F]/30 text-[11px] font-semibold text-[#1E3A2F] transition-colors cursor-pointer inline-flex items-center gap-1.5"
                >
                  <span>Next Gift</span>
                  <TreePine size={13} className="text-[#1E3A2F]" />
                </button>
              </div>
            </div>
          )}

          {/* Crisp Animated Santa Character & Gift Box Pill */}
          <div className="relative group flex items-center gap-2">
            {bursting && (
              <div aria-hidden="true" className="absolute -top-6 left-4 pointer-events-none flex gap-2 animate-bounce text-[#B91C1C]">
                <Gift size={14} />
                <Snowflake size={14} className="text-[#1E3A2F]" />
              </div>
            )}

            <button
              type="button"
              onClick={handleOpenGift}
              aria-label="Tap Santa for student gifts"
              className="relative flex items-center gap-2.5 pl-2 pr-3.5 py-1.5 rounded-full bg-[#FFFFFF] border border-[#E5E7EB] hover:border-[#1E3A2F] shadow-md transition-all hover:scale-[1.03] active:scale-95 cursor-pointer"
            >
              {/* Animated SVG Santa holding a Gift Box */}
              <div className="paperino-santa-bob relative w-10 h-10 shrink-0 flex items-center justify-center">
                <svg viewBox="0 0 64 64" className="w-10 h-10 overflow-visible" aria-hidden="true">
                  {/* Hat */}
                  <path d="M18 24 C20 10 40 8 44 22 Z" fill="#B91C1C" />
                  <circle cx="46" cy="14" r="4" fill="#FFFFFF" stroke="#E5E7EB" strokeWidth="1" />
                  <rect x="16" y="21" width="28" height="6" rx="3" fill="#FFFFFF" stroke="#E5E7EB" strokeWidth="1" />
                  {/* Face */}
                  <circle cx="30" cy="31" r="9.5" fill="#FDE68A" />
                  {/* Eyes & Rosy Cheeks */}
                  <circle cx="26.5" cy="29.5" r="1.4" fill="#18181B" />
                  <circle cx="33.5" cy="29.5" r="1.4" fill="#18181B" />
                  <circle cx="24" cy="32" r="2" fill="#FB7185" opacity="0.55" />
                  <circle cx="36" cy="32" r="2" fill="#FB7185" opacity="0.55" />
                  {/* Beard */}
                  <path d="M20 33 C20 45 40 45 40 33 C37 36 23 36 20 33 Z" fill="#FFFFFF" stroke="#E5E7EB" strokeWidth="0.9" />
                  {/* Coat */}
                  <path d="M16 54 C16 43 44 43 44 54 Z" fill="#B91C1C" />
                  <rect x="28" y="45" width="4" height="9" fill="#FFFFFF" />
                  {/* Animated Gift Box in Santa's Hand */}
                  <g className="paperino-gift-wiggle" style={{ transformOrigin: "48px 48px" }}>
                    <rect x="40" y="39" width="16" height="15" rx="2.5" fill="#1E3A2F" stroke="#D4AF37" strokeWidth="1.5" />
                    <rect x="46.5" y="39" width="3" height="15" fill="#D4AF37" />
                    <rect x="40" y="45" width="16" height="3" fill="#D4AF37" />
                    <path d="M48 39 C45 35 42 36 45 39 M48 39 C51 35 54 36 51 39" stroke="#D4AF37" strokeWidth="1.5" fill="none" />
                  </g>
                </svg>
              </div>

              <div className="flex flex-col items-start text-left pr-1">
                <span className="text-[11px] font-bold text-[#111827] leading-tight flex items-center gap-1">
                  <Gift size={12} className="text-[#B91C1C]" />
                  <span>Santa&apos;s Gifts</span>
                </span>
                <span className="text-[9.5px] text-[#1E3A2F] font-semibold hidden sm:inline">
                  Free Notes, Vault &amp; 2026 Reg
                </span>
              </div>
            </button>

            <button
              type="button"
              onClick={handleHideSanta}
              aria-label="Hide Santa widget"
              title="Minimize Santa"
              className="w-6 h-6 rounded-full bg-[#FFFFFF] border border-[#E5E7EB] text-[#52525B] hover:text-[#111827] hover:border-[#1E3A2F] flex items-center justify-center shadow-xs transition-all cursor-pointer"
            >
              <X size={11} />
            </button>
          </div>
        </div>
      ))}
    </>
  );
}
