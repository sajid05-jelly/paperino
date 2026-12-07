"use client";

import { useState, useEffect } from "react";
import { collection, query, where, getDocs, doc, updateDoc, deleteDoc } from "firebase/firestore";
import { db } from "@/lib/firebase";
import { useAuth } from "@/context/AuthContext";
import Link from "next/link";
import { 
  Trophy, FileText, Edit2, Download, Copy, CheckCircle2, 
  Loader2, BookOpen, Award, Target, Star, Calendar, 
  Bell, Trash2, Info, Plus, Upload, Gift, Zap 
} from "lucide-react";
import { useSubjects } from "@/context/SubjectsContext";
import { getDownloadHref, triggerSecureDownload } from "@/lib/driveUtils";
import { useToast } from "@/components/Toast";
import Icon3D from "@/components/Icon3D";
import { useBadges } from "@/context/BadgeContext";

interface Material {
  id: string;
  semesterId: string;
  subjectId: string;
  departmentId?: string;
  title: string;
  category: string;
  fileId?: string;
  fileUrl?: string;
  fileName?: string;
  createdAt: number;
  status?: string;
}

export default function ContributorDashboardPage() {
  const { 
    user, 
    uploads: approvedCountDb, 
    contributionPoints, 
    isPremiumActive, 
    premiumEndDate,
    plan,
    isContributorPlus
  } = useAuth();
  const { showToast, dismissToast } = useToast();
  const dashboardUnreadCount = 0;
  
  
  const [materials, setMaterials] = useState<Material[]>([]);
  const [loading, setLoading] = useState(true);
  const [editingMat, setEditingMat] = useState<Material | null>(null);
  const [actionLoading, setActionLoading] = useState(false);
  const [copiedId, setCopiedId] = useState<string | null>(null);
  
  // Dashboard Tab Selector
  const [dashboardTab, setDashboardTab] = useState<"overview" | "uploads">("overview");

  // When switching to the updates tab, mark status notifications as read
  const handleSelectTab = (tab: "overview" | "uploads") => { setDashboardTab(tab); };

  const { subjects: dynamicSubjects } = useSubjects();
  const [downloadsCount, setDownloadsCount] = useState(0);

  useEffect(() => {
    if (user) {
      fetchDashboardData();
    }
  }, [user]);

  const fetchDashboardData = async () => {
    if (!user) return;
    setLoading(true);
    try {
      // 1. Fetch via resilient Server API first (links both UID and email uploads)
      const token = await user.getIdToken().catch(() => null);
      if (token) {
        const res = await fetch("/api/contributor/materials", {
          headers: { Authorization: `Bearer ${token}` }
        });
        if (res.ok) {
          const data = await res.json();
          if (data.success && Array.isArray(data.materials)) {
            setMaterials(data.materials);
            setLoading(false);
            return;
          }
        }
      }

      // 2. Client-side fallback if server endpoint is unreachable
      const q = query(collection(db, "materials"), where("uploaderId", "==", user.uid));
      const snap = await getDocs(q);
      const mats: Material[] = [];
      snap.forEach(doc => mats.push({ id: doc.id, ...doc.data() } as Material));

      // Also supplement with email query if available
      if (user.email) {
        const eq = query(collection(db, "materials"), where("uploaderEmail", "==", user.email.toLowerCase()));
        const esnap = await getDocs(eq);
        esnap.forEach(doc => {
          if (!mats.some(m => m.id === doc.id)) {
            mats.push({ id: doc.id, ...doc.data() } as Material);
          }
        });
      }

      mats.sort((a, b) => b.createdAt - a.createdAt);
      setMaterials(mats);

      // 3. Fetch downloads
      const udoc = await getDocs(query(collection(db, "users"), where("email", "==", user.email)));
      if (!udoc.empty) {
        setDownloadsCount(udoc.docs[0].data().downloads || 0);
      }
    } catch (err) {
      console.error("Error fetching dashboard stats:", err);
    }
    setLoading(false);
  };

  const handleEditSave = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!editingMat) return;
    setActionLoading(true);
    try {
      const ref = doc(db, "materials", editingMat.id);
      await updateDoc(ref, {
        title: editingMat.title,
        semesterId: editingMat.semesterId,
        subjectId: editingMat.subjectId,
        category: editingMat.category
      });
      
      setMaterials(prev => prev.map(m => m.id === editingMat.id ? editingMat : m));
      setEditingMat(null);
    } catch (err) {
      console.error("Edit error:", err);
      alert("Error updating material.");
    }
    setActionLoading(false);
  };

  const copyToClipboard = (url: string, id: string) => {
    navigator.clipboard.writeText(url);
    setCopiedId(id);
    setTimeout(() => setCopiedId(null), 2000);
  };

  const editSubjects = editingMat?.semesterId ? dynamicSubjects[editingMat.departmentId || "btech"]?.[editingMat.semesterId] || [] : [];

  // Local Counts
  const approvedCount = materials.filter(m => m.status === "approved").length;
  const pendingCount = materials.filter(m => !m.status || m.status === "pending").length;
  const rejectedCount = materials.filter(m => m.status === "rejected").length;

  // Next Milestone Target
  const nextMilestone = 10;
  // Milestone fixed to 10 for Free Plus reward




  const uploadsRemaining = Math.max(0, nextMilestone - approvedCount);
  const progressPercent = Math.min(100, (approvedCount / nextMilestone) * 100);

  // Badge Level Selection
  const badgeLevel = approvedCount >= 20 ? "elite" : approvedCount >= 5 ? "active" : approvedCount >= 1 ? "contributor" : "normal";
  const badgeInfo = {
    elite: { name: "Elite Contributor", icon: <Award size={30} className="text-yellow-400" />, color: "text-yellow-400 bg-yellow-500/10 border-yellow-500/20 shadow-[0_0_15px_rgba(234,179,8,0.15)]" },
    active: { name: "Active Contributor", icon: <Award size={30} className="text-cyan-400" />, color: "text-cyan-400 bg-cyan-500/10 border-cyan-500/20 shadow-[0_0_15px_rgba(6,182,212,0.15)]" },
    contributor: { name: "Contributor", icon: <Award size={30} className="text-amber-400" />, color: "text-amber-400 bg-amber-500/10 border-amber-500/20" },
    normal: { name: "Academic Explorer", icon: <BookOpen size={30} className="text-gray-400" />, color: "text-gray-400 bg-gray-500/10 border-gray-500/20" }
  }[badgeLevel];

  const formattedExpiry = premiumEndDate
    ? (premiumEndDate.toDate ? premiumEndDate.toDate() : new Date(premiumEndDate)).toLocaleDateString()
    : null;

  return (
    <div className="w-full space-y-8 animate-in fade-in duration-500">
      <div className="flex flex-col md:flex-row justify-between md:items-end gap-4">
        <div>
          <h1 className="text-3xl font-bold text-white mb-2">My Dashboard</h1>
          <p className="text-gray-400">Upload study materials, track review status, and unlock your Free Plus plan.</p>
        </div>
        <div className="flex gap-3">
          <a href="/contributor/upload" className="bg-gradient-to-r from-fuchsia-600 to-rose-600 hover:from-fuchsia-500 hover:to-rose-500 text-white font-bold py-2.5 px-6 rounded-xl transition-all shadow-[0_0_20px_rgba(232,121,249,0.3)] flex items-center gap-2 text-sm">
            <Upload size={16} /> Contribute Now
          </a>
        </div>
      </div>

      {/* Profile & Premium details */}
      <div className="vision-glass p-6 rounded-3xl border border-white/10 flex flex-col md:flex-row justify-between items-start md:items-center gap-6 relative overflow-hidden">
        <div className="absolute right-0 top-0 bottom-0 w-1/3 bg-gradient-to-l from-fuchsia-500/5 to-transparent pointer-events-none" />
        <div className="flex items-center gap-4">
          <div className="w-16 h-16 rounded-2xl bg-white/5 border border-white/10 flex items-center justify-center text-3xl shadow-inner">
            {badgeInfo.icon}
          </div>
          <div>
            <div className="flex items-center gap-2 mb-1 flex-wrap">
              <h2 className="text-xl font-bold text-white">{user?.displayName || "Student"}</h2>
              <span className={`text-[10px] font-bold px-2.5 py-0.5 rounded-full border uppercase tracking-wider ${badgeInfo.color}`}>
                {badgeInfo.name}
              </span>
            </div>
            <p className="text-xs text-gray-400">{user?.email}</p>
          </div>
        </div>

        {/* Plan & Subscription Status Info Box */}
        <div className="w-full md:w-auto bg-black/40 border border-white/5 rounded-2xl p-4 flex items-center justify-between gap-6">
          <div className="flex items-center gap-4">
            <div className={`w-10 h-10 rounded-xl flex items-center justify-center ${plan !== "free" ? "bg-amber-500/20 text-amber-400" : "bg-white/5 text-gray-500"}`}>
              <Award size={20} />
            </div>
            <div>
              <p className="text-xs text-gray-500 font-medium">Subscription Plan</p>
              <p className="text-sm font-bold text-white flex items-center gap-1.5 capitalize">
                {plan === "free" ? "Free Plan" : `Paperino ${plan}`}
                {isContributorPlus && (
                  <span className="text-[10px] text-emerald-400 font-normal bg-emerald-500/10 px-2 py-0.5 rounded-full border border-emerald-500/20">
                    Free Plus (10+ Approved)
                  </span>
                )}
              </p>
            </div>
          </div>
          <Link
            href="/pricing"
            className="text-xs font-semibold px-3 py-1.5 rounded-xl bg-white/5 hover:bg-white/10 text-purple-300 hover:text-white border border-purple-500/20 transition-all"
          >
            {plan === "free" ? "Upgrade" : "View Plans"}
          </Link>
        </div>
      </div>

      {/* 10+ Approved Materials = Free Plus Plan (Featured Hero Card) */}
      <div className="relative overflow-hidden rounded-3xl border border-purple-500/30 bg-gradient-to-br from-violet-950/40 via-purple-950/30 to-fuchsia-950/40 p-6 md:p-8 shadow-[0_0_50px_rgba(168,85,247,0.12)]">
        <div className="absolute -top-24 -right-24 w-72 h-72 bg-gradient-to-br from-fuchsia-500/20 to-purple-600/10 rounded-full blur-3xl pointer-events-none" />
        <div className="relative z-10 flex flex-col lg:flex-row justify-between items-start lg:items-center gap-6">
          <div className="space-y-2.5 max-w-2xl">
            <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-gradient-to-r from-purple-500/20 to-fuchsia-500/20 border border-purple-400/30 text-purple-200 text-xs font-bold tracking-wide shadow-[0_0_15px_rgba(168,85,247,0.3)]">
              <Gift size={14} className="text-fuchsia-400 animate-pulse" />
              <span>SPECIAL CONTRIBUTOR PERK</span>
            </div>
            <h2 className="text-2xl md:text-3xl font-extrabold text-white tracking-tight">
              Upload <span className="bg-gradient-to-r from-fuchsia-400 via-pink-400 to-purple-300 bg-clip-text text-transparent">10+ Study Materials</span> = Plus Plan FREE!
            </h2>
            <p className="text-sm text-gray-300 leading-relaxed">
              Share 10 genuine SRM question papers, lecture notes, or study materials. Once 10 uploads are verified & approved by admin, your account automatically unlocks the <strong className="text-white">Paperino Plus Plan (Worth ₹29/mo) 100% FREE!</strong>
            </p>
          </div>

          <div className="w-full lg:w-auto flex-shrink-0 flex flex-col sm:flex-row items-stretch sm:items-center gap-3">
            <Link
              href="/contributor/upload"
              className="inline-flex items-center justify-center gap-2 bg-gradient-to-r from-fuchsia-600 to-purple-600 hover:from-fuchsia-500 hover:to-purple-500 text-white font-bold py-3 px-6 rounded-xl transition-all shadow-[0_0_20px_rgba(217,70,239,0.35)] active:scale-95 text-sm"
            >
              <Upload size={16} /> Contribute Notes
            </Link>
          </div>
        </div>

        {/* Milestone Tracker Inside Hero */}
        <div className="relative z-10 mt-6 pt-6 border-t border-white/10 space-y-3">
          <div className="flex flex-wrap justify-between items-center text-xs font-semibold gap-2">
            <span className="text-gray-300 flex items-center gap-2">
              <Trophy size={16} className="text-yellow-400" />
              <span>Target: <strong className="text-white">10 Approved Materials for Free Plus</strong></span>
            </span>
            {uploadsRemaining > 0 ? (
              <span className="text-fuchsia-300 bg-fuchsia-500/15 border border-fuchsia-500/30 px-3 py-1 rounded-full font-bold">
                {uploadsRemaining} more approved material{uploadsRemaining > 1 ? "s" : ""} left to unlock
              </span>
            ) : (
              <span className="text-emerald-300 bg-emerald-500/15 border border-emerald-500/30 px-3 py-1 rounded-full font-bold flex items-center gap-1.5">
                <CheckCircle2 size={14} /> Free Plus Plan Unlocked & Active!
              </span>
            )}
          </div>

          <div className="w-full bg-black/60 border border-white/10 h-3 rounded-full overflow-hidden p-0.5 shadow-inner">
            <div 
              className="bg-gradient-to-r from-violet-500 via-fuchsia-500 to-pink-500 h-full rounded-full transition-all duration-700 shadow-[0_0_12px_rgba(217,70,239,0.6)]"
              style={{ width: `${progressPercent}%` }}
            />
          </div>

          <div className="flex justify-between text-xs text-gray-400 font-medium">
            <span>{approvedCount} / 10 Approved Uploads</span>
            <span>{progressPercent.toFixed(0)}% Completed</span>
          </div>
        </div>
      </div>

      {/* Stats Cards */}
      <div className="grid grid-cols-2 md:grid-cols-5 gap-4">
        <div className="glass-panel p-5 rounded-2xl border border-white/5 hover:border-emerald-500/30 transition-colors">
          <p className="text-xs text-gray-400 font-medium uppercase tracking-wider mb-1">Approved</p>
          <p className="text-2xl font-bold text-emerald-400">{approvedCount}</p>
          <span className="text-[10px] text-gray-500">Live on platform</span>
        </div>
        <div className="glass-panel p-5 rounded-2xl border border-white/5 hover:border-amber-500/30 transition-colors">
          <p className="text-xs text-gray-400 font-medium uppercase tracking-wider mb-1">Pending</p>
          <p className="text-2xl font-bold text-amber-400">{pendingCount}</p>
          <span className="text-[10px] text-gray-500">Under review</span>
        </div>
        <div className="glass-panel p-5 rounded-2xl border border-white/5 hover:border-red-500/30 transition-colors">
          <p className="text-xs text-gray-400 font-medium uppercase tracking-wider mb-1">Rejected</p>
          <p className="text-2xl font-bold text-red-400">{rejectedCount}</p>
          <span className="text-[10px] text-gray-500">Quality check</span>
        </div>
        <div className="glass-panel p-5 rounded-2xl border border-white/5 hover:border-cyan-500/30 transition-colors">
          <p className="text-xs text-gray-400 font-medium uppercase tracking-wider mb-1">Downloads</p>
          <p className="text-2xl font-bold text-cyan-400">{Math.max(0, downloadsCount || 0)}</p>
          <span className="text-[10px] text-gray-500">Student downloads</span>
        </div>
        <div className="glass-panel p-5 rounded-2xl border border-purple-500/20 col-span-2 md:col-span-1 bg-purple-500/5 hover:border-purple-500/40 transition-colors">
          <p className="text-xs text-purple-300 font-medium uppercase tracking-wider mb-1">Plus Unlock</p>
          <p className="text-lg font-bold text-purple-200 truncate flex items-center gap-1.5">
            {approvedCount >= 10 ? (
              <>
                <span>Unlocked</span>
                <Icon3D name="gift" size={16} />
              </>
            ) : (
              `${approvedCount} / 10`
            )}
          </p>
          <span className="text-[10px] text-gray-400">
            {approvedCount >= 10 ? "Free Plus Active" : `${uploadsRemaining} more needed`}
          </span>
        </div>
      </div>

      {/* Tabs Menu */}
      <div className="flex border-b border-white/10 gap-6 overflow-x-auto pb-px">
        <button 
          onClick={() => handleSelectTab("overview")} 
          className={`pb-3 text-sm font-bold transition-all relative flex items-center gap-1.5 whitespace-nowrap cursor-pointer ${dashboardTab === "overview" ? "text-fuchsia-400" : "text-gray-400 hover:text-white"}`}
        >
          <Info size={16} /> Overview & Free Plus Reward
          {dashboardTab === "overview" && <div className="absolute bottom-0 left-0 w-full h-0.5 bg-fuchsia-500 rounded-t-full"></div>}
        </button>
        <button 
          onClick={() => handleSelectTab("uploads")} 
          className={`pb-3 text-sm font-bold transition-all relative flex items-center gap-1.5 whitespace-nowrap cursor-pointer ${dashboardTab === "uploads" ? "text-fuchsia-400" : "text-gray-400 hover:text-white"}`}
        >
          <FileText size={16} /> My Uploads ({materials.length})
          {dashboardTab === "uploads" && <div className="absolute bottom-0 left-0 w-full h-0.5 bg-fuchsia-500 rounded-t-full"></div>}
        </button>
        
      </div>

      {/* Main Tab Panels content */}
      {loading ? (
        <div className="flex justify-center py-12">
          <Loader2 className="animate-spin text-fuchsia-400" size={32} />
        </div>
      ) : (
        <div className="glass-panel p-6 rounded-3xl border border-white/5 min-h-[300px]">
          
          {/* OVERVIEW & REWARDS TAB */}
          {dashboardTab === "overview" && (
            <div className="grid grid-cols-1 md:grid-cols-2 gap-8">
              {/* How the 10+ Free Plus System Works */}
              <div className="space-y-6">
                <h3 className="text-xl font-bold text-white flex items-center gap-2">
                  <Gift className="text-fuchsia-400" size={20} /> How Free Plus Plan Works
                </h3>
                
                <div className="space-y-4">
                  <div className="p-4 rounded-2xl bg-white/[0.03] border border-white/5 flex gap-3.5">
                    <div className="w-8 h-8 rounded-xl bg-purple-500/20 border border-purple-500/30 flex items-center justify-center text-purple-300 font-bold text-sm flex-shrink-0">
                      1
                    </div>
                    <div>
                      <h4 className="text-sm font-bold text-white">Upload 10+ Genuine Materials</h4>
                      <p className="text-xs text-gray-300 mt-1 leading-relaxed">
                        Share SRM semester notes, past university question papers (PYQs), lab manuals, or syllabus guides using the Contribute page.
                      </p>
                    </div>
                  </div>

                  <div className="p-4 rounded-2xl bg-white/[0.03] border border-white/5 flex gap-3.5">
                    <div className="w-8 h-8 rounded-xl bg-amber-500/20 border border-amber-500/30 flex items-center justify-center text-amber-300 font-bold text-sm flex-shrink-0">
                      2
                    </div>
                    <div>
                      <h4 className="text-sm font-bold text-white">Admin Verification</h4>
                      <p className="text-xs text-gray-300 mt-1 leading-relaxed">
                        Our admin team reviews uploaded files to ensure they are legible, helpful, and organized under the correct subject & semester.
                      </p>
                    </div>
                  </div>

                  <div className="p-4 rounded-2xl bg-white/[0.03] border border-white/5 flex gap-3.5">
                    <div className="w-8 h-8 rounded-xl bg-emerald-500/20 border border-emerald-500/30 flex items-center justify-center text-emerald-300 font-bold text-sm flex-shrink-0">
                      3
                    </div>
                    <div>
                      <h4 className="text-sm font-bold text-white">Automatic Free Plus Activation</h4>
                      <p className="text-xs text-gray-300 mt-1 leading-relaxed">
                        As soon as your approved count reaches 10, your account is automatically upgraded to <strong className="text-emerald-400">Paperino Plus Plan</strong> 100% free!
                      </p>
                    </div>
                  </div>
                </div>
              </div>

              {/* What You Get with Free Plus */}
              <div className="space-y-6">
                <h3 className="text-xl font-bold text-white flex items-center gap-2">
                  Free Plus Plan Benefits
                </h3>
                
                <div className="rounded-2xl border border-purple-500/20 bg-gradient-to-br from-purple-500/10 via-fuchsia-500/5 to-transparent p-5 space-y-3.5">
                  <div className="flex items-center gap-3">
                    <CheckCircle2 size={16} className="text-emerald-400 flex-shrink-0" />
                    <span className="text-sm text-gray-200"><strong>10 Monthly PDF Downloads</strong> (2x the free tier limit)</span>
                  </div>
                  <div className="flex items-center gap-3">
                    <CheckCircle2 size={16} className="text-emerald-400 flex-shrink-0" />
                    <span className="text-sm text-gray-200"><strong>Personalized PDF Watermarks</strong> with your name & email</span>
                  </div>
                  <div className="flex items-center gap-3">
                    <CheckCircle2 size={16} className="text-emerald-400 flex-shrink-0" />
                    <span className="text-sm text-gray-200"><strong>Full Access to SRM Study Materials</strong></span>
                  </div>
                  <div className="flex items-center gap-3">
                    <CheckCircle2 size={16} className="text-emerald-400 flex-shrink-0" />
                    <span className="text-sm text-gray-200"><strong>Exclusive Plus Contributor Badge</strong> on profile</span>
                  </div>
                  <div className="flex items-center gap-3">
                    <CheckCircle2 size={16} className="text-emerald-400 flex-shrink-0" />
                    <span className="text-sm text-gray-200"><strong>₹0 Forever</strong> — No payments or renewal fees</span>
                  </div>
                </div>

                <div className="p-4 rounded-2xl bg-white/[0.02] border border-white/5 space-y-2">
                  <h4 className="text-xs font-bold text-gray-300 uppercase tracking-wider">Quality Note</h4>
                  <p className="text-xs text-gray-400 leading-relaxed">
                    Only genuine, legible, and non-duplicate materials will be approved. Fake or spam submissions are rejected and will not count towards your 10-material goal.
                  </p>
                </div>
              </div>
            </div>
          )}

          {/* MY UPLOADS LIST TAB */}
          {dashboardTab === "uploads" && (
            materials.length === 0 ? (
              <div className="text-center py-16 text-gray-500 space-y-3">
                <FileText size={40} className="mx-auto opacity-30" />
                <p>You haven't uploaded any study materials yet.</p>
                <a href="/contributor/upload" className="text-xs font-bold text-fuchsia-400 underline">Upload your first note</a>
              </div>
            ) : (
              <div className="space-y-4">
                {materials.map(mat => (
                  <div key={mat.id} className="p-4 rounded-2xl border border-white/5 bg-white/[0.02] hover:bg-white/[0.04] transition-colors flex flex-col md:flex-row justify-between gap-4">
                    <div className="flex-1 min-w-0 pr-4">
                      <div className="flex items-center gap-2 mb-2 flex-wrap">
                        <span className="text-[10px] uppercase tracking-wider font-bold text-fuchsia-400 bg-fuchsia-500/10 px-2 py-0.5 rounded">
                          Sem {mat.semesterId}
                        </span>
                        <span className="text-[10px] uppercase tracking-wider text-gray-500">
                          {mat.category}
                        </span>
                        {(!mat.status || mat.status === "pending") && (
                          <span className="text-[10px] font-bold bg-gradient-to-r from-amber-500/20 to-orange-500/20 text-amber-300 px-2.5 py-0.5 rounded-full border border-amber-500/40 whitespace-nowrap animate-pulse tracking-wide font-mono ml-2">
                            Pending Review
                          </span>
                        )}
                        {mat.status === "approved" && (
                          <span className="text-[10px] font-semibold bg-gradient-to-r from-fuchsia-500/10 to-purple-500/10 text-fuchsia-300 px-2.5 py-0.5 rounded-full border border-fuchsia-500/20 whitespace-nowrap tracking-wide ml-2">
                            Approved & Live
                          </span>
                        )}
                        {mat.status === "rejected" && (
                          <span className="text-[10px] font-bold bg-gradient-to-r from-rose-500/20 to-red-500/20 text-rose-300 px-2.5 py-0.5 rounded-full border border-rose-500/40 whitespace-nowrap shadow-[0_0_10px_rgba(244,63,94,0.15)] font-mono ml-2">
                            Rejected
                          </span>
                        )}
                      </div>
                      <h4 className="text-white font-medium text-lg leading-tight mb-1 truncate">{mat.title || mat.fileName}</h4>
                      <p className="text-xs text-gray-500 truncate">Subject: {mat.subjectId} • Uploaded: {new Date(mat.createdAt).toLocaleDateString()}</p>
                    </div>

                    <div className="flex items-center gap-2 md:self-center flex-wrap flex-shrink-0 mt-4 md:mt-0">
                      {(!mat.status || mat.status === "pending") ? (
                        <button onClick={() => setEditingMat(mat)} className="flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-white/5 hover:bg-white/10 text-xs font-medium text-gray-300 transition-colors border border-white/5" title="Edit Metadata">
                          <Edit2 size={14} /> Edit
                        </button>
                      ) : (
                        <button disabled className="flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-white/5 opacity-50 cursor-not-allowed text-xs font-medium text-gray-500 border border-white/5" title="Approved or Rejected materials cannot be edited">
                          <Edit2 size={14} /> Edit Locked
                        </button>
                      )}
                      <button onClick={() => copyToClipboard(getDownloadHref(mat), mat.id)} className="flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-white/5 hover:bg-white/10 text-xs font-medium text-gray-300 transition-colors border border-white/5">
                        {copiedId === mat.id ? <CheckCircle2 size={14} className="text-emerald-400" /> : <Copy size={14} />}
                        {copiedId === mat.id ? "Copied" : "Copy"}
                      </button>
                      <button onClick={() => triggerSecureDownload(mat, showToast, dismissToast)} className="flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-cyan-500/10 hover:bg-cyan-500/20 text-xs font-medium text-cyan-400 transition-colors border border-cyan-500/20 cursor-pointer">
                        Download <Download size={14} />
                      </button>
                    </div>
                  </div>
                ))}
              </div>
            )
          )}

                  </div>
      )}

      {/* Editing Modal */}
      {editingMat && (
        <div className="fixed inset-0 z-[99999] flex items-center justify-center p-4">
          <div className="absolute inset-0 bg-[#05030a]/90 backdrop-blur-sm" onClick={() => !actionLoading && setEditingMat(null)}></div>
          <div className="relative w-full max-w-lg bg-[#0a0714] border border-fuchsia-500/20 rounded-[2rem] shadow-[0_0_50px_rgba(217,70,239,0.1)] p-8 animate-in zoom-in-95 duration-200">
            <h2 className="text-xl font-bold text-white mb-6">Edit Upload Metadata</h2>
            <form onSubmit={handleEditSave} className="space-y-4">
              <div>
                <label className="block text-xs font-medium text-gray-400 mb-1">Title</label>
                <input required type="text" value={editingMat.title} onChange={e => setEditingMat({...editingMat, title: e.target.value})} className="w-full bg-white/5 border border-white/10 rounded-xl p-3 text-sm text-white outline-none focus:border-fuchsia-500/50" />
              </div>
              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label className="block text-xs font-medium text-gray-400 mb-1">Semester</label>
                  <select required value={editingMat.semesterId} onChange={e => setEditingMat({...editingMat, semesterId: e.target.value, subjectId: dynamicSubjects[editingMat.departmentId || "btech"]?.[e.target.value]?.[0]?.id || ""})} className="w-full bg-white/5 border border-white/10 rounded-xl p-3 text-sm text-white outline-none focus:border-fuchsia-500/50 cursor-pointer">
                    {Array.from({ length: 8 }, (_, i) => i + 1).map(sem => (
                      <option key={sem} value={sem.toString()} className="bg-[#0a0714] text-white">Semester {sem}</option>
                    ))}
                  </select>
                </div>
                <div>
                  <label className="block text-xs font-medium text-gray-400 mb-1">Subject</label>
                  <select required value={editingMat.subjectId} onChange={e => setEditingMat({...editingMat, subjectId: e.target.value})} className="w-full bg-white/5 border border-white/10 rounded-xl p-3 text-sm text-white outline-none focus:border-fuchsia-500/50 cursor-pointer">
                    {editSubjects.map((sub: any) => (
                      <option key={sub.id} value={sub.id} className="bg-[#0a0714] text-white">{sub.name}</option>
                    ))}
                  </select>
                </div>
              </div>
              <div>
                <label className="block text-xs font-medium text-gray-400 mb-1">Category</label>
                <select required value={editingMat.category} onChange={e => setEditingMat({...editingMat, category: e.target.value})} className="w-full bg-white/5 border border-white/10 rounded-xl p-3 text-sm text-white outline-none focus:border-fuchsia-500/50 cursor-pointer">
                  <option value="pyq" className="bg-[#0a0714] text-white">PYQ</option>
                  <option value="notes" className="bg-[#0a0714] text-white">Notes</option>
                  <option value="questions" className="bg-[#0a0714] text-white">Important Qs</option>
                </select>
              </div>
              
              <div className="pt-4 flex justify-end gap-3">
                <button type="button" onClick={() => setEditingMat(null)} disabled={actionLoading} className="px-5 py-2.5 rounded-xl font-medium text-sm text-gray-300 hover:bg-white/5 transition-colors">Cancel</button>
                <button type="submit" disabled={actionLoading} className="px-5 py-2.5 rounded-xl font-medium text-sm bg-fuchsia-600 hover:bg-fuchsia-500 text-white shadow-[0_0_20px_rgba(217,70,239,0.3)] transition-all flex items-center gap-2">
                  {actionLoading ? <Loader2 size={16} className="animate-spin" /> : "Save Changes"}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
