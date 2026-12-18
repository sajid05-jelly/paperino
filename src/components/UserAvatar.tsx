"use client";

import React, { useEffect, useRef, useState } from 'react';
import { 
  PenTool, 
  BookOpen, 
  Compass, 
  BookOpenCheck, 
  Rocket, 
  GraduationCap, 
  Lightbulb, 
  Sailboat, 
  Telescope, 
  Bird,
  User
} from 'lucide-react';
import { FRAMES, COMPANIONS } from '@/lib/gamification';
import CompanionVisual from './CompanionVisual';
import AvatarFrameVisual from './AvatarFrameVisual';

export type AvatarId = 
  | 'pen-paper' 
  | 'neon-notebook' 
  | 'ai-robot' 
  | 'cyber-book' 
  | 'violet-rocket' 
  | 'graduation-cap' 
  | 'hologram-brain' 
  | 'minimal-boat' 
  | 'galaxy-student' 
  | 'futuristic-owl';

interface UserAvatarProps {
  avatarId?: string | null;
  frameId?: string | null;
  companionId?: string | null;
  hideCrown?: boolean;
  className?: string;
  size?: number;
  plan?: "free" | "plus" | "pro" | "premium" | string | null;
}

export const AVATARS = [
  { id: 'pen-paper', name: 'Pen & Paper', icon: PenTool, color: 'text-amber-700', bg: 'bg-amber-50' },
  { id: 'neon-notebook', name: 'Study Notebook', icon: BookOpen, color: 'text-[#1E3A2F]', bg: 'bg-[#F0F4F2]' },
  { id: 'ai-robot', name: 'Campus Explorer', icon: Compass, color: 'text-teal-700', bg: 'bg-teal-50' },
  { id: 'cyber-book', name: 'Reference Guide', icon: BookOpenCheck, color: 'text-emerald-700', bg: 'bg-emerald-50' },
  { id: 'violet-rocket', name: 'Launch Rocket', icon: Rocket, color: 'text-slate-700', bg: 'bg-slate-100' },
  { id: 'graduation-cap', name: 'Graduation Cap', icon: GraduationCap, color: 'text-[#B8890D]', bg: 'bg-[#FFFBEB]' },
  { id: 'hologram-brain', name: 'Bright Idea', icon: Lightbulb, color: 'text-amber-600', bg: 'bg-amber-50' },
  { id: 'minimal-boat', name: 'Paper Boat', icon: Sailboat, color: 'text-sky-700', bg: 'bg-sky-50' },
  { id: 'galaxy-student', name: 'Sky Gazer', icon: Telescope, color: 'text-indigo-700', bg: 'bg-indigo-50' },
  { id: 'futuristic-owl', name: 'Night Scholar', icon: Bird, color: 'text-rose-700', bg: 'bg-rose-50' },
];

export default function UserAvatar({ avatarId, frameId = "none", companionId = "none", hideCrown = false, className = "", size = 20, plan = "free" }: UserAvatarProps) {
  const containerRef = useRef<HTMLDivElement>(null);
  const [isVisible, setIsVisible] = useState(false);

  useEffect(() => {
    const el = containerRef.current;
    if (!el) return;

    const observer = new IntersectionObserver(
      ([entry]) => {
        setIsVisible(entry.isIntersecting);
      },
      { threshold: 0.05 }
    );

    observer.observe(el);
    return () => observer.disconnect();
  }, []);

  const avatar = AVATARS.find(a => a.id === avatarId);
  const frame = FRAMES.find(f => f.id === frameId);
  const companion = COMPANIONS.find(c => c.id === companionId);

  // Parse custom border colors
  let frameBorderClass = "border border-white/5";
  if (frame && frame.id !== "none") {
    frameBorderClass = `border-2 ${frame.class}`;
  }

  // Width mapping for size parameter
  const avatarWidthClass = size > 20 ? `w-20 h-20` : `w-12 h-12`;
  const iconSize = size > 20 ? 32 : 20;

  const renderIcon = () => {
    if (!avatar) {
      return <User size={iconSize} className="text-[#52525B]" />;
    }
    const Icon = avatar.icon;
    return (
      <div className={`w-full h-full flex items-center justify-center rounded-full ${avatar.bg} relative overflow-hidden`}>
        <Icon size={iconSize} className={`${avatar.color} relative z-10`} />
      </div>
    );
  };

  return (
    <div 
      ref={containerRef}
      className={`relative inline-block ${isVisible ? 'active-anim' : ''} ${className}`}
    >
      {/* ── Outer Companion Sprites ── */}
      {companion && companion.id !== "none" && (
        <div className="absolute inset-0 pointer-events-none z-50">
          {companion.id === "paper-duck" && (
            <div className="companion-duck w-5 h-5 flex items-center justify-center"><CompanionVisual id="paper-duck" className="w-full h-full" /></div>
          )}
          {companion.id === "floating-book" && (
            <div className="companion-book w-5 h-5 flex items-center justify-center"><CompanionVisual id="floating-book" className="w-full h-full" /></div>
          )}
          {companion.id === "lucky-star" && (
            <div className="companion-orbit w-5 h-5 flex items-center justify-center"><CompanionVisual id="lucky-star" className="w-full h-full" /></div>
          )}
          {companion.id === "butterfly" && (
            <div className="companion-butterfly w-5 h-5 flex items-center justify-center"><CompanionVisual id="butterfly" className="w-full h-full" /></div>
          )}
          {companion.id === "purple-crystal" && (
            <div className="companion-orbit w-5 h-5 flex items-center justify-center"><CompanionVisual id="purple-crystal" className="w-full h-full" /></div>
          )}
          {companion.id === "electric-orb" && (
            <div className="companion-electric w-5 h-5 flex items-center justify-center"><CompanionVisual id="electric-orb" className="w-full h-full" /></div>
          )}
          {companion.id === "moon-spirit" && (
            <div className="companion-orbit w-5 h-5 flex items-center justify-center"><CompanionVisual id="moon-spirit" className="w-full h-full" /></div>
          )}
          {companion.id === "mini-penguin" && (
            <div className="companion-duck w-5 h-5 flex items-center justify-center"><CompanionVisual id="mini-penguin" className="w-full h-full" /></div>
          )}
          {companion.id === "graduation-cap" && (
            <div className="companion-cap w-5 h-5 flex items-center justify-center"><CompanionVisual id="graduation-cap" className="w-full h-full" /></div>
          )}
        </div>
      )}

      {/* ── Avatar Frame Wrapper ── */}
      <div 
        className={`avatar-frame-container ${avatarWidthClass} flex items-center justify-center relative`}
      >
        <AvatarFrameVisual frameId={frameId || "none"} size={size}>
          {renderIcon()}
        </AvatarFrameVisual>

        {/* Plan Badge Overlay (Golden PREM badge for Premium users only) */}
        {plan === "premium" && (
          <div className="absolute -bottom-1 -right-1 z-[60] bg-gradient-to-r from-amber-500 to-yellow-400 text-black text-[9px] font-bold px-1.5 py-0.5 rounded border border-white/40 shadow-sm whitespace-nowrap scale-75 md:scale-90">
            PREM
          </div>
        )}
      </div>
    </div>
  );
}
