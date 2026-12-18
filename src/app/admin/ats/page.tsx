"use client";

import { useState, useEffect } from "react";
import { FileSearch, Save, AlertCircle, Activity, Power, ShieldCheck } from "lucide-react";
import { useAuth } from "@/context/AuthContext";

export default function ATSManagement() {
  const { user } = useAuth();
  const [atsEnabled, setAtsEnabled] = useState(true);
  const [atsAdminTestMode, setAtsAdminTestMode] = useState(false);
  const [maintenanceTitle, setMaintenanceTitle] = useState("ATS Analyzer Building in Progress");
  const [maintenanceMessage, setMaintenanceMessage] = useState("We are currently improving our ATS Engine to provide more accurate recruiter insights, keyword matching, and resume recommendations. Please check back later.");
  
  const [atsUsage, setAtsUsage] = useState(0);
  const [lastUpdated, setLastUpdated] = useState<string>("Unknown");
  
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [success, setSuccess] = useState(false);

  useEffect(() => {
    let isMounted = true;
    const fetchConfig = async () => {
      try {
        const res = await fetch("/api/config/features");
        if (res.ok) {
          const json = await res.json();
          if (isMounted) {
            if (json?.features) {
              const data = json.features;
              if (data.atsEnabled !== undefined) setAtsEnabled(data.atsEnabled);
              if (data.atsAdminTestMode !== undefined) setAtsAdminTestMode(data.atsAdminTestMode);
              if (data.maintenanceTitle) setMaintenanceTitle(data.maintenanceTitle);
              if (data.maintenanceMessage) setMaintenanceMessage(data.maintenanceMessage);
              if (data.lastUpdated) {
                setLastUpdated(new Date(data.lastUpdated).toLocaleString());
              }
            }
            if (json?.stats?.atsUsage !== undefined) {
              setAtsUsage(json.stats.atsUsage);
            }
          }
        }
      } catch (err: any) {
        console.warn("[ATS Admin] Failed to load config:", err?.message || err);
      } finally {
        if (isMounted) setLoading(false);
      }
    };
    fetchConfig();
    return () => {
      isMounted = false;
    };
  }, []);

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
          atsEnabled,
          atsAdminTestMode,
          maintenanceTitle,
          maintenanceMessage,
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
      console.warn("[ATS Admin] Save notice:", err?.message || err);
      setError(err?.message || "Failed to save configuration.");
    } finally {
      setSaving(false);
    }
  };

  if (loading) {
    return (
      <div className="h-64 flex flex-col items-center justify-center space-y-4">
        <div className="w-12 h-12 border-4 border-emerald-500/30 border-t-emerald-400 rounded-full animate-spin"></div>
        <p className="text-emerald-700 font-mono animate-pulse">Loading ATS Configuration...</p>
      </div>
    );
  }

  return (
    <div className="w-full space-y-8 animate-in fade-in slide-in-from-bottom-5 duration-700">
      
      {/* Header */}
      <div className="bg-[#FFFFFF] border border-[#E5E7EB] shadow-xs p-8 rounded-3xl border border-emerald-500/20 relative overflow-hidden shadow-sm">
        <div className="absolute -right-20 -top-20 w-64 h-64 bg-[#F0F4F2] blur-[80px] rounded-full pointer-events-none"></div>
        <h1 className="text-3xl font-bold text-[#111827] mb-2 flex items-center gap-3">
          <FileSearch className="text-emerald-700" /> ATS Management
        </h1>
        <p className="text-[#1E3A2F]/60 max-w-2xl">
          Control public access to the AI Resume Analyzer and configure maintenance messages.
        </p>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
        
        {/* Left Col: Controls */}
        <div className="lg:col-span-2 space-y-6">
          <div className="bg-[#FFFFFF] border border-[#E5E7EB] shadow-xs p-8 rounded-3xl border border-[#E5E7EB]">
            <h2 className="text-xl font-semibold text-[#111827] flex items-center gap-2 mb-6">
              <Power className="text-[#1E3A2F]" /> System Status
            </h2>
            
            {/* Status Toggle */}
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 p-6 rounded-2xl bg-[#FAFAFA] border border-[#E5E7EB] mb-4">
              <div>
                <h3 className="text-lg font-medium text-[#111827] mb-1">ATS Analyzer Mode</h3>
                <p className="text-sm text-[#52525B]">
                  {atsEnabled 
                    ? "Currently LIVE and accepting user resumes." 
                    : "Currently DISABLED. Showing maintenance screen."}
                </p>
              </div>
              <div className="flex justify-end w-full sm:w-auto shrink-0">
                <button 
                  onClick={() => setAtsEnabled(!atsEnabled)}
                  className={`relative inline-flex h-8 w-16 items-center rounded-full transition-colors focus:outline-none ${atsEnabled ? 'bg-emerald-500' : 'bg-gray-600'}`}
                >
                  <span className={`inline-block h-6 w-6 transform rounded-full bg-white transition-transform ${atsEnabled ? 'translate-x-9' : 'translate-x-1'}`} />
                </button>
              </div>
            </div>

            {/* Admin Test Mode Toggle */}
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 p-6 rounded-2xl bg-[#FAFAFA] border border-[#E5E7EB] bg-[#F0F4F2] mb-8">
              <div>
                <h3 className="text-lg font-medium text-[#111827] mb-1 flex items-center gap-2">
                  Admin Test Mode
                  {atsAdminTestMode && <span className="text-[10px] bg-purple-500/30 text-[#1E3A2F] font-bold px-2 py-0.5 rounded-full border border-[#1E3A2F]/30">TEST MODE ACTIVE</span>}
                </h3>
                <p className="text-sm text-[#52525B]">
                  Allows admins to preview experimental ATS analyzer features without exposing them to public students.
                </p>
              </div>
              <div className="flex justify-end w-full sm:w-auto shrink-0">
                <button 
                  onClick={() => setAtsAdminTestMode(!atsAdminTestMode)}
                  className={`relative inline-flex h-8 w-16 items-center rounded-full transition-colors focus:outline-none ${atsAdminTestMode ? 'bg-[#1E3A2F]' : 'bg-gray-600'}`}
                >
                  <span className={`inline-block h-6 w-6 transform rounded-full bg-white transition-transform ${atsAdminTestMode ? 'translate-x-9' : 'translate-x-1'}`} />
                </button>
              </div>
            </div>

            {/* Maintenance Settings */}
            <div className={`space-y-5 transition-opacity duration-300 ${atsEnabled ? 'opacity-50 pointer-events-none' : 'opacity-100'}`}>
              <h3 className="text-lg font-medium text-[#111827] flex items-center gap-2">
                <AlertCircle className="text-[#B8890D]" size={18} /> Maintenance Screen Content
              </h3>
              
              <div>
                <label className="block text-sm font-medium text-[#52525B] mb-2">Display Title</label>
                <input 
                  type="text" 
                  value={maintenanceTitle}
                  onChange={(e) => setMaintenanceTitle(e.target.value)}
                  className="w-full bg-[#FAFAFA] border border-[#E5E7EB] rounded-xl px-4 py-3 text-[#111827] focus:outline-none focus:border-emerald-500/50"
                  placeholder="e.g. ATS Analyzer Building in Progress"
                />
              </div>

              <div>
                <label className="block text-sm font-medium text-[#52525B] mb-2">Detailed Message</label>
                <textarea 
                  value={maintenanceMessage}
                  onChange={(e) => setMaintenanceMessage(e.target.value)}
                  className="w-full bg-[#FAFAFA] border border-[#E5E7EB] rounded-xl px-4 py-3 text-[#111827] h-32 focus:outline-none focus:border-emerald-500/50 resize-none"
                  placeholder="Explain why the system is offline..."
                />
              </div>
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
                className="flex items-center gap-2 bg-emerald-700 hover:bg-emerald-800 text-white px-6 py-3 rounded-xl font-medium transition-colors disabled:opacity-50"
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

        {/* Right Col: Stats */}
        <div className="space-y-6">
          <div className="bg-[#FFFFFF] border border-[#E5E7EB] shadow-xs p-6 rounded-3xl border border-[#E5E7EB] relative overflow-hidden">
             <div className="absolute top-0 right-0 p-4 opacity-10">
               <Activity size={100} />
             </div>
             <h3 className="text-lg font-semibold text-[#111827] mb-6 relative z-10">Usage Statistics</h3>
             
             <div className="bg-[#FAFAFA] border border-[#E5E7EB] p-5 rounded-2xl relative z-10">
               <div className="text-sm text-[#52525B] mb-1">Total Resumes Analyzed</div>
               <div className="text-4xl font-bold text-[#111827] ">
                 {atsUsage.toLocaleString()}
               </div>
             </div>

             <div className="mt-6 p-4 rounded-xl bg-[#F0F4F2] border border-[#E5E7EB]">
               <h4 className="flex items-center gap-2 text-[#1E3A2F] font-medium text-sm mb-2">
                 <ShieldCheck size={16} /> Security Note
               </h4>
               <p className="text-xs text-[#52525B] leading-relaxed">
                 When disabled, the backend API instantly returns a 403 Forbidden status. This prevents bypass attempts via DevTools or direct POST requests.
               </p>
             </div>
          </div>
        </div>

      </div>
    </div>
  );
}