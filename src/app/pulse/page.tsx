"use client";

import React, { useState, useEffect } from "react";
import { db } from "@/lib/firebase";
import { collection, query, orderBy, onSnapshot, getDocs, Timestamp, doc, deleteDoc, limit } from "firebase/firestore";
import {
  Newspaper, Pin, ShieldCheck, Clock, Trash2, Share2, Bookmark, FileText,
  Download, ExternalLink, MapPin, Building2, Monitor, CalendarDays, Users,
  ClipboardList, Banknote, BookOpen,
} from "lucide-react";
import { useToast } from "@/components/Toast";
import { useRouter } from "next/navigation";
import { useAuth } from "@/context/AuthContext";
import FormattedDescription from "@/components/FormattedDescription";
import PartnerSlot from "@/components/ads/PartnerSlot";
import PulseEditorialGuide from "@/components/PulseEditorialGuide";

import { usePulseNotifications } from "@/context/NotificationContext";

interface PulseUpdate {
  id: string;
  title: string;
  description: string;
  category: string;
  link?: string;
  priority: "normal" | "important" | "pinned";
  createdAt: Timestamp;
  createdBy: string;
  createdByRole?: string;
  isCreatedByAdmin?: boolean;
  isPinned: boolean;
  verifiedSource?: boolean;
  sourceName?: string;
  organizer?: string;
  deadline?: Timestamp;
  location?: string;
  mode?: string;
  state?: string;
  imageUrl?: string;
  imageUrls?: string[];
  pdfUrl?: string;
  pdfName?: string;
  source?: string;
  sources?: string[];
  officialEventUrl?: string;
  registrationUrl?: string;
  // Structured metadata fields for hackathon/event cards
  teamSize?: string;
  registrationFee?: string;
  eventDate?: string | Timestamp;
  about?: string;
}

const CATEGORIES = ["All", "Internships", "Hackathons", "Workshops", "Placements", "Events", "Out of Date"];

// Categories that use the COMPACT structured card layout
const STRUCTURED_CATEGORIES = ["Hackathons", "Workshops", "Events", "Placements"];

export default function PulsePage() {
  const [updates, setUpdates] = useState<PulseUpdate[]>([]);
  const [loading, setLoading] = useState(true);
  const [activeCategory, setActiveCategory] = useState("All");
  const [deleteConfirmId, setDeleteConfirmId] = useState<string | null>(null);
  const [bookmarkedIds, setBookmarkedIds] = useState<string[]>([]);
  const [expandedIds, setExpandedIds] = useState<string[]>([]);

  const { categoryPulseUnreadCounts, markPulseCategoryAsRead } = usePulseNotifications();
  const { showToast } = useToast();
  const { user, isAdmin, loading: authLoading } = useAuth();
  const router = useRouter();
  const isLoggedOut = !authLoading && !user;

  // Automatically mark current active category as read
  useEffect(() => {
    if (user && activeCategory) {
      markPulseCategoryAsRead(activeCategory);
    }
  }, [user, activeCategory, markPulseCategoryAsRead, updates]);

  useEffect(() => {
    try {
      const saved = localStorage.getItem("paperino_pulse_bookmarks");
      if (saved) setBookmarkedIds(JSON.parse(saved));
    } catch {}
  }, []);

  const toggleBookmark = (id: string) => {
    setBookmarkedIds(prev => {
      let next: string[];
      if (prev.includes(id)) {
        next = prev.filter(item => item !== id);
        showToast("Removed from bookmarks", "info");
      } else {
        next = [...prev, id];
        showToast("Saved to bookmarks!", "success");
      }
      try { localStorage.setItem("paperino_pulse_bookmarks", JSON.stringify(next)); } catch {}
      return next;
    });
  };

  const isBookmarked = (id: string) => bookmarkedIds.includes(id);
  const isExpanded = (id: string) => expandedIds.includes(id);
  const toggleExpand = (id: string, e: React.MouseEvent) => {
    e.stopPropagation();
    setExpandedIds(prev => prev.includes(id) ? prev.filter(x => x !== id) : [...prev, id]);
  };

  const handleShare = async (update: PulseUpdate) => {
    const shareUrl = update.link || (typeof window !== "undefined" ? window.location.href : "");
    if (typeof navigator !== "undefined" && navigator.share) {
      try { await navigator.share({ title: update.title, url: shareUrl }); return; } catch {}
    }
    if (typeof navigator !== "undefined" && navigator.clipboard) {
      await navigator.clipboard.writeText(shareUrl);
      showToast("Link copied to clipboard!", "success");
    }
  };

  const isVerifiedResource = (update: PulseUpdate): boolean => {
    if (update.createdByRole === "admin" || update.createdByRole === "lead_admin") return true;
    if (update.isCreatedByAdmin) return true;
    if (update.verifiedSource) return true;
    if (update.createdBy && update.createdBy !== "knowafest_bot") return true;
    return false;
  };

  const getCategoryIcon = (category: string) => {
    switch (category) {
      case "Internships": return "";
      case "Hackathons": return "";
      case "Workshops": return "";
      case "Placements": return "";
      case "Events": return "";
      case "Out of Date": return "";
      default: return "";
    }
  };

  const getApplyButtonText = (update: PulseUpdate) => {
    const cat = (update.category || "").toLowerCase();
    const link = (update.link || "").toLowerCase();
    if (cat.includes("internship") || cat.includes("hackathon") || cat.includes("placement")) {
      if (link.includes("register") || link.includes("form")) return "Register Now";
      return "Apply Now";
    }
    if (link.includes("apply")) return "Apply Now";
    if (link.includes("register") || link.includes("form")) return "Register Now";
    return "Visit Website";
  };

  const formatTimestamp = (ts?: Timestamp | string) => {
    if (!ts) return null;
    if (typeof ts === "string") return ts;
    const d = new Date(ts.seconds * 1000);
    return d.toLocaleDateString("en-IN", { day: "numeric", month: "short", year: "numeric" });
  };

  const fetchPulseUpdates = async (forceRefresh: boolean = false) => {
    try {
      const now = Date.now();
      const cached = typeof window !== "undefined" ? sessionStorage.getItem("paperino_cached_pulse_updates") : null;
      const cachedTs = typeof window !== "undefined" ? sessionStorage.getItem("paperino_cached_pulse_updates_ts") : null;
      if (!forceRefresh && cached && cachedTs && (now - parseInt(cachedTs, 10)) < 3 * 60 * 1000) {
        try {
          const parsed = JSON.parse(cached);
          if (Array.isArray(parsed) && parsed.length > 0) {
            setUpdates(parsed);
            setLoading(false);
            return;
          }
        } catch {}
      }

      // 1. Primary: Fetch via robust server-side API (Admin SDK bypasses client firestore quota/permission issues)
      let fetched: PulseUpdate[] = [];
      try {
        const res = await fetch("/api/pulse?limit=80");
        if (res.ok) {
          const data = await res.json();
          if (data.success && Array.isArray(data.updates)) {
            fetched = data.updates;
          }
        }
      } catch (apiErr) {
        console.warn("Pulse API fetch failed, falling back to direct Firestore:", apiErr);
      }

      // 2. Fallback: Direct client Firestore query if API fails
      if (fetched.length === 0) {
        const q = query(collection(db, "pulse_updates"), orderBy("createdAt", "desc"), limit(20));
        const snapshot = await getDocs(q);
        snapshot.forEach(d => fetched.push({ id: d.id, ...d.data() } as PulseUpdate));
      }

      fetched.sort((a, b) => {
        if (a.isPinned && !b.isPinned) return -1;
        if (!a.isPinned && b.isPinned) return 1;
        return (b.createdAt?.seconds || 0) - (a.createdAt?.seconds || 0);
      });
      setUpdates(fetched);
      if (typeof window !== "undefined") {
        try {
          sessionStorage.setItem("paperino_cached_pulse_updates", JSON.stringify(fetched));
          sessionStorage.setItem("paperino_cached_pulse_updates_ts", now.toString());
        } catch {}
      }
    } catch (error) {
      console.error("Pulse fetch error:", error);
      showToast("Failed to load updates.", "error");
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchPulseUpdates();
  }, []);

  const handleDelete = async (id: string) => {
    try {
      let deleted = false;
      if (user) {
        try {
          const token = await user.getIdToken();
          const res = await fetch(`/api/pulse?id=${encodeURIComponent(id)}`, {
            method: "DELETE",
            headers: { Authorization: `Bearer ${token}` }
          });
          if (res.ok) deleted = true;
        } catch {}
      }
      if (!deleted) {
        await deleteDoc(doc(db, "pulse_updates", id));
      }
      setUpdates(prev => prev.filter(u => u.id !== id));
      if (typeof window !== "undefined") {
        try {
          sessionStorage.removeItem("paperino_cached_pulse_updates");
        } catch {}
      }
      showToast("Post deleted successfully", "success");
      setDeleteConfirmId(null);
    } catch {
      showToast("Failed to delete post", "error");
    }
  };

  const isNew = (ts?: Timestamp) => ts ? (Date.now() - ts.seconds * 1000) / 86400000 <= 3 : false;
  const isExpiredTs = (ts?: Timestamp) => ts ? Date.now() > ts.seconds * 1000 : false;

  // ─── CATEGORY, OUT OF DATE & UNSTOP EXCLUSION FILTERING LOGIC ───────────────
  const isUnstopItem = (u: PulseUpdate) => {
    const sName = (u.sourceName || "").toLowerCase();
    const link = (u.link || "").toLowerCase();
    const organizer = ((u as any).organizer || "").toLowerCase();
    return sName.includes("unstop") || link.includes("unstop.com") || organizer.includes("unstop");
  };

  const filteredUpdates = updates.filter(u => {
    // Unconditionally remove all Unstop hackathon records
    if (isUnstopItem(u)) return false;

    const expired = isExpiredTs(u.deadline);
    if (activeCategory === "Out of Date") {
      return expired;
    }
    // For active tabs (All, Hackathons, Internships, etc.), exclude expired events
    if (expired) return false;

    if (activeCategory === "All") return true;
    return u.category === activeCategory;
  });

  // ─── SHARED BADGE STYLE ────────────────────────────────────────────────────────
  const badgeStyle = (bg: string, border: string, color: string, glow?: string) => ({
    background: bg,
    border: `1px solid ${border}`,
    color,
    boxShadow: glow || "none",
    backdropFilter: "blur(8px)",
    WebkitBackdropFilter: "blur(8px)",
  });

  // ─── SHARED CARD SHELL PROPS ───────────────────────────────────────────────────
  const getCardClass = (pinned: boolean) =>
    pinned
      ? "pulse-card pulse-card-pinned bg-[#142921] border border-white/30 shadow-[0_8px_28px_rgba(30,58,47,0.22)]"
      : "pulse-card bg-[#1E3A2F] border border-white/15 hover:border-white/35 shadow-[0_2px_12px_rgba(17,24,39,0.08)] hover:-translate-y-0.5";

  // ─── SHARED BADGE ROW ─────────────────────────────────────────────────────────
  const BadgeRow = ({ update, pinned }: { update: PulseUpdate; pinned: boolean }) => {
    const sourceList = Array.isArray(update.sources) && update.sources.length > 0
      ? update.sources
      : (update.sourceName || update.source) ? [(update.sourceName || update.source)!] : [];

    return (
      <div className={`flex flex-wrap items-center gap-1.5${isAdmin ? " pr-10" : ""}`}>
        {isNew(update.createdAt) && !pinned && (
          <span className="px-2.5 py-0.5 rounded-full text-[9px] font-bold uppercase tracking-widest animate-pulse"
            style={badgeStyle("rgba(6,182,212,0.12)", "rgba(6,182,212,0.35)", "#67e8f9", "0 0 10px rgba(6,182,212,0.25)")}>
            NEW
          </span>
        )}

        {/* Source Badges (Knowafest, Unstop, etc.) */}
        {sourceList.map(src => {
          const s = src.toLowerCase();
          if (s === "knowafest") {
            return (
              <span key={src} className="px-2.5 py-0.5 rounded-full text-[9px] font-bold uppercase tracking-widest flex items-center gap-1"
                style={badgeStyle("rgba(245,158,11,0.14)", "rgba(245,158,11,0.38)", "#fbbf24", "0 0 10px rgba(245,158,11,0.2)")}>
                
                <span>PAPERINO</span>
              </span>
            );
          }
          if (s === "unstop") {
            return (
              <span key={src} className="px-2.5 py-0.5 rounded-full text-[9px] font-bold uppercase tracking-widest flex items-center gap-1"
                style={badgeStyle("rgba(37,99,235,0.14)", "rgba(59,130,246,0.38)", "#60a5fa", "0 0 10px rgba(59,130,246,0.2)")}>
                
                <span>UNSTOP</span>
              </span>
            );
          }
          return (
            <span key={src} className="px-2.5 py-0.5 rounded-full text-[9px] font-bold uppercase tracking-widest flex items-center gap-1"
              style={badgeStyle("rgba(139,92,246,0.14)", "rgba(139,92,246,0.38)", "#c4b5fd")}>
              
              <span>{src.toUpperCase()}</span>
            </span>
          );
        })}

        <span className="px-2.5 py-0.5 rounded-full text-[9px] font-bold uppercase tracking-widest flex items-center gap-1"
          style={badgeStyle("rgba(109,40,217,0.14)", "rgba(139,92,246,0.32)", "#c4b5fd", "0 0 10px rgba(109,40,217,0.18)")}>
          <span>{update.category}</span>
        </span>
        {update.mode && (
          <span className="px-2.5 py-0.5 rounded-full text-[9px] font-bold uppercase tracking-widest flex items-center gap-1"
            style={update.mode === "Offline"
              ? badgeStyle("rgba(16,185,129,0.1)", "rgba(16,185,129,0.3)", "#6ee7b7")
              : update.mode === "Hybrid"
                ? badgeStyle("rgba(14,165,233,0.1)", "rgba(14,165,233,0.3)", "#7dd3fc")
                : badgeStyle("rgba(99,102,241,0.1)", "rgba(99,102,241,0.3)", "#a5b4fc")}>
            <span className="w-1 h-1 rounded-full bg-current animate-pulse" />
            {update.mode}
          </span>
        )}
        {isVerifiedResource(update) && (
          <span className="px-2.5 py-0.5 rounded-full text-[9px] font-bold uppercase tracking-widest flex items-center gap-1"
            style={badgeStyle(
              "linear-gradient(135deg, rgba(37,99,235,0.13) 0%, rgba(79,70,229,0.1) 50%, rgba(109,40,217,0.13) 100%)",
              "rgba(79,70,229,0.42)", "#93c5fd", "0 0 14px rgba(79,70,229,0.22)"
            )}>
            <ShieldCheck size={10} style={{ color: "#22d3ee", filter: "drop-shadow(0 0 5px rgba(34,211,238,0.8))" }} />
            Verified
          </span>
        )}
        {pinned && (
          <span className="px-2.5 py-0.5 rounded-full text-[9px] font-bold uppercase tracking-widest flex items-center gap-1"
            style={badgeStyle("rgba(245,158,11,0.12)", "rgba(245,158,11,0.3)", "#fcd34d", "0 0 8px rgba(245,158,11,0.15)")}>
            <Pin size={9} /> PINNED
          </span>
        )}
        {isExpiredTs(update.deadline) && (
          <span className="px-2.5 py-0.5 rounded-full text-[9px] font-bold uppercase tracking-widest flex items-center gap-1"
            style={badgeStyle("rgba(244,63,94,0.1)", "rgba(244,63,94,0.3)", "#fda4af")}>
            <Clock size={9} /> EXPIRED
          </span>
        )}
      </div>
    );
  };

  // ─── SHARED ACTIONS BAR ────────────────────────────────────────────────────────
  const ActionsBar = ({ update }: { update: PulseUpdate }) => {
    const targetUrl = update.registrationUrl || update.officialEventUrl || update.link;

    return !isLoggedOut ? (
      <div className="flex items-center justify-between gap-2 pt-4 mt-auto"
        style={{ borderTop: "1px solid rgba(255,255,255,0.12)" }}>
        {targetUrl ? (
          <a href={targetUrl} target="_blank" rel="noopener noreferrer"
            onClick={e => e.stopPropagation()}
            className="pulse-apply-btn flex-1 inline-flex items-center justify-center gap-1.5 px-4 py-2.5 rounded-lg text-xs font-semibold tracking-wide transition-all duration-200 cursor-pointer bg-[#FFFFFF] hover:bg-[#F0F4F2] text-[#1E3A2F]">
            {getApplyButtonText(update)}
            <ExternalLink size={12} className="shrink-0" />
          </a>
        ) : (
          <button disabled className="flex-1 inline-flex items-center justify-center gap-1.5 px-4 py-2.5 rounded-lg text-xs font-semibold text-white/50 bg-white/10 border border-white/15 opacity-60 cursor-not-allowed">
            Registration link unavailable
          </button>
        )}
        <div className="flex items-center gap-1.5 shrink-0">
          <button onClick={e => { e.stopPropagation(); handleShare(update); }}
            className="p-2.5 rounded-lg text-xs font-semibold flex items-center gap-1 transition-all cursor-pointer bg-white/10 hover:bg-white/20 border border-white/15 text-white/85">
            <Share2 size={13} />
          </button>
          <button onClick={e => { e.stopPropagation(); toggleBookmark(update.id); }}
            className="p-2.5 rounded-lg text-xs font-semibold flex items-center gap-1 transition-all duration-200 cursor-pointer"
            style={isBookmarked(update.id) ? {
              background: "#FFFFFF",
              border: "1px solid #FFFFFF",
              color: "#1E3A2F",
            } : {
              background: "rgba(255,255,255,0.1)",
              border: "1px solid rgba(255,255,255,0.15)",
              color: "rgba(255,255,255,0.85)",
            }}>
            <Bookmark size={13} style={isBookmarked(update.id) ? { fill: "#1E3A2F", color: "#1E3A2F" } : {}} />
          </button>
        </div>
      </div>
    ) : null;
  };

  // ─── META ROW HELPER ─────────────────────────────────────────────────────────
  const MetaRow = ({ icon, label, value }: { icon: React.ReactNode; label: string; value?: string | null }) => {
    if (!value) return null;
    return (
      <div className="flex items-start gap-2.5 py-2" style={{ borderBottom: "1px solid rgba(255,255,255,0.08)" }}>
        <div className="shrink-0 mt-0.5 text-[#F0F4F2]/80">{icon}</div>
        <div className="flex flex-col min-w-0">
          <span className="text-[10px] uppercase tracking-widest font-semibold text-white/60">{label}</span>
          <span className="text-sm font-medium text-white leading-snug break-words">{value}</span>
        </div>
      </div>
    );
  };

  // ─── STRUCTURED CARD (Hackathon / Workshop / Event / Placement) ────────────────
  const StructuredCard = ({ update, idx }: { update: PulseUpdate; idx: number }) => {
    const pinned = update.isPinned;
    const desc = update.description || "";
    const LIMIT = 220; // ~3-4 lines of text
    const isTruncatable = desc.length > LIMIT;
    const expanded = isExpanded(update.id);
    const displayDesc = (!expanded && isTruncatable) ? desc.slice(0, LIMIT).trimEnd() + "…" : desc;

    return (
      <article
        key={update.id}
        onClick={() => isLoggedOut && router.push("/login")}
        className={`group relative rounded-3xl transition-all duration-300 overflow-hidden animate-in slide-in-from-bottom-4 fade-in fill-mode-both flex flex-col w-full max-w-full ${getCardClass(pinned)}${isLoggedOut ? " cursor-pointer" : ""}`}
        style={{ animationDelay: `${idx * 55}ms` }}
      >
        {/* Shimmer overlay */}
        <div className="absolute inset-0 opacity-0 group-hover:opacity-100 transition-opacity duration-700 pointer-events-none rounded-3xl"
          style={{ background: "linear-gradient(135deg, rgba(109,40,217,0.05) 0%, rgba(79,70,229,0.03) 50%, rgba(37,99,235,0.05) 100%)" }} />
        <div className="absolute top-0 left-8 right-8 h-px pointer-events-none"
          style={{ background: "linear-gradient(90deg, transparent, rgba(255,255,255,0.09), transparent)" }} />

        {/* Admin delete */}
        {isAdmin && (
          <button onClick={e => { e.stopPropagation(); setDeleteConfirmId(update.id); }}
            className="absolute top-4 right-4 z-20 p-2 rounded-xl flex items-center justify-center transition-all cursor-pointer"
            style={{ background: "rgba(255,255,255,0.04)", border: "1px solid rgba(255,255,255,0.08)", color: "rgba(148,163,184,0.6)" }}
            onMouseEnter={e => { const el = e.currentTarget as HTMLElement; el.style.background = "rgba(244,63,94,0.12)"; el.style.color = "#fb7185"; el.style.borderColor = "rgba(244,63,94,0.3)"; }}
            onMouseLeave={e => { const el = e.currentTarget as HTMLElement; el.style.background = "rgba(255,255,255,0.04)"; el.style.color = "rgba(148,163,184,0.6)"; el.style.borderColor = "rgba(255,255,255,0.08)"; }}>
            <Trash2 size={13} />
          </button>
        )}

        <div className="p-5 flex flex-col gap-3.5 relative z-10 flex-1">
          {/* Badges */}
          <BadgeRow update={update} pinned={pinned} />

          {/* Title */}
          <h2 className="font-extrabold leading-tight transition-colors duration-300 group-hover:text-violet-300"
            style={{ color: "#f1f5f9", fontFamily: "'Outfit', 'Inter', sans-serif", fontSize: "1.05rem", letterSpacing: "-0.02em" }}>
            {update.title}
          </h2>

          {/* Structured metadata grid */}
          <div className="flex flex-col" style={{ borderTop: "1px solid rgba(255,255,255,0.06)", paddingTop: "0.75rem" }}>
            <MetaRow icon={<MapPin size={14} />} label="Location" value={update.location} />
            <MetaRow icon={<Building2 size={14} />} label="Organizer" value={update.organizer} />
            <MetaRow icon={<Monitor size={14} />} label="Mode" value={update.mode} />
            <MetaRow icon={<CalendarDays size={14} />} label="Event Date" value={update.eventDate ? formatTimestamp(update.eventDate as Timestamp) : undefined} />
            <MetaRow icon={<ClipboardList size={14} />} label="Deadline" value={update.deadline ? formatTimestamp(update.deadline) : undefined} />
            <MetaRow icon={<Users size={14} />} label="Team Size" value={update.teamSize} />
            <MetaRow icon={<Banknote size={14} />} label="Registration Fee" value={update.registrationFee} />
          </div>

          {/* About / Description (truncated with Read More) */}
          {desc && (
            <div className="flex flex-col gap-1" style={{ borderTop: "1px solid rgba(255,255,255,0.06)", paddingTop: "0.75rem" }}>
              <div className="flex items-center gap-1.5 mb-1">
                <BookOpen size={13} style={{ color: "#8b5cf6" }} />
                <span className="text-[10px] uppercase tracking-widest font-semibold" style={{ color: "rgba(148,163,184,0.55)" }}>About</span>
              </div>
              <div className={isLoggedOut ? "blur-[3px] select-none pointer-events-none opacity-25" : ""}>
                <p className="text-sm leading-relaxed" style={{ color: "rgba(203,213,225,0.85)", fontFamily: "'Inter', sans-serif", whiteSpace: "pre-line" }}>
                  {displayDesc}
                </p>
                {isTruncatable && (
                  <button
                    onClick={e => toggleExpand(update.id, e)}
                    className="mt-1.5 text-xs font-semibold cursor-pointer transition-colors"
                    style={{ color: "#a78bfa" }}
                    onMouseEnter={e => (e.currentTarget as HTMLElement).style.color = "#c4b5fd"}
                    onMouseLeave={e => (e.currentTarget as HTMLElement).style.color = "#a78bfa"}>
                    {expanded ? "Show less ↑" : "Read more ↓"}
                  </button>
                )}
              </div>
            </div>
          )}

          {/* PDF attachment */}
          {!isLoggedOut && (update.pdfUrl || update.pdfName) && (
            <div className="p-3.5 rounded-2xl flex items-center justify-between gap-3"
              style={{ background: "rgba(255,255,255,0.025)", border: "1px solid rgba(255,255,255,0.07)" }}>
              <div className="flex items-center gap-2.5 min-w-0">
                <div className="w-8 h-8 rounded-lg flex items-center justify-center shrink-0"
                  style={{ background: "rgba(244,63,94,0.12)", border: "1px solid rgba(244,63,94,0.25)", color: "#fb7185" }}>
                  <FileText size={15} />
                </div>
                <span className="text-xs font-medium text-white truncate">{update.pdfName || "Attached Document"}</span>
              </div>
              {update.pdfUrl && (
                <a href={update.pdfUrl} target="_blank" rel="noopener noreferrer"
                  onClick={e => e.stopPropagation()}
                  className="px-3 py-1.5 rounded-lg text-xs font-bold flex items-center gap-1 shrink-0"
                  style={{ background: "rgba(255,255,255,0.06)", border: "1px solid rgba(255,255,255,0.1)", color: "#e2e8f0" }}>
                  <Download size={11} /> Download
                </a>
              )}
            </div>
          )}

          {/* Actions */}
          <ActionsBar update={update} />
        </div>
      </article>
    );
  };

  // ─── INTERNSHIP / PLATFORM CARD (Full dynamic description) ────────────────────
  const DynamicCard = ({ update, idx }: { update: PulseUpdate; idx: number }) => {
    const pinned = update.isPinned;
    return (
      <article
        key={update.id}
        onClick={() => isLoggedOut && router.push("/login")}
        className={`group relative rounded-3xl transition-all duration-300 overflow-hidden animate-in slide-in-from-bottom-4 fade-in fill-mode-both flex flex-col w-full max-w-full ${getCardClass(pinned)}${isLoggedOut ? " cursor-pointer" : ""}`}
        style={{ animationDelay: `${idx * 55}ms` }}
      >
        <div className="absolute inset-0 opacity-0 group-hover:opacity-100 transition-opacity duration-700 pointer-events-none rounded-3xl"
          style={{ background: "linear-gradient(135deg, rgba(109,40,217,0.05) 0%, rgba(79,70,229,0.03) 50%, rgba(37,99,235,0.05) 100%)" }} />
        <div className="absolute top-0 left-8 right-8 h-px pointer-events-none"
          style={{ background: "linear-gradient(90deg, transparent, rgba(255,255,255,0.09), transparent)" }} />

        {isAdmin && (
          <button onClick={e => { e.stopPropagation(); setDeleteConfirmId(update.id); }}
            className="absolute top-4 right-4 z-20 p-2 rounded-xl flex items-center justify-center transition-all cursor-pointer"
            style={{ background: "rgba(255,255,255,0.04)", border: "1px solid rgba(255,255,255,0.08)", color: "rgba(148,163,184,0.6)" }}
            onMouseEnter={e => { const el = e.currentTarget as HTMLElement; el.style.background = "rgba(244,63,94,0.12)"; el.style.color = "#fb7185"; el.style.borderColor = "rgba(244,63,94,0.3)"; }}
            onMouseLeave={e => { const el = e.currentTarget as HTMLElement; el.style.background = "rgba(255,255,255,0.04)"; el.style.color = "rgba(148,163,184,0.6)"; el.style.borderColor = "rgba(255,255,255,0.08)"; }}>
            <Trash2 size={13} />
          </button>
        )}

        <div className="p-5 md:p-6 flex flex-col gap-4 relative z-10 flex-1">
          <BadgeRow update={update} pinned={pinned} />

          <h2 className="font-extrabold leading-tight transition-colors duration-300 group-hover:text-violet-300"
            style={{ color: "#f1f5f9", fontFamily: "'Outfit', 'Inter', sans-serif", fontSize: "1.1rem", letterSpacing: "-0.02em" }}>
            {update.title}
          </h2>

          {/* Full Markdown description - no truncation for internships */}
          <div className={`flex-1 ${isLoggedOut ? "blur-[3px] select-none pointer-events-none opacity-25" : ""}`}
            style={{ fontFamily: "'Inter', sans-serif" }}>
            <FormattedDescription content={update.description} />
          </div>

          {/* Media */}
          {!isLoggedOut && (
            <>
              {update.imageUrl && (
                <div className="rounded-2xl overflow-hidden" style={{ border: "1px solid rgba(255,255,255,0.08)" }}>
                  <img src={update.imageUrl} alt={update.title}
                    className="w-full max-h-80 object-cover transition-transform duration-500 group-hover:scale-[1.02]" />
                </div>
              )}
              {(update.pdfUrl || update.pdfName) && (
                <div className="p-3.5 rounded-2xl flex items-center justify-between gap-3"
                  style={{ background: "rgba(255,255,255,0.025)", border: "1px solid rgba(255,255,255,0.07)" }}>
                  <div className="flex items-center gap-2.5 min-w-0">
                    <div className="w-8 h-8 rounded-lg flex items-center justify-center shrink-0"
                      style={{ background: "rgba(244,63,94,0.12)", border: "1px solid rgba(244,63,94,0.25)", color: "#fb7185" }}>
                      <FileText size={15} />
                    </div>
                    <span className="text-xs font-medium text-white truncate">{update.pdfName || "Attached Document"}</span>
                  </div>
                  {update.pdfUrl && (
                    <a href={update.pdfUrl} target="_blank" rel="noopener noreferrer"
                      onClick={e => e.stopPropagation()}
                      className="px-3 py-1.5 rounded-lg text-xs font-bold flex items-center gap-1 shrink-0"
                      style={{ background: "rgba(255,255,255,0.06)", border: "1px solid rgba(255,255,255,0.1)", color: "#e2e8f0" }}>
                      <Download size={11} /> Download
                    </a>
                  )}
                </div>
              )}
            </>
          )}

          <ActionsBar update={update} />
        </div>
      </article>
    );
  };

  // ─── RENDER ───────────────────────────────────────────────────────────────────
  return (
    <div className="min-h-screen bg-transparent text-[#111827] relative overflow-x-hidden">
      {/* ── PAGE WRAPPER ── */}
      <div className="relative z-10 max-w-7xl w-full mx-auto px-4 sm:px-6 lg:px-8 py-12 md:py-16 space-y-10 overflow-hidden">

        {/* ── HERO HEADER ── */}
        <header className="text-center space-y-4">
          <p className="text-[11px] font-semibold uppercase tracking-[0.16em] bg-[linear-gradient(110deg,#9E7600_0%,#D4AF37_50%,#A67C00_100%)] bg-clip-text text-transparent">
            Paperino Updates
          </p>

          <h1 className="font-serif text-4xl sm:text-5xl md:text-6xl font-normal tracking-tight text-[#111827]">
            Paperino <span className="italic inline-block pr-1.5 bg-[linear-gradient(120deg,#A67C00_0%,#E3B92B_32%,#F7D959_50%,#C89A0E_68%,#E8C33C_86%,#997000_100%)] bg-clip-text text-transparent">Pulse</span>
          </h1>

          <p className="text-sm sm:text-base text-[#52525B] max-w-lg mx-auto leading-relaxed">
            Stay updated with internships, hackathons, workshops, and platform announcements curated for our community.
          </p>
        </header>

        {/* ── CATEGORY FILTER ── */}
        <nav className="flex flex-wrap items-center justify-center gap-2 max-w-full overflow-x-auto py-1" aria-label="Category filter">
          {CATEGORIES.map(cat => {
            const active = activeCategory === cat;
            const unreadCount = categoryPulseUnreadCounts[cat] || 0;
            return (
              <button key={cat} onClick={() => setActiveCategory(cat)}
                className={`relative inline-flex items-center gap-2 px-4 py-2 rounded-full text-xs font-semibold tracking-wide transition-all duration-200 whitespace-nowrap cursor-pointer shrink-0 border ${
                  active
                    ? "bg-[#1E3A2F] border-[#1E3A2F] text-white shadow-sm"
                    : "bg-[#FFFFFF] border-[#E5E7EB] text-[#52525B] hover:border-[#1E3A2F] hover:text-[#111827]"
                }`}>
                <span>{cat}</span>
                {unreadCount > 0 && (
                  <span className={`flex h-4 min-w-[16px] items-center justify-center rounded-full px-1 text-[10px] font-bold ${
                    active ? "bg-white text-[#1E3A2F]" : "bg-[#1E3A2F] text-white"
                  }`}>
                    {unreadCount}
                  </span>
                )}
              </button>
            );
          })}
        </nav>

        {/* ── AD 05: PULSE BANNER (Directly below category filters, before opportunities grid) ── */}
        <PartnerSlot placement="pulse_feed" className="w-full my-6 sm:my-8" />

        {/* ── CARDS GRID ── */}
        <main className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6 items-start w-full max-w-full">
          {loading ? (
            <>
              <div className="col-span-full grid grid-cols-1 md:grid-cols-3 gap-4 mb-2">
                <div className="p-5 rounded-2xl bg-[#FFFFFF] border border-[#E5E7EB] shadow-xs">
                  <h2 className="text-sm font-semibold text-[#111827] mb-1.5">Internships &amp; Placements</h2>
                  <p className="text-xs text-[#52525B] leading-relaxed">
                    Verified off-campus internship openings, SRM campus placement notices, role eligibility criteria, and direct application deadlines.
                  </p>
                </div>
                <div className="p-5 rounded-2xl bg-[#FFFFFF] border border-[#E5E7EB] shadow-xs">
                  <h2 className="text-sm font-semibold text-[#111827] mb-1.5">Hackathons &amp; Workshops</h2>
                  <p className="text-xs text-[#52525B] leading-relaxed">
                    Curated technical hackathons, hands-on coding bootcamps, team size details, registration links, and campus tech fests.
                  </p>
                </div>
                <div className="p-5 rounded-2xl bg-[#FFFFFF] border border-[#E5E7EB] shadow-xs">
                  <h2 className="text-sm font-semibold text-[#111827] mb-1.5">Verified Academic Updates</h2>
                  <p className="text-xs text-[#52525B] leading-relaxed">
                    Important university announcements, scholarship calls, and curated career opportunities refreshed automatically for students.
                  </p>
                </div>
              </div>
              {Array.from({ length: 3 }).map((_, i) => (
              <div key={i} className="rounded-2xl p-6 animate-pulse space-y-4 bg-[#FFFFFF] border border-[#E5E7EB]">
                <div className="flex gap-2">
                  <div className="h-5 w-20 rounded-full bg-[#F0F4F2]" />
                  <div className="h-5 w-28 rounded-full bg-[#F0F4F2]" />
                </div>
                <div className="h-6 w-3/4 rounded-xl bg-[#F0F4F2]" />
                <div className="space-y-2 pt-2">
                  {[1, 0.85, 0.7, 0.9, 0.75].map((w, j) => (
                    <div key={j} className="h-3.5 rounded-lg bg-[#FAFAFA]" style={{ width: `${w * 100}%` }} />
                  ))}
                </div>
              </div>
              ))}
            </>
          ) : filteredUpdates.length === 0 ? (
            <div className="col-span-full text-center py-24 rounded-2xl bg-[#FFFFFF] border border-[#E5E7EB]">
              <Newspaper className="mx-auto h-12 w-12 mb-4 text-[#1E3A2F]/40" />
              <h3 className="font-serif text-2xl font-normal text-[#111827] mb-2">No updates found</h3>
              <p className="text-sm text-[#52525B]">
                Check back later for new {activeCategory !== "All" ? activeCategory.toLowerCase() : "opportunities and announcements"}.
              </p>
            </div>
          ) : (
            filteredUpdates.map((update, idx) => (
              <React.Fragment key={update.id}>
                {STRUCTURED_CATEGORIES.includes(update.category)
                  ? <StructuredCard update={update} idx={idx} />
                  : <DynamicCard update={update} idx={idx} />}
              </React.Fragment>
            ))
          )}
        </main>
      </div>

      <PulseEditorialGuide />

      {/* ── DELETE MODAL ── */}
      {deleteConfirmId && (
        <div className="fixed inset-0 z-[9999] flex items-center justify-center bg-black/50 backdrop-blur-sm"
          onClick={() => setDeleteConfirmId(null)}>
          <div className="max-w-md w-full mx-4 p-7 rounded-2xl bg-[#FFFFFF] border border-[#E5E7EB] shadow-xl animate-in fade-in zoom-in-95"
            onClick={e => e.stopPropagation()}>
            <h3 className="font-serif text-2xl font-normal text-[#111827] mb-2">Delete Announcement</h3>
            <p className="text-sm text-[#52525B] mb-7">Are you sure you want to permanently delete this post?</p>
            <div className="flex justify-end gap-3">
              <button onClick={() => setDeleteConfirmId(null)}
                className="px-5 py-2.5 rounded-lg text-sm font-semibold cursor-pointer transition-all bg-[#FAFAFA] border border-[#E5E7EB] text-[#111827] hover:bg-[#F0F4F2]">
                Cancel
              </button>
              <button onClick={() => handleDelete(deleteConfirmId)}
                className="px-5 py-2.5 rounded-lg text-sm font-semibold cursor-pointer transition-all bg-red-600 hover:bg-red-700 text-white">
                Delete
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}