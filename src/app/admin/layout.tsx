"use client";

import { useAuth } from "@/context/AuthContext";
import { useRouter, usePathname } from "next/navigation";
import { useEffect, useState } from "react";
import Link from "next/link";
import { 
  Upload, Activity, Compass, FileText,
  ShieldCheck, ShieldAlert, MessageSquare, Plus, BookOpen, Radio, 
  Wrench, ChevronDown, Gamepad2, FlaskConical, Megaphone
} from "lucide-react";
import { useBadges } from "@/context/BadgeContext";

export default function AdminLayout({ children }: { children: React.ReactNode }) {
  const { user, isAdmin, loading } = useAuth();
  const { 
    adminSubjectRequestsCount, 
    adminPendingReviewsCount 
  } = useBadges();
  const router = useRouter();
  const pathname = usePathname();

  // All authorized admins have full access to System Control (Maintenance, Challenges, etc.)
  const isLeadAdmin = isAdmin;

  // System Control Sub-menu Expand State - open by default so all controls are visible
  const isSystemPath = ["/admin/system", "/admin/analytics", "/admin/header-message", "/admin/ats", "/admin/career-dna"].some(path => pathname?.startsWith(path));
  const [isSystemControlOpen, setIsSystemControlOpen] = useState(true);

  // Protected Lead-Admin-Only Routes
  const LEAD_ADMIN_ONLY_PATHS = [
    "/admin/system",
    "/admin/system/challenges",
    "/admin/maintenance",
    "/admin/header-message",
    "/admin/ats",
    "/admin/career-dna",
    "/admin/analytics"
  ];

  useEffect(() => {
    if (!loading) {
      if (!user || !isAdmin) {
        router.push("/login");
        return;
      }

      // If a non-lead admin attempts to access Lead-Admin-Only routes, redirect to /admin/materials
      if (!isLeadAdmin && LEAD_ADMIN_ONLY_PATHS.some(path => pathname?.startsWith(path))) {
        router.push("/admin/materials");
      }
    }
  }, [user, isAdmin, isLeadAdmin, loading, pathname, router]);

  if (loading || !user || !isAdmin) {
    return <div className="flex items-center justify-center min-h-[50vh] bg-transparent text-[#52525B] font-medium">Loading Admin Dashboard...</div>;
  }

  // Prevent flash of protected content for non-lead admin on lead-admin routes
  if (!isLeadAdmin && LEAD_ADMIN_ONLY_PATHS.some(path => pathname?.startsWith(path))) {
    return <div className="flex items-center justify-center min-h-[50vh] bg-transparent text-[#52525B] font-medium">Redirecting...</div>;
  }

  return (
    <div className="w-full min-h-[calc(100vh-80px)] bg-transparent text-[#111827]">
    <div className="flex flex-col md:flex-row w-full max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8 gap-8">
      {/* Admin Sidebar */}
      <div className="w-full md:w-64 flex-shrink-0">
        <div className="bg-[#FFFFFF] border border-[#E5E7EB] p-5 rounded-2xl md:sticky top-24 shadow-xs">
          <div className="flex items-center justify-between mb-6 pb-4 border-b border-[#E5E7EB]">
            <h2 className="font-serif text-2xl text-[#111827]">Admin Panel</h2>
            {isLeadAdmin ? (
              <span className="text-[10px] font-semibold bg-[#F0F4F2] text-[#1E3A2F] border border-[#D4AF37]/40 px-2.5 py-0.5 rounded-full">
                Lead Admin
              </span>
            ) : (
              <span className="text-[10px] font-semibold text-[#52525B] bg-[#FAFAFA] border border-[#E5E7EB] px-2.5 py-0.5 rounded-full">
                Admin
              </span>
            )}
          </div>

          <nav className="flex flex-col gap-1.5 text-sm font-medium">
            <Link href="/admin/upload" className={`flex items-center gap-3 px-3.5 py-2.5 rounded-lg transition-colors ${pathname === "/admin/upload" ? "bg-[#F0F4F2] text-[#1E3A2F] font-semibold border border-[#1E3A2F]/15" : "text-[#52525B] hover:text-[#B8890D] hover:bg-[#FAFAFA]"}`}>
              <Upload size={18} />
              Upload Material
            </Link>

            {isLeadAdmin && (
              <Link href="/admin/analytics" className={`flex items-center gap-3 px-3.5 py-2.5 rounded-lg transition-colors ${pathname === "/admin/analytics" ? "bg-[#F0F4F2] text-[#1E3A2F] font-semibold border border-[#1E3A2F]/15" : "text-[#52525B] hover:text-[#B8890D] hover:bg-[#FAFAFA]"}`}>
                <Activity size={18} className="text-[#D4AF37]" />
                Analytics Dashboard
              </Link>
            )}

            <div className="h-px w-full bg-[#E5E7EB] my-2"></div>
            
            <Link 
              href="/admin/subjects" 
              className={`flex items-center gap-3 px-3.5 py-2.5 rounded-lg transition-colors ${
                pathname === "/admin/subjects" 
                  ? "bg-[#F0F4F2] text-[#1E3A2F] font-semibold border border-[#1E3A2F]/15" 
                  : "text-[#52525B] hover:text-[#B8890D] hover:bg-[#FAFAFA]"
              }`}
            >
              <BookOpen size={18} />
              Manage Subjects
            </Link>

            <Link 
              href="/admin/materials" 
              className={`flex items-center gap-3 px-3.5 py-2.5 rounded-lg transition-colors ${
                pathname === "/admin/materials" 
                  ? "bg-[#F0F4F2] text-[#1E3A2F] font-semibold border border-[#1E3A2F]/15" 
                  : "text-[#52525B] hover:text-[#B8890D] hover:bg-[#FAFAFA]"
              }`}
            >
              <FileText size={18} />
              Manage Materials
            </Link>

            <Link href="/admin/reviews" className={`flex items-center justify-between px-3.5 py-2.5 rounded-lg transition-colors ${pathname === "/admin/reviews" ? "bg-rose-50 text-rose-700 font-semibold border border-rose-200" : "text-rose-700 hover:bg-rose-50 border border-transparent"}`}>
              <span className="flex items-center gap-3">
                <ShieldAlert size={18} />
                <span>Pending Reviews</span>
              </span>
              {adminPendingReviewsCount > 0 && (
                <span className="flex h-5 min-w-[20px] items-center justify-center rounded-full bg-rose-600 px-1.5 text-[10px] font-bold text-white">
                  {adminPendingReviewsCount >= 10 ? "10+" : adminPendingReviewsCount}
                </span>
              )}
            </Link>
            
            {/* ── System Control Expandable Group (LEAD ADMIN ONLY) ───────────────────────────── */}
            {isLeadAdmin && (
              <>
                <div className="h-px w-full bg-[#E5E7EB] my-2"></div>

                <div className="space-y-1">
                  <button
                    onClick={() => setIsSystemControlOpen(!isSystemControlOpen)}
                    className={`flex items-center justify-between w-full px-3.5 py-2.5 rounded-lg transition-all font-medium border cursor-pointer ${
                      isSystemPath 
                        ? "bg-[#F0F4F2] border-[#1E3A2F]/20 text-[#1E3A2F] font-semibold" 
                        : "text-[#111827] hover:bg-[#FAFAFA] border-[#E5E7EB]"
                    }`}
                  >
                    <div className="flex items-center gap-3">
                      <Wrench size={18} className="text-[#1E3A2F]" />
                      <span>System Control</span>
                    </div>
                    <ChevronDown size={15} className={`transition-transform duration-200 text-[#52525B] ${isSystemControlOpen ? "rotate-180" : ""}`} />
                  </button>

                  {isSystemControlOpen && (
                    <div className="pl-3 space-y-1 pt-1 border-l-2 border-[#E5E7EB] ml-3.5 animate-in fade-in duration-200">
                      {/* 1. Maintenance */}
                      <Link 
                        href="/admin/system" 
                        className={`flex items-center gap-2.5 px-3 py-2 rounded-lg text-xs font-medium transition-colors ${
                          pathname === "/admin/system" ? "bg-[#F0F4F2] text-[#1E3A2F] font-semibold" : "text-[#52525B] hover:text-[#B8890D] hover:bg-[#FAFAFA]"
                        }`}
                      >
                        <Wrench size={14} className="text-[#1E3A2F] shrink-0" />
                        <span>Maintenance</span>
                      </Link>

                      {/* 2. Paperino Header Message */}
                      <Link 
                        href="/admin/header-message" 
                        className={`flex items-center gap-2.5 px-3 py-2 rounded-lg text-xs font-medium transition-colors ${
                          pathname === "/admin/header-message" ? "bg-[#F0F4F2] text-[#1E3A2F] font-semibold" : "text-[#52525B] hover:text-[#B8890D] hover:bg-[#FAFAFA]"
                        }`}
                      >
                        <MessageSquare size={14} className="text-[#1E3A2F] shrink-0" />
                        <span>Paperino Header Message</span>
                      </Link>

                      {/* 3. ATS Management */}
                      <Link 
                        href="/admin/ats" 
                        className={`flex items-center gap-2.5 px-3 py-2 rounded-lg text-xs font-medium transition-colors ${
                          pathname === "/admin/ats" ? "bg-[#F0F4F2] text-[#1E3A2F] font-semibold" : "text-[#52525B] hover:text-[#B8890D] hover:bg-[#FAFAFA]"
                        }`}
                      >
                        <FileText size={14} className="text-[#1E3A2F] shrink-0" />
                        <span>ATS Management</span>
                      </Link>

                      {/* 4. Internship DNA Admin */}
                      <Link 
                        href="/admin/career-dna" 
                        className={`flex items-center gap-2.5 px-3 py-2 rounded-lg text-xs font-medium transition-colors ${
                          pathname === "/admin/career-dna" ? "bg-[#F0F4F2] text-[#1E3A2F] font-semibold" : "text-[#52525B] hover:text-[#B8890D] hover:bg-[#FAFAFA]"
                        }`}
                      >
                        <Compass size={14} className="text-[#1E3A2F] shrink-0" />
                        <span>Internship DNA Admin</span>
                      </Link>

                      {/* Challenges Control */}
                      <Link 
                        href="/admin/system/challenges" 
                        className={`flex items-center gap-2.5 px-3 py-2 rounded-lg text-xs font-medium transition-colors ${
                          pathname === "/admin/system/challenges" ? "bg-[#F0F4F2] text-[#1E3A2F] font-semibold" : "text-[#52525B] hover:text-[#B8890D] hover:bg-[#FAFAFA]"
                        }`}
                      >
                        <Gamepad2 size={14} className="text-[#1E3A2F] shrink-0" />
                        <span>Challenges Control</span>
                      </Link>
                    </div>
                  )}
                </div>
              </>
            )}

            <div className="h-px w-full bg-[#E5E7EB] my-2"></div>

            <Link href="/admin/subject-requests" className={`flex items-center justify-between px-3.5 py-2.5 rounded-lg transition-colors ${pathname === "/admin/subject-requests" ? "bg-[#F0F4F2] text-[#1E3A2F] font-semibold border border-[#1E3A2F]/15" : "text-[#52525B] hover:text-[#B8890D] hover:bg-[#FAFAFA]"}`}>
              <span className="flex items-center gap-3">
                <BookOpen size={18} className="text-[#D4AF37]" />
                <span>Subject Requests</span>
              </span>
              {adminSubjectRequestsCount > 0 && (
                <span className="flex h-5 min-w-[20px] items-center justify-center rounded-full bg-[#1E3A2F] px-1.5 text-[10px] font-bold text-white">
                  {adminSubjectRequestsCount >= 10 ? "10+" : adminSubjectRequestsCount}
                </span>
              )}
            </Link>

            <Link href="/admin/pulse" className={`flex items-center gap-3 px-3.5 py-2.5 rounded-lg transition-colors ${pathname === "/admin/pulse" ? "bg-[#F0F4F2] text-[#1E3A2F] font-semibold border border-[#1E3A2F]/15" : "text-[#52525B] hover:text-[#B8890D] hover:bg-[#FAFAFA]"}`}>
              <Radio size={18} className="text-[#1E3A2F]" />
              Manage Pulse Updates
            </Link>

            <div className="h-px w-full bg-[#E5E7EB] my-2"></div>

            {/* ── Paperino Ads Management ── */}
            <Link 
              href="/admin/ads" 
              className={`flex items-center gap-3 px-3.5 py-2.5 rounded-lg transition-colors ${
                pathname === "/admin/ads" 
                  ? "bg-[#F0F4F2] text-[#1E3A2F] font-semibold border border-[#1E3A2F]/15" 
                  : "text-[#52525B] hover:text-[#B8890D] hover:bg-[#FAFAFA]"
              }`}
            >
              <Megaphone size={18} className="text-[#D4AF37]" />
              <span>Paperino Ads</span>
            </Link>

          </nav>
        </div>
      </div>
      
      {/* Admin Content Area */}
      <div className="flex-1 min-w-0 w-full max-w-full">
        {children}
      </div>
    </div>
    </div>
  );
}