"use client";

import { useState, useEffect, useCallback } from "react";
import { useAuth } from "@/context/AuthContext";
import Link from "next/link";
import { 
  Trophy, Save, AlertCircle, Calendar, Gamepad2, 
  Loader2, CheckCircle2, Clock, ExternalLink, ShieldAlert
} from "lucide-react";

function getIsoWeek() {
  const d = new Date();
  d.setHours(0, 0, 0, 0);
  d.setDate(d.getDate() + 4 - (d.getDay() || 7));
  const yearStart = new Date(d.getFullYear(), 0, 1);
  const weekNo = Math.ceil((((d.getTime() - yearStart.getTime()) / 86400000) + 1) / 7);
  return `${d.getFullYear()}-W${weekNo.toString().padStart(2, '0')}`;
}

const ALL_GAMES = [
  { id: 'santas-sleigh-flight', name: "Santa's Sleigh Flight (The 5-Gate Brain Sprint)", isArena: true },
];

const DAY_LABELS = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];

export default function ChallengesControlPage() {
  const { user, loading: authLoading } = useAuth();

  const [wcEnabled, setWcEnabled] = useState(true);
  const [wcMaintenanceMode, setWcMaintenanceMode] = useState(false);
  const [wcLeaderboardEnabled, setWcLeaderboardEnabled] = useState(true);
  const [wcOpenTime, setWcOpenTime] = useState("00:00");
  const [wcCloseTime, setWcCloseTime] = useState("23:59");
  const [wcOfficialAttempts, setWcOfficialAttempts] = useState(1);
  const [wcAvailableDays, setWcAvailableDays] = useState<number[]>([0, 1, 2, 3, 4, 5, 6]);
  const [wcActiveGames, setWcActiveGames] = useState<string[]>([
    "santas-sleigh-flight",
  ]);

  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [success, setSuccess] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const applyConfig = useCallback((data: any) => {
    if (!data) return;
    setWcEnabled(data.enabled ?? true);
    setWcMaintenanceMode(data.maintenanceMode ?? false);
    setWcLeaderboardEnabled(data.leaderboardEnabled ?? true);
    setWcOpenTime(data.openTime || "00:00");
    setWcCloseTime(data.closeTime || "23:59");
    setWcOfficialAttempts(data.officialAttempts || 1);
    if (Array.isArray(data.availableDays)) {
      setWcAvailableDays(data.availableDays);
    }
    if (Array.isArray(data.activeGames)) {
      setWcActiveGames(data.activeGames);
    }
  }, []);

  const fetchWcConfig = useCallback(async () => {
    try {
      // 1. Fetch via server API (Admin SDK avoids client permission restrictions)
      const res = await fetch("/api/challenges/config", { cache: "no-store" });
      if (res.ok) {
        const json = await res.json();
        if (json?.data) {
          applyConfig(json.data);
          setError(null);
          return;
        }
      }
    } catch (err: any) {
      console.warn("API config fetch notice:", err?.message || err);
    }
    setError(null);
  }, [applyConfig]);

  useEffect(() => {
    if (authLoading) return;
    fetchWcConfig().finally(() => setLoading(false));
  }, [authLoading, fetchWcConfig]);

  const handleSave = async () => {
    setSaving(true);
    setSuccess(false);
    setError(null);

    const payload = {
      enabled: wcEnabled,
      maintenanceMode: wcMaintenanceMode,
      leaderboardEnabled: wcLeaderboardEnabled,
      openTime: wcOpenTime,
      closeTime: wcCloseTime,
      officialAttempts: wcOfficialAttempts,
      availableDays: wcAvailableDays,
      activeGames: wcActiveGames,
      currentWeek: getIsoWeek(),
      adminTestMode: false,
    };

    try {
      const token = await user?.getIdToken();
      const res = await fetch("/api/admin/system/challenges", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          ...(token ? { Authorization: `Bearer ${token}` } : {})
        },
        body: JSON.stringify(payload)
      });

      if (res.ok) {
        setSuccess(true);
        setError(null);
        setTimeout(() => setSuccess(false), 3000);
      } else {
        const errData = await res.json().catch(() => ({}));
        throw new Error(errData.error || "Failed to save via API route");
      }
    } catch (apiErr: any) {
      console.error("Failed to save weeklyChallenges config:", apiErr);
      setError("Failed to save changes: " + (apiErr?.message || "Please ensure you are logged in as admin."));
    } finally {
      setSaving(false);
    }
  };

  if (loading) {
    return (
      <div className="h-64 flex flex-col items-center justify-center space-y-4">
        <div className="w-12 h-12 border-4 border-[#E5E7EB] border-t-[#1E3A2F] rounded-full animate-spin"></div>
        <p className="text-[#1E3A2F] animate-pulse">Syncing Challenges Control...</p>
      </div>
    );
  }

  const activeDaysSummary = wcAvailableDays.length === 7 
    ? 'All 7 Days (Every day)' 
    : wcAvailableDays.length === 0 
    ? 'None (Challenges Closed)' 
    : wcAvailableDays.map(d => DAY_LABELS[d]).join(', ');

  return (
    <div className="w-full space-y-8 animate-in fade-in slide-in-from-bottom-5 duration-700">
      
      {/* Header Panel */}
      <div className="bg-[#FFFFFF] border border-[#E5E7EB] shadow-xs p-8 rounded-3xl border border-[#E5E7EB] relative overflow-hidden shadow-sm flex flex-col md:flex-row md:items-center justify-between gap-6">
        <div className="absolute -right-20 -top-20 w-64 h-64 bg-[#F0F4F2] blur-[80px] rounded-full pointer-events-none"></div>
        <div>
          <h1 className="text-3xl font-bold text-[#111827] mb-2 flex items-center gap-3">
            <Trophy className="text-[#1E3A2F] animate-pulse" /> Challenges Control Panel
          </h1>
          <p className="text-[#52525B] max-w-2xl text-sm">
            Configure Paperino Challenge Arena, active games, weekly schedules, leaderboard and live student access.
          </p>
        </div>

        {/* Live Arena Link & Realtime Status */}
        <div className="flex items-center gap-3 self-start md:self-auto">
          {wcMaintenanceMode ? (
            <span className="px-3.5 py-2 rounded-xl bg-rose-100 border border-rose-500/40 text-rose-700 text-xs font-bold flex items-center gap-1.5">
              <span className="w-2 h-2 rounded-full bg-rose-400 animate-ping inline-block" />
              Maintenance ON
            </span>
          ) : !wcEnabled ? (
            <span className="px-3.5 py-2 rounded-xl bg-gray-500/20 border border-gray-500/40 text-[#52525B] text-xs font-bold">
              Disabled Globally
            </span>
          ) : (
            <span className="px-3.5 py-2 rounded-xl bg-[#F0F4F2] border border-emerald-500/40 text-[#1E3A2F] text-xs font-bold flex items-center gap-1.5">
              <span className="w-2 h-2 rounded-full bg-emerald-400 inline-block" />
              Arena Active
            </span>
          )}

          <Link
            href="/weekly-challenges"
            target="_blank"
            className="liquid-btn px-5 py-3 rounded-2xl bg-[#F0F4F2] hover:bg-[#F0F4F2] text-[#111827] text-xs font-bold uppercase tracking-wider border border-[#E5E7EB] transition-all flex items-center gap-2 cursor-pointer"
          >
            <span>Open Live Arena</span>
            <ExternalLink size={14} />
          </Link>
        </div>
      </div>

      {/* Main Form Panel */}
      <div className="bg-[#FFFFFF] border border-[#E5E7EB] shadow-xs p-8 rounded-3xl border border-[#E5E7EB] space-y-6">
        <div className="flex items-center justify-between border-b border-[#E5E7EB] pb-4">
          <h2 className="text-xl font-semibold text-[#111827] flex items-center gap-2">
            <Gamepad2 className="text-[#1E3A2F]" /> Arena Settings & Schedule
          </h2>
          <span className="text-xs text-[#1E3A2F] font-mono">
            {wcActiveGames.length} Active Games · {wcAvailableDays.length} Days Open
          </span>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-2 gap-8">
          
          {/* Left Column: Core Status & Timing */}
          <div className="space-y-6">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 p-4 rounded-xl bg-[#FAFAFA] border border-[#E5E7EB]">
              <div>
                <h3 className="text-sm font-semibold text-[#111827]">Feature Enabled</h3>
                <p className="text-xs text-[#52525B]">Turns the entire challenge arena on or off globally.</p>
              </div>
              <button 
                type="button"
                onClick={() => setWcEnabled(!wcEnabled)} 
                className={`relative inline-flex h-8 w-[58px] items-center rounded-full transition-colors cursor-pointer shrink-0 ${wcEnabled ? 'bg-[#1E3A2F]' : 'bg-[#F0F4F2]'}`}
              >
                <span className={`inline-block h-6 w-6 transform rounded-full bg-white transition-transform ${wcEnabled ? 'translate-x-[28px]' : 'translate-x-[4px]'}`} />
              </button>
            </div>

            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 p-4 rounded-xl bg-[#FAFAFA] border border-[#E5E7EB]">
              <div>
                <h3 className="text-sm font-semibold text-[#111827] flex items-center gap-2">
                  Maintenance Mode
                  {wcMaintenanceMode && <span className="text-[10px] bg-rose-100 text-rose-700 font-bold px-2 py-0.5 rounded-full border border-rose-200">ACTIVE</span>}
                </h3>
                <p className="text-xs text-[#52525B]">Locks challenges specifically without affecting the rest of the site.</p>
              </div>
              <button 
                type="button"
                onClick={() => setWcMaintenanceMode(!wcMaintenanceMode)} 
                className={`relative inline-flex h-8 w-[58px] items-center rounded-full transition-colors cursor-pointer shrink-0 ${wcMaintenanceMode ? 'bg-rose-600' : 'bg-[#F0F4F2]'}`}
              >
                <span className={`inline-block h-6 w-6 transform rounded-full bg-white transition-transform ${wcMaintenanceMode ? 'translate-x-[28px]' : 'translate-x-[4px]'}`} />
              </button>
            </div>

            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 p-4 rounded-xl bg-[#FAFAFA] border border-[#E5E7EB]">
              <div>
                <h3 className="text-sm font-semibold text-[#111827]">Global Leaderboard</h3>
                <p className="text-xs text-[#52525B]">Show or hide the challenge leaderboard to users.</p>
              </div>
              <button 
                type="button"
                onClick={() => setWcLeaderboardEnabled(!wcLeaderboardEnabled)} 
                className={`relative inline-flex h-8 w-[58px] items-center rounded-full transition-colors cursor-pointer shrink-0 ${wcLeaderboardEnabled ? 'bg-[#1E3A2F]' : 'bg-[#F0F4F2]'}`}
              >
                <span className={`inline-block h-6 w-6 transform rounded-full bg-white transition-transform ${wcLeaderboardEnabled ? 'translate-x-[28px]' : 'translate-x-[4px]'}`} />
              </button>
            </div>

            <div className="grid grid-cols-2 gap-4">
              <div>
                <label className="block text-xs font-bold uppercase tracking-wider text-[#52525B] mb-2 flex items-center gap-1">
                  <Clock size={12} /> Open Time (HH:MM)
                </label>
                <input 
                  type="time" 
                  value={wcOpenTime} 
                  onChange={(e) => setWcOpenTime(e.target.value)} 
                  className="w-full bg-[#FAFAFA] border border-[#E5E7EB] rounded-xl px-4 py-3 text-sm text-[#111827] focus:outline-none focus:border-[#1E3A2F]" 
                />
              </div>
              <div>
                <label className="block text-xs font-bold uppercase tracking-wider text-[#52525B] mb-2 flex items-center gap-1">
                  <Clock size={12} /> Close Time (HH:MM)
                </label>
                <input 
                  type="time" 
                  value={wcCloseTime} 
                  onChange={(e) => setWcCloseTime(e.target.value)} 
                  className="w-full bg-[#FAFAFA] border border-[#E5E7EB] rounded-xl px-4 py-3 text-sm text-[#111827] focus:outline-none focus:border-[#1E3A2F]" 
                />
              </div>
            </div>

            <div>
              <label className="block text-xs font-bold uppercase tracking-wider text-[#52525B] mb-2">Official Attempts Limit</label>
              <input 
                type="number" 
                min={1} 
                max={10} 
                value={wcOfficialAttempts} 
                onChange={(e) => setWcOfficialAttempts(parseInt(e.target.value) || 1)} 
                className="w-full bg-[#FAFAFA] border border-[#E5E7EB] rounded-xl px-4 py-3 text-sm text-[#111827] focus:outline-none focus:border-[#1E3A2F]" 
              />
            </div>
          </div>

          {/* Right Column: Days & Games Selection */}
          <div className="space-y-6">
            {/* Days Section */}
            <div>
              <div className="flex items-center justify-between mb-2">
                <label className="text-xs font-bold uppercase tracking-wider text-[#52525B] flex items-center gap-1">
                  <Calendar size={14} /> Available Days ({wcAvailableDays.length} selected)
                </label>
              </div>

              {/* Day Preset Buttons */}
              <div className="flex flex-wrap items-center gap-2 mb-3">
                <button
                  type="button"
                  onClick={() => setWcAvailableDays([0, 1, 2, 3, 4, 5, 6])}
                  className="px-2.5 py-1 rounded-lg bg-[#F0F4F2] hover:bg-[#1E3A2F]/30 text-[#1E3A2F] text-[11px] font-semibold border border-[#E5E7EB] transition-colors cursor-pointer"
                >
                  All 7 Days
                </button>
                <button
                  type="button"
                  onClick={() => setWcAvailableDays([1, 2, 3, 4, 5])}
                  className="px-2.5 py-1 rounded-lg bg-[#FAFAFA] hover:bg-[#F0F4F2] text-[#52525B] text-[11px] font-semibold border border-[#E5E7EB] transition-colors cursor-pointer"
                >
                  Weekdays (Mon–Fri)
                </button>
                <button
                  type="button"
                  onClick={() => setWcAvailableDays([0, 6])}
                  className="px-2.5 py-1 rounded-lg bg-[#FAFAFA] hover:bg-[#F0F4F2] text-[#52525B] text-[11px] font-semibold border border-[#E5E7EB] transition-colors cursor-pointer"
                >
                  Weekends (Sat–Sun)
                </button>
                <button
                  type="button"
                  onClick={() => setWcAvailableDays([])}
                  className="px-2.5 py-1 rounded-lg bg-[#FAFAFA] hover:bg-[#F0F4F2] text-rose-700 text-[11px] font-semibold border border-[#E5E7EB] transition-colors cursor-pointer"
                >
                  Clear Days
                </button>
              </div>

              {/* Day Toggle Buttons */}
              <div className="flex flex-wrap gap-2">
                {DAY_LABELS.map((day, i) => (
                  <button 
                    key={day} 
                    type="button"
                    onClick={() => setWcAvailableDays(prev => prev.includes(i) ? prev.filter(d => d !== i) : [...prev, i].sort((a,b)=>a-b))}
                    className={`px-3.5 py-2 rounded-xl text-xs font-semibold transition-all cursor-pointer ${wcAvailableDays.includes(i) ? 'bg-[#1E3A2F] text-white shadow-md shadow-violet-900/30 ring-1 ring-violet-400/50' : 'bg-[#FAFAFA] text-[#52525B] hover:bg-[#F0F4F2]'}`}
                  >
                    {day}
                  </button>
                ))}
              </div>
              <p className="text-[11px] text-[#52525B] mt-2">
                Active: <strong className="text-[#1E3A2F]">{activeDaysSummary}</strong>
              </p>
            </div>

            {/* Active Games Selection */}
            <div>
              <div className="flex items-center justify-between mb-2">
                <label className="text-xs font-bold uppercase tracking-wider text-[#52525B] flex items-center gap-1">
                  <Gamepad2 size={14} /> Active Games ({wcActiveGames.length} of {ALL_GAMES.length} selected)
                </label>
              </div>

              {/* Game Preset Buttons */}
              <div className="flex flex-wrap items-center gap-2 mb-3">
                <button
                  type="button"
                  onClick={() => setWcActiveGames(ALL_GAMES.map(g => g.id))}
                  className="px-2.5 py-1 rounded-lg bg-[#F0F4F2] hover:bg-[#1E3A2F]/30 text-[#1E3A2F] text-[11px] font-semibold border border-[#E5E7EB] transition-colors cursor-pointer"
                >
                  Enable Santa&apos;s Sleigh Flight
                </button>
                <button
                  type="button"
                  onClick={() => setWcActiveGames([])}
                  className="px-2.5 py-1 rounded-lg bg-[#FAFAFA] hover:bg-[#F0F4F2] text-rose-700 text-[11px] font-semibold border border-[#E5E7EB] transition-colors cursor-pointer"
                >
                  Disable All
                </button>
              </div>

              {/* Checkboxes List */}
              <div className="flex flex-col gap-2 max-h-[340px] overflow-y-auto pr-1">
                {ALL_GAMES.map(game => (
                  <label key={game.id} className="flex items-center gap-3 p-3 rounded-xl bg-[#FAFAFA] border border-[#E5E7EB] cursor-pointer hover:bg-[#F0F4F2] transition-colors">
                    <input 
                      type="checkbox" 
                      checked={wcActiveGames.includes(game.id)}
                      onChange={(e) => {
                        const checked = e.target.checked;
                        setWcActiveGames(prev => checked ? [...prev.filter(id => id !== game.id), game.id] : prev.filter(id => id !== game.id));
                      }}
                      className="w-4 h-4 rounded border-[#E5E7EB] bg-[#FAFAFA] text-[#1E3A2F] focus:ring-violet-500/50 cursor-pointer"
                    />
                    <span className="text-sm text-[#111827] font-medium">{game.name}</span>
                  </label>
                ))}
              </div>
            </div>

          </div>
        </div>

        {error && (
          <div className="p-4 bg-rose-500/10 border border-rose-500/20 text-rose-700 rounded-xl text-sm flex items-center gap-2">
            <AlertCircle size={16} /> {error}
          </div>
        )}

        {/* Save Button Row */}
        <div className="flex flex-col sm:flex-row items-center justify-between gap-4 pt-6 border-t border-[#E5E7EB]">
          <p className="text-xs text-[#52525B]">
            Changes save to Firestore and update the Challenge Arena in real-time.
          </p>

          <div className="flex items-center gap-3">
            {success && (
              <span className="text-emerald-700 text-xs font-semibold flex items-center gap-1 animate-in fade-in duration-300">
                <CheckCircle2 size={14} /> Challenges Configuration saved!
              </span>
            )}
            <button
              type="button"
              onClick={handleSave}
              disabled={saving}
              className="flex items-center gap-2 bg-[#1E3A2F] hover:bg-[#142921] text-white px-7 py-3 rounded-xl font-bold text-xs uppercase tracking-wider transition-all disabled:opacity-50 cursor-pointer shadow-lg shadow-violet-900/30 hover:scale-[1.02]"
            >
              {saving ? <Loader2 size={14} className="animate-spin" /> : <Save size={14} />}
              Save Challenges Config
            </button>
          </div>
        </div>
      </div>

    </div>
  );
}