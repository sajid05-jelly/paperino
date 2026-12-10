"use client";

import React, { useId } from "react";

export type Icon3DName =
  | "tree"
  | "gift"
  | "snowflake"
  | "santa"
  | "sparkle"
  | "bolt"
  | "rocket"
  | "flame"
  | "trophy"
  | "medal-gold"
  | "medal-silver"
  | "target"
  | "brain"
  | "pin"
  | "alert"
  | "briefcase"
  | "lock"
  | "info"
  | "construction"
  | "check"
  | "cross"
  | "warning"
  | "status-green"
  | "status-yellow"
  | "status-red"
  | "atom"
  | "gear"
  | "database"
  | "bot"
  | "link"
  | "cloud"
  | "book"
  | "globe"
  | "crown"
  | "party"
  | "chart"
  | "build";

export const EMOJI_TO_3D_NAME: Record<string, Icon3DName> = {
  "🎄": "tree",
  "🎁": "gift",
  "❄️": "snowflake",
  "❄": "snowflake",
  "🎅": "santa",
  "✨": "sparkle",
  "⚡": "bolt",
  "🚀": "rocket",
  "🔥": "flame",
  "🏆": "trophy",
  "🥇": "medal-gold",
  "🥈": "medal-silver",
  "🎯": "target",
  "🧠": "brain",
  "📍": "pin",
  "🚨": "alert",
  "💼": "briefcase",
  "🔒": "lock",
  "ℹ️": "info",
  "ℹ": "info",
  "🚧": "construction",
  "✅": "check",
  "❌": "cross",
  "⚠️": "warning",
  "⚠": "warning",
  "🟢": "status-green",
  "🟡": "status-yellow",
  "🔴": "status-red",
  "⚛️": "atom",
  "⚛": "atom",
  "⚙️": "gear",
  "⚙": "gear",
  "🗄️": "database",
  "🗄": "database",
  "🤖": "bot",
  "🔗": "link",
  "☁️": "cloud",
  "☁": "cloud",
  "📚": "book",
  "🌐": "globe",
  "👑": "crown",
  "🎉": "party",
  "📈": "chart",
  "🏗️": "build",
  "🏗": "build",
};

interface Icon3DProps {
  name: Icon3DName;
  size?: number;
  className?: string;
}

export function Icon3D({ name, size = 18, className = "" }: Icon3DProps) {
  const uid = useId().replace(/:/g, "");
  if (name === "tree" || name === "snowflake" || name === "sparkle") {
    return null;
  }
  const id = (suffix: string) => `i3d-${uid}-${suffix}`;

  const renderGlyph = () => {
    switch (name as Icon3DName) {
      case "tree":
        return (
          <>
            <defs>
              <linearGradient id={id("top")} x1="20%" y1="0%" x2="85%" y2="100%">
                <stop offset="0%" stopColor="#6EE7B7" />
                <stop offset="50%" stopColor="#10B981" />
                <stop offset="100%" stopColor="#065F46" />
              </linearGradient>
              <linearGradient id={id("mid")} x1="20%" y1="0%" x2="85%" y2="100%">
                <stop offset="0%" stopColor="#34D399" />
                <stop offset="55%" stopColor="#059669" />
                <stop offset="100%" stopColor="#064E3B" />
              </linearGradient>
              <linearGradient id={id("bot")} x1="20%" y1="0%" x2="85%" y2="100%">
                <stop offset="0%" stopColor="#10B981" />
                <stop offset="60%" stopColor="#047857" />
                <stop offset="100%" stopColor="#022C22" />
              </linearGradient>
              <linearGradient id={id("wood")} x1="0%" y1="0%" x2="100%" y2="100%">
                <stop offset="0%" stopColor="#D97706" />
                <stop offset="100%" stopColor="#78350F" />
              </linearGradient>
              <radialGradient id={id("star")} cx="35%" cy="30%" r="70%">
                <stop offset="0%" stopColor="#FEF08A" />
                <stop offset="55%" stopColor="#F59E0B" />
                <stop offset="100%" stopColor="#B45309" />
              </radialGradient>
            </defs>
            <ellipse cx="16" cy="29.5" rx="7" ry="1.8" fill="rgba(0,0,0,0.45)" />
            <rect x="13.5" y="23.5" width="5" height="5.5" rx="1.4" fill={`url(#${id("wood")})`} />
            <path d="M5.5 24.5 L16 13 L26.5 24.5 Q27 25.5 25.5 25.8 L6.5 25.8 Q5 25.5 5.5 24.5 Z" fill={`url(#${id("bot")})`} />
            <path d="M7.5 18.8 L16 8.5 L24.5 18.8 Q25 19.8 23.6 20 L8.4 20 Q7 19.8 7.5 18.8 Z" fill={`url(#${id("mid")})`} />
            <path d="M9.8 13 L16 5 L22.2 13 Q22.7 13.9 21.4 14.1 L10.6 14.1 Q9.3 13.9 9.8 13 Z" fill={`url(#${id("top")})`} />
            <path d="M16 5.4 L10.6 13.2 L13.5 13.2 Z" fill="rgba(255,255,255,0.22)" />
            <circle cx="13" cy="17.5" r="1.7" fill="#EF4444" />
            <circle cx="12.4" cy="16.9" r="0.55" fill="#FCA5A5" />
            <circle cx="19.2" cy="22" r="1.8" fill="#FBBF24" />
            <circle cx="18.6" cy="21.4" r="0.6" fill="#FEF08A" />
            <circle cx="11.2" cy="22.8" r="1.5" fill="#38BDF8" />
            <circle cx="10.7" cy="22.3" r="0.5" fill="#BAE6FD" />
            <path d="M16 1.3 L17.1 3.7 L19.7 4 L17.7 5.8 L18.3 8.4 L16 7.1 L13.7 8.4 L14.3 5.8 L12.3 4 L14.9 3.7 Z" fill={`url(#${id("star")})`} />
          </>
        );

      case "gift":
        return (
          <>
            <defs>
              <linearGradient id={id("boxL")} x1="0%" y1="0%" x2="100%" y2="100%">
                <stop offset="0%" stopColor="#FB7185" />
                <stop offset="45%" stopColor="#E11D48" />
                <stop offset="100%" stopColor="#881337" />
              </linearGradient>
              <linearGradient id={id("boxR")} x1="0%" y1="0%" x2="100%" y2="100%">
                <stop offset="0%" stopColor="#E11D48" />
                <stop offset="100%" stopColor="#4C0519" />
              </linearGradient>
              <linearGradient id={id("lid")} x1="0%" y1="0%" x2="100%" y2="100%">
                <stop offset="0%" stopColor="#FDA4AF" />
                <stop offset="45%" stopColor="#F43F5E" />
                <stop offset="100%" stopColor="#9F1239" />
              </linearGradient>
              <linearGradient id={id("gold")} x1="15%" y1="0%" x2="85%" y2="100%">
                <stop offset="0%" stopColor="#FEF08A" />
                <stop offset="50%" stopColor="#F59E0B" />
                <stop offset="100%" stopColor="#B45309" />
              </linearGradient>
            </defs>
            <ellipse cx="16" cy="29" rx="10" ry="2" fill="rgba(0,0,0,0.45)" />
            <path d="M5 13.5 L16 18 L16 28.5 L5 24 Z" fill={`url(#${id("boxL")})`} />
            <path d="M16 18 L27 13.5 L27 24 L16 28.5 Z" fill={`url(#${id("boxR")})`} />
            <path d="M9.3 15.2 L12.3 16.5 L12.3 27 L9.3 25.8 Z" fill={`url(#${id("gold")})`} />
            <path d="M19.7 16.5 L22.7 15.2 L22.7 25.8 L19.7 27 Z" fill={`url(#${id("gold")})`} />
            <path d="M3.5 10.5 L16 5.5 L28.5 10.5 L16 15.8 Z" fill={`url(#${id("lid")})`} />
            <path d="M3.5 10.5 L16 15.8 L16 18.8 L3.5 13.5 Z" fill="#BE123C" />
            <path d="M16 15.8 L28.5 10.5 L28.5 13.5 L16 18.8 Z" fill="#881337" />
            <path d="M9.8 8 L22.2 13 L19.4 14.3 L7 9.3 Z" fill={`url(#${id("gold")})`} />
            <path d="M22.2 8 L9.8 13 L12.6 14.3 L25 9.3 Z" fill={`url(#${id("gold")})`} />
            <path d="M16 7.5 C12.5 3 8 5.2 11.2 8.2 C13 9.7 16 9 16 9 Z" fill={`url(#${id("gold")})`} />
            <path d="M16 7.5 C19.5 3 24 5.2 20.8 8.2 C19 9.7 16 9 16 9 Z" fill={`url(#${id("gold")})`} />
            <circle cx="16" cy="8.7" r="2" fill="#FEF08A" />
          </>
        );

      case "snowflake":
        return (
          <>
            <defs>
              <radialGradient id={id("ice")} cx="32%" cy="28%" r="75%">
                <stop offset="0%" stopColor="#F0FDFA" />
                <stop offset="40%" stopColor="#67E8F9" />
                <stop offset="80%" stopColor="#0891B2" />
                <stop offset="100%" stopColor="#164E63" />
              </radialGradient>
              <radialGradient id={id("gem")} cx="32%" cy="28%" r="70%">
                <stop offset="0%" stopColor="#FFFFFF" />
                <stop offset="55%" stopColor="#38BDF8" />
                <stop offset="100%" stopColor="#0369A1" />
              </radialGradient>
            </defs>
            <g stroke={`url(#${id("ice")})`} strokeWidth="2.6" strokeLinecap="round" strokeLinejoin="round" fill="none">
              <line x1="16" y1="3" x2="16" y2="29" />
              <line x1="4.7" y1="9.5" x2="27.3" y2="22.5" />
              <line x1="27.3" y1="9.5" x2="4.7" y2="22.5" />
              <path d="M12.8 6.5 L16 9.5 L19.2 6.5" strokeWidth="2" />
              <path d="M12.8 25.5 L16 22.5 L19.2 25.5" strokeWidth="2" />
              <path d="M6.4 13.7 L10.4 12.8 L9.5 8.8" strokeWidth="2" />
              <path d="M25.6 18.3 L21.6 19.2 L22.5 23.2" strokeWidth="2" />
              <path d="M22.5 8.8 L21.6 12.8 L25.6 13.7" strokeWidth="2" />
              <path d="M9.5 23.2 L10.4 19.2 L6.4 18.3" strokeWidth="2" />
            </g>
            <polygon points="16,11.5 19.9,13.75 19.9,18.25 16,20.5 12.1,18.25 12.1,13.75" fill={`url(#${id("gem")})`} stroke="#E0F2FE" strokeWidth="0.9" />
            <circle cx="14.7" cy="14.5" r="1.2" fill="rgba(255,255,255,0.8)" />
          </>
        );

      case "santa":
        return (
          <>
            <defs>
              <radialGradient id={id("skin")} cx="35%" cy="30%" r="70%">
                <stop offset="0%" stopColor="#FED7AA" />
                <stop offset="65%" stopColor="#FDBA74" />
                <stop offset="100%" stopColor="#EA580C" />
              </radialGradient>
              <linearGradient id={id("hat")} x1="15%" y1="0%" x2="85%" y2="100%">
                <stop offset="0%" stopColor="#F87171" />
                <stop offset="50%" stopColor="#DC2626" />
                <stop offset="100%" stopColor="#7F1D1D" />
              </linearGradient>
              <linearGradient id={id("fur")} x1="20%" y1="0%" x2="80%" y2="100%">
                <stop offset="0%" stopColor="#FFFFFF" />
                <stop offset="70%" stopColor="#E2E8F0" />
                <stop offset="100%" stopColor="#94A3B8" />
              </linearGradient>
            </defs>
            <ellipse cx="16" cy="29.5" rx="8" ry="1.6" fill="rgba(0,0,0,0.4)" />
            <circle cx="16" cy="17.5" r="8.2" fill={`url(#${id("skin")})`} />
            <path d="M7.5 17.8 C7.5 26 11.5 29.2 16 29.2 C20.5 29.2 24.5 26 24.5 17.8 C22.5 20.5 19.5 21 16 20.5 C12.5 21 9.5 20.5 7.5 17.8 Z" fill={`url(#${id("fur")})`} />
            <path d="M10.5 18.8 C12.5 17.2 14.5 18.2 16 19.5 C17.5 18.2 19.5 17.2 21.5 18.8 C19.5 21 17 20.6 16 20 C15 20.6 12.5 21 10.5 18.8 Z" fill="#FFFFFF" />
            <circle cx="16" cy="17.2" r="1.7" fill="#F43F5E" />
            <circle cx="13" cy="14.7" r="1.1" fill="#0F172A" />
            <circle cx="19" cy="14.7" r="1.1" fill="#0F172A" />
            <circle cx="12.6" cy="14.3" r="0.4" fill="#FFFFFF" />
            <circle cx="18.6" cy="14.3" r="0.4" fill="#FFFFFF" />
            <path d="M7.8 11.8 C9.5 3.8 22 2.5 25.8 10.2 L23.2 11.6 Z" fill={`url(#${id("hat")})`} />
            <rect x="6.5" y="10.2" width="18.8" height="4" rx="2" fill={`url(#${id("fur")})`} />
            <circle cx="26.2" cy="10.2" r="2.7" fill={`url(#${id("fur")})`} />
          </>
        );

      case "sparkle":
        return (
          <>
            <defs>
              <linearGradient id={id("gA")} x1="15%" y1="0%" x2="85%" y2="100%">
                <stop offset="0%" stopColor="#FEF9C3" />
                <stop offset="45%" stopColor="#FBBF24" />
                <stop offset="100%" stopColor="#B45309" />
              </linearGradient>
              <linearGradient id={id("gB")} x1="0%" y1="0%" x2="100%" y2="100%">
                <stop offset="0%" stopColor="#FDE047" />
                <stop offset="100%" stopColor="#D97706" />
              </linearGradient>
            </defs>
            <path d="M14.5 2.5 C15.6 10.2 17.8 12.4 25.5 13.5 C17.8 14.6 15.6 16.8 14.5 24.5 C13.4 16.8 11.2 14.6 3.5 13.5 C11.2 12.4 13.4 10.2 14.5 2.5 Z" fill={`url(#${id("gA")})`} />
            <path d="M14.5 2.5 L14.5 13.5 L3.5 13.5 C11.2 12.4 13.4 10.2 14.5 2.5 Z" fill="rgba(255,255,255,0.45)" />
            <path d="M24.5 18 C25 21.5 26 22.5 29.5 23 C26 23.5 25 24.5 24.5 28 C24 24.5 23 23.5 19.5 23 C23 22.5 24 21.5 24.5 18 Z" fill={`url(#${id("gB")})`} />
            <circle cx="7.5" cy="23.5" r="2.2" fill={`url(#${id("gB")})`} />
            <circle cx="6.8" cy="22.8" r="0.7" fill="#FEF9C3" />
          </>
        );

      case "bolt":
        return (
          <>
            <defs>
              <linearGradient id={id("boltG")} x1="20%" y1="0%" x2="85%" y2="100%">
                <stop offset="0%" stopColor="#FEF08A" />
                <stop offset="45%" stopColor="#FBBF24" />
                <stop offset="100%" stopColor="#D97706" />
              </linearGradient>
            </defs>
            <path d="M18.5 2.5 L7.2 17.2 L14.8 17.2 L12.5 29.5 L25 14.2 L17.3 14.2 Z" fill={`url(#${id("boltG")})`} stroke="#F59E0B" strokeWidth="0.6" strokeLinejoin="round" />
            <path d="M18.5 2.5 L7.2 17.2 L12.8 17.2 L17.5 8.5 Z" fill="rgba(255,255,255,0.42)" />
          </>
        );

      case "rocket":
        return (
          <>
            <defs>
              <linearGradient id={id("hull")} x1="15%" y1="0%" x2="85%" y2="100%">
                <stop offset="0%" stopColor="#F8FAFC" />
                <stop offset="55%" stopColor="#CBD5E1" />
                <stop offset="100%" stopColor="#64748B" />
              </linearGradient>
              <linearGradient id={id("nose")} x1="0%" y1="0%" x2="100%" y2="100%">
                <stop offset="0%" stopColor="#FB7185" />
                <stop offset="55%" stopColor="#E11D48" />
                <stop offset="100%" stopColor="#881337" />
              </linearGradient>
              <radialGradient id={id("port")} cx="35%" cy="30%" r="70%">
                <stop offset="0%" stopColor="#E0F2FE" />
                <stop offset="50%" stopColor="#38BDF8" />
                <stop offset="100%" stopColor="#0369A1" />
              </radialGradient>
              <linearGradient id={id("fire")} x1="0%" y1="0%" x2="100%" y2="100%">
                <stop offset="0%" stopColor="#FEF08A" />
                <stop offset="55%" stopColor="#F97316" />
                <stop offset="100%" stopColor="#DC2626" />
              </linearGradient>
            </defs>
            <path d="M6 26 C5 22 8.5 19.5 11.5 22.5 C11.5 25.5 9 27.5 6 26 Z" fill={`url(#${id("fire")})`} />
            <path d="M11 14 L5.5 15 L9.5 19.5 Z" fill={`url(#${id("nose")})`} />
            <path d="M18 21 L17 26.5 L12.5 22.5 Z" fill={`url(#${id("nose")})`} />
            <path d="M27.5 4.5 C20 5 14 9 9.5 17.5 L14.5 22.5 C23 18 27 12 27.5 4.5 Z" fill={`url(#${id("hull")})`} />
            <path d="M27.5 4.5 C23.5 4.8 20.3 6 17.7 8.4 L23.6 14.3 C26 11.7 27.2 8.5 27.5 4.5 Z" fill={`url(#${id("nose")})`} />
            <circle cx="17.8" cy="14.2" r="3.1" fill={`url(#${id("port")})`} stroke="#475569" strokeWidth="1" />
            <circle cx="16.9" cy="13.3" r="0.9" fill="#FFFFFF" opacity="0.85" />
          </>
        );

      case "flame":
        return (
          <>
            <defs>
              <linearGradient id={id("flm")} x1="25%" y1="0%" x2="75%" y2="100%">
                <stop offset="0%" stopColor="#FDE047" />
                <stop offset="45%" stopColor="#F97316" />
                <stop offset="100%" stopColor="#DC2626" />
              </linearGradient>
            </defs>
            <path d="M16.8 2.8 C20.5 7.5 25.5 11.8 25.5 18.8 C25.5 24.5 21.2 29 16 29 C10.8 29 6.5 24.5 6.5 18.8 C6.5 14 9.5 10.2 12 8.2 C11.8 11 13.2 12.2 14.5 11.2 C15.2 8.2 15.8 5 16.8 2.8 Z" fill={`url(#${id("flm")})`} />
            <path d="M16 14.5 C18.5 17 20.5 19 20.5 22.2 C20.5 25 18.5 27 16 27 C13.5 27 11.5 25 11.5 22.2 C11.5 19.8 13.2 17.8 16 14.5 Z" fill="#FEF08A" opacity="0.88" />
          </>
        );

      case "trophy":
        return (
          <>
            <defs>
              <linearGradient id={id("cup")} x1="15%" y1="0%" x2="85%" y2="100%">
                <stop offset="0%" stopColor="#FEF08A" />
                <stop offset="45%" stopColor="#F59E0B" />
                <stop offset="100%" stopColor="#92400E" />
              </linearGradient>
              <linearGradient id={id("base")} x1="0%" y1="0%" x2="100%" y2="100%">
                <stop offset="0%" stopColor="#78350F" />
                <stop offset="100%" stopColor="#292524" />
              </linearGradient>
            </defs>
            <path d="M9.5 7.5 H5.8 C4.6 7.5 4.2 12.8 7.5 14.5 L9.8 14.5" fill="none" stroke={`url(#${id("cup")})`} strokeWidth="2.2" strokeLinecap="round" />
            <path d="M22.5 7.5 H26.2 C27.4 7.5 27.8 12.8 24.5 14.5 L22.2 14.5" fill="none" stroke={`url(#${id("cup")})`} strokeWidth="2.2" strokeLinecap="round" />
            <path d="M9 5.5 H23 L21.8 15.5 C21.2 19 18.8 20.8 16 20.8 C13.2 20.8 10.8 19 10.2 15.5 Z" fill={`url(#${id("cup")})`} />
            <rect x="14.2" y="20.4" width="3.6" height="4.8" fill={`url(#${id("cup")})`} />
            <rect x="10.2" y="25" width="11.6" height="3.8" rx="1.2" fill={`url(#${id("base")})`} />
            <path d="M10.5 7 L13.5 7 L12.5 16.5 C11 15 10.6 11 10.5 7 Z" fill="rgba(255,255,255,0.35)" />
          </>
        );

      case "medal-gold":
      case "medal-silver": {
        const isGold = name === "medal-gold";
        return (
          <>
            <defs>
              <radialGradient id={id("coin")} cx="32%" cy="28%" r="72%">
                <stop offset="0%" stopColor={isGold ? "#FEF9C3" : "#F8FAFC"} />
                <stop offset="55%" stopColor={isGold ? "#F59E0B" : "#94A3B8"} />
                <stop offset="100%" stopColor={isGold ? "#92400E" : "#334155"} />
              </radialGradient>
              <linearGradient id={id("rib")} x1="0%" y1="0%" x2="100%" y2="100%">
                <stop offset="0%" stopColor={isGold ? "#F43F5E" : "#6366F1"} />
                <stop offset="100%" stopColor={isGold ? "#9F1239" : "#312E81"} />
              </linearGradient>
            </defs>
            <path d="M9 3 H14.2 L16 12.5 L12.2 12.5 Z" fill={`url(#${id("rib")})`} />
            <path d="M23 3 H17.8 L16 12.5 L19.8 12.5 Z" fill={`url(#${id("rib")})`} />
            <circle cx="16" cy="19.5" r="9.2" fill={`url(#${id("coin")})`} stroke={isGold ? "#FEF08A" : "#E2E8F0"} strokeWidth="1" />
            <circle cx="16" cy="19.5" r="6.6" fill="none" stroke="rgba(255,255,255,0.38)" strokeWidth="0.9" />
            <text x="16" y="23" textAnchor="middle" fontSize="10" fontWeight="900" fill={isGold ? "#78350F" : "#1E293B"}>
              {isGold ? "1" : "2"}
            </text>
          </>
        );
      }

      case "target":
        return (
          <>
            <defs>
              <radialGradient id={id("ring")} cx="35%" cy="30%" r="75%">
                <stop offset="0%" stopColor="#FDA4AF" />
                <stop offset="55%" stopColor="#E11D48" />
                <stop offset="100%" stopColor="#881337" />
              </radialGradient>
            </defs>
            <circle cx="15" cy="17" r="11" fill={`url(#${id("ring")})`} />
            <circle cx="15" cy="17" r="7.5" fill="#F8FAFC" />
            <circle cx="15" cy="17" r="4.2" fill={`url(#${id("ring")})`} />
            <circle cx="15" cy="17" r="1.7" fill="#FEF08A" />
            <line x1="15.5" y1="16.5" x2="27" y2="5" stroke="#38BDF8" strokeWidth="2.2" strokeLinecap="round" />
            <polygon points="24,5 28.5,3.5 27,8" fill="#FBBF24" />
          </>
        );

      case "brain":
        return (
          <>
            <defs>
              <radialGradient id={id("br")} cx="35%" cy="28%" r="72%">
                <stop offset="0%" stopColor="#FBCFE8" />
                <stop offset="55%" stopColor="#EC4899" />
                <stop offset="100%" stopColor="#831843" />
              </radialGradient>
            </defs>
            <path d="M15.4 6 C11 5.5 7.5 8.5 7.5 12.2 C5.2 13.5 4.8 17.8 7 20 C6.8 23.8 10.4 26.2 14.5 25.2 L15.4 25 Z" fill={`url(#${id("br")})`} />
            <path d="M16.6 6 C21 5.5 24.5 8.5 24.5 12.2 C26.8 13.5 27.2 17.8 25 20 C25.2 23.8 21.6 26.2 17.5 25.2 L16.6 25 Z" fill={`url(#${id("br")})`} />
            <path d="M10.5 11.5 C12.5 11.5 13 14.2 10.5 15 M21.5 11.5 C19.5 11.5 19 14.2 21.5 15 M11 19.5 C12.5 18 14 19.5 13.5 21.5 M21 19.5 C19.5 18 18 19.5 18.5 21.5" stroke="rgba(255,255,255,0.48)" strokeWidth="1.4" strokeLinecap="round" fill="none" />
          </>
        );

      case "pin":
        return (
          <>
            <defs>
              <radialGradient id={id("pinR")} cx="32%" cy="28%" r="72%">
                <stop offset="0%" stopColor="#FDA4AF" />
                <stop offset="50%" stopColor="#F43F5E" />
                <stop offset="100%" stopColor="#881337" />
              </radialGradient>
            </defs>
            <ellipse cx="16" cy="29" rx="5.5" ry="1.6" fill="rgba(0,0,0,0.4)" />
            <path d="M16 3.5 C10.5 3.5 6.5 7.5 6.5 12.8 C6.5 19.2 16 28.2 16 28.2 C16 28.2 25.5 19.2 25.5 12.8 C25.5 7.5 21.5 3.5 16 3.5 Z" fill={`url(#${id("pinR")})`} />
            <circle cx="16" cy="12.5" r="3.6" fill="#FFFFFF" opacity="0.92" />
            <circle cx="15" cy="11.5" r="1.2" fill="#FDA4AF" />
          </>
        );

      case "alert":
        return (
          <>
            <defs>
              <radialGradient id={id("srn")} cx="35%" cy="30%" r="72%">
                <stop offset="0%" stopColor="#FCA5A5" />
                <stop offset="50%" stopColor="#EF4444" />
                <stop offset="100%" stopColor="#7F1D1D" />
              </radialGradient>
            </defs>
            <path d="M9.5 23 V14 C9.5 9.8 12.4 7 16 7 C19.6 7 22.5 9.8 22.5 14 V23 Z" fill={`url(#${id("srn")})`} />
            <rect x="7" y="22.5" width="18" height="4.8" rx="1.6" fill="#475569" />
            <path d="M12 11.5 C12 9.5 14 8.5 15 8.5" stroke="#FFFFFF" strokeWidth="1.6" strokeLinecap="round" fill="none" opacity="0.7" />
            <line x1="16" y1="2.2" x2="16" y2="4.6" stroke="#FCA5A5" strokeWidth="1.8" strokeLinecap="round" />
            <line x1="5.5" y1="8.5" x2="7.8" y2="9.8" stroke="#FCA5A5" strokeWidth="1.8" strokeLinecap="round" />
            <line x1="26.5" y1="8.5" x2="24.2" y2="9.8" stroke="#FCA5A5" strokeWidth="1.8" strokeLinecap="round" />
          </>
        );

      case "briefcase":
        return (
          <>
            <defs>
              <linearGradient id={id("brf")} x1="15%" y1="0%" x2="85%" y2="100%">
                <stop offset="0%" stopColor="#A78BFA" />
                <stop offset="45%" stopColor="#6D28D9" />
                <stop offset="100%" stopColor="#2E1065" />
              </linearGradient>
            </defs>
            <path d="M11.5 9.5 V6.8 C11.5 5.8 12.3 5 13.3 5 H18.7 C19.7 5 20.5 5.8 20.5 6.8 V9.5" fill="none" stroke="#CBD5E1" strokeWidth="2.2" />
            <rect x="4" y="9" width="24" height="18" rx="3.8" fill={`url(#${id("brf")})`} />
            <path d="M4 13 C10 16.5 22 16.5 28 13 V9.8 C28 9.2 27.4 9 26.8 9 H5.2 C4.6 9 4 9.2 4 9.8 Z" fill="rgba(255,255,255,0.16)" />
            <rect x="13.5" y="13.8" width="5" height="3.2" rx="1" fill="#FBBF24" />
          </>
        );

      case "lock":
        return (
          <>
            <defs>
              <linearGradient id={id("lck")} x1="15%" y1="0%" x2="85%" y2="100%">
                <stop offset="0%" stopColor="#FDE047" />
                <stop offset="50%" stopColor="#F59E0B" />
                <stop offset="100%" stopColor="#92400E" />
              </linearGradient>
            </defs>
            <path d="M10.5 14 V10 C10.5 6.8 12.9 4.5 16 4.5 C19.1 4.5 21.5 6.8 21.5 10 V14" fill="none" stroke="#CBD5E1" strokeWidth="3" strokeLinecap="round" />
            <rect x="6.8" y="13.5" width="18.4" height="14" rx="3.4" fill={`url(#${id("lck")})`} />
            <circle cx="16" cy="19.5" r="2" fill="#451A03" />
            <rect x="15" y="20.5" width="2" height="3.8" rx="1" fill="#451A03" />
          </>
        );

      case "info":
        return (
          <>
            <defs>
              <radialGradient id={id("inf")} cx="32%" cy="28%" r="72%">
                <stop offset="0%" stopColor="#7DD3FC" />
                <stop offset="55%" stopColor="#0284C7" />
                <stop offset="100%" stopColor="#0C4A6E" />
              </radialGradient>
            </defs>
            <circle cx="16" cy="16" r="12" fill={`url(#${id("inf")})`} />
            <circle cx="16" cy="10.2" r="1.6" fill="#FFFFFF" />
            <rect x="14.5" y="14" width="3" height="8.8" rx="1.5" fill="#FFFFFF" />
          </>
        );

      case "construction":
        return (
          <>
            <defs>
              <linearGradient id={id("con")} x1="0%" y1="0%" x2="100%" y2="100%">
                <stop offset="0%" stopColor="#FDE047" />
                <stop offset="60%" stopColor="#F59E0B" />
                <stop offset="100%" stopColor="#B45309" />
              </linearGradient>
            </defs>
            <rect x="7.5" y="20" width="3" height="8" rx="1" fill="#64748B" />
            <rect x="21.5" y="20" width="3" height="8" rx="1" fill="#64748B" />
            <rect x="4" y="9" width="24" height="12" rx="2.8" fill={`url(#${id("con")})`} />
            <path d="M8 9 L13 9 L9 21 L4.5 21 Z M17 9 L22 9 L18 21 L13 21 Z M25 9 L28 9 L28 16.5 L26 21 L22 21 Z" fill="#18181B" opacity="0.82" />
            <circle cx="9" cy="6.2" r="2.2" fill="#F97316" />
            <circle cx="23" cy="6.2" r="2.2" fill="#F97316" />
          </>
        );

      case "check":
        return (
          <>
            <defs>
              <radialGradient id={id("chk")} cx="32%" cy="28%" r="72%">
                <stop offset="0%" stopColor="#6EE7B7" />
                <stop offset="55%" stopColor="#10B981" />
                <stop offset="100%" stopColor="#065F46" />
              </radialGradient>
            </defs>
            <rect x="4" y="4" width="24" height="24" rx="7" fill={`url(#${id("chk")})`} />
            <path d="M10.2 16.4 L14.1 20.3 L22 12" fill="none" stroke="#FFFFFF" strokeWidth="3" strokeLinecap="round" strokeLinejoin="round" />
          </>
        );

      case "cross":
        return (
          <>
            <defs>
              <radialGradient id={id("crs")} cx="32%" cy="28%" r="72%">
                <stop offset="0%" stopColor="#FDA4AF" />
                <stop offset="55%" stopColor="#E11D48" />
                <stop offset="100%" stopColor="#881337" />
              </radialGradient>
            </defs>
            <rect x="4" y="4" width="24" height="24" rx="7" fill={`url(#${id("crs")})`} />
            <path d="M11.5 11.5 L20.5 20.5 M20.5 11.5 L11.5 20.5" fill="none" stroke="#FFFFFF" strokeWidth="3" strokeLinecap="round" />
          </>
        );

      case "warning":
        return (
          <>
            <defs>
              <linearGradient id={id("wrn")} x1="25%" y1="0%" x2="80%" y2="100%">
                <stop offset="0%" stopColor="#FEF08A" />
                <stop offset="55%" stopColor="#F59E0B" />
                <stop offset="100%" stopColor="#B45309" />
              </linearGradient>
            </defs>
            <path d="M16 4 L28.5 26.2 C29.1 27.2 28.4 28.5 27.2 28.5 H4.8 C3.6 28.5 2.9 27.2 3.5 26.2 Z" fill={`url(#${id("wrn")})`} />
            <rect x="14.7" y="12" width="2.6" height="8" rx="1.3" fill="#451A03" />
            <circle cx="16" cy="23.3" r="1.5" fill="#451A03" />
          </>
        );

      case "status-green":
      case "status-yellow":
      case "status-red": {
        const stops =
          name === "status-green"
            ? ["#A7F3D0", "#10B981", "#064E3B"]
            : name === "status-yellow"
            ? ["#FEF08A", "#F59E0B", "#92400E"]
            : ["#FDA4AF", "#EF4444", "#7F1D1D"];
        return (
          <>
            <defs>
              <radialGradient id={id("orb")} cx="32%" cy="28%" r="72%">
                <stop offset="0%" stopColor={stops[0]} />
                <stop offset="50%" stopColor={stops[1]} />
                <stop offset="100%" stopColor={stops[2]} />
              </radialGradient>
            </defs>
            <circle cx="16" cy="16" r="10.5" fill={`url(#${id("orb")})`} />
            <ellipse cx="12.5" cy="11.5" rx="3.4" ry="2" transform="rotate(-30 12.5 11.5)" fill="rgba(255,255,255,0.65)" />
          </>
        );
      }

      case "atom":
        return (
          <>
            <defs>
              <radialGradient id={id("nuc")} cx="32%" cy="28%" r="70%">
                <stop offset="0%" stopColor="#E0F2FE" />
                <stop offset="55%" stopColor="#38BDF8" />
                <stop offset="100%" stopColor="#0284C7" />
              </radialGradient>
            </defs>
            <ellipse cx="16" cy="16" rx="12.5" ry="4.8" transform="rotate(30 16 16)" fill="none" stroke="#38BDF8" strokeWidth="1.9" />
            <ellipse cx="16" cy="16" rx="12.5" ry="4.8" transform="rotate(-30 16 16)" fill="none" stroke="#818CF8" strokeWidth="1.9" />
            <ellipse cx="16" cy="16" rx="12.5" ry="4.8" transform="rotate(90 16 16)" fill="none" stroke="#22D3EE" strokeWidth="1.9" />
            <circle cx="16" cy="16" r="3.8" fill={`url(#${id("nuc")})`} />
          </>
        );

      case "gear":
        return (
          <>
            <defs>
              <linearGradient id={id("gr")} x1="15%" y1="0%" x2="85%" y2="100%">
                <stop offset="0%" stopColor="#E2E8F0" />
                <stop offset="55%" stopColor="#94A3B8" />
                <stop offset="100%" stopColor="#334155" />
              </linearGradient>
            </defs>
            <path d="M13.5 3.5 H18.5 L19.2 6.8 C20.3 7.2 21.3 7.8 22.1 8.5 L25.2 7.2 L27.7 11.5 L25 13.7 C25.2 14.8 25.2 17.2 25 18.3 L27.7 20.5 L25.2 24.8 L22.1 23.5 C21.3 24.2 20.3 24.8 19.2 25.2 L18.5 28.5 H13.5 L12.8 25.2 C11.7 24.8 10.7 24.2 9.9 23.5 L6.8 24.8 L4.3 20.5 L7 18.3 C6.8 17.2 6.8 14.8 7 13.7 L4.3 11.5 L6.8 7.2 L9.9 8.5 C10.7 7.8 11.7 7.2 12.8 6.8 Z" fill={`url(#${id("gr")})`} />
            <circle cx="16" cy="16" r="4.8" fill="#0F172A" stroke="#CBD5E1" strokeWidth="1.4" />
          </>
        );

      case "database":
        return (
          <>
            <defs>
              <linearGradient id={id("db")} x1="0%" y1="0%" x2="100%" y2="100%">
                <stop offset="0%" stopColor="#5EEAD4" />
                <stop offset="55%" stopColor="#0D9488" />
                <stop offset="100%" stopColor="#134E4A" />
              </linearGradient>
            </defs>
            <path d="M6 19 V24.5 C6 26.8 10.5 28.5 16 28.5 C21.5 28.5 26 26.8 26 24.5 V19 Z" fill={`url(#${id("db")})`} />
            <path d="M6 13 V18.5 C6 20.8 10.5 22.5 16 22.5 C21.5 22.5 26 20.8 26 18.5 V13 Z" fill={`url(#${id("db")})`} />
            <path d="M6 7.5 V12.5 C6 14.8 10.5 16.5 16 16.5 C21.5 16.5 26 14.8 26 12.5 V7.5 Z" fill={`url(#${id("db")})`} />
            <ellipse cx="16" cy="7.5" rx="10" ry="3.8" fill="#99F6E4" />
          </>
        );

      case "bot":
        return (
          <>
            <defs>
              <linearGradient id={id("bt")} x1="15%" y1="0%" x2="85%" y2="100%">
                <stop offset="0%" stopColor="#E2E8F0" />
                <stop offset="55%" stopColor="#818CF8" />
                <stop offset="100%" stopColor="#3730A3" />
              </linearGradient>
            </defs>
            <line x1="16" y1="4.5" x2="16" y2="9" stroke="#CBD5E1" strokeWidth="2.2" />
            <circle cx="16" cy="4.2" r="2.2" fill="#22D3EE" />
            <rect x="5.5" y="9" width="21" height="18" rx="6" fill={`url(#${id("bt")})`} />
            <rect x="8.5" y="13.5" width="15" height="7" rx="3.2" fill="#0F172A" />
            <circle cx="12.5" cy="17" r="1.8" fill="#38BDF8" />
            <circle cx="19.5" cy="17" r="1.8" fill="#38BDF8" />
          </>
        );

      case "link":
        return (
          <>
            <defs>
              <linearGradient id={id("ln")} x1="0%" y1="0%" x2="100%" y2="100%">
                <stop offset="0%" stopColor="#C4B5FD" />
                <stop offset="55%" stopColor="#8B5CF6" />
                <stop offset="100%" stopColor="#4C1D95" />
              </linearGradient>
            </defs>
            <rect x="5" y="12.5" width="13.5" height="9" rx="4.5" transform="rotate(-35 12 17)" fill="none" stroke={`url(#${id("ln")})`} strokeWidth="3.4" />
            <rect x="13.5" y="10.5" width="13.5" height="9" rx="4.5" transform="rotate(-35 20 15)" fill="none" stroke="#38BDF8" strokeWidth="3.4" />
          </>
        );

      case "cloud":
        return (
          <>
            <defs>
              <linearGradient id={id("cld")} x1="20%" y1="0%" x2="80%" y2="100%">
                <stop offset="0%" stopColor="#F0F9FF" />
                <stop offset="60%" stopColor="#BAE6FD" />
                <stop offset="100%" stopColor="#0284C7" />
              </linearGradient>
            </defs>
            <path d="M9 24.5 H23.5 C26.8 24.5 29 22.1 29 19 C29 16.2 27 14 24.4 13.7 C23.6 9.3 19.7 6.5 15.2 7 C11.4 7.4 8.5 10.4 8.2 14 C5.2 14.5 3 16.9 3 19.8 C3 22.7 5.6 24.5 9 24.5 Z" fill={`url(#${id("cld")})`} />
          </>
        );

      case "book":
        return (
          <>
            <defs>
              <linearGradient id={id("bk1")} x1="0%" y1="0%" x2="100%" y2="100%">
                <stop offset="0%" stopColor="#A78BFA" />
                <stop offset="100%" stopColor="#5B21B6" />
              </linearGradient>
              <linearGradient id={id("bk2")} x1="0%" y1="0%" x2="100%" y2="100%">
                <stop offset="0%" stopColor="#38BDF8" />
                <stop offset="100%" stopColor="#0369A1" />
              </linearGradient>
            </defs>
            <rect x="5" y="18" width="22" height="7.5" rx="2" fill={`url(#${id("bk2")})`} />
            <rect x="8.5" y="19.5" width="16.5" height="4.2" rx="1" fill="#F8FAFC" />
            <rect x="6.5" y="8" width="19" height="8" rx="2" fill={`url(#${id("bk1")})`} />
            <rect x="10" y="9.8" width="13.5" height="4.2" rx="1" fill="#F8FAFC" />
          </>
        );

      case "globe":
        return (
          <>
            <defs>
              <radialGradient id={id("glb")} cx="32%" cy="28%" r="72%">
                <stop offset="0%" stopColor="#7DD3FC" />
                <stop offset="55%" stopColor="#2563EB" />
                <stop offset="100%" stopColor="#1E3A8A" />
              </radialGradient>
            </defs>
            <circle cx="16" cy="16" r="11.5" fill={`url(#${id("glb")})`} />
            <ellipse cx="16" cy="16" rx="5.2" ry="11.5" fill="none" stroke="#93C5FD" strokeWidth="1.2" opacity="0.7" />
            <line x1="4.8" y1="16" x2="27.2" y2="16" stroke="#93C5FD" strokeWidth="1.2" opacity="0.7" />
            <path d="M11 9.5 C14 11 17 10 19.5 12 C21.5 13.5 21 17 18.5 18 C16.5 18.8 17 22 14.5 23 C12 22 10.5 18.5 11.5 16 C12.5 13.5 9.5 12 11 9.5 Z" fill="#34D399" opacity="0.85" />
          </>
        );

      case "crown":
        return (
          <>
            <defs>
              <linearGradient id={id("crn")} x1="15%" y1="0%" x2="85%" y2="100%">
                <stop offset="0%" stopColor="#FEF08A" />
                <stop offset="50%" stopColor="#F59E0B" />
                <stop offset="100%" stopColor="#92400E" />
              </linearGradient>
            </defs>
            <path d="M4.5 11 L9.8 16.8 L16 7.8 L22.2 16.8 L27.5 11 L25 24.8 H7 Z" fill={`url(#${id("crn")})`} strokeLinejoin="round" />
            <rect x="6.8" y="24" width="18.4" height="3.2" rx="1.4" fill="#B45309" />
            <circle cx="16" cy="6.2" r="2" fill="#FEF08A" />
            <circle cx="4.5" cy="9.8" r="1.7" fill="#FEF08A" />
            <circle cx="27.5" cy="9.8" r="1.7" fill="#FEF08A" />
            <circle cx="16" cy="19.2" r="2" fill="#EF4444" />
          </>
        );

      case "party":
        return (
          <>
            <defs>
              <linearGradient id={id("pty")} x1="0%" y1="0%" x2="100%" y2="100%">
                <stop offset="0%" stopColor="#FDE047" />
                <stop offset="60%" stopColor="#F97316" />
                <stop offset="100%" stopColor="#DB2777" />
              </linearGradient>
            </defs>
            <path d="M4.5 27.5 L11.5 11.5 L20.5 20.5 Z" fill={`url(#${id("pty")})`} strokeLinejoin="round" />
            <circle cx="21" cy="7.5" r="2" fill="#38BDF8" />
            <circle cx="26.5" cy="12.5" r="2" fill="#FBBF24" />
            <circle cx="25.5" cy="20" r="1.7" fill="#EC4899" />
            <path d="M16 8.5 Q18.5 5 22.5 5.5" fill="none" stroke="#34D399" strokeWidth="1.8" strokeLinecap="round" />
          </>
        );

      case "chart":
        return (
          <>
            <defs>
              <linearGradient id={id("cht")} x1="0%" y1="0%" x2="100%" y2="100%">
                <stop offset="0%" stopColor="#6EE7B7" />
                <stop offset="100%" stopColor="#059669" />
              </linearGradient>
            </defs>
            <rect x="4" y="4" width="24" height="24" rx="5" fill="#0F172A" stroke="rgba(255,255,255,0.18)" strokeWidth="1.2" />
            <path d="M8 21 L13.5 15.2 L17.8 18 L24 10.5" fill="none" stroke={`url(#${id("cht")})`} strokeWidth="2.8" strokeLinecap="round" strokeLinejoin="round" />
            <polygon points="24.8,9.5 19.5,10 24.5,14.8" fill="#6EE7B7" />
          </>
        );

      case "build":
      default:
        return (
          <>
            <defs>
              <linearGradient id={id("bld")} x1="0%" y1="0%" x2="100%" y2="100%">
                <stop offset="0%" stopColor="#FDE047" />
                <stop offset="55%" stopColor="#D97706" />
                <stop offset="100%" stopColor="#78350F" />
              </linearGradient>
            </defs>
            <rect x="7.5" y="13.5" width="17" height="13" rx="2.5" fill={`url(#${id("bld")})`} />
            <rect x="10.5" y="16.5" width="4" height="4" rx="0.8" fill="#FEF9C3" />
            <rect x="17.5" y="16.5" width="4" height="4" rx="0.8" fill="#FEF9C3" />
            <rect x="5" y="6.5" width="22" height="4.2" rx="1.5" fill="#94A3B8" />
          </>
        );
    }
  };

  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 32 32"
      aria-hidden="true"
      className={`inline-block shrink-0 align-middle drop-shadow-[0_2px_6px_rgba(0,0,0,0.45)] ${className}`}
    >
      {renderGlyph()}
    </svg>
  );
}

export function Emoji3D({
  value,
  size = 18,
  className = "",
}: {
  value: string;
  size?: number;
  className?: string;
}) {
  const mapped = EMOJI_TO_3D_NAME[value] || (value as Icon3DName);
  return <Icon3D name={mapped} size={size} className={className} />;
}

const EMOJI_SPLIT_REGEX =
  /(⚛️|⚙️|🗄️|⚠️|ℹ️|🏗️|❄️|🎄|🎁|🎅|✨|⚡|🚀|🔥|🏆|🥇|🥈|🎯|🧠|📍|🚨|💼|🔒|🚧|✅|❌|🟢|🟡|🔴|🤖|🔗|☁️|📚|🌐|👑|🎉|📈|❄|ℹ|⚠|⚛|⚙|🗄|☁|🏗)/g;

export function TextWith3DIcons({
  text,
  iconSize = 15,
  className = "",
}: {
  text: string;
  iconSize?: number;
  className?: string;
}) {
  if (!text) return null;
  const parts = text.split(EMOJI_SPLIT_REGEX);
  return (
    <span className={`inline-flex flex-wrap items-center gap-1 ${className}`}>
      {parts.map((part, idx) => {
        if (!part) return null;
        const mapped = EMOJI_TO_3D_NAME[part];
        if (mapped) {
          return <Icon3D key={idx} name={mapped} size={iconSize} />;
        }
        return <React.Fragment key={idx}>{part}</React.Fragment>;
      })}
    </span>
  );
}

export default Icon3D;
