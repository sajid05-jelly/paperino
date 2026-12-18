"use client";

import { useState, useEffect, useRef } from "react";
import Link from "next/link";
// Firebase client Firestore no longer used in Navbar (migrated to Admin API proxy)
import { usePathname } from "next/navigation";
import Logo, { SantaLogoCap } from "@/components/Logo";
import { useAuth } from "@/context/AuthContext";
import { usePlanGate } from "@/context/PlanGateContext";
import { useRouter } from "next/navigation";
import UserAvatar from "./UserAvatar";
import AvatarSelectorModal from "./AvatarSelectorModal";
import { Menu, X, LogOut, ChevronDown, FlaskConical, FileSearch, FileText, Compass, ShieldAlert, ShieldCheck, GraduationCap, Building2, FolderGit2, Gamepad2, BookOpen, Calculator, Newspaper, Code2, LayoutDashboard, BadgeIndianRupee, MonitorPlay, User, LogIn, Moon, Sun } from "lucide-react";
import { usePulseNotifications } from "@/context/NotificationContext";
import { useBadges } from "@/context/BadgeContext";

export default function Navbar() {
  const { showPlanGate } = usePlanGate();
  const router = useRouter();
  const { user, isAdmin, isContributor, logout, paperinoAvatar, setPaperinoAvatar, avatarFrame, avatarCompanion, plan } = useAuth();
  const { categoryPulseUnreadCounts } = usePulseNotifications();
  
  const { adminTotalUnreadCount } = useBadges();
  const dashboardUnreadCount = 0;
  const [isChangingAvatar, setIsChangingAvatar] = useState(false);
  const [isMobileMenuOpen, setIsMobileMenuOpen] = useState(false);
  const [isScrolled, setIsScrolled] = useState(false);
  const pathname = usePathname();
  const [isLabsOpen, setIsLabsOpen] = useState(false);
  const [isLabsMobileOpen, setIsLabsMobileOpen] = useState(false);
  const [youtubeStudyEnabled, setYoutubeStudyEnabled] = useState(true);
  const [tagline, setTagline] = useState("The Universe of Study Materials");
  const [nightMode, setNightMode] = useState(false);

  useEffect(() => {
    if (typeof window !== "undefined") {
      const saved =
        localStorage.getItem("paperino_night_mode") === "1" ||
        document.documentElement.classList.contains("night-mode");
      setNightMode(saved);
      document.documentElement.classList.toggle("night-mode", saved);
    }
  }, []);

  const toggleNightMode = () => {
    const next = !nightMode;
    setNightMode(next);
    if (typeof window !== "undefined") {
      document.documentElement.classList.toggle("night-mode", next);
      try {
        localStorage.setItem("paperino_night_mode", next ? "1" : "0");
      } catch {}
    }
  };

  useEffect(() => {
    let isMounted = true;
    if (typeof window !== "undefined") {
      const cached = localStorage.getItem("paperino_header_tagline");
      if (cached) setTagline(cached);
    }

    const fetchTagline = async () => {
      try {
        const cached = typeof window !== "undefined" ? localStorage.getItem("paperino_header_tagline") : null;
        const cachedTime = typeof window !== "undefined" ? localStorage.getItem("paperino_header_tagline_ts") : null;
        
        if (cached && cachedTime && (Date.now() - parseInt(cachedTime, 10) < 30 * 60 * 1000)) {
          return; // Still fresh within 30 minutes across all browser tabs
        }

        const res = await fetch("/api/admin/header-message");
        if (res.ok && isMounted) {
          const data = await res.json();
          const msg = data.text || "The Universe of Study Materials";
          setTagline(msg);
          if (typeof window !== "undefined") {
            localStorage.setItem("paperino_header_tagline", msg);
            localStorage.setItem("paperino_header_tagline_ts", Date.now().toString());
          }
        }
      } catch (err) {
        console.warn("Tagline read error:", err);
      }
    };

    fetchTagline();
    return () => { isMounted = false; };
  }, []);

  useEffect(() => {
    // Check session storage for youtubeStudy settings (cached by MaintenanceGuard)
    const checkConfig = () => {
      if (typeof window !== "undefined") {
        const cached = sessionStorage.getItem("paperino_site_config_maint");
        if (cached) {
          try {
            const parsed = JSON.parse(cached);
            if (parsed.youtubeStudy !== undefined) {
              setYoutubeStudyEnabled(parsed.youtubeStudy);
            }
          } catch (e) {}
        }
      }
    };
    // Check initially and re-check occasionally (30s) or on route change
    checkConfig();
    const interval = setInterval(checkConfig, 30000);
    return () => clearInterval(interval);
  }, [pathname]);

  const labsRef = useRef<HTMLDivElement>(null);

  // Close dropdowns on route change
  useEffect(() => {
    setIsLabsOpen(false);
    setIsMobileMenuOpen(false);
  }, [pathname]);

  // Click-outside listener for Paperino Labs dropdown
  useEffect(() => {
    const handleClickOutside = (e: MouseEvent) => {
      if (labsRef.current && !labsRef.current.contains(e.target as Node)) {
        setIsLabsOpen(false);
      }
    };
    document.addEventListener("mousedown", handleClickOutside);
    return () => document.removeEventListener("mousedown", handleClickOutside);
  }, []);

  useEffect(() => {
    let ticking = false;
    const handleScroll = () => {
      if (!ticking) {
        window.requestAnimationFrame(() => {
          setIsScrolled(window.scrollY > 20);
          ticking = false;
        });
        ticking = true;
      }
    };
    window.addEventListener("scroll", handleScroll, { passive: true });
    return () => window.removeEventListener("scroll", handleScroll);
  }, []);

  const getLinkClass = (href: string, isSpecial = false) => {
    const isActive = pathname === href || (href !== '/' && pathname?.startsWith(href + "/"));
    const baseClass = `px-2.5 py-1.5 rounded-md text-[13px] font-medium transition-colors flex-shrink-0 whitespace-nowrap`;
    
    if (href === '/contributor') {
      return `${baseClass} menu-team-glossy ${isActive ? 'active font-semibold' : ''}`;
    }
    if (href === '/developer') {
      return `${baseClass} menu-dev-glossy ${isActive ? 'active font-semibold' : ''}`;
    }
    if (href === '/pulse') {
      return `${baseClass} menu-pulse-glossy ${isActive ? 'active font-semibold' : ''}`;
    }

    if (isActive) {
      return `${baseClass} bg-[#F0F4F2] text-[#1E3A2F] hover:text-[#B8890D] font-semibold`;
    }
    
    if (isSpecial) {
      return `${baseClass} text-[#1E3A2F] hover:text-[#B8890D] hover:bg-black/[0.03]`;
    }
    
    return `${baseClass} text-[#52525B] hover:text-[#B8890D] hover:bg-black/[0.03]`;
  };

  const getMobileLinkClass = (href: string, isSpecial = false) => {
    const isActive = pathname === href || (href !== '/' && pathname?.startsWith(href + "/"));
    const baseClass = `block w-full px-3 py-2.5 rounded-lg transition-colors text-sm ${isSpecial ? 'font-semibold' : 'font-medium'}`;

    if (isActive) {
      return `${baseClass} bg-[#F0F4F2] text-[#1E3A2F] font-semibold`;
    }
    
    if (isSpecial) {
      return `${baseClass} text-[#1E3A2F] hover:bg-[#FAFAFA]`;
    }
    
    return `${baseClass} text-[#111827] hover:bg-[#FAFAFA]`;
  };

  // Close mobile menu on resize to desktop
  useEffect(() => {
    const handleResize = () => {
      if (window.innerWidth >= 1024) setIsMobileMenuOpen(false);
    };
    window.addEventListener("resize", handleResize);
    return () => window.removeEventListener("resize", handleResize);
  }, []);

  return (
    <>
      <nav className={`sticky top-0 z-40 w-full transition-colors duration-200 bg-[#FAFAFA]/85 backdrop-blur-md border-b border-[#E5E7EB]`}>
        <div className={`mx-auto flex max-w-7xl w-full items-center justify-between px-4 sm:px-6 lg:px-8 transition-all duration-200 gap-4 h-16`}>
          <Link href="/" className="flex items-center gap-3 group shrink-0">
            <div className="relative shrink-0">
              <SantaLogoCap className="w-8 h-[22px] absolute -top-2.5 -left-1 -rotate-12 z-20 drop-shadow-xs" />
              <div className="w-9 h-9 rounded-full bg-[#1E3A2F] group-hover:bg-[#142921] text-white flex items-center justify-center shadow-xs overflow-hidden transition-colors shrink-0 border border-[#D4AF37]/40">
                <Logo className="w-full h-full object-cover scale-[1.25] rounded-full" aria-hidden="true" />
              </div>
            </div>
            <div className="hidden sm:flex flex-col select-none items-start leading-tight min-w-0">
              <span className="font-display font-bold text-[15px] tracking-tight text-[#111827] whitespace-nowrap">
                Paperino
              </span>
              <span suppressHydrationWarning className="text-[9px] font-medium tracking-[0.14em] text-[#52525B] uppercase max-w-[140px] truncate" title={tagline}>{tagline}</span>
            </div>
          </Link>
          
          <div className="hidden lg:flex items-center gap-1 text-[13px] font-medium text-[#52525B] flex-shrink-0">
            <Link href="/courses" className={getLinkClass("/courses")}>
              <span>Materials</span>
            </Link>
            <Link href="/gpa" className={getLinkClass("/gpa")}>
              <span>GPA Calc</span>
            </Link>
            
            {isAdmin && (() => {
              const isActive = pathname === '/weekly-challenges' || pathname?.startsWith('/weekly-challenges/');
              return (
                <Link 
                  href="/weekly-challenges" 
                  className={`inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-md text-[13px] font-medium transition-colors flex-shrink-0 whitespace-nowrap cursor-pointer ${
                    isActive 
                      ? 'bg-[#F0F4F2] text-[#1E3A2F] font-semibold' 
                      : 'text-[#52525B] hover:text-[#111827] hover:bg-black/[0.03]'
                  }`}
                >
                  <span>Challenges</span>
                  <span className="w-1.5 h-1.5 rounded-full bg-[#1E3A2F]" />
                </Link>
              );
            })()}
            
            <div className="relative inline-flex items-center flex-shrink-0">
              <Link href="/pulse" className={getLinkClass("/pulse", true)}>
                <span className="bg-[linear-gradient(110deg,#9E7600_0%,#D4AF37_50%,#A67C00_100%)] bg-clip-text text-transparent font-semibold">Paperino Pulse</span>
              </Link>
            </div>
            <Link href="/blog" className={getLinkClass("/blog")}>
              <span>Guides</span>
            </Link>
            {user && !isAdmin && (
              <div className="relative inline-flex items-center flex-shrink-0">
                <Link href="/contributor" className={getLinkClass("/contributor", true)}>Dashboard</Link>
                {dashboardUnreadCount > 0 && (
                  <span className="absolute -top-1 -right-1 z-20 flex h-4 min-w-[16px] items-center justify-center rounded-full bg-[#1E3A2F] px-1 text-[9px] font-bold text-white shadow-xs">
                    {dashboardUnreadCount >= 10 ? "10+" : dashboardUnreadCount}
                  </span>
                )}
              </div>
            )}

            <div ref={labsRef} className="relative flex-shrink-0">
              <button
                type="button"
                onClick={() => setIsLabsOpen(prev => !prev)}
                className="px-2.5 py-1.5 rounded-md text-[13px] font-semibold hover:bg-black/[0.03] transition-colors flex items-center gap-1 cursor-pointer whitespace-nowrap flex-shrink-0"
              >
                <span className="bg-[linear-gradient(110deg,#9E7600_0%,#D4AF37_50%,#A67C00_100%)] bg-clip-text text-transparent">Paperino Labs</span>
                <ChevronDown size={14} className={`transition-transform duration-200 text-[#B8890D] flex-shrink-0 ${isLabsOpen ? 'rotate-180' : ''}`} />
              </button>
              
              {isLabsOpen && (
                <div className="absolute left-0 mt-2 w-56 rounded-xl bg-[#FFFFFF] border border-[#E5E7EB] p-1.5 shadow-lg z-50 animate-in fade-in slide-in-from-top-2 duration-150">
                  <Link
                    href="/pyq"
                    onClick={() => setIsLabsOpen(false)}
                    className="flex items-center gap-2.5 px-3 py-2 rounded-lg text-[13px] text-[#111827] hover:text-[#B8890D] hover:bg-[#FAFAFA] transition-colors font-medium"
                  >
                    <FileSearch size={15} className="text-[#1E3A2F] shrink-0" /> PYQ Analyzer
                  </Link>
                  <Link
                    href="/repeated-vault"
                    onClick={() => setIsLabsOpen(false)}
                    className="flex items-center gap-2.5 px-3 py-2 rounded-lg text-[13px] text-[#111827] hover:text-[#B8890D] hover:bg-[#FAFAFA] transition-colors font-medium"
                  >
                    <BookOpen size={15} className="text-[#1E3A2F] shrink-0" /> Repeated Q&amp;A Vault
                  </Link>
                  <Link
                    href="/ats"
                    onClick={() => setIsLabsOpen(false)}
                    className="flex items-center gap-2.5 px-3 py-2 rounded-lg text-[13px] text-[#111827] hover:text-[#B8890D] hover:bg-[#FAFAFA] transition-colors font-medium"
                  >
                    <FileText size={15} className="text-[#1E3A2F] shrink-0" /> ATS Analyzer
                  </Link>
                  <Link
                    href="/exam-emergency"
                    onClick={() => setIsLabsOpen(false)}
                    className="flex items-center gap-2.5 px-3 py-2 rounded-lg text-[13px] text-[#111827] hover:text-[#B8890D] hover:bg-[#FAFAFA] transition-colors font-medium"
                  >
                    <ShieldAlert size={15} className="text-[#1E3A2F] shrink-0" /> Exam Emergency
                  </Link>
                  <Link
                    href="/attendance-mafia"
                    onClick={() => setIsLabsOpen(false)}
                    className="flex items-center gap-2.5 px-3 py-2 rounded-lg text-[13px] text-[#111827] hover:text-[#B8890D] hover:bg-[#FAFAFA] transition-colors font-medium"
                  >
                    <ShieldCheck size={15} className="text-[#1E3A2F] shrink-0" /> Attendance Shield
                  </Link>
                  <Link
                    href="/career-dna"
                    onClick={() => setIsLabsOpen(false)}
                    className="flex items-center gap-2.5 px-3 py-2 rounded-lg text-[13px] text-[#111827] hover:text-[#B8890D] hover:bg-[#FAFAFA] transition-colors font-medium"
                  >
                    <Compass size={15} className="text-[#1E3A2F] shrink-0" /> Internship DNA
                  </Link>
                  <Link
                    href="/github-intelligence"
                    onClick={() => setIsLabsOpen(false)}
                    className="flex items-center gap-2.5 px-3 py-2 rounded-lg text-[13px] text-[#111827] hover:text-[#B8890D] hover:bg-[#FAFAFA] transition-colors font-medium"
                  >
                    <FolderGit2 size={15} className="text-[#1E3A2F] shrink-0" /> GitHub Insights
                  </Link>
                  {youtubeStudyEnabled && (
                    <Link
                      href="/youtube-study"
                      onClick={() => setIsLabsOpen(false)}
                      className="flex items-center gap-2.5 px-3 py-2 rounded-lg text-[13px] text-[#111827] hover:text-[#B8890D] hover:bg-[#FAFAFA] transition-colors font-medium"
                    >
                      <MonitorPlay size={15} className="text-[#1E3A2F] shrink-0" /> YouTube Study
                    </Link>
                  )}
                </div>
              )}
            </div>

            <Link href="/developer" className={getLinkClass("/developer", true)}>Developer</Link>
            
            {isAdmin && (
              <div className="relative inline-flex items-center flex-shrink-0">
                <Link href="/admin/upload" className={getLinkClass("/admin", true)}>Admin</Link>
                {adminTotalUnreadCount > 0 && (
                  <span className="absolute -top-1 -right-1 z-20 flex h-4 min-w-[16px] items-center justify-center rounded-full bg-[#1E3A2F] px-1 text-[9px] font-bold text-white shadow-xs">
                    {adminTotalUnreadCount > 99 ? "99+" : adminTotalUnreadCount}
                  </span>
                )}
              </div>
            )}
          </div>

          {/* ── Tablet View Top Horizontal Row (Only visible on tablet breakpoint, inside header) ── */}
          <div className="tablet-header-utility hidden items-center gap-3.5 bg-[#FFFFFF] border border-[#0F0F0F]/20 rounded-full p-1.5 px-3">
            {/* WhatsApp */}
            <a
              href="https://chat.whatsapp.com/BAu2CuzzE5JC0DPgzgsz6M"
              target="_blank"
              rel="noopener noreferrer"
              title="Join WhatsApp Community"
              className="w-8 h-8 rounded-full flex items-center justify-center text-[#141416] hover:bg-[#0F0F0F]/10 transition-colors duration-200 cursor-pointer"
            >
              <svg viewBox="0 0 24 24" className="w-[15px] h-[15px]" aria-hidden="true">
                <defs>
                  <linearGradient id="navWaMetallicBlack" x1="0%" y1="0%" x2="100%" y2="100%">
                    <stop offset="0%" style={{ stopColor: "var(--social-stop-1, #3F3F46)" }} />
                    <stop offset="50%" style={{ stopColor: "var(--social-stop-2, #111113)" }} />
                    <stop offset="100%" style={{ stopColor: "var(--social-stop-4, #09090B)" }} />
                  </linearGradient>
                </defs>
                <path fill="url(#navWaMetallicBlack)" d="M17.472 14.382c-.297-.149-1.758-.867-2.03-.967-.273-.099-.471-.148-.67.15-.197.297-.767.966-.94 1.164-.173.199-.347.223-.644.075-.297-.15-1.255-.463-2.39-1.475-.883-.788-1.48-1.761-1.653-2.059-.173-.297-.018-.458.13-.606.134-.133.298-.347.446-.52.149-.174.198-.298.298-.497.099-.198.05-.371-.025-.52-.075-.149-.669-1.612-.916-2.207-.242-.579-.487-.5-.669-.51-.173-.008-.371-.01-.57-.01-.198 0-.52.074-.792.372-.272.297-1.04 1.016-1.04 2.479 0 1.462 1.065 2.875 1.213 3.074.149.198 2.096 3.2 5.077 4.487.709.306 1.262.489 1.694.625.712.227 1.36.195 1.871.118.571-.085 1.758-.719 2.006-1.413.248-.694.248-1.289.173-1.413-.074-.124-.272-.198-.57-.347m-5.421 7.403h-.004a9.87 9.87 0 01-5.031-1.378l-.361-.214-3.741.982.998-3.648-.235-.374a9.86 9.86 0 01-1.51-5.26c.001-5.45 4.436-9.884 9.888-9.884 2.64 0 5.122 1.03 6.988 2.898a9.825 9.825 0 012.893 6.994c-.003 5.45-4.437 9.884-9.885 9.884m8.413-18.297A11.815 11.815 0 0012.05 0C5.495 0 .16 5.335.157 11.892c0 2.096.547 4.142 1.588 5.945L.057 24l6.305-1.654a11.882 11.882 0 005.683 1.448h.005c6.554 0 11.89-5.335 11.893-11.893a11.821 11.821 0 00-3.48-8.413z" />
              </svg>
            </a>

            {/* Instagram */}
            <a
              href="https://www.instagram.com/paperino_site?lqvp=MWs4MXFpYzQydGw5MQ%3D%3D&utm_source=qr"
              target="_blank"
              rel="noopener noreferrer"
              title="Follow on Instagram"
              className="w-8 h-8 rounded-full flex items-center justify-center text-[#141416] night-social-icon hover:bg-[#0F0F0F]/10 transition-colors duration-200 cursor-pointer"
            >
              <svg viewBox="0 0 24 24" fill="none" stroke="url(#navWaMetallicBlack)" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" className="w-[14px] h-[14px]" aria-hidden="true">
                <rect x="2" y="2" width="20" height="20" rx="5" ry="5" />
                <path d="M16 11.37A4 4 0 1 1 12.63 8 4 4 0 0 1 16 11.37z" />
                <line x1="17.5" y1="6.5" x2="17.51" y2="6.5" strokeWidth="2.5" />
              </svg>
            </a>
          </div>

          <div className="flex items-center justify-end gap-1.5 2xl:gap-3 flex-shrink-0">
            {/* Mobile Utility Controls - WhatsApp, Instagram, Night Mode */}
            <div className="flex sm:hidden items-center gap-1.5 bg-[#FFFFFF] border border-[#0F0F0F]/20 rounded-full p-1 mr-1">
              {/* WhatsApp */}
              <a
                href="https://chat.whatsapp.com/BAu2CuzzE5JC0DPgzgsz6M"
                target="_blank"
                rel="noopener noreferrer"
                title="Join WhatsApp Community"
                className="w-7 h-7 rounded-full flex items-center justify-center text-[#141416] night-social-icon hover:bg-[#0F0F0F]/10 transition-colors duration-200"
                aria-label="Join WhatsApp Community"
              >
                <svg viewBox="0 0 24 24" fill="currentColor" className="w-[15px] h-[15px]" aria-hidden="true">
                  <path d="M17.472 14.382c-.297-.149-1.758-.867-2.03-.967-.273-.099-.471-.148-.67.15-.197.297-.767.966-.94 1.164-.173.199-.347.223-.644.075-.297-.15-1.255-.463-2.39-1.475-.883-.788-1.48-1.761-1.653-2.059-.173-.297-.018-.458.13-.606.134-.133.298-.347.446-.52.149-.174.198-.298.298-.497.099-.198.05-.371-.025-.52-.075-.149-.669-1.612-.916-2.207-.242-.579-.487-.5-.669-.51-.173-.008-.371-.01-.57-.01-.198 0-.52.074-.792.372-.272.297-1.04 1.016-1.04 2.479 0 1.462 1.065 2.875 1.213 3.074.149.198 2.096 3.2 5.077 4.487.709.306 1.262.489 1.694.625.712.227 1.36.195 1.871.118.571-.085 1.758-.719 2.006-1.413.248-.694.248-1.289.173-1.413-.074-.124-.272-.198-.57-.347m-5.421 7.403h-.004a9.87 9.87 0 01-5.031-1.378l-.361-.214-3.741.982.998-3.648-.235-.374a9.86 9.86 0 01-1.51-5.26c.001-5.45 4.436-9.884 9.888-9.884 2.64 0 5.122 1.03 6.988 2.898a9.825 9.825 0 012.893 6.994c-.003 5.45-4.437 9.884-9.885 9.884m8.413-18.297A11.815 11.815 0 0012.05 0C5.495 0 .16 5.335.157 11.892c0 2.096.547 4.142 1.588 5.945L.057 24l6.305-1.654a11.882 11.882 0 005.683 1.448h.005c6.554 0 11.89-5.335 11.893-11.893a11.821 11.821 0 00-3.48-8.413z" />
                </svg>
              </a>

              {/* Instagram */}
              <a
                href="https://www.instagram.com/paperino_site?lqvp=MWs4MXFpYzQydGw5MQ%3D%3D&utm_source=qr"
                target="_blank"
                rel="noopener noreferrer"
                title="Follow on Instagram"
                className="w-7 h-7 rounded-full flex items-center justify-center text-[#141416] night-social-icon hover:bg-[#0F0F0F]/10 transition-colors duration-200"
                aria-label="Follow on Instagram"
              >
                <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" className="w-[14px] h-[14px]" aria-hidden="true">
                  <rect x="2" y="2" width="20" height="20" rx="5" ry="5" />
                  <path d="M16 11.37A4 4 0 1 1 12.63 8 4 4 0 0 1 16 11.37z" />
                  <line x1="17.5" y1="6.5" x2="17.51" y2="6.5" strokeWidth="2.5" />
                </svg>
              </a>

              {/* Night Mode Toggle (Mobile) */}
              <button
                type="button"
                onClick={toggleNightMode}
                title={nightMode ? "Switch to Day Mode" : "Switch to Night Mode"}
                aria-label={nightMode ? "Switch to Day Mode" : "Switch to Night Mode"}
                className="w-7 h-7 rounded-full flex items-center justify-center text-[#1E3A2F] hover:bg-[#F0F4F2] transition-colors duration-200 cursor-pointer"
              >
                {nightMode ? <Sun size={14} className="text-[#D4AF37]" /> : <Moon size={14} />}
              </button>
            </div>

            {/* Desktop Night Mode Switch */}
            <button
              type="button"
              onClick={toggleNightMode}
              role="switch"
              aria-checked={nightMode}
              aria-label={nightMode ? "Switch to Day Mode" : "Switch to Night Mode"}
              title={nightMode ? "Switch to Day Mode" : "Switch to Night Mode"}
              className="hidden sm:inline-flex flex-shrink-0 items-center gap-2 px-2.5 py-1.5 rounded-lg border border-[#E5E7EB] bg-[#FFFFFF] text-[12px] font-medium text-[#111827] hover:border-gray-300 transition-colors shadow-xs cursor-pointer"
            >
              {nightMode ? (
                <Sun size={14} className="text-[#D4AF37] shrink-0" />
              ) : (
                <Moon size={14} className="text-[#1E3A2F] shrink-0" />
              )}
              <span className="hidden xl:inline">{nightMode ? "Night" : "Day"}</span>
              <span className={`w-7 h-4 rounded-full p-0.5 transition-colors flex items-center ${nightMode ? "bg-[#1E3A2F] border border-[#74C69D]/40 justify-end" : "bg-[#E5E7EB] justify-start"}`}>
                <span className="w-3 h-3 rounded-full shadow-xs block" style={{ backgroundColor: nightMode ? "#D4AF37" : "#FFFFFF" }} />
              </span>
            </button>

            <Link
              href="/pricing"
              className="hidden sm:inline-flex flex-shrink-0 whitespace-nowrap items-center gap-1.5 px-3 py-1.5 rounded-lg border border-[#E5E7EB] bg-[#FFFFFF] text-[13px] font-medium text-[#111827] hover:border-gray-300 transition-colors shadow-xs"
            >
              <BadgeIndianRupee size={15} className="text-[#B8890D] flex-shrink-0" />
              <span>Plans</span>
            </Link>

            {user ? (
              <div className="flex items-center gap-2 flex-shrink-0">
                <Link 
                  href="/avatar-studio" 
                  className="flex flex-shrink-0 items-center gap-2 group pl-1.5 pr-3 py-1 bg-[#FFFFFF] hover:border-gray-300 rounded-full border border-[#E5E7EB] transition-colors cursor-pointer whitespace-nowrap shadow-xs"
                  title="Avatar Studio"
                  aria-label="Avatar Studio"
                >
                  <div className="flex items-center justify-center flex-shrink-0 relative overflow-hidden rounded-full w-6 h-6 bg-[#1E3A2F]">
                    <UserAvatar avatarId={paperinoAvatar} frameId={avatarFrame} companionId="none" size={6} plan={null} />
                  </div>
                  <span className="text-[13px] font-medium text-[#111827] hidden sm:block max-w-[90px] truncate">
                    {user.displayName?.split(' ')[0] || 'Student'}
                  </span>
                  {isAdmin ? (
                    <span className="hidden sm:inline-block px-1.5 py-0.5 text-[9px] font-semibold tracking-wider uppercase rounded bg-[#F0F4F2] text-[#1E3A2F] border border-[#1E3A2F]/15">
                      ADMIN
                    </span>
                  ) : plan === "premium" ? (
                    <span className="hidden sm:inline-block px-1.5 py-0.5 text-[9px] font-semibold tracking-wider uppercase rounded bg-[#F0F4F2] text-[#1E3A2F] border border-[#1E3A2F]/15">PREM</span>
                  ) : null}
                </Link>
                <div className="hidden md:flex items-center flex-shrink-0">
                  <button 
                    onClick={logout} 
                    title="Logout"
                    aria-label="Logout"
                    className="flex flex-shrink-0 items-center justify-center w-8 h-8 rounded-lg bg-[#FFFFFF] border border-[#E5E7EB] text-[#52525B] hover:text-red-700 hover:bg-red-50 hover:border-red-200 transition-colors duration-200 group"
                  >
                    <LogOut size={15} aria-hidden="true" />
                  </button>
                </div>
              </div>
            ) : (
              <Link 
                href="/login" 
                className="flex-shrink-0 whitespace-nowrap rounded-lg bg-[#1E3A2F] hover:bg-[#142921] px-4 py-1.5 text-[13px] font-medium text-white transition-colors shadow-xs inline-flex items-center gap-1.5"
              >
                <span>Log In</span>
              </Link>
            )}

            <button 
              onClick={() => setIsMobileMenuOpen(!isMobileMenuOpen)}
              aria-label={isMobileMenuOpen ? "Close menu" : "Open menu"}
              className="lg:hidden p-2 text-[#111827] hover:bg-[#FAFAFA] transition-colors rounded-lg bg-[#FFFFFF] border border-[#E5E7EB]"
            >
              {isMobileMenuOpen ? <X size={18} aria-hidden="true" /> : <Menu size={18} aria-hidden="true" />}
            </button>
          </div>
        </div>
      </nav>

      {/* Mobile Menu - slide-in drawer */}
      {isMobileMenuOpen && (
        <>
          {/* Backdrop */}
          <div
            className="fixed inset-0 z-[9999] bg-black/30 backdrop-blur-xs lg:hidden animate-in fade-in duration-150"
            onClick={() => setIsMobileMenuOpen(false)}
          />

          <div className="fixed top-0 right-0 bottom-0 z-[10000] w-[82vw] max-w-[340px] lg:hidden flex flex-col bg-[#FFFFFF] border-l border-[#E5E7EB] shadow-xl animate-in slide-in-from-right duration-200">

            <div className="flex items-center justify-between px-5 py-4 border-b border-[#E5E7EB] bg-[#FAFAFA] text-[#111827]">
              <div className="flex items-center gap-2.5">
                <div className="w-2 h-2 rounded-full bg-[#1E3A2F]" />
                <span className="text-sm font-semibold text-[#111827]">Menu</span>
              </div>
              <button
                onClick={() => setIsMobileMenuOpen(false)}
                aria-label="Close menu"
                className="w-8 h-8 flex items-center justify-center rounded-lg bg-[#FFFFFF] border border-[#E5E7EB] text-[#52525B] hover:text-[#111827] hover:bg-[#FAFAFA] transition-colors cursor-pointer"
              >
                <X size={16} />
              </button>
            </div>

            <div className="flex-1 overflow-y-auto px-4 py-4 space-y-4">

              <div>
                <p className="text-[10px] font-semibold uppercase tracking-[0.14em] text-[#52525B] px-2.5 pb-2">Tools</p>
                <div className="space-y-1">
                  {/* Materials */}
                  <Link 
                    onClick={() => setIsMobileMenuOpen(false)} 
                    href="/courses" 
                    className={`flex items-center justify-between w-full px-3 py-2.5 rounded-lg transition-colors text-sm cursor-pointer ${
                      (pathname === '/courses' || pathname?.startsWith('/courses/'))
                        ? 'bg-[#F0F4F2] text-[#1E3A2F] font-semibold'
                        : 'text-[#111827] hover:bg-[#FAFAFA] font-medium'
                    }`}
                  >
                    <span className="flex items-center gap-3">
                      <BookOpen size={16} className="text-[#1E3A2F]" />
                      <span>Materials</span>
                    </span>
                  </Link>

                  {/* GPA Calculator */}
                  <Link 
                    onClick={() => setIsMobileMenuOpen(false)} 
                    href="/gpa" 
                    className={`flex items-center justify-between w-full px-3 py-2.5 rounded-lg transition-colors text-sm cursor-pointer ${
                      (pathname === '/gpa' || pathname?.startsWith('/gpa/'))
                        ? 'bg-[#F0F4F2] text-[#1E3A2F] font-semibold'
                        : 'text-[#111827] hover:bg-[#FAFAFA] font-medium'
                    }`}
                  >
                    <span className="flex items-center gap-3">
                      <Calculator size={16} className="text-[#1E3A2F]" />
                      <span>GPA Calculator</span>
                    </span>
                  </Link>

                  {/* Weekly Challenges (Admin-Only) */}
                  {isAdmin && (() => {
                    const isActive = pathname === '/weekly-challenges' || pathname?.startsWith('/weekly-challenges/');
                    return (
                      <Link 
                        onClick={() => setIsMobileMenuOpen(false)} 
                        href="/weekly-challenges" 
                        className={`flex items-center justify-between w-full px-3 py-2.5 rounded-lg transition-colors text-sm cursor-pointer ${
                          isActive
                            ? 'bg-[#F0F4F2] text-[#1E3A2F] font-semibold'
                            : 'text-[#111827] hover:bg-[#FAFAFA] font-medium'
                        }`}
                      >
                        <span className="flex items-center gap-3">
                          <Gamepad2 size={16} className="text-[#1E3A2F]" />
                          <span>Weekly Challenges</span>
                        </span>
                      </Link>
                    );
                  })()}
                </div>
              </div>

              <div className="h-px bg-[#E5E7EB]" />

              <div>
                <p className="text-[10px] font-semibold uppercase tracking-[0.14em] text-[#52525B] px-2.5 pb-2">Discover</p>
                <div className="space-y-1">
                  {/* Paperino Pulse */}
                  <Link 
                    onClick={() => setIsMobileMenuOpen(false)} 
                    href="/pulse" 
                    className={`flex items-center justify-between w-full px-3 py-2.5 rounded-lg transition-colors text-sm cursor-pointer ${
                      (pathname === '/pulse' || pathname?.startsWith('/pulse/'))
                        ? 'bg-[#F0F4F2] text-[#1E3A2F] font-semibold'
                        : 'text-[#111827] hover:bg-[#FAFAFA] font-medium'
                    }`}
                  >
                    <span className="flex items-center gap-3">
                      <Newspaper size={16} className="text-[#1E3A2F] shrink-0" />
                      <span>Paperino Pulse</span>
                    </span>
                  </Link>

                  {/* Study Guides / Blog */}
                  <Link
                    onClick={() => setIsMobileMenuOpen(false)}
                    href="/blog"
                    className={`flex items-center justify-between w-full px-3 py-2.5 rounded-lg transition-colors text-sm cursor-pointer ${
                      (pathname === '/blog' || pathname?.startsWith('/blog/'))
                        ? 'bg-[#F0F4F2] text-[#1E3A2F] font-semibold'
                        : 'text-[#111827] hover:bg-[#FAFAFA] font-medium'
                    }`}
                  >
                    <span className="flex items-center gap-3">
                      <BookOpen size={16} className="text-[#1E3A2F]" />
                      <span>Study Guides &amp; Blog</span>
                    </span>
                  </Link>

                  {/* Dashboard (Contributor) */}
                  {user && !isAdmin && (
                    <Link 
                      onClick={() => setIsMobileMenuOpen(false)} 
                      href="/contributor" 
                      className={`flex items-center justify-between w-full px-3 py-2.5 rounded-lg transition-colors text-sm cursor-pointer ${
                        (pathname === '/contributor' || pathname?.startsWith('/contributor/'))
                          ? 'bg-[#F0F4F2] text-[#1E3A2F] font-semibold'
                          : 'text-[#111827] hover:bg-[#FAFAFA] font-medium'
                      }`}
                    >
                      <span className="flex items-center gap-3">
                        <LayoutDashboard size={16} className="text-[#1E3A2F] shrink-0" />
                        <span>Dashboard</span>
                      </span>
                      {dashboardUnreadCount > 0 && (
                        <span className="flex h-5 min-w-[20px] items-center justify-center rounded-full bg-[#1E3A2F] px-1.5 text-[10px] font-bold text-white">
                          {dashboardUnreadCount >= 10 ? "10+" : dashboardUnreadCount}
                        </span>
                      )}
                    </Link>
                  )}

                  {/* Paperino Labs Dropdown */}
                  <div className="w-full rounded-lg border border-[#E5E7EB] bg-[#FAFAFA] p-1">
                    <button
                      onClick={() => setIsLabsMobileOpen(!isLabsMobileOpen)}
                      className="w-full flex items-center justify-between px-2.5 py-2 text-[#111827] font-medium text-sm cursor-pointer rounded-md hover:bg-[#FFFFFF]"
                    >
                      <span className="flex items-center gap-3">
                        <FlaskConical size={16} className="text-[#D4AF37] shrink-0" />
                        <span className="bg-[linear-gradient(110deg,#9E7600_0%,#D4AF37_50%,#A67C00_100%)] bg-clip-text text-transparent font-semibold">Paperino Labs</span>
                      </span>
                      <ChevronDown size={15} className={`transition-transform duration-200 text-[#B8890D] ${isLabsMobileOpen ? 'rotate-180' : ''}`} />
                    </button>
                    
                    {isLabsMobileOpen && (
                      <div className="px-1.5 pb-1.5 pt-1 space-y-0.5 border-t border-[#E5E7EB] mt-1">
                        <Link 
                          onClick={() => { setIsMobileMenuOpen(false); setIsLabsMobileOpen(false); }} 
                          href="/pyq" 
                          className={`flex items-center gap-2.5 w-full px-3 py-2 rounded-md transition-colors text-xs font-medium ${pathname === '/pyq' ? 'bg-[#F0F4F2] text-[#1E3A2F] font-semibold' : 'text-[#52525B] hover:text-[#B8890D] hover:bg-[#FFFFFF]'}`}
                        >
                          <FileSearch size={14} className="text-[#1E3A2F] shrink-0" />
                          <span>PYQ Analyzer</span>
                        </Link>
                        <Link 
                          onClick={() => { setIsMobileMenuOpen(false); setIsLabsMobileOpen(false); }} 
                          href="/repeated-vault" 
                          className={`flex items-center gap-2.5 w-full px-3 py-2 rounded-md transition-colors text-xs font-medium ${pathname === '/repeated-vault' ? 'bg-[#F0F4F2] text-[#1E3A2F] font-semibold' : 'text-[#52525B] hover:text-[#B8890D] hover:bg-[#FFFFFF]'}`}
                        >
                          <BookOpen size={14} className="text-[#1E3A2F] shrink-0" />
                          <span>Repeated Q&amp;A Vault</span>
                        </Link>
                        <Link 
                          onClick={() => { setIsMobileMenuOpen(false); setIsLabsMobileOpen(false); }} 
                          href="/ats" 
                          className={`flex items-center gap-2.5 w-full px-3 py-2 rounded-md transition-colors text-xs font-medium ${pathname === '/ats' ? 'bg-[#F0F4F2] text-[#1E3A2F] font-semibold' : 'text-[#52525B] hover:text-[#B8890D] hover:bg-[#FFFFFF]'}`}
                        >
                          <FileText size={14} className="text-[#1E3A2F] shrink-0" />
                          <span>ATS Analyzer</span>
                        </Link>
                        <Link 
                          onClick={() => { setIsMobileMenuOpen(false); setIsLabsMobileOpen(false); }} 
                          href="/exam-emergency" 
                          className={`flex items-center gap-2.5 w-full px-3 py-2 rounded-md transition-colors text-xs font-medium ${pathname === '/exam-emergency' ? 'bg-[#F0F4F2] text-[#1E3A2F] font-semibold' : 'text-[#52525B] hover:text-[#B8890D] hover:bg-[#FFFFFF]'}`}
                        >
                          <ShieldAlert size={14} className="text-[#1E3A2F] shrink-0" />
                          <span>Exam Emergency</span>
                        </Link>
                        <Link 
                          onClick={() => { setIsMobileMenuOpen(false); setIsLabsMobileOpen(false); }} 
                          href="/attendance-mafia" 
                          className={`flex items-center gap-2.5 w-full px-3 py-2 rounded-md transition-colors text-xs font-medium ${pathname === '/attendance-mafia' ? 'bg-[#F0F4F2] text-[#1E3A2F] font-semibold' : 'text-[#52525B] hover:text-[#B8890D] hover:bg-[#FFFFFF]'}`}
                        >
                          <ShieldCheck size={14} className="text-[#1E3A2F] shrink-0" />
                          <span>Attendance Shield</span>
                        </Link>
                        <Link 
                          onClick={() => { setIsMobileMenuOpen(false); setIsLabsMobileOpen(false); }} 
                          href="/career-dna" 
                          className={`flex items-center gap-2.5 w-full px-3 py-2 rounded-md transition-colors text-xs font-medium ${pathname === '/career-dna' ? 'bg-[#F0F4F2] text-[#1E3A2F] font-semibold' : 'text-[#52525B] hover:text-[#B8890D] hover:bg-[#FFFFFF]'}`}
                        >
                          <Compass size={14} className="text-[#1E3A2F] shrink-0" />
                          <span>Internship DNA</span>
                        </Link>
                        <Link 
                          onClick={() => { setIsMobileMenuOpen(false); setIsLabsMobileOpen(false); }} 
                          href="/github-intelligence" 
                          className={`flex items-center gap-2.5 w-full px-3 py-2 rounded-md transition-colors text-xs font-medium ${pathname === '/github-intelligence' ? 'bg-[#F0F4F2] text-[#1E3A2F] font-semibold' : 'text-[#52525B] hover:text-[#B8890D] hover:bg-[#FFFFFF]'}`}
                        >
                          <FolderGit2 size={14} className="text-[#1E3A2F] shrink-0" />
                          <span>GitHub Insights</span>
                        </Link>
                        {youtubeStudyEnabled && (
                          <Link 
                            onClick={() => { setIsMobileMenuOpen(false); setIsLabsMobileOpen(false); }} 
                            href="/youtube-study" 
                            className={`flex items-center gap-2.5 w-full px-3 py-2 rounded-md transition-colors text-xs font-medium ${pathname === '/youtube-study' ? 'bg-[#F0F4F2] text-[#1E3A2F] font-semibold' : 'text-[#52525B] hover:text-[#111827] hover:bg-[#FFFFFF]'}`}
                          >
                            <MonitorPlay size={14} className="text-[#1E3A2F] shrink-0" />
                            <span>YouTube Study</span>
                          </Link>
                        )}
                      </div>
                    )}
                  </div>

                  {/* Developer */}
                  <Link 
                    onClick={() => setIsMobileMenuOpen(false)} 
                    href="/developer" 
                    className={`flex items-center justify-between w-full px-3 py-2.5 rounded-lg transition-colors text-sm cursor-pointer ${
                      (pathname === '/developer' || pathname?.startsWith('/developer/'))
                        ? 'bg-[#F0F4F2] text-[#1E3A2F] font-semibold'
                        : 'text-[#111827] hover:bg-[#FAFAFA] font-medium'
                    }`}
                  >
                    <span className="flex items-center gap-3">
                      <Code2 size={16} className="text-[#1E3A2F] shrink-0" />
                      <span>Developer</span>
                    </span>
                  </Link>

                  {/* Pricing / Plans */}
                  <Link 
                    onClick={() => setIsMobileMenuOpen(false)} 
                    href="/pricing" 
                    className={`flex items-center justify-between w-full px-3 py-2.5 rounded-lg transition-colors text-sm cursor-pointer ${
                      pathname === '/pricing'
                        ? 'bg-[#F0F4F2] text-[#1E3A2F] font-semibold'
                        : 'text-[#1E3A2F] hover:bg-[#F0F4F2] font-medium'
                    }`}
                  >
                    <span className="flex items-center gap-3">
                      <BadgeIndianRupee size={16} className="text-[#B8890D] shrink-0" />
                      <span>Plans &amp; Pricing</span>
                    </span>
                  </Link>
                </div>
              </div>

              {isAdmin && (
                <>
                  <div className="h-px bg-[#E5E7EB]" />
                  <div>
                    <p className="text-[10px] font-semibold uppercase tracking-[0.14em] text-[#52525B] px-2.5 pb-2">Admin</p>
                    <Link 
                      onClick={() => setIsMobileMenuOpen(false)} 
                      href="/admin/upload" 
                      className={`flex items-center justify-between w-full px-3 py-2.5 rounded-lg transition-colors text-sm cursor-pointer ${
                        pathname?.startsWith('/admin')
                          ? 'bg-[#F0F4F2] text-[#1E3A2F] font-semibold'
                          : 'text-[#111827] hover:bg-[#FAFAFA] font-medium'
                      }`}
                    >
                      <span className="flex items-center gap-3">
                        <LayoutDashboard size={16} className="text-[#1E3A2F] shrink-0" />
                        <span>Admin Dashboard</span>
                      </span>
                      {adminTotalUnreadCount > 0 && (
                        <span className="flex h-5 min-w-[20px] items-center justify-center rounded-full bg-[#1E3A2F] px-1.5 text-[10px] font-bold text-white">
                          {adminTotalUnreadCount > 99 ? "99+" : adminTotalUnreadCount}
                        </span>
                      )}
                    </Link>
                  </div>
                </>
              )}
            </div>

            {/* Drawer Footer - Display Mode & Auth */}
            <div className="px-4 pb-6 pt-3 border-t border-[#E5E7EB] bg-[#FAFAFA] space-y-2.5">
              <button
                type="button"
                onClick={toggleNightMode}
                role="switch"
                aria-checked={nightMode}
                className="flex items-center justify-between w-full px-3.5 py-2.5 rounded-xl bg-[#FFFFFF] border border-[#E5E7EB] text-xs font-semibold text-[#111827] cursor-pointer"
              >
                <span className="flex items-center gap-2.5">
                  {nightMode ? <Sun size={15} className="text-[#D4AF37]" /> : <Moon size={15} className="text-[#1E3A2F]" />}
                  <span>{nightMode ? "Night Mode On" : "Day Mode On"}</span>
                </span>
                <span className={`w-8 h-4.5 rounded-full p-0.5 transition-colors flex items-center ${nightMode ? "bg-[#1E3A2F] border border-[#74C69D]/40 justify-end" : "bg-[#E5E7EB] justify-start"}`}>
                  <span className="w-3.5 h-3.5 rounded-full shadow-xs block" style={{ backgroundColor: nightMode ? "#D4AF37" : "#FFFFFF" }} />
                </span>
              </button>
              {!user ? (
                <Link
                  onClick={() => setIsMobileMenuOpen(false)}
                  href="/login"
                  className="flex items-center justify-center w-full rounded-lg bg-[#1E3A2F] hover:bg-[#142921] px-6 py-2.5 text-white text-sm font-medium shadow-xs transition-colors"
                >
                  Log In
                </Link>
              ) : (
                <div className="space-y-2.5">
                  <Link
                    onClick={() => setIsMobileMenuOpen(false)}
                    href="/avatar-studio"
                    className="flex items-center gap-3 p-2.5 rounded-xl bg-[#FFFFFF] border border-[#E5E7EB]"
                  >
                    <UserAvatar avatarId={paperinoAvatar} frameId={avatarFrame} companionId="none" size={10} plan={null} />
                    <div className="flex-1 min-w-0">
                      <p className="text-xs font-semibold text-[#111827] truncate">{user.displayName || "Student"}</p>
                      <p className="text-[10px] text-[#52525B] truncate">{user.email}</p>
                    </div>
                    {isAdmin ? (
                      <span className="text-[9px] font-semibold uppercase px-2 py-0.5 rounded bg-[#F0F4F2] text-[#1E3A2F] border border-[#1E3A2F]/15">ADMIN</span>
                    ) : plan === "premium" ? (
                      <span className="text-[9px] font-semibold uppercase px-2 py-0.5 rounded bg-[#F0F4F2] text-[#1E3A2F] border border-[#1E3A2F]/15">PREM</span>
                    ) : null}
                  </Link>
                  <button
                    onClick={() => { setIsMobileMenuOpen(false); logout(); }}
                    className="flex items-center justify-center gap-2 w-full rounded-lg bg-[#FFFFFF] hover:bg-red-50 border border-[#E5E7EB] hover:border-red-200 px-6 py-2 text-[#52525B] hover:text-red-700 text-xs font-medium transition-colors duration-200"
                  >
                    <LogOut size={14} /> Log Out
                  </button>
                </div>
              )}
            </div>
          </div>
        </>
      )}

      <AvatarSelectorModal 
        isOpen={isChangingAvatar} 
        onClose={() => setIsChangingAvatar(false)}
        onSelect={async (id) => {
          await setPaperinoAvatar(id);
          setIsChangingAvatar(false);
        }} 
        isFirstLogin={false} 
      />
    </>
  );
}
