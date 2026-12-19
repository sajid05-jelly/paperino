"use client";

import { useState, useEffect } from "react";
import Link from "next/link";
import { 
  Zap, 
  Activity, 
  AlertTriangle, 
  CheckCircle2, 
  ShieldAlert, 
  HelpCircle,
  Calendar,
  Sparkles,
  Info,
  Target
} from "lucide-react";

export default function AttendanceShieldPage() {
  const [totalClasses, setTotalClasses] = useState<number>(40);
  const [attendedClasses, setAttendedClasses] = useState<number>(32);
  const [targetAttendance, setTargetAttendance] = useState<number>(75);

  const [currentAttendance, setCurrentAttendance] = useState<number>(80);
  const [classesToSkip, setClassesToSkip] = useState<number>(0);
  const [classesToAttend, setClassesToAttend] = useState<number>(0);
  const [riskStatus, setRiskStatus] = useState<"Safe" | "Warning" | "Critical">("Safe");

  // Calculations
  useEffect(() => {
    if (totalClasses <= 0) {
      setCurrentAttendance(0);
      setClassesToSkip(0);
      setClassesToAttend(0);
      setRiskStatus("Critical");
      return;
    }

    const current = (attendedClasses / totalClasses) * 100;
    setCurrentAttendance(Math.round(current * 10) / 10);

    // Calculate Classes you can skip
    let skipCount = 0;
    if (current >= targetAttendance) {
      skipCount = Math.floor((attendedClasses * 100) / targetAttendance - totalClasses);
      setClassesToSkip(Math.max(0, skipCount));
      setClassesToAttend(0);
    } else {
      setClassesToSkip(0);
      const denom = 100 - targetAttendance;
      if (denom > 0) {
        const attendCount = Math.ceil((targetAttendance * totalClasses - 100 * attendedClasses) / denom);
        setClassesToAttend(Math.max(0, attendCount));
      } else {
        setClassesToAttend(0);
      }
    }

    // Risk Status
    if (current >= targetAttendance + 5) {
      setRiskStatus("Safe");
    } else if (current >= targetAttendance) {
      setRiskStatus("Warning");
    } else {
      setRiskStatus("Critical");
    }
  }, [totalClasses, attendedClasses, targetAttendance]);

  // Circumference for SVG Progress Ring
  const radius = 80;
  const circumference = 2 * Math.PI * radius;
  const strokeDashoffset = circumference - (Math.min(100, Math.max(0, currentAttendance)) / 100) * circumference;

  const getRiskDetails = () => {
    switch (riskStatus) {
      case "Safe":
        return {
          color: "text-emerald-700 border-emerald-500/20 bg-emerald-500/5",
          ringColor: "stroke-emerald-400",
          shadow: "shadow-sm",
          label: "Safe",
          message: "You are comfortably above target. You can take a breather!"
        };
      case "Warning":
        return {
          color: "text-[#CA9A04] border-emerald-500/20 bg-amber-500/5",
          ringColor: "stroke-amber-400",
          shadow: "shadow-sm",
          label: "Warning",
          message: "You are close to the target limit. Be careful with skips."
        };
      case "Critical":
        return {
          color: "text-red-600 border-red-500/20 bg-red-500/5",
          ringColor: "stroke-red-500",
          shadow: "shadow-sm",
          label: "Critical",
          message: "You are below the required attendance. Immediate attendance required."
        };
    }
  };

  const risk = getRiskDetails();

  return (
    <div className="w-full min-h-screen bg-transparent text-[#111827] py-10 relative overflow-hidden selection:bg-[#F0F4F2] selection:text-[#1E3A2F]">
      <div className="relative z-10 max-w-5xl mx-auto px-6 py-8 md:py-12">
        
        {/* Header */}
        <div className="text-center mb-12 animate-in fade-in slide-in-from-bottom-6 duration-500 relative">
          <p className="text-[11px] font-semibold uppercase tracking-[0.16em] text-[#52525B] mb-3.5">
            Paperino Labs · Attendance Planner
          </p>

          <h1 className="font-serif text-4xl md:text-5xl lg:text-6xl tracking-tight text-[#111827] mb-4">
            Attendance{" "}
            <span className="italic inline-block pr-1.5 bg-[linear-gradient(120deg,#A67C00_0%,#E3B92B_32%,#F7D959_50%,#C89A0E_68%,#E8C33C_86%,#997000_100%)] bg-clip-text text-transparent">
              Shield
            </span>
          </h1>
          <p className="text-[#52525B] text-base md:text-lg max-w-2xl mx-auto leading-relaxed">
            Know exactly how many classes you can skip before your attendance falls below the required percentage.
          </p>
        </div>

        {/* Input/Output Split */}
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
          
          {/* Inputs Panel (Left) */}
          <div className="alpine-feature-card lg:col-span-5 backdrop-blur-3xl bg-[#FFFFFF] border border-[#E5E7EB] hover:border-[#1E3A2F] rounded-3xl p-6 md:p-8 shadow-sm space-y-6 transition-all duration-300">
            <h3 className="text-lg font-bold text-[#111827] border-b border-[#E5E7EB] pb-3 flex items-center gap-2">
              <Calendar size={18} className="text-[#1E3A2F]" />
              <span>Attendance Stats</span>
            </h3>

            {/* Total Classes */}
            <div>
              <label className="block text-xs font-bold uppercase tracking-wider text-[#52525B] mb-2">Total Classes Conducted</label>
              <input 
                type="number" 
                min={0}
                value={totalClasses} 
                onChange={(e) => {
                  const clean = e.target.value.replace(/^0+(?=\d)/, '');
                  e.target.value = clean;
                  setTotalClasses(Math.max(0, parseInt(clean) || 0));
                }}
                className="w-full bg-[#FAFAFA] border border-white/[0.1] focus:border-[#1E3A2F] rounded-xl p-3.5 text-[#111827] outline-none focus:shadow-sm transition-all font-medium"
              />
            </div>

            {/* Classes Attended */}
            <div>
              <label className="block text-xs font-bold uppercase tracking-wider text-[#52525B] mb-2">Classes Attended</label>
              <input 
                type="number" 
                min={0}
                max={totalClasses}
                value={attendedClasses} 
                onChange={(e) => {
                  const clean = e.target.value.replace(/^0+(?=\d)/, '');
                  e.target.value = clean;
                  setAttendedClasses(Math.min(totalClasses, Math.max(0, parseInt(clean) || 0)));
                }}
                className="w-full bg-[#FAFAFA] border border-white/[0.1] focus:border-[#1E3A2F] rounded-xl p-3.5 text-[#111827] outline-none focus:shadow-sm transition-all font-medium"
              />
            </div>

            {/* Target Attendance Option */}
            <div>
              <label className="block text-xs font-bold uppercase tracking-wider text-[#52525B] mb-3">Target Attendance Percentage</label>
              <div className="grid grid-cols-3 gap-3">
                {[75, 80, 85].map((pct) => (
                  <button
                    key={pct}
                    onClick={() => setTargetAttendance(pct)}
                    className={`py-3 rounded-xl border text-xs font-bold transition-all ${
                      targetAttendance === pct 
                        ? "bg-[#1E3A2F] border-[#1E3A2F] text-white shadow-sm" 
                        : "bg-[#FAFAFA] border-[#E5E7EB] text-[#52525B] hover:bg-[#F0F4F2]"
                    }`}
                  >
                    {pct}%
                  </button>
                ))}
              </div>
            </div>
          </div>

          {/* Outputs Panel (Right) */}
          <div className="lg:col-span-7 space-y-6">
            
            {/* Main Stats Card */}
            <div className="alpine-feature-card backdrop-blur-3xl bg-[#FFFFFF] border border-[#E5E7EB] rounded-3xl p-6 md:p-8 shadow-sm flex flex-col md:flex-row items-center gap-8 relative overflow-hidden transition-all duration-300">
              
              {/* Circular Progress Ring */}
              <div className="relative w-44 h-44 flex items-center justify-center shrink-0">
                <svg className="w-full h-full transform -rotate-90" viewBox="0 0 200 200">
                  <circle cx="100" cy="100" r={radius} fill="none" stroke="rgba(255,255,255,0.03)" strokeWidth="10" />
                  <circle 
                    cx="100" cy="100" r={radius} fill="none" 
                    strokeWidth="10" 
                    strokeLinecap="round"
                    className={`${risk.ringColor} transition-all duration-1000 ease-out`}
                    strokeDasharray={circumference}
                    strokeDashoffset={strokeDashoffset}
                  />
                </svg>
                <div className="absolute inset-0 flex flex-col items-center justify-center">
                  <span className="text-3xl font-black tracking-tight">{currentAttendance}%</span>
                  <span className="text-[10px] text-[#52525B] font-bold mt-1 uppercase tracking-wider">Attendance</span>
                </div>
              </div>

              {/* Status Summary */}
              <div className="text-center md:text-left space-y-4">
                <div>
                  <span className={`inline-block px-3 py-1 rounded-full border text-xs font-bold uppercase tracking-wider mb-2.5 ${risk.color} ${risk.shadow}`}>
                    Status: {risk.label}
                  </span>
                  <p className="text-sm text-[#52525B] leading-relaxed font-medium">
                    {risk.message}
                  </p>
                </div>
                <div className="h-px bg-white/[0.08] w-full" />
                <p className="text-xs text-[#52525B] font-medium leading-relaxed">
                  Your current metrics are calculated on the basis of <strong>{attendedClasses}</strong> attendance records out of <strong>{totalClasses}</strong> total conducted sessions.
                </p>
              </div>
            </div>

            {/* Skipping & Attending Metrics */}
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-6">
              
              {/* Safe Skips */}
              <div className="backdrop-blur-3xl bg-[#FFFFFF] border border-[#E5E7EB] rounded-3xl p-6 flex items-center gap-4 hover:border-emerald-500/30 shadow-sm transition-all">
                <span className="flex items-center justify-center w-12 h-12 bg-emerald-500/10 rounded-2xl border border-emerald-500/20 text-emerald-700"><CheckCircle2 size={26} /></span>
                <div>
                  <span className="text-[10px] font-bold text-[#52525B] uppercase tracking-wider block mb-0.5">Classes You Can Skip</span>
                  <p className="text-2xl font-black text-emerald-700">{classesToSkip}</p>
                </div>
              </div>

              {/* Required Attendance */}
              <div className="backdrop-blur-3xl bg-[#FFFFFF] border border-[#E5E7EB] rounded-3xl p-6 flex items-center gap-4 hover:border-red-500/30 shadow-sm transition-all">
                <span className="flex items-center justify-center w-12 h-12 bg-red-500/10 rounded-2xl border border-red-500/20 text-red-600"><AlertTriangle size={26} /></span>
                <div>
                  <span className="text-[10px] font-bold text-[#52525B] uppercase tracking-wider block mb-0.5">Must Attend Consecutively</span>
                  <p className="text-2xl font-black text-red-600">{classesToAttend}</p>
                </div>
              </div>
            </div>

            {/* Smart Insights & Projections */}
            <div className="alpine-feature-card backdrop-blur-3xl bg-[#FFFFFF] border border-[#E5E7EB] rounded-3xl p-6 md:p-8 space-y-4 shadow-sm">
              <h4 className="text-sm font-bold text-[#111827] flex items-center gap-2">
                <Target size={16} className="text-[#1E3A2F]" />
                <span>Attendance Projections</span>
              </h4>
              <ul className="space-y-3 text-xs md:text-sm text-[#52525B]">
                <li className="flex gap-2">
                  <span className="text-[#1E3A2F]">•</span>
                  <span>
                    <strong>Projected Trend:</strong> If you skip the next 3 sessions, your attendance will drop to <strong>{Math.round(((attendedClasses) / (totalClasses + 3)) * 1000) / 10}%</strong>.
                  </span>
                </li>
                <li className="flex gap-2">
                  <span className="text-[#1E3A2F]">•</span>
                  <span>
                    <strong>Semester End Prediction:</strong> Based on historical patterns, attending all remaining sessions will yield a theoretical peak of <strong>{Math.round(((attendedClasses + 15) / (totalClasses + 15)) * 1000) / 10}%</strong> attendance.
                  </span>
                </li>
                <li className="flex gap-2">
                  <span className="text-[#1E3A2F]">•</span>
                  <span>
                    <strong>Shield Advice:</strong> {classesToSkip > 0 
                      ? `You are in the green! You have a buffer of ${classesToSkip} sessions. Use them wisely.`
                      : `Alert! You must attend the next ${classesToAttend} sessions back-to-back to secure your ${targetAttendance}% standing.`}
                  </span>
                </li>
              </ul>
            </div>

          </div>

        </div>

        {/* Educational Guide on University 75% Attendance Rules */}
        <section className="alpine-feature-card mt-12 rounded-3xl bg-[#FFFFFF] border border-[#E5E7EB] p-6 sm:p-8 shadow-sm space-y-5">
          <div>
            <p className="text-[11px] font-semibold uppercase tracking-[0.16em] text-[#1E3A2F] mb-1.5">
              Attendance Guidelines
            </p>
            <h2 className="font-serif text-2xl sm:text-3xl text-[#111827]">
              How the 75% Attendance Requirement Works
            </h2>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-6 text-xs sm:text-sm text-[#52525B] leading-relaxed">
            <div className="space-y-1.5">
              <h3 className="font-semibold text-[#111827]">Per-Course Calculation</h3>
              <p>
                University attendance eligibility is evaluated per subject rather than as a semester-wide average. Missing multiple back-to-back lab sessions or two-credit theory courses reduces percentages faster than high-credit core subjects.
              </p>
            </div>

            <div className="space-y-1.5">
              <h3 className="font-semibold text-[#111827]">Medical &amp; OD Buffers</h3>
              <p>
                While medical condonation or On-Duty (OD) approvals typically cover narrow shortfalls between 65% and 74% with valid hospital or faculty documentation, maintaining a 78%–80% buffer protects you against surprise timetable changes before end-semester exams.
              </p>
            </div>

            <div className="space-y-1.5">
              <h3 className="font-semibold text-[#111827]">Related Exam Tools</h3>
              <p>
                Explore our{" "}
                <Link href="/blog/srm-attendance-75-percent-policy-calculator-guide" className="text-[#1E3A2F] font-semibold underline underline-offset-2">
                  Complete 75% Attendance Policy Guide
                </Link>
                , estimate semester credits in the{" "}
                <Link href="/gpa" className="text-[#1E3A2F] font-semibold underline underline-offset-2">
                  GPA Calculator
                </Link>
                , or browse subject notes under{" "}
                <Link href="/courses" className="text-[#1E3A2F] font-semibold underline underline-offset-2">
                  Study Materials
                </Link>
                .
              </p>
            </div>
          </div>
        </section>

      </div>
    </div>
  );
}