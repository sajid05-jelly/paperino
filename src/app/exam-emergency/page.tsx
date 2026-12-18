"use client";

import { useState, useEffect } from "react";
import { useAuth } from "@/context/AuthContext";
import { useSubjects } from "@/context/SubjectsContext";
import Icon3D from "@/components/Icon3D";
// Client Firestore imports removed in favor of Server Admin API
import { 
  AlertTriangle, 
  BookOpen, 
  Clock, 
  Award, 
  Flame, 
  Zap, 
  ArrowLeft,
  CheckCircle,
  HelpCircle,
  Activity,
  ShieldAlert,
  Infinity as InfinityIcon,
  Lock
} from "lucide-react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { getCurrentMonthKey } from "@/lib/subscription";
import { usePlanGate } from "@/context/PlanGateContext";

import PremiumAiGate from "@/components/PremiumAiGate";

function ExamEmergencyPageInner() {
  const router = useRouter();
  const { showPlanGate } = usePlanGate();
  const { user, isAdmin, plan, canAccess } = useAuth();
  const { departments, subjects, loading: subjectsLoading, lazyLoadSubjects } = useSubjects();
  const [loadingSubjects, setLoadingSubjects] = useState(false);

  // Selected targets
  const [selectedDept, setSelectedDept] = useState("");
  const [selectedSem, setSelectedSem] = useState("");
  const [selectedSubject, setSelectedSubject] = useState("");

  // Usage state
  const [emergencyUsageCount, setEmergencyUsageCount] = useState(0);
  const [emergencyLastResetDate, setEmergencyLastResetDate] = useState("");
  const [isActivating, setIsActivating] = useState(false);
  const [activeDashboard, setActiveDashboard] = useState(false);
  const [error, setError] = useState("");

  // Plan limits: Pro (11/mo), Premium/Admin (Unlimited), Free/Plus (0)
  const isEmergencyAllowed = isAdmin || canAccess("examEmergency");
  const monthlyLimit = isAdmin || plan === "premium" ? Infinity : plan === "pro" ? 11 : 0;

  // Track IST Date
  const getTodayIST = () => {
    const date = new Date();
    const istOffset = 5.5 * 60 * 60 * 1000;
    const istDate = new Date(date.getTime() + istOffset);
    return istDate.toISOString().split("T")[0];
  };

  // Sync user emergency usage fields via Server Admin API
  useEffect(() => {
    if (!user) return;

    let isMounted = true;
    const fetchUsage = async () => {
      try {
        const token = await user.getIdToken();
        const res = await fetch("/api/exam-emergency/usage", {
          headers: {
            Authorization: `Bearer ${token}`
          }
        });
        if (res.ok) {
          const data = await res.json();
          if (isMounted && data.success) {
            setEmergencyUsageCount(data.count || 0);
            setEmergencyLastResetDate(data.currentMonth || "");
          }
        }
      } catch (err) {
        console.warn("[ExamEmergency] Fetch usage notice:", err);
      }
    };

    fetchUsage();
    return () => { isMounted = false; };
  }, [user]);

  // Handle Activation
  const handleActivateMode = async () => {
    setError("");
    if (!isEmergencyAllowed) {
      setError("Exam Emergency Mode is available on Paperino Pro (11 uses/mo) and Premium (Unlimited). Please upgrade your plan.");
      return;
    }

    if (!selectedDept || !selectedSem || !selectedSubject) {
      setError("Please select all options to activate Emergency Mode.");
      return;
    }

    if (!isAdmin && plan !== "premium" && emergencyUsageCount >= monthlyLimit) {
      setError(`You have reached your monthly limit of ${monthlyLimit} Emergency Mode uses. Upgrade to Premium for unlimited uses.`);
      return;
    }

    setIsActivating(true);

    try {
      if (user) {
        const token = await user.getIdToken();
        const res = await fetch("/api/exam-emergency/usage", {
          method: "POST",
          headers: {
            Authorization: `Bearer ${token}`
          }
        });
        if (res.ok) {
          const data = await res.json();
          if (data.count !== undefined) {
            setEmergencyUsageCount(data.count);
          }
        } else {
          const errData = await res.json().catch(() => ({}));
          if (!isAdmin) {
            throw new Error(errData.error || "Failed to activate emergency mode");
          }
        }
      }
      setActiveDashboard(true);
    } catch (err: any) {
      console.warn("Notice activating emergency mode:", err);
      if (!isAdmin) {
        setError(err?.message || "Something went wrong. Please try again.");
      } else {
        // Admins unconditionally activate
        setActiveDashboard(true);
      }
    } finally {
      setIsActivating(false);
    }
  };

  const getRemainingUses = () => {
    if (isAdmin) return "Unlimited";
    return Math.max(0, monthlyLimit - emergencyUsageCount);
  };

  // Mock Generation for Emergency Subject Dashboard
  const generateEmergencyContent = (subjectName: string) => {
    return {
      repeatedQuestions: [
        `Explain the core architecture and fundamental principles of ${subjectName} with a detailed system diagram. (Repeated 5 times)`,
        `Compare and contrast the primary mechanisms, advantages, and limitations of state operations in ${subjectName}. (Repeated 4 times)`,
        `Provide a step-by-step mathematical or logical derivation of the optimal efficiency formula inside ${subjectName}. (Repeated 3 times)`,
        `Describe the practical design patterns and real-world optimization strategies used to deploy ${subjectName} pipelines. (Repeated 3 times)`
      ],
      highProbabilityQuestions: [
        { q: `What is the significance of resource management and bottleneck mitigation in ${subjectName}?`, score: 95 },
        { q: `Explain the security vulnerabilities, thread safety, and concurrency controls applicable to ${subjectName}.`, score: 88 },
        { q: `Derive the time and space complexity models of primary modules in ${subjectName}.`, score: 84 }
      ],
      lastMinuteNotes: [
        "Focus on the primary abstraction layers: lower-level operations carry 40% of standard marks.",
        "Always memorize the core lifecycle stages. Drawing structural blocks earns full layout marks.",
        "Remember that latency minimization directly correlates with caching mechanisms in secondary storage.",
        "Key trade-off: processing speed increases linearly with allocated workspace buffer, but storage cost scales quadratically."
      ],
      formulas: [
        { title: "Optimal Throughput", formula: "T_opt = (N * Efficiency) / (Latency_base + Overhead)" },
        { title: "Standard Deviation Bound", formula: "σ_bound = √[ Σ(x_i - μ)² / N_samples ]" },
        { title: "Efficiency Factor", formula: "η = (Resource_active / Resource_total) * 100%" }
      ],
      units: [
        { name: "Unit 1: Fundamentals & Core Architecture", weight: 20 },
        { name: "Unit 2: System Execution & Process Handling", weight: 10 },
        { name: "Unit 3: Advanced Optimization & Bottlenecks", weight: 35 },
        { name: "Unit 4: Security Protocols & Data Pipelines", weight: 25 },
        { name: "Unit 5: Case Studies & Future Paradigms", weight: 10 }
      ],
      revisionPlan: [
        { duration: "30 mins", task: "Review Unit 3 (Advanced Optimization) - Highest weightage area." },
        { duration: "25 mins", task: "Memorize Unit 4 Diagrams & Security Pipelines." },
        { duration: "25 mins", task: "Derive Core Formulas (Optimal Throughput & Efficiency Factor)." },
        { duration: "20 mins", task: "Solve the 4 Most Repeated Exam Questions list." },
        { duration: "20 mins", task: "Skim Unit 1 & Unit 5 quick summary bullet points." }
      ],
      passKit: [
        "Core block diagrams of System Architecture.",
        "Comparison table of primary algorithms/modules.",
        "Optimal Throughput formula derivation sequence.",
        "Typical bottleneck resolution strategies (critical fallback cases)."
      ]
    };
  };


  // Route-level protection for direct access
  useEffect(() => {
    if (!isAdmin && (plan === "free" || plan === "plus")) {
      showPlanGate("Exam Emergency Mode", "pro", "Upgrade to Pro to access Exam Emergency Mode.");
    }
  }, [isAdmin, plan, showPlanGate]);

  // Helper to flat list subjects
  function allSubjectsFlatList() {
    const list: any[] = [];
    if (!subjects) return list;
    Object.entries(subjects).forEach(([deptId, semData]) => {
      Object.entries(semData).forEach(([semId, subs]) => {
        subs.forEach(s => {
          list.push(s);
        });
      });
    });
    return list;
  }

  const currentSubjectObj = allSubjectsFlatList().find(s => s.id === selectedSubject);
  const subjectName = currentSubjectObj ? currentSubjectObj.name : "Selected Subject";
  const emergencyData = generateEmergencyContent(subjectName);

  // Lazy load subjects when department and semester are selected
  useEffect(() => {
    if (!selectedDept || !selectedSem) {
      setLoadingSubjects(false);
      return;
    }

    let isMounted = true;
    setLoadingSubjects(true);

    lazyLoadSubjects(selectedDept, selectedSem)
      .catch((err) => console.error("Error loading subjects in ExamEmergencyPage:", err))
      .finally(() => {
        if (isMounted) setLoadingSubjects(false);
      });

    return () => {
      isMounted = false;
    };
  }, [selectedDept, selectedSem, lazyLoadSubjects]);

  // Semesters list
  const activeDeptObj = departments.find(d => d.id === selectedDept);
  const totalSemesters = activeDeptObj ? activeDeptObj.totalSemesters : 0;
  const semestersArray = Array.from({ length: totalSemesters }, (_, i) => (i + 1).toString());

  // Subjects for chosen sem (exclude pending/rejected)
  const filteredSubjects = (selectedDept && selectedSem && subjects[selectedDept]?.[selectedSem]) 
    ? subjects[selectedDept][selectedSem].filter(s => s.status !== "pending" && s.status !== "rejected")
    : [];

  // Reset selectedSubject if it becomes invalid in filteredSubjects
  useEffect(() => {
    if (selectedSubject && filteredSubjects.length > 0 && !filteredSubjects.some(s => s.id === selectedSubject)) {
      setSelectedSubject("");
    }
  }, [filteredSubjects, selectedSubject]);

  if (!isAdmin && (plan === "free" || plan === "plus")) {
    return (
      <div className="w-full min-h-screen bg-transparent text-[#111827] text-[#111827] py-8 relative overflow-hidden flex items-center justify-center">
        <div className="absolute inset-0 bg-[linear-gradient(rgba(255,255,255,0.007)_1px,transparent_1px),linear-gradient(90deg,rgba(255,255,255,0.007)_1px,transparent_1px)] bg-[size:45px_45px]" />
        
        <div className="backdrop-blur-3xl bg-[#FAFAFA] border border-[#E5E7EB] rounded-3xl p-12 max-w-xl mx-auto relative overflow-hidden flex flex-col items-center justify-center text-center z-10 shadow-sm">
           <div className="absolute top-0 right-0 w-48 h-48 bg-[#F0F4F2] blur-[80px] rounded-full pointer-events-none" />
           <div className="w-16 h-16 bg-[#F0F4F2] rounded-full flex items-center justify-center mb-6 border border-[#E5E7EB]">
              <Lock className="w-8 h-8 text-[#1E3A2F]" />
           </div>
           <h1 className="text-3xl font-bold text-[#111827] mb-4">Exam Emergency Mode</h1>
           <h2 className="text-xl font-semibold text-[#1E3A2F] mb-3">Locked Feature</h2>
           <p className="text-[#52525B] mb-8 max-w-sm">This feature is exclusively available on Paperino Pro and Premium.</p>
           
           <button 
             onClick={() => showPlanGate("Exam Emergency Mode", "pro", "Upgrade to Pro to access Exam Emergency Mode.")} 
             className="px-8 py-3.5 bg-[#1E3A2F]  rounded-xl font-bold text-white shadow-sm transition-all hover:scale-105"
           >
             Upgrade to Pro
           </button>
        </div>
      </div>
    );
  }

  return (
    <div className="w-full min-h-screen bg-transparent text-[#111827] py-10 relative overflow-hidden selection:bg-[#F0F4F2] selection:text-[#1E3A2F]">
      <div className="relative z-10 max-w-6xl mx-auto px-6 py-8 md:py-12">
        
        {/* Header Back Button */}
        {activeDashboard && (
          <button 
            onClick={() => { setActiveDashboard(false); setError(""); }}
            className="group flex items-center gap-2 text-xs font-semibold text-[#52525B] hover:text-[#1E3A2F] transition-all bg-[#FFFFFF] px-4 py-2 rounded-full border border-[#E5E7EB] mb-8 shadow-xs cursor-pointer"
          >
            <ArrowLeft size={14} className="transition-transform group-hover:-translate-x-0.5" />
            Back to Configuration
          </button>
        )}

        {!activeDashboard ? (
          /* ═══════════════ Activation Configuration View ═══════════════ */
          <div className="max-w-3xl mx-auto text-center animate-in fade-in slide-in-from-bottom-6 duration-500 relative">

            <p className="text-[11px] font-semibold uppercase tracking-[0.16em] text-[#52525B] mb-3.5">
              Paperino Labs · Focused Revision
            </p>

            <h1 className="font-serif text-4xl md:text-5xl lg:text-6xl text-[#111827] tracking-tight leading-tight mb-4">
              Exam Emergency{" "}
              <span className="italic inline-block pr-1.5 bg-[linear-gradient(120deg,#A67C00_0%,#E3B92B_32%,#F7D959_50%,#C89A0E_68%,#E8C33C_86%,#997000_100%)] bg-clip-text text-transparent">
                Mode
              </span>
            </h1>
            
            <p className="text-[#111827] text-lg md:text-xl font-medium mb-2">
              Exam tomorrow? Don&apos;t panic.
            </p>
            <p className="text-[#52525B] text-sm md:text-base max-w-xl mx-auto mb-8 leading-relaxed">
              Paperino Emergency Mode helps you focus only on what matters most. Cut out the noise and prioritize high-probability topics immediately.
            </p>

            {/* Selector Card */}
            <div className="bg-[#FFFFFF] border border-[#E5E7EB] hover:border-[#1E3A2F] transition-colors duration-300 rounded-2xl p-8 shadow-xs max-w-xl mx-auto relative overflow-hidden">
              
              {/* Monthly usage indicator */}
              <div className="mb-8">
                {isAdmin || plan === "premium" ? (
                  <div className="inline-flex items-center gap-1.5 px-4 py-1.5 rounded-full bg-[#F0F4F2] border border-[#1E3A2F]/15 text-[#1E3A2F] font-semibold text-xs">
                    <InfinityIcon size={14} className="text-[#D4AF37]" />
                    {isAdmin ? "Admin Access · Unlimited" : "Premium: Unlimited Access"}
                  </div>
                ) : !isEmergencyAllowed ? (
                  <div className="flex flex-col items-center gap-2">
                    <div className="inline-flex items-center gap-1.5 px-4 py-2 rounded-full bg-[#FAFAFA] border border-[#E5E7EB] text-[#52525B] font-semibold text-xs">
                      <Lock size={14} className="text-[#CA9A04]" />
                      Locked on {plan.toUpperCase()} - Requires Paperino Premium
                    </div>
                    <Link href="/pricing" className="text-xs text-[#9E7600] hover:text-[#9E7600] underline font-medium">
                      Upgrade to unlock →
                    </Link>
                  </div>
                ) : (
                  <div className={`inline-flex items-center gap-1.5 px-4 py-2 rounded-full border text-xs font-bold transition-all ${
                    getRemainingUses() === 0 
                      ? "bg-red-500/10 border-red-500/25 text-red-600 shadow-sm" 
                      : "bg-red-500/5 border-red-500/20 text-red-700/90 shadow-sm"
                  }`}>
                    <AlertTriangle size={14} />
                    <span>Emergency Uses Remaining: {getRemainingUses()}/{monthlyLimit}</span>
                  </div>
                )}
              </div>

              <div className="space-y-5 text-left relative z-10">
                {/* Department */}
                <div>
                  <label className="block text-xs font-bold uppercase tracking-wider text-[#52525B] mb-2">Select Department</label>
                  <select 
                    value={selectedDept}
                    onChange={(e) => { setSelectedDept(e.target.value); setSelectedSem(""); setSelectedSubject(""); }}
                    className="w-full bg-[#FAFAFA] border border-[#E5E7EB] rounded-xl p-3.5 text-[#111827] outline-none focus:border-red-500/40 focus:shadow-sm transition-all cursor-pointer"
                  >
                    <option value="" className="bg-[#FFFFFF]">Choose Department...</option>
                    {departments.filter(d => d.status === "approved").map(d => (
                      <option key={d.id} value={d.id} className="bg-[#FFFFFF]">{d.name}</option>
                    ))}
                  </select>
                </div>

                {/* Semester */}
                <div>
                  <label className="block text-xs font-bold uppercase tracking-wider text-[#52525B] mb-2">Select Semester</label>
                  <select 
                    disabled={!selectedDept}
                    value={selectedSem}
                    onChange={(e) => { setSelectedSem(e.target.value); setSelectedSubject(""); }}
                    className="w-full bg-[#FAFAFA] border border-[#E5E7EB] rounded-xl p-3.5 text-[#111827] outline-none focus:border-red-500/40 focus:shadow-sm transition-all cursor-pointer disabled:opacity-40 disabled:cursor-not-allowed"
                  >
                    <option value="" className="bg-[#FFFFFF]">Choose Semester...</option>
                    {semestersArray.map(sem => (
                      <option key={sem} value={sem} className="bg-[#FFFFFF]">Semester {sem}</option>
                    ))}
                  </select>
                </div>

                {/* Subject */}
                <div>
                  <label className="block text-xs font-bold uppercase tracking-wider text-[#52525B] mb-2">Select Subject</label>
                  <select 
                    disabled={!selectedSem || loadingSubjects}
                    value={selectedSubject}
                    onChange={(e) => setSelectedSubject(e.target.value)}
                    className="w-full bg-[#FAFAFA] border border-[#E5E7EB] rounded-xl p-3.5 text-[#111827] outline-none focus:border-red-500/40 focus:shadow-sm transition-all cursor-pointer disabled:opacity-40 disabled:cursor-not-allowed"
                  >
                    {!selectedSem ? (
                      <option value="" className="bg-[#FFFFFF]">Choose Semester first...</option>
                    ) : loadingSubjects ? (
                      <option value="" className="bg-[#FFFFFF]">Loading subjects...</option>
                    ) : filteredSubjects.length === 0 ? (
                      <option value="" className="bg-[#FFFFFF]">No subjects found for this semester</option>
                    ) : (
                      <>
                        <option value="" className="bg-[#FFFFFF]">Choose Subject...</option>
                        {filteredSubjects.map(s => (
                          <option key={s.id} value={s.id} className="bg-[#FFFFFF]">
                            {s.name} {s.code ? `(${s.code})` : ""}
                          </option>
                        ))}
                      </>
                    )}
                  </select>
                </div>
              </div>

              {error && (
                <div className="mt-6 flex items-start gap-2.5 text-red-600 text-xs bg-red-500/[0.06] border border-red-500/15 p-4 rounded-xl text-left">
                  <AlertTriangle size={15} className="shrink-0 mt-0.5" />
                  <span>{error}</span>
                </div>
              )}

              <button 
                onClick={handleActivateMode}
                disabled={!selectedSubject || isActivating || loadingSubjects}
                className="w-full mt-8 group relative disabled:opacity-40 disabled:cursor-not-allowed text-[#111827] font-bold py-4 rounded-xl flex items-center justify-center gap-2.5 transition-all duration-300 overflow-hidden bg-gradient-to-r from-red-600 via-red-500 to-red-600 shadow-sm hover:shadow-sm active:scale-[0.98]"
              >
                <div className="absolute inset-0 bg-gradient-to-r from-white/0 via-white/10 to-white/0 translate-x-[-200%] group-hover:translate-x-[200%] transition-transform duration-700 ease-in-out" />
                <span className="relative z-10 tracking-wide uppercase text-sm">Activate Emergency Mode</span>
              </button>
            </div>
          </div>
        ) : (
          /* ═══════════════ Emergency Study Dashboard View ═══════════════ */
          <div className="animate-in fade-in slide-in-from-bottom-8 duration-600">
            
            {/* Dashboard Header */}
            <div className="flex flex-col md:flex-row md:items-center justify-between gap-6 border-b border-[#E5E7EB] pb-8 mb-10">
              <div>
                <div className="flex items-center gap-2.5 mb-2">
                  <h1 className="text-3xl md:text-4xl font-extrabold text-[#111827] tracking-tight">
                    Emergency Survival Dashboard
                  </h1>
                </div>
                <p className="text-[#52525B]">
                  Focused study plan for: <strong className="text-red-600">{subjectName}</strong>
                </p>
              </div>

              {/* Status Pill in Dashboard */}
              <div className="shrink-0">
                {isAdmin ? (
                  <div className="px-4 py-2 rounded-full bg-[#F0F4F2] border border-[#E5E7EB] text-[#1E3A2F] font-bold text-xs shadow-md flex items-center gap-1.5">
                    <InfinityIcon size={14} className="text-[#1E3A2F]" />
                    Admin Access
                  </div>
                ) : (
                  <div className="px-4 py-2 rounded-full bg-red-500/5 border border-red-500/20 text-red-700 font-bold text-xs shadow-sm flex items-center gap-1.5">
                    <Zap size={14} className="text-red-600" />
                    Limits Remaining: {getRemainingUses()}/{monthlyLimit}
                  </div>
                )}
              </div>
            </div>

            {/* Grid Layout of Cards */}
            <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">

              {/* Left Column: Repeated, Probable Questions & Pass Kit */}
              <div className="lg:col-span-2 space-y-8">
                
                <div className="backdrop-blur-xl bg-[#FFFFFF] border border-[#E5E7EB] hover:border-[#E5E7EB] hover:shadow-sm rounded-3xl p-6 md:p-8 transition-all duration-300">
                  <h3 className="text-xl md:text-2xl font-bold text-[#111827] mb-6 flex items-center gap-3 border-b border-[#E5E7EB] pb-4">
                    <span className="flex items-center justify-center w-8 h-8 rounded-lg bg-red-500/10 text-red-600 font-bold"><BookOpen size={18} /></span>
                    Most Repeated Questions
                  </h3>
                  <div className="space-y-4">
                    {emergencyData.repeatedQuestions.map((q, i) => (
                      <div key={i} className="p-4 bg-white/[0.015] border border-white/[0.04] rounded-2xl hover:border-red-500/15 transition-all duration-200 flex gap-3.5 items-start">
                        <span className="w-6 h-6 rounded-full bg-red-500/10 border border-red-500/20 flex items-center justify-center text-red-600 text-xs font-bold shrink-0 mt-0.5">
                          {i + 1}
                        </span>
                        <p className="text-[#111827] text-sm leading-relaxed">{q}</p>
                      </div>
                    ))}
                  </div>
                </div>

                <div className="backdrop-blur-xl bg-[#FFFFFF] border border-[#E5E7EB] hover:border-[#E5E7EB] hover:shadow-sm rounded-3xl p-6 md:p-8 transition-all duration-300">
                  <h3 className="text-xl md:text-2xl font-bold text-[#111827] mb-6 flex items-center gap-3 border-b border-[#E5E7EB] pb-4">
                    <span className="flex items-center justify-center w-8 h-8 rounded-lg bg-orange-500/10 text-orange-400 font-bold"><Award size={18} /></span>
                    High Probability Questions
                  </h3>
                  <div className="space-y-4">
                    {emergencyData.highProbabilityQuestions.map((item, i) => (
                      <div key={i} className="p-5 bg-white/[0.015] border border-white/[0.04] rounded-2xl flex justify-between items-start gap-4 hover:border-orange-500/20 transition-all duration-200">
                        <p className="text-[#111827] text-sm leading-relaxed">{item.q}</p>
                        <span className="shrink-0 bg-orange-500/10 text-orange-400 px-3 py-1 rounded-full text-xs font-bold border border-orange-500/20">
                          Probable: {item.score}%
                        </span>
                      </div>
                    ))}
                  </div>
                </div>

                <div className="backdrop-blur-xl bg-red-500/[0.02] border border-red-500/15 hover:border-red-500/30 hover:shadow-sm rounded-3xl p-6 md:p-8 transition-all duration-300">
                  <h3 className="text-xl md:text-2xl font-bold text-red-700 mb-6 flex items-center gap-3 border-b border-red-500/10 pb-4">
                    <span className="flex items-center justify-center w-8 h-8 rounded-lg bg-red-500/20 text-red-600 font-bold"><ShieldAlert size={18} /></span>
                    Pass Kit (Essential)
                  </h3>
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                    {emergencyData.passKit.map((item, i) => (
                      <div key={i} className="p-4 bg-red-500/[0.03] border border-red-500/10 rounded-2xl flex gap-3 items-start">
                        <CheckCircle size={16} className="text-red-600 shrink-0 mt-0.5" />
                        <span className="text-xs text-[#52525B] leading-relaxed font-semibold">{item}</span>
                      </div>
                    ))}
                  </div>
                </div>

              </div>

              {/* Right Column: Important Units, Revision, Notes & Formulas */}
              <div className="lg:col-span-1 space-y-8">

                <div className="backdrop-blur-xl bg-[#FFFFFF] border border-[#E5E7EB] hover:border-[#E5E7EB] hover:shadow-sm rounded-3xl p-6 transition-all duration-300">
                  <h3 className="text-lg font-bold text-[#111827] mb-6 flex items-center gap-2.5 border-b border-[#E5E7EB] pb-4">
                    <span className="flex items-center justify-center w-7.5 h-7.5 rounded-lg bg-yellow-500/10 text-yellow-400 font-bold"><Zap size={16} /></span>
                    Important Units
                  </h3>
                  <div className="space-y-4.5">
                    {emergencyData.units.map((unit, i) => (
                      <div key={i}>
                        <div className="flex justify-between mb-1.5 text-xs">
                          <span className="font-medium text-[#52525B] truncate max-w-[80%]">{unit.name}</span>
                          <span className="font-bold text-yellow-400">{unit.weight}%</span>
                        </div>
                        <div className="w-full bg-[#FAFAFA] h-2 rounded-full overflow-hidden">
                          <div 
                            className="h-full rounded-full bg-gradient-to-r from-yellow-500 to-amber-500 shadow-sm transition-all duration-1000"
                            style={{ width: `${unit.weight}%` }}
                          />
                        </div>
                      </div>
                    ))}
                  </div>
                </div>

                <div className="backdrop-blur-xl bg-[#FFFFFF] border border-[#E5E7EB] hover:border-[#E5E7EB] hover:shadow-sm rounded-3xl p-6 transition-all duration-300">
                  <h3 className="text-lg font-bold text-[#111827] mb-6 flex items-center gap-2.5 border-b border-[#E5E7EB] pb-4">
                    <span className="flex items-center justify-center w-7.5 h-7.5 rounded-lg bg-cyan-500/10 text-[#1E3A2F] font-bold"><Clock size={16} /></span>
                    2-Hour Revision Plan
                  </h3>
                  <div className="relative pl-4 border-l border-[#E5E7EB] space-y-5">
                    {emergencyData.revisionPlan.map((plan, i) => (
                      <div key={i} className="relative">
                        {/* Timeline node */}
                        <div className="absolute -left-[21.5px] top-1 w-2.5 h-2.5 rounded-full bg-cyan-400 shadow-sm border border-black" />
                        <div>
                          <span className="text-[10px] font-bold text-[#1E3A2F] uppercase tracking-wider block mb-0.5">{plan.duration}</span>
                          <p className="text-xs text-[#52525B] leading-relaxed">{plan.task}</p>
                        </div>
                      </div>
                    ))}
                  </div>
                </div>

                <div className="backdrop-blur-xl bg-[#FFFFFF] border border-[#E5E7EB] hover:border-[#E5E7EB] hover:shadow-sm rounded-3xl p-6 transition-all duration-300">
                  <h3 className="text-lg font-bold text-[#111827] mb-6 flex items-center gap-2.5 border-b border-[#E5E7EB] pb-4">
                    <span className="flex items-center justify-center w-7.5 h-7.5 rounded-lg bg-[#F0F4F2] text-[#1E3A2F] font-bold"><BookOpen size={16} /></span>
                    Formulas & Key Notes
                  </h3>
                  
                  {/* Formulas List */}
                  <div className="space-y-3.5 mb-6">
                    {emergencyData.formulas.map((item, i) => (
                      <div key={i} className="p-3 bg-white/[0.015] border border-white/[0.04] rounded-xl hover:border-[#E5E7EB] transition-all">
                        <span className="text-[10px] font-bold text-[#1E3A2F] tracking-wide uppercase block mb-1">{item.title}</span>
                        <code className="text-xs text-[#52525B] font-mono block break-all bg-[#FAFAFA] p-2 rounded-lg">{item.formula}</code>
                      </div>
                    ))}
                  </div>

                  {/* Quick Summary Notes */}
                  <div className="space-y-3 pt-4 border-t border-[#E5E7EB]">
                    <span className="text-[10px] font-bold text-[#52525B] tracking-wide uppercase block">Last Minute Revision Hacks</span>
                    <ul className="space-y-2">
                      {emergencyData.lastMinuteNotes.map((note, i) => (
                        <li key={i} className="flex gap-2 text-xs text-[#52525B] leading-relaxed">
                          <span className="text-red-600 font-bold">•</span>
                          <span>{note}</span>
                        </li>
                      ))}
                    </ul>
                  </div>
                </div>

              </div>

            </div>

          </div>
        )}

      </div>
    </div>
  );
}


export default function ExamEmergencyPage() {
  return (
    <PremiumAiGate toolName="Exam Emergency Mode">
      <ExamEmergencyPageInner />
    </PremiumAiGate>
  );
}