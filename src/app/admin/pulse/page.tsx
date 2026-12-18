"use client";

import { useState, useEffect } from "react";
import { db } from "@/lib/firebase";
import { collection, query, orderBy, onSnapshot, doc, deleteDoc, addDoc, updateDoc, Timestamp, limit } from "firebase/firestore";
import { useAuth } from "@/context/AuthContext";
import { Radio, Plus, Edit, Trash2, Pin, PinOff, Link as LinkIcon, AlertCircle, RefreshCw, CheckCircle2, Clock, MapPin } from "lucide-react";
import { getIdToken } from "firebase/auth";
import { auth } from "@/lib/firebase";
import Icon3D from "@/components/Icon3D";

interface PulseUpdate {
  id: string;
  title: string;
  description: string;
  category: string;
  link: string;
  priority: "normal" | "important" | "pinned";
  createdAt: any;
  createdBy: string;
  isPinned: boolean;
  sourceName?: string;
  organizer?: string;
}

const formatPulseDate = (val: any): string => {
  if (!val) return "Recently";
  try {
    if (typeof val?.toDate === "function") {
      return val.toDate().toLocaleDateString("en-IN", { day: "numeric", month: "short", year: "numeric" });
    }
    if (val instanceof Date) {
      return val.toLocaleDateString("en-IN", { day: "numeric", month: "short", year: "numeric" });
    }
    if (typeof val === "number" || typeof val === "string") {
      const d = new Date(val);
      if (!isNaN(d.getTime())) {
        return d.toLocaleDateString("en-IN", { day: "numeric", month: "short", year: "numeric" });
      }
    }
    if (typeof val?.seconds === "number") {
      return new Date(val.seconds * 1000).toLocaleDateString("en-IN", { day: "numeric", month: "short", year: "numeric" });
    }
    if (typeof val?._seconds === "number") {
      return new Date(val._seconds * 1000).toLocaleDateString("en-IN", { day: "numeric", month: "short", year: "numeric" });
    }
  } catch {}
  return "Recently";
};

interface KnowafestSyncInfo {
  lastSynced: string;
  httpStatus?: number;
  foundCardsCount?: number;
  eventsExtractedCount?: number;
  eventsImported: number;
  eventsUpdated: number;
  eventsSkipped?: number;
  failedEvents: number;
  extractedTitles?: string[];
  failedSelectorReason?: string;
  error?: string;
  hackathons?: {
    lastSynced?: string;
    totalDiscovered?: number;
    validActive?: number;
    imported?: number;
    updated?: number;
    skippedDuplicates?: number;
    expiredSkipped?: number;
    sourcesChecked?: string[];
    sourceBreakdown?: Record<string, any>;
    sampleTitles?: string[];
  };
}

const CATEGORIES = [
  "Announcements",
  "Internships",
  "Hackathons",
  "Placements",
  "Website Updates",
  "Events"
];

export default function AdminPulsePage() {
  const { user } = useAuth();
  const [updates, setUpdates] = useState<PulseUpdate[]>([]);
  const [loading, setLoading] = useState(true);
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [editingId, setEditingId] = useState<string | null>(null);

  // Knowafest Sync State
  const [syncInfo, setSyncInfo] = useState<KnowafestSyncInfo>({
    lastSynced: "Loading...",
    eventsImported: 0,
    eventsUpdated: 0,
    failedEvents: 0,
  });
  const [syncing, setSyncing] = useState(false);

  // Form State
  const [title, setTitle] = useState("");
  const [description, setDescription] = useState("");
  const [category, setCategory] = useState("Announcements");
  const [link, setLink] = useState("");
  const [priority, setPriority] = useState<"normal" | "important" | "pinned">("normal");
  const [location, setLocation] = useState("");
  const [mode, setMode] = useState("Offline");

  // Fetch Knowafest Sync Log
  const fetchSyncStatus = async () => {
    try {
      const res = await fetch("/api/admin/pulse/sync-knowafest");
      if (res.ok) {
        const data = await res.json();
        setSyncInfo(data);
      }
    } catch (e) {
      console.warn("Failed to load sync status:", e);
    }
  };

  useEffect(() => {
    fetchSyncStatus();
  }, []);

  const handleManualSync = async () => {
    if (!user) return;
    setSyncing(true);
    try {
      const token = await getIdToken(user);
      const res = await fetch("/api/admin/pulse/sync-knowafest", {
        method: "POST",
        headers: {
          Authorization: `Bearer ${token}`,
        },
      });
      const data = await res.json();
      if (res.ok && data.success) {
        setSyncInfo(data.data);
      } else {
        alert("Sync finished with error: " + (data.error || "Unknown error"));
      }
    } catch (e: any) {
      console.error("Sync trigger error:", e);
      alert("Failed to connect to Knowafest sync service.");
    } finally {
      setSyncing(false);
      fetchSyncStatus();
    }
  };

  useEffect(() => {
    const q = query(collection(db, "pulse_updates"), orderBy("createdAt", "desc"), limit(25));
    const unsubscribe = onSnapshot(
      q, 
      (snapshot) => {
        const data = snapshot.docs
          .map(doc => ({ id: doc.id, ...doc.data() } as PulseUpdate))
          .filter(u => {
            const sName = (u.sourceName || "").toLowerCase();
            const link = (u.link || "").toLowerCase();
            return !sName.includes("unstop") && !link.includes("unstop.com");
          });
        data.sort((a, b) => {
          if (a.isPinned && !b.isPinned) return -1;
          if (!a.isPinned && b.isPinned) return 1;
          return 0;
        });
        setUpdates(data);
        setLoading(false);
      },
      async (err) => {
        console.warn("[Admin Pulse] Snapshot error, falling back to server API:", err);
        try {
          const res = await fetch("/api/pulse?limit=50");
          if (res.ok) {
            const json = await res.json();
            if (json.success && Array.isArray(json.updates)) {
              setUpdates(json.updates);
            }
          }
        } catch {}
        setLoading(false);
      }
    );

    return () => unsubscribe();
  }, []);

  const resetForm = () => {
    setTitle("");
    setDescription("");
    setCategory("Announcements");
    setLink("");
    setPriority("normal");
    setLocation("");
    setMode("Offline");
    setEditingId(null);
  };

  const openModalForCreate = () => {
    resetForm();
    setIsModalOpen(true);
  };

  const openModalForEdit = (update: any) => {
    setTitle(update.title);
    setDescription(update.description);
    setCategory(update.category);
    setLink(update.link || "");
    setPriority(update.priority);
    setLocation(update.location || "");
    setMode(update.mode || "Offline");
    setEditingId(update.id);
    setIsModalOpen(true);
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!user) return;

    const showModeAndLoc = ["Hackathons", "Placements", "Internships"].includes(category);
    const data = {
      title,
      description,
      category,
      link,
      priority,
      isPinned: priority === "pinned",
      location: showModeAndLoc ? location : "",
      mode: showModeAndLoc ? mode : "",
      createdByRole: "admin",
      isCreatedByAdmin: true,
      updatedAt: Timestamp.now(),
    };

    try {
      if (editingId) {
        await updateDoc(doc(db, "pulse_updates", editingId), data);
      } else {
        await addDoc(collection(db, "pulse_updates"), {
          ...data,
          createdAt: Timestamp.now(),
          createdBy: user.uid,
        });
      }
      setIsModalOpen(false);
      resetForm();
    } catch (error) {
      console.error("Error saving update:", error);
      alert("Failed to save. Check your permissions and connection.");
    }
  };

  const handleDelete = async (id: string) => {
    if (confirm("Are you sure you want to delete this update?")) {
      try {
        await deleteDoc(doc(db, "pulse_updates", id));
      } catch (error) {
        console.error("Error deleting:", error);
        alert("Failed to delete.");
      }
    }
  };

  const togglePin = async (update: PulseUpdate) => {
    try {
      const newPriority = update.isPinned ? "normal" : "pinned";
      await updateDoc(doc(db, "pulse_updates", update.id), {
        priority: newPriority,
        isPinned: !update.isPinned
      });
    } catch (error) {
      console.error("Error toggling pin:", error);
      alert("Failed to update pin status.");
    }
  };

  if (loading) return <div className="text-[#111827]">Loading Pulse Updates...</div>;

  return (
    <div className="space-y-6">
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div>
          <h1 className="text-3xl font-bold text-[#111827] flex items-center gap-3">
            <Radio className="text-[#1E3A2F]" size={32} />
            Manage Pulse Updates
          </h1>
          <p className="text-[#52525B] mt-2">Create and manage internal news, announcements, and opportunities.</p>
        </div>
        <div className="flex items-center gap-3">
          <button 
            onClick={openModalForCreate}
            className="flex items-center gap-2 px-4 py-2 bg-cyan-500 hover:bg-cyan-600 text-[#111827] rounded-xl font-bold transition-colors shadow-sm"
          >
            <Plus size={20} /> New Update
          </button>
        </div>
      </div>

      {/* ── Knowafest Sync Control Box ── */}
      <div className="rounded-2xl p-5 border border-amber-500/30 bg-gradient-to-r from-amber-950/20 via-black/40 to-violet-950/20 backdrop-blur-xl shadow-sm flex flex-col gap-4 w-full max-w-full box-border">
        <div className="flex flex-col md:flex-row items-start md:items-center justify-between gap-4">
          <div className="space-y-1">
            <div className="flex items-center gap-2">
              <Icon3D name="pin" size={16} />
              <h3 className="text-base font-bold text-[#111827] tracking-wide">Knowafest Auto-Sync Engine</h3>
              <span className="px-2 py-0.5 rounded-full text-[9px] font-bold uppercase tracking-widest bg-amber-500/20 text-[#9E7600] border border-amber-500/40">
                Active (Every 6h)
              </span>
            </div>
            <p className="text-xs text-[#52525B]">
              Backend scraper extracts and normalizes events directly from Knowafest into Paperino Pulse.
            </p>
          </div>

          <button
            onClick={handleManualSync}
            disabled={syncing}
            className="flex items-center gap-2 px-5 py-2.5 bg-amber-500 hover:bg-amber-400 text-black font-bold text-xs rounded-xl shadow-sm transition-all cursor-pointer disabled:opacity-50 shrink-0"
          >
            <RefreshCw size={14} className={syncing ? "animate-spin" : ""} />
            <span>{syncing ? "Syncing Knowafest..." : "Sync Now"}</span>
          </button>
        </div>

        {/* ── Pipeline Diagnostics Bar ── */}
        <div className="pt-3 border-t border-[#E5E7EB] grid grid-cols-[repeat(auto-fit,minmax(220px,1fr))] gap-3 text-xs w-full max-w-full box-border">
          <div className="p-3 rounded-xl bg-[#FAFAFA] border border-[#E5E7EB] space-y-0.5 w-full box-border">
            <span className="text-[10px] text-[#52525B] uppercase font-semibold block">HTTP Status</span>
            <span className={`font-mono font-bold text-sm ${syncInfo.httpStatus === 200 ? "text-emerald-700" : "text-[#B8890D]"}`}>
              {syncInfo.httpStatus || 200} OK
            </span>
          </div>

          <div className="p-3 rounded-xl bg-[#FAFAFA] border border-[#E5E7EB] space-y-0.5 w-full box-border">
            <span className="text-[10px] text-[#52525B] uppercase font-semibold block">Cards Found</span>
            <span className="font-mono font-bold text-sm text-[#1E3A2F]">
              {syncInfo.foundCardsCount || 0}
            </span>
          </div>

          <div className="p-3 rounded-xl bg-[#FAFAFA] border border-[#E5E7EB] space-y-0.5 w-full box-border">
            <span className="text-[10px] text-[#52525B] uppercase font-semibold block">Extracted</span>
            <span className="font-mono font-bold text-sm text-[#1E3A2F]">
              {syncInfo.eventsExtractedCount || 0}
            </span>
          </div>

          <div className="p-3 rounded-xl bg-[#FAFAFA] border border-[#E5E7EB] space-y-0.5 w-full box-border">
            <span className="text-[10px] text-[#52525B] uppercase font-semibold block">Imported</span>
            <span className="font-mono font-bold text-sm text-emerald-700">
              {syncInfo.eventsImported || 0}
            </span>
          </div>

          <div className="p-3 rounded-xl bg-[#FAFAFA] border border-[#E5E7EB] space-y-0.5 w-full box-border">
            <span className="text-[10px] text-[#52525B] uppercase font-semibold block">Updated</span>
            <span className="font-mono font-bold text-sm text-[#1E3A2F]">
              {syncInfo.eventsUpdated || 0}
            </span>
          </div>

          <div className="p-3 rounded-xl bg-[#FAFAFA] border border-[#E5E7EB] space-y-0.5 w-full box-border">
            <span className="text-[10px] text-[#52525B] uppercase font-semibold block">Skipped / Exists</span>
            <span className="font-mono font-bold text-sm text-[#9E7600]">
              {syncInfo.eventsSkipped || 0}
            </span>
          </div>
        </div>

        {/* Failed selector or critical error diagnostic box */}
        {((syncInfo.failedSelectorReason || syncInfo.error) && syncInfo.eventsExtractedCount === 0) && (
          <div className="p-3 rounded-xl bg-rose-500/10 border border-rose-200 text-rose-700 text-xs flex items-start gap-2">
            <AlertCircle size={15} className="shrink-0 mt-0.5 text-rose-700" />
            <div>
              <strong className="block font-semibold">Sync Diagnostic Warning:</strong>
              <span>{syncInfo.failedSelectorReason || syncInfo.error}</span>
            </div>
          </div>
        )}

        {/* Extracted Titles Preview */}
        {syncInfo.extractedTitles && syncInfo.extractedTitles.length > 0 && (
          <div className="text-[11px] text-[#52525B] pt-1">
            <span className="font-semibold text-[#52525B]">Recently Extracted Event Titles:</span>{" "}
            {syncInfo.extractedTitles.slice(0, 4).join(" • ")}
            {syncInfo.extractedTitles.length > 4 ? ` (+${syncInfo.extractedTitles.length - 4} more)` : ""}
          </div>
        )}
      </div>

      {/* ── Multi-Source Hackathon Discovery Engine ── */}
      <div className="rounded-2xl p-5 border border-[#E5E7EB] bg-gradient-to-r from-cyan-950/20 via-black/40 to-blue-950/20 backdrop-blur-xl shadow-sm flex flex-col gap-4 w-full max-w-full box-border">
        <div className="flex flex-col md:flex-row items-start md:items-center justify-between gap-4">
          <div className="space-y-1">
            <div className="flex items-center gap-2">
              <Icon3D name="bolt" size={16} />
              <h3 className="text-base font-bold text-[#111827] tracking-wide">Multi-Source Hackathon Engine</h3>
              <span className="px-2 py-0.5 rounded-full text-[9px] font-bold uppercase tracking-widest bg-[#F0F4F2] text-[#1E3A2F] border border-[#1E3A2F]/30">
                Active • Devfolio • Devpost • MLH • HackerEarth
              </span>
            </div>
            <p className="text-xs text-[#52525B]">
              Aggregates live hackathons across India & international ecosystems with prize pools, format detection, and duplicate prevention.
            </p>
          </div>

          <button
            onClick={handleManualSync}
            disabled={syncing}
            className="flex items-center gap-2 px-5 py-2.5 bg-cyan-500 hover:bg-cyan-400 text-black font-bold text-xs rounded-xl shadow-sm transition-all cursor-pointer disabled:opacity-50 shrink-0"
          >
            <RefreshCw size={14} className={syncing ? "animate-spin" : ""} />
            <span>{syncing ? "Syncing All Sources..." : "Sync All Sources"}</span>
          </button>
        </div>

        {/* ── Hackathon Diagnostics Bar ── */}
        <div className="pt-3 border-t border-[#E5E7EB] grid grid-cols-[repeat(auto-fit,minmax(200px,1fr))] gap-3 text-xs w-full max-w-full box-border">
          <div className="p-3 rounded-xl bg-[#FAFAFA] border border-[#E5E7EB] space-y-0.5 w-full box-border">
            <span className="text-[10px] text-[#52525B] uppercase font-semibold block">Sources Checked</span>
            <span className="font-mono font-bold text-sm text-[#1E3A2F]">
              {syncInfo.hackathons?.sourcesChecked?.length || 4} Active
            </span>
          </div>

          <div className="p-3 rounded-xl bg-[#FAFAFA] border border-[#E5E7EB] space-y-0.5 w-full box-border">
            <span className="text-[10px] text-[#52525B] uppercase font-semibold block">Total Discovered</span>
            <span className="font-mono font-bold text-sm text-[#1E3A2F]">
              {syncInfo.hackathons?.totalDiscovered || 0}
            </span>
          </div>

          <div className="p-3 rounded-xl bg-[#FAFAFA] border border-[#E5E7EB] space-y-0.5 w-full box-border">
            <span className="text-[10px] text-[#52525B] uppercase font-semibold block">Active Upcoming</span>
            <span className="font-mono font-bold text-sm text-emerald-700">
              {syncInfo.hackathons?.validActive || 0}
            </span>
          </div>

          <div className="p-3 rounded-xl bg-[#FAFAFA] border border-[#E5E7EB] space-y-0.5 w-full box-border">
            <span className="text-[10px] text-[#52525B] uppercase font-semibold block">Imported to Pulse</span>
            <span className="font-mono font-bold text-sm text-[#1E3A2F]">
              {syncInfo.hackathons?.imported || 0}
            </span>
          </div>

          <div className="p-3 rounded-xl bg-[#FAFAFA] border border-[#E5E7EB] space-y-0.5 w-full box-border">
            <span className="text-[10px] text-[#52525B] uppercase font-semibold block">Updated / Synced</span>
            <span className="font-mono font-bold text-sm text-[#1E3A2F]">
              {syncInfo.hackathons?.updated || 0}
            </span>
          </div>

          <div className="p-3 rounded-xl bg-[#FAFAFA] border border-[#E5E7EB] space-y-0.5 w-full box-border">
            <span className="text-[10px] text-[#52525B] uppercase font-semibold block">Expired / Skipped</span>
            <span className="font-mono font-bold text-sm text-[#9E7600]">
              {syncInfo.hackathons?.expiredSkipped || 0}
            </span>
          </div>
        </div>

        {/* Sample Hackathon Titles Preview */}
        {syncInfo.hackathons?.sampleTitles && syncInfo.hackathons.sampleTitles.length > 0 && (
          <div className="text-[11px] text-[#52525B] pt-1">
            <span className="font-semibold text-[#52525B]">Discovered Hackathons:</span>{" "}
            {syncInfo.hackathons.sampleTitles.slice(0, 5).join(" • ")}
            {syncInfo.hackathons.sampleTitles.length > 5 ? ` (+${syncInfo.hackathons.sampleTitles.length - 5} more)` : ""}
          </div>
        )}
      </div>

      <div className="bg-[#FFFFFF] border border-[#E5E7EB] shadow-xs p-6 rounded-2xl">
        <div className="space-y-4">
          {updates.length === 0 ? (
            <div className="text-center py-10 text-[#52525B]">No updates found. Create one!</div>
          ) : (
            updates.map((update) => (
              <div key={update.id} className={`p-4 rounded-xl border flex items-start justify-between gap-4 transition-colors ${update.isPinned ? 'bg-[#F0F4F2] border-[#E5E7EB]' : 'bg-[#FAFAFA] border-[#E5E7EB] hover:bg-[#F0F4F2]'}`}>
                <div className="flex-1 min-w-0">
                  <div className="flex items-center gap-2 mb-1">
                    <span className="text-[10px] font-bold uppercase tracking-wider px-2 py-0.5 rounded bg-[#FAFAFA] text-[#52525B]">
                      {update.category}
                    </span>
                    {update.isPinned && (
                      <span className="text-[10px] font-bold uppercase tracking-wider px-2 py-0.5 rounded bg-amber-500/20 text-[#B8890D] flex items-center gap-1 border border-amber-500/30">
                        <Pin size={10} /> PINNED
                      </span>
                    )}
                    {update.priority === "important" && (
                      <span className="text-[10px] font-bold uppercase tracking-wider px-2 py-0.5 rounded bg-red-500/20 text-red-600 flex items-center gap-1 border border-red-200">
                        <AlertCircle size={10} /> IMPORTANT
                      </span>
                    )}
                  </div>
                  <h3 className="text-lg font-bold text-[#111827] truncate">{update.title}</h3>
                  <p className="text-sm text-[#52525B] line-clamp-2 mt-1">{update.description}</p>
                  
                  <div className="flex items-center gap-4 mt-3 text-xs text-[#52525B]">
                    <span>{formatPulseDate(update.createdAt)}</span>
                    {update.link && (
                      <a href={update.link} target="_blank" rel="noopener noreferrer" className="flex items-center gap-1 text-[#1E3A2F] hover:text-[#1E3A2F]">
                        <LinkIcon size={12} /> External Link
                      </a>
                    )}
                  </div>
                </div>

                <div className="flex items-center gap-2 shrink-0">
                  <button 
                    onClick={() => togglePin(update)}
                    className={`p-2 rounded-lg transition-colors ${update.isPinned ? 'bg-amber-500/20 text-[#B8890D] hover:bg-amber-500/30' : 'bg-[#FAFAFA] text-[#52525B] hover:text-[#111827] hover:bg-[#F0F4F2]'}`}
                    title={update.isPinned ? "Unpin Post" : "Pin Post"}
                  >
                    {update.isPinned ? <PinOff size={18} /> : <Pin size={18} />}
                  </button>
                  <button 
                    onClick={() => openModalForEdit(update)}
                    className="p-2 rounded-lg bg-[#FAFAFA] text-[#52525B] hover:text-[#111827] hover:bg-[#F0F4F2] transition-colors"
                  >
                    <Edit size={18} />
                  </button>
                  <button 
                    onClick={() => handleDelete(update.id)}
                    className="p-2 rounded-lg bg-red-50 text-red-600 hover:bg-red-500/20 transition-colors"
                  >
                    <Trash2 size={18} />
                  </button>
                </div>
              </div>
            ))
          )}
        </div>
      </div>

      {/* Create / Edit Modal */}
      {isModalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
          <div className="absolute inset-0 bg-[#FAFAFA] backdrop-blur-sm" onClick={() => setIsModalOpen(false)}></div>
          <div className="relative w-full max-w-2xl bg-[#FFFFFF] border border-[#E5E7EB] rounded-2xl shadow-2xl p-6 animate-in zoom-in-95 duration-200">
            <h2 className="text-xl font-bold text-[#111827] mb-6">
              {editingId ? "Edit Update" : "Create New Update"}
            </h2>

            <form onSubmit={handleSubmit} className="space-y-4">
              <div>
                <label className="block text-sm font-medium text-[#52525B] mb-1">Title *</label>
                <input 
                  type="text" 
                  value={title} 
                  onChange={(e) => setTitle(e.target.value)}
                  className="w-full bg-[#FAFAFA] border border-[#E5E7EB] rounded-xl px-4 py-2.5 text-[#111827] focus:outline-none focus:border-[#1E3A2F]"
                  required
                />
              </div>

              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label className="block text-sm font-medium text-[#52525B] mb-1">Category *</label>
                  <select 
                    value={category} 
                    onChange={(e) => setCategory(e.target.value)}
                    className="w-full bg-[#FAFAFA] border border-[#E5E7EB] rounded-xl px-4 py-2.5 text-[#111827] focus:outline-none focus:border-[#1E3A2F] appearance-none"
                  >
                    {CATEGORIES.map(c => <option key={c} value={c}>{c}</option>)}
                  </select>
                </div>
                <div>
                  <label className="block text-sm font-medium text-[#52525B] mb-1">Priority</label>
                  <select 
                    value={priority} 
                    onChange={(e) => setPriority(e.target.value as any)}
                    className="w-full bg-[#FAFAFA] border border-[#E5E7EB] rounded-xl px-4 py-2.5 text-[#111827] focus:outline-none focus:border-[#1E3A2F] appearance-none"
                  >
                    <option value="normal">Normal</option>
                    <option value="important">Important</option>
                    <option value="pinned">Pinned (Always Top)</option>
                  </select>
                </div>
              </div>

              <div>
                <label className="block text-sm font-medium text-[#52525B] mb-1">Description *</label>
                <textarea 
                  value={description} 
                  onChange={(e) => setDescription(e.target.value)}
                  className="w-full h-32 bg-[#FAFAFA] border border-[#E5E7EB] rounded-xl px-4 py-2.5 text-[#111827] focus:outline-none focus:border-[#1E3A2F] resize-none"
                  required
                />
              </div>

              <div>
                <label className="block text-sm font-medium text-[#52525B] mb-1">External Link (Optional)</label>
                <input 
                  type="url" 
                  value={link} 
                  onChange={(e) => setLink(e.target.value)}
                  placeholder="https://..."
                  className="w-full bg-[#FAFAFA] border border-[#E5E7EB] rounded-xl px-4 py-2.5 text-[#111827] focus:outline-none focus:border-[#1E3A2F]"
                />
              </div>

              {["Hackathons", "Placements", "Internships"].includes(category) && (
                <div className="grid grid-cols-2 gap-4 animate-in fade-in slide-in-from-top-2 duration-200">
                  <div>
                    <label className="block text-sm font-medium text-[#52525B] mb-1">Mode</label>
                    <select 
                      value={mode} 
                      onChange={(e) => setMode(e.target.value)}
                      className="w-full bg-[#FAFAFA] border border-[#E5E7EB] rounded-xl px-4 py-2.5 text-[#111827] focus:outline-none focus:border-[#1E3A2F]"
                    >
                      <option value="Offline">Offline</option>
                      <option value="Hybrid">Hybrid</option>
                      <option value="Online">Online</option>
                    </select>
                  </div>
                  <div>
                    <label className="block text-sm font-medium text-[#52525B] mb-1">Location / College</label>
                    <input 
                      type="text" 
                      value={location} 
                      onChange={(e) => setLocation(e.target.value)}
                      placeholder="e.g. Chennai"
                      className="w-full bg-[#FAFAFA] border border-[#E5E7EB] rounded-xl px-4 py-2.5 text-[#111827] focus:outline-none focus:border-[#1E3A2F]"
                    />
                  </div>
                </div>
              )}

              <div className="flex justify-end gap-3 pt-4 border-t border-[#E5E7EB]">
                <button 
                  type="button" 
                  onClick={() => setIsModalOpen(false)}
                  className="px-5 py-2.5 rounded-xl font-bold text-[#52525B] hover:text-[#111827] transition-colors"
                >
                  Cancel
                </button>
                <button 
                  type="submit"
                  className="px-5 py-2.5 rounded-xl font-bold bg-cyan-500 hover:bg-cyan-600 text-[#111827] transition-colors shadow-sm"
                >
                  {editingId ? "Save Changes" : "Publish Update"}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}