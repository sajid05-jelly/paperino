"use client";

import React, { useState, useEffect } from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { Gift, X, ArrowRight } from "lucide-react";
import Icon3D from "@/components/Icon3D";

interface SnowflakeSpec {
  id: number;
  leftPct: number;
  sizePx: number;
  durationSec: number;
  delaySec: number;
  opacity: number;
  driftPx: number;
}

const SNOWFLAKES: SnowflakeSpec[] = [
  { id: 1, leftPct: 4, sizePx: 4, durationSec: 11, delaySec: 0, opacity: 0.45, driftPx: 18 },
  { id: 2, leftPct: 9, sizePx: 6, durationSec: 14, delaySec: -4, opacity: 0.35, driftPx: -22 },
  { id: 3, leftPct: 14, sizePx: 3, durationSec: 9.5, delaySec: -2, opacity: 0.5, driftPx: 12 },
  { id: 4, leftPct: 20, sizePx: 5, durationSec: 13, delaySec: -7, opacity: 0.3, driftPx: -15 },
  { id: 5, leftPct: 26, sizePx: 4, durationSec: 10.5, delaySec: -1, opacity: 0.45, driftPx: 20 },
  { id: 6, leftPct: 32, sizePx: 6, durationSec: 15, delaySec: -9, opacity: 0.28, driftPx: -18 },
  { id: 7, leftPct: 38, sizePx: 3.5, durationSec: 12, delaySec: -3, opacity: 0.42, driftPx: 14 },
  { id: 8, leftPct: 44, sizePx: 5, durationSec: 13.5, delaySec: -6, opacity: 0.32, driftPx: -20 },
  { id: 9, leftPct: 50, sizePx: 4, durationSec: 11, delaySec: -8, opacity: 0.4, driftPx: 16 },
  { id: 10, leftPct: 56, sizePx: 5.5, durationSec: 14.5, delaySec: -2.5, opacity: 0.34, driftPx: -14 },
  { id: 11, leftPct: 62, sizePx: 3.5, durationSec: 10, delaySec: -5, opacity: 0.48, driftPx: 19 },
  { id: 12, leftPct: 68, sizePx: 5, durationSec: 12.5, delaySec: -10, opacity: 0.3, driftPx: -16 },
  { id: 13, leftPct: 74, sizePx: 4.5, durationSec: 13, delaySec: -1.5, opacity: 0.4, driftPx: 15 },
  { id: 14, leftPct: 80, sizePx: 6, durationSec: 15.5, delaySec: -6.5, opacity: 0.28, driftPx: -21 },
  { id: 15, leftPct: 86, sizePx: 3.5, durationSec: 9.8, delaySec: -3.5, opacity: 0.46, driftPx: 13 },
  { id: 16, leftPct: 91, sizePx: 5, durationSec: 12, delaySec: -8.5, opacity: 0.36, driftPx: -17 },
  { id: 17, leftPct: 96, sizePx: 4, durationSec: 11.2, delaySec: -4.5, opacity: 0.42, driftPx: 12 },
  { id: 18, leftPct: 17, sizePx: 4.5, durationSec: 14.2, delaySec: -11, opacity: 0.3, driftPx: 16 },
  { id: 19, leftPct: 47, sizePx: 3, durationSec: 10.8, delaySec: -5.5, opacity: 0.45, driftPx: -12 },
  { id: 20, leftPct: 77, sizePx: 4.5, durationSec: 13.8, delaySec: -9.5, opacity: 0.32, driftPx: 18 },
];

const FAIRY_BULBS = [
  "#ef4444", "#fbbf24", "#10b981", "#a78bfa",
  "#ef4444", "#fbbf24", "#22d3ee", "#10b981",
  "#ef4444", "#fbbf24", "#a78bfa", "#10b981",
  "#ef4444", "#fbbf24", "#22d3ee", "#10b981",
];

const SANTA_GIFTS = [
  {
    title: "2026 Regulation Materials Are Live!",
    message:
      "We have uploaded 2026 Regulation materials — check them out! If you have any 2026 notes or question papers, please upload them on Paperino. We will mention your name in Credits and give you Plus & Pro plans for FREE. Think of Paperino as your own website. Thank you, guys!",
    ctaLabel: "Check 2026 Materials",
    ctaHref: "/courses",
    tag: "2026 Regulation Gift",
  },
  {
    title: "Get Free Plus & Pro Plans!",
    message:
      "Share your 2026 Regulation notes and PYQs with other students on Paperino. Your name will be mentioned in the Credits, and contributors get Plus & Pro plans completely FREE. Treat Paperino like your own site — thank you!",
    ctaLabel: "View Free Plans",
    ctaHref: "/pricing",
    tag: "Free Plans & Credits",
  },
];

// Interactive bottom-left Santa's Gift widget (shown on Home page)
const SHOW_SANTA_GIFT_WIDGET = true;

export default function ChristmasDecorations() {
  const pathname = usePathname();
  const isHomePage = pathname === "/";
  const [mounted, setMounted] = useState(false);
  const [santaHidden, setSantaHidden] = useState(false);
  const [giftModalOpen, setGiftModalOpen] = useState(false);
  const [giftIndex, setGiftIndex] = useState(0);
  const [bursting, setBursting] = useState(false);

  useEffect(() => {
    setMounted(true);
    try {
      const hidden = sessionStorage.getItem("paperino_xmas_santa_hidden") === "1";
      const closed = sessionStorage.getItem("paperino_xmas_santa_card_closed") === "1";
      if (hidden) {
        setSantaHidden(true);
      } else if (!closed) {
        // Automatically open Santa's Gift card on first load so students see the 2026 announcement immediately
        setGiftModalOpen(true);
      }
    } catch {
      setGiftModalOpen(true);
    }
  }, []);

  if (!mounted) return null;

  const activeGift = SANTA_GIFTS[giftIndex % SANTA_GIFTS.length];

  const handleOpenGift = () => {
    setBursting(true);
    setGiftIndex((prev) => (giftModalOpen ? prev + 1 : prev));
    setGiftModalOpen(true);
    try {
      sessionStorage.removeItem("paperino_xmas_santa_card_closed");
    } catch {}
    setTimeout(() => setBursting(false), 900);
  };

  const handleCloseGiftCard = () => {
    setGiftModalOpen(false);
    try {
      sessionStorage.setItem("paperino_xmas_santa_card_closed", "1");
    } catch {}
  };

  const handleHideSanta = (e: React.MouseEvent) => {
    e.stopPropagation();
    setGiftModalOpen(false);
    setSantaHidden(true);
    try {
      sessionStorage.setItem("paperino_xmas_santa_hidden", "1");
    } catch {}
  };

  const handleShowSanta = () => {
    setSantaHidden(false);
    try {
      sessionStorage.removeItem("paperino_xmas_santa_hidden");
    } catch {}
    handleOpenGift();
  };

  return (
    <>
      {/* 1. Ambient Gentle Snowfall across entire screen (zero pointer blocking) */}
      <div
        aria-hidden="true"
        className="fixed inset-0 pointer-events-none overflow-hidden z-[45] motion-reduce:hidden"
      >
        {SNOWFLAKES.map((flake) => (
          <span
            key={flake.id}
            className="paperino-snowflake absolute -top-3 rounded-full bg-white"
            style={
              {
                left: `${flake.leftPct}%`,
                width: `${flake.sizePx}px`,
                height: `${flake.sizePx}px`,
                opacity: flake.opacity,
                boxShadow: "0 0 6px rgba(255,255,255,0.65)",
                animationDuration: `${flake.durationSec}s`,
                animationDelay: `${flake.delaySec}s`,
                "--snow-drift": `${flake.driftPx}px`,
              } as React.CSSProperties
            }
          />
        ))}
      </div>

      {/* 2. Top Subtle Fairy Lights String */}
      <div
        aria-hidden="true"
        className="fixed top-0 left-0 right-0 h-5 pointer-events-none z-[55] flex items-start justify-around px-2 overflow-hidden motion-reduce:hidden"
      >
        <div className="absolute top-0 left-0 right-0 h-[1px] bg-gradient-to-r from-transparent via-amber-200/20 to-transparent" />
        {FAIRY_BULBS.map((color, idx) => (
          <div
            key={idx}
            className={`flex flex-col items-center ${idx % 2 === 1 ? "hidden sm:flex" : "flex"}`}
          >
            <div className="w-[1px] h-1.5 bg-zinc-600/60" />
            <span
              className="paperino-fairy-bulb w-2 h-2.5 rounded-full block"
              style={{
                backgroundColor: color,
                boxShadow: `0 0 8px ${color}, 0 2px 12px ${color}`,
                animationDelay: `${(idx * 0.23).toFixed(2)}s`,
              }}
            />
          </div>
        ))}
      </div>

      {/* 3. Live Animated Santa Sleigh Gliding Across Top Periodically */}
      <div
        aria-hidden="true"
        className="fixed top-16 left-0 right-0 pointer-events-none z-[44] overflow-hidden h-12 motion-reduce:hidden"
      >
        <div className="paperino-sleigh-glide inline-flex items-center gap-1.5 opacity-80">
          {/* Tiny glowing gift trail */}
          <span className="inline-flex items-center"><Icon3D name="sparkle" size={13} /></span>
          <span className="inline-flex items-center"><Icon3D name="gift" size={14} /></span>
          {/* Sleigh & Santa SVG */}
          <svg
            width="64"
            height="28"
            viewBox="0 0 64 28"
            fill="none"
            className="drop-shadow-[0_2px_10px_rgba(239,68,68,0.45)]"
          >
            {/* Sleigh runner */}
            <path d="M8 23 H36 C41 23 44 20 45 17" stroke="#FBBF24" strokeWidth="2" strokeLinecap="round" />
            {/* Sleigh body */}
            <path d="M10 13 H34 L38 20 H12 Z" fill="#DC2626" stroke="#FBBF24" strokeWidth="1.2" />
            {/* Sack of gifts */}
            <circle cx="17" cy="11" r="4.5" fill="#92400E" />
            <rect x="19" y="8" width="5" height="5" rx="1" fill="#10B981" />
            {/* Tiny Santa */}
            <circle cx="27" cy="9" r="3.2" fill="#FDE68A" />
            <path d="M24 8 C24 4.5 30 4.5 30 8 Z" fill="#EF4444" />
            <circle cx="30" cy="5.5" r="1.3" fill="#FFFFFF" />
            {/* Reins + Reindeer */}
            <line x1="36" y1="15" x2="48" y2="14" stroke="#FCD34D" strokeWidth="1" strokeDasharray="2 1" />
            <ellipse cx="52" cy="15" rx="5" ry="3" fill="#B45309" />
            <circle cx="57" cy="11" r="2.3" fill="#B45309" />
            {/* Glowing red nose */}
            <circle cx="59.4" cy="11.2" r="1.1" fill="#EF4444" />
            <path d="M56 9 L55 5 M57.5 9 L59 5.5" stroke="#FDE68A" strokeWidth="1" strokeLinecap="round" />
          </svg>
        </div>
      </div>

      {/* 4. Interactive Live "Christmas Thatha" (Santa Giving Gifts) Widget — Home Page Only */}
      {SHOW_SANTA_GIFT_WIDGET && isHomePage && (santaHidden ? (
        <button
          type="button"
          onClick={handleShowSanta}
          aria-label="Open Christmas Thatha gift box"
          title="Open Christmas Thatha Gift"
          className="fixed bottom-5 left-4 md:bottom-8 md:left-6 z-[9700] flex items-center gap-1.5 px-3 py-2 rounded-full bg-[#130922]/90 border border-rose-400/40 text-xs font-bold text-rose-100 shadow-[0_0_20px_rgba(239,68,68,0.3)] hover:scale-105 transition-all cursor-pointer backdrop-blur-xl"
        >
          <Icon3D name="santa" size={16} />
          <span className="hidden sm:inline">Gift</span>
        </button>
      ) : (
        <div className="fixed bottom-5 left-4 md:bottom-8 md:left-6 z-[9700] flex flex-col items-start gap-2.5">
          {/* Interactive Gift Popover Card */}
          {giftModalOpen && (
            <div className="w-[300px] sm:w-[355px] rounded-2xl bg-[#0e081c]/95 border border-rose-400/35 backdrop-blur-2xl p-4 shadow-[0_12px_45px_rgba(0,0,0,0.65),0_0_28px_rgba(239,68,68,0.22)] animate-in fade-in slide-in-from-bottom-4 duration-300 relative overflow-hidden">
              <div className="absolute inset-x-0 top-0 h-1 bg-gradient-to-r from-red-500 via-amber-400 to-emerald-400" />
              <div className="flex items-center justify-between gap-2 mb-2 pt-1">
                <span className="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full bg-rose-500/15 border border-rose-400/30 text-[10px] font-bold uppercase tracking-wider text-rose-200">
                  {activeGift.tag}
                </span>
                <button
                  type="button"
                  onClick={handleCloseGiftCard}
                  aria-label="Close gift message"
                  className="p-1 rounded-lg text-gray-400 hover:text-white hover:bg-white/10 transition-colors cursor-pointer"
                >
                  <X size={14} />
                </button>
              </div>

              <h4 className="text-sm font-extrabold text-white mb-1 flex items-center gap-1.5">
                <Icon3D name="gift" size={16} /> {activeGift.title}
              </h4>
              <p className="text-xs text-violet-100/80 leading-relaxed mb-3.5">
                {activeGift.message}
              </p>

              <div className="flex items-center justify-between gap-2">
                <Link
                  href={activeGift.ctaHref}
                  onClick={handleCloseGiftCard}
                  className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-gradient-to-r from-rose-600 via-red-600 to-amber-600 hover:brightness-110 text-white text-xs font-bold shadow-md transition-all"
                >
                  <span>{activeGift.ctaLabel}</span>
                  <ArrowRight size={13} />
                </Link>
                <button
                  type="button"
                  onClick={handleOpenGift}
                  className="px-2.5 py-2 rounded-xl bg-white/5 hover:bg-white/10 border border-white/10 text-[11px] font-semibold text-amber-200 transition-colors cursor-pointer inline-flex items-center gap-1.5"
                >
                  <span>Next Wish</span>
                  <Icon3D name="tree" size={14} />
                </button>
              </div>
            </div>
          )}

          {/* Animated Santa Character & Gift Box Button */}
          <div className="relative group flex items-center gap-2">
            {/* Confetti burst particles when gift opened */}
            {bursting && (
              <div aria-hidden="true" className="absolute -top-6 left-4 pointer-events-none flex gap-2 animate-bounce">
                <Icon3D name="gift" size={15} />
                <Icon3D name="sparkle" size={15} />
                <Icon3D name="snowflake" size={15} />
              </div>
            )}

            <button
              type="button"
              onClick={handleOpenGift}
              aria-label="Tap Christmas Thatha for a festive gift"
              className="relative flex items-center gap-2.5 pl-2 pr-3.5 py-1.5 rounded-full bg-gradient-to-r from-[#1a0a1e]/95 via-[#140924]/95 to-[#0d1222]/95 border border-rose-400/40 hover:border-amber-300/60 shadow-[0_8px_25px_rgba(0,0,0,0.5),0_0_20px_rgba(239,68,68,0.25)] backdrop-blur-xl transition-all hover:scale-105 active:scale-95 cursor-pointer"
            >
              {/* Animated SVG Santa holding a Gift Box */}
              <div className="paperino-santa-bob relative w-10 h-10 shrink-0 flex items-center justify-center">
                <svg viewBox="0 0 64 64" className="w-10 h-10 overflow-visible" aria-hidden="true">
                  {/* Hat */}
                  <path d="M18 24 C20 10 40 8 44 22 Z" fill="#DC2626" />
                  <circle cx="46" cy="14" r="4" fill="#FFFFFF" />
                  <rect x="16" y="21" width="28" height="6" rx="3" fill="#FFFFFF" />
                  {/* Face */}
                  <circle cx="30" cy="31" r="9.5" fill="#FDE68A" />
                  {/* Eyes & Rosy Cheeks */}
                  <circle cx="26.5" cy="29.5" r="1.4" fill="#18181B" />
                  <circle cx="33.5" cy="29.5" r="1.4" fill="#18181B" />
                  <circle cx="24" cy="32" r="2" fill="#FB7185" opacity="0.55" />
                  <circle cx="36" cy="32" r="2" fill="#FB7185" opacity="0.55" />
                  {/* Beard */}
                  <path d="M20 33 C20 45 40 45 40 33 C37 36 23 36 20 33 Z" fill="#FFFFFF" />
                  {/* Coat */}
                  <path d="M16 54 C16 43 44 43 44 54 Z" fill="#DC2626" />
                  <rect x="28" y="45" width="4" height="9" fill="#FFFFFF" />
                  {/* Animated Gift Box in Santa's Hand */}
                  <g className="paperino-gift-wiggle" style={{ transformOrigin: "48px 48px" }}>
                    <rect x="40" y="39" width="16" height="15" rx="2.5" fill="#10B981" stroke="#FBBF24" strokeWidth="1.5" />
                    <rect x="46.5" y="39" width="3" height="15" fill="#FBBF24" />
                    <rect x="40" y="45" width="16" height="3" fill="#FBBF24" />
                    <path d="M48 39 C45 35 42 36 45 39 M48 39 C51 35 54 36 51 39" stroke="#FBBF24" strokeWidth="1.5" fill="none" />
                  </g>
                </svg>
              </div>

              <div className="flex flex-col items-start text-left pr-1">
                <span className="text-[11px] font-extrabold text-white leading-tight flex items-center gap-1">
                  <Gift size={12} className="text-amber-300" />
                  <span>Santa&apos;s Gift</span>
                </span>
                <span className="text-[9px] text-rose-200/80 font-medium hidden sm:inline-flex items-center gap-1">
                  2026 Notes &amp; Free Plans! Tap <Icon3D name="gift" size={12} />
                </span>
              </div>
            </button>

            {/* Small Dismiss button */}
            <button
              type="button"
              onClick={handleHideSanta}
              aria-label="Hide Santa widget"
              title="Minimize Santa"
              className="w-6 h-6 rounded-full bg-black/70 border border-white/15 text-gray-400 hover:text-white flex items-center justify-center opacity-70 hover:opacity-100 transition-all cursor-pointer"
            >
              <X size={11} />
            </button>
          </div>
        </div>
      ))}
    </>
  );
}
