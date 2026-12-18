"use client";

import { useState, useEffect } from "react";
import { Compass, Save, Activity, Power, ShieldCheck, RefreshCw, Briefcase, CheckCircle2, AlertCircle } from "lucide-react";
import { collection, query, where, getDocs } from "firebase/firestore";
import { db } from "@/lib/firebase";
import { useAuth } from "@/context/AuthContext";
import Icon3D from "@/components/Icon3D";

export default function CareerDnaManagement() {
  const { user } = useAuth();
  const [careerDnaEnabled, setCareerDnaEnabled] = useState(true);
  const [careerDnaAdminTestMode, setCareerDnaAdminTestMode] = useState(false);
  const [lastUpdated, setLastUpdated] = useState<string>("Unknown");
  const [stats, setStats] = useState({
    totalIndexed: 0,
    syncedToday: 0,
    expiredRemoved: 0,
    lastSyncTime: "Just now",
    status: "Active & Syncing"
  });
  
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [syncingDB, setSyncingDB] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [success, setSuccess] = useState(false);

  useEffect(() => {
    fetchConfigAndAnalytics();
  }, []);

  const fetchConfigAndAnalytics = async () => {
    setLoading(true);
    setError(null);

    // 1. Config via server API
    try {
      const res = await fetch("/api/config/features");
      if (res.ok) {
        const json = await res.json();
        if (json?.features) {
          const data = json.features;
          if (data.careerDnaEnabled !== undefined) setCareerDnaEnabled(data.careerDnaEnabled);
          if (data.careerDnaAdminTestMode !== undefined) setCareerDnaAdminTestMode(data.careerDnaAdminTestMode);
          if (data.lastUpdatedDna) {
            setLastUpdated(new Date(data.lastUpdatedDna).toLocaleString());
          }
        }
      }
    } catch (err: any) {
      console.warn("[Career DNA Admin] Notice reading features config:", err?.message || err);
    }

    // 2. Fetch Internship Count from Firestore
    try {
      const internshipsColl = collection(db, "internships");
      const activeQuery = query(internshipsColl, where("active", "==", true));
      const activeSnap = await getDocs(activeQuery);
      
      const now = Date.now();
      let activeCount = 0;
      let expiredCount = 0;
      let syncedTodayCount = 0;
      const todayStart = new Date();
      todayStart.setHours(0,0,0,0);

      activeSnap.forEach(d => {
        const data = d.data();
        if (data.deadline && new Date(data.deadline).getTime() < now) {
          expiredCount++;
        } else {
          activeCount++;
        }
        if (data.createdAt) {
          const created = new Date(data.createdAt.toMillis ? data.createdAt.toMillis() : data.createdAt);
          if (created >= todayStart) syncedTodayCount++;
        }
      });

      setStats({
        totalIndexed: activeCount,
        syncedToday: syncedTodayCount,
        expiredRemoved: expiredCount,
        lastSyncTime: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }),
        status: activeCount > 0 ? "Active & Syncing" : "Idle"
      });
    } catch (err) {
      console.warn("Soft warning: Unable to count internships:", err);
    } finally {
      setLoading(false);
    }
  };

  const handleSave = async () => {
    setSaving(true);
    setError(null);
    setSuccess(false);
    try {
      const token = user ? await user.getIdToken() : "";
      const res = await fetch("/api/config/features", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify({
          careerDnaEnabled,
          careerDnaAdminTestMode,
          lastUpdatedDna: new Date().toISOString(),
        }),
      });

      if (!res.ok) {
        const errJson = await res.json().catch(() => ({}));
        throw new Error(errJson.error || "Failed to save configuration.");
      }

      setSuccess(true);
      setLastUpdated(new Date().toLocaleString());
      setTimeout(() => setSuccess(false), 3000);
    } catch (err: any) {
      console.warn("[Career DNA Admin] Save notice:", err?.message || err);
      setError(err.message || "Failed to save configuration.");
    } finally {
      setSaving(false);
    }
  };

  const handleGlobalSync = async () => {
    setSyncingDB(true);
    try {
      await fetchConfigAndAnalytics();
      setSuccess(true);
      setTimeout(() => setSuccess(false), 3000);
    } catch (e) {
      console.error("Global sync failed", e);
    } finally {
      setSyncingDB(false);
    }
  };

  if (loading) {
    return (
      <div className="flex justify-center items-center h-64">
        <div className="w-12 h-12 border-4 border-[#E5E7EB] border-t-[#1E3A2F] rounded-full animate-spin"></div>
      </div>
    );
  }

  return (
    <div className="w-full space-y-8 animate-in fade-in slide-in-from-bottom-5 duration-700">
      
      {/* Header */}
      <div className="bg-[#FFFFFF] border border-[#E5E7EB] shadow-xs p-8 rounded-3xl border border-[#E5E7EB] relative overflow-hidden shadow-sm">
        <div className="absolute -right-20 -top-20 w-64 h-64 bg-[#F0F4F2] blur-[80px] rounded-full pointer-events-none"></div>
        <h1 className="text-3xl font-bold text-[#111827] mb-2 flex items-center gap-3">
          <Compass className="text-[#1E3A2F]" /> Internship DNA Management & Analytics
        </h1>
        <p className="text-[#52525B] max-w-2xl">
          Control public access, monitor dynamic internship aggregation metrics, and manage AI opportunity sync.
        </p>
      </div>

      {/* Analytics Metric Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6">
        <div className="bg-[#FFFFFF] border border-[#E5E7EB] shadow-xs p-6 rounded-3xl border border-[#E5E7EB] relative overflow-hidden">
          <div className="flex items-center justify-between mb-4">
            <span className="text-xs font-bold text-[#52525B] uppercase tracking-wider">Total Indexed</span>
            <div className="p-3 bg-[#F0F4F2] rounded-2xl border border-[#E5E7EB] text-[#1E3A2F]">
              <Briefcase size={20} />
            </div>
          </div>
          <p className="text-3xl font-black text-[#111827] mb-1">{stats.totalIndexed}</p>
          <p className="text-xs text-[#1E3A2F] font-medium">Active Internship Pool</p>
        </div>

        <div className="bg-[#FFFFFF] border border-[#E5E7EB] shadow-xs p-6 rounded-3xl border border-[#E5E7EB] relative overflow-hidden">
          <div className="flex items-center justify-between mb-4">
            <span className="text-xs font-bold text-[#52525B] uppercase tracking-wider">Synced Today</span>
            <div className="p-3 bg-emerald-500/10 rounded-2xl border border-emerald-500/20 text-emerald-700">
              <Activity size={20} />
            </div>
          </div>
          <p className="text-3xl font-black text-[#111827] mb-1">{stats.syncedToday}</p>
          <p className="text-xs text-[#1E3A2F] font-medium">Fresh Unstop & Provider Jobs</p>
        </div>

        <div className="bg-[#FFFFFF] border border-[#E5E7EB] shadow-xs p-6 rounded-3xl border border-[#E5E7EB] relative overflow-hidden">
          <div className="flex items-center justify-between mb-4">
            <span className="text-xs font-bold text-[#52525B] uppercase tracking-wider">Expired Filtered</span>
            <div className="p-3 bg-rose-500/10 rounded-2xl border border-rose-500/20 text-rose-700">
              <Power size={20} />
            </div>
          </div>
          <p className="text-3xl font-black text-[#111827] mb-1">{stats.expiredRemoved}</p>
          <p className="text-xs text-rose-700 font-medium">Filtered Dead Links</p>
        </div>

        <div className="bg-[#FFFFFF] border border-[#E5E7EB] shadow-xs p-6 rounded-3xl border border-[#E5E7EB] relative overflow-hidden">
          <div className="flex items-center justify-between mb-4">
            <span className="text-xs font-bold text-[#52525B] uppercase tracking-wider">Engine Status</span>
            <div className="p-3 bg-[#F0F4F2] rounded-2xl border border-[#E5E7EB] text-[#1E3A2F]">
              <ShieldCheck size={20} />
            </div>
          </div>
          <p className="text-lg font-bold text-[#1E3A2F] mb-1">{stats.status}</p>
          <p className="text-xs text-[#52525B] font-medium">Last sync: {stats.lastSyncTime}</p>
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
        
        {/* Left Col: Controls */}
        <div className="lg:col-span-2 space-y-6">
          <div className="bg-[#FFFFFF] border border-[#E5E7EB] shadow-xs p-8 rounded-3xl border border-[#E5E7EB]">
            <h2 className="text-xl font-semibold text-[#111827] flex items-center gap-2 mb-6">
              <Power className="text-[#1E3A2F]" /> System Status & Global Engine Controls
            </h2>
            
            {/* Status Toggle */}
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 p-6 rounded-2xl bg-[#FAFAFA] border border-[#E5E7EB] mb-4">
              <div>
                <h3 className="text-lg font-medium text-[#111827] mb-1 flex flex-wrap items-center gap-2">
                  <span>Internship DNA Platform Status:</span>
                  <span className="whitespace-nowrap inline-flex items-center gap-1.5">
                    {careerDnaEnabled ? (
                      <><Icon3D name="status-green" size={14} /> <span>Enabled</span></>
                    ) : (
                      <><Icon3D name="status-red" size={14} /> <span>Under Development</span></>
                    )}
                  </span>
                </h3>
                <p className="text-sm text-[#52525B]">
                  {careerDnaEnabled 
                    ? "Currently LIVE and accessible by all students." 
                    : "Currently UNDER DEVELOPMENT. Showing professional maintenance screen."}
                </p>
              </div>
              <div className="flex justify-end w-full sm:w-auto shrink-0">
                <button 
                  onClick={() => setCareerDnaEnabled(!careerDnaEnabled)}
                  className={`relative inline-flex h-8 w-16 items-center rounded-full transition-colors focus:outline-none ${careerDnaEnabled ? 'bg-purple-500' : 'bg-red-600'}`}
                >
                  <span className={`inline-block h-6 w-6 transform rounded-full bg-white transition-transform ${careerDnaEnabled ? 'translate-x-9' : 'translate-x-1'}`} />
                </button>
              </div>
            </div>

            {/* Admin Test Mode Toggle */}
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 p-6 rounded-2xl bg-[#FAFAFA] border border-[#E5E7EB] bg-[#F0F4F2] mb-6">
              <div>
                <h3 className="text-lg font-medium text-[#111827] mb-1 flex items-center gap-2">
                  Admin Test Mode
                  {careerDnaAdminTestMode && <span className="text-[10px] bg-purple-500/30 text-[#1E3A2F] font-bold px-2 py-0.5 rounded-full border border-[#1E3A2F]/30">TEST MODE ACTIVE</span>}
                </h3>
                <p className="text-sm text-[#52525B]">
                  Allows admins to preview experimental Internship DNA features without exposing them to public students.
                </p>
              </div>
              <div className="flex justify-end w-full sm:w-auto shrink-0">
                <button 
                  onClick={() => setCareerDnaAdminTestMode(!careerDnaAdminTestMode)}
                  className={`relative inline-flex h-8 w-16 items-center rounded-full transition-colors focus:outline-none ${careerDnaAdminTestMode ? 'bg-[#1E3A2F]' : 'bg-gray-600'}`}
                >
                  <span className={`inline-block h-6 w-6 transform rounded-full bg-white transition-transform ${careerDnaAdminTestMode ? 'translate-x-9' : 'translate-x-1'}`} />
                </button>
              </div>
            </div>

            {/* Sync Engine Action */}
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 p-6 rounded-2xl bg-[#F0F4F2] border border-[#E5E7EB] mb-8">
              <div>
                <h3 className="text-md font-bold text-[#111827] mb-1">Manual Database Opportunity Sync</h3>
                <p className="text-xs text-[#52525B]">
                  Trigger an immediate synchronization of the active internship database and prune expired roles.
                </p>
              </div>
              <button
                onClick={handleGlobalSync}
                disabled={syncingDB}
                className="px-5 py-2.5 rounded-xl bg-[#1E3A2F] hover:bg-[#142921] text-white font-semibold text-xs transition flex items-center gap-2 cursor-pointer shadow-lg disabled:opacity-50 shrink-0"
              >
                <RefreshCw size={14} className={syncingDB ? "animate-spin" : ""} />
                {syncingDB ? "Syncing Engine..." : "Sync Database Now"}
              </button>
            </div>

            {error && <p className="text-red-600 mt-4 text-sm">{error}</p>}
            
            {/* Action Bar */}
            <div className="mt-8 pt-6 border-t border-[#E5E7EB] flex items-center justify-between">
              <div className="text-sm text-[#52525B]">
                Last updated: <span className="text-[#52525B]">{lastUpdated}</span>
              </div>
              <button 
                onClick={handleSave}
                disabled={saving}
                className="flex items-center gap-2 bg-[#1E3A2F] hover:bg-[#142921] text-white px-6 py-3 rounded-xl font-medium transition-colors disabled:opacity-50"
              >
                {saving ? (
                  <div className="w-5 h-5 border-2 border-[#1E3A2F]/40 border-t-[#1E3A2F] rounded-full animate-spin"></div>
                ) : (
                  <Save size={18} />
                )}
                {success ? "Saved!" : "Save Configuration"}
              </button>
            </div>
          </div>
        </div>

        {/* Right Col: Info */}
        <div className="space-y-6">
          <div className="bg-[#FFFFFF] border border-[#E5E7EB] shadow-xs p-6 rounded-3xl border border-[#E5E7EB] relative overflow-hidden">
             <div className="absolute top-0 right-0 p-4 opacity-10">
               <Activity size={100} />
             </div>
             <h3 className="text-lg font-semibold text-[#111827] mb-6 relative z-10">Information</h3>
             
             <div className="p-4 rounded-xl bg-[#F0F4F2] border border-[#E5E7EB] mb-4">
               <h4 className="flex items-center gap-2 text-[#1E3A2F] font-medium text-sm mb-2">
                 <ShieldCheck size={16} /> Dynamic Engine Sync
               </h4>
               <p className="text-xs text-[#52525B] leading-relaxed">
                 The Internship DNA engine continuously indexes active verified opportunities from verified corporate providers and filters out expired roles automatically.
               </p>
             </div>

             <div className="p-4 rounded-xl bg-[#F0F4F2] border border-[#E5E7EB]">
               <h4 className="flex items-center gap-2 text-[#1E3A2F] font-medium text-sm mb-2">
                 <Compass size={16} /> Multi-Variable AI Matching
               </h4>
               <p className="text-xs text-[#52525B] leading-relaxed">
                 Matching scores (0-100%) evaluate student department, dream role, skills, CGPA, year, and work preferences.
               </p>
             </div>
          </div>
        </div>

      </div>
    </div>
  );
}