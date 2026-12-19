"use client";

import React, { useState } from "react";
import Link from "next/link";
import dynamic from "next/dynamic";
import {
  FolderGit2,
  RefreshCw,
  Search,
  Zap,
  Code2,
  Star,
  ShieldCheck,
  Briefcase,
  Lock,
  TrendingUp,
  Award,
  Compass,
  CheckCircle2,
  ArrowRight,
  ExternalLink,
  Users,
  AlertCircle,
  UserCheck,
  Layers,
  Cpu,
  Terminal,
  Activity,
  Boxes,
  FileText,
  Download,
  HelpCircle,
  X,
} from "lucide-react";
import Icon3D, { Emoji3D, TextWith3DIcons } from "@/components/Icon3D";
import { GitHubAnalysisResult } from "@/app/api/github-intelligence/route";
import { usePlanGate } from "@/context/PlanGateContext";
import { useAuth } from "@/context/AuthContext";
import AICreditsDisplay from "@/components/AICreditsDisplay";

const AmbientOrbs = dynamic(() => import("@/components/AmbientOrbs"), { ssr: false });

import PremiumAiGate from "@/components/PremiumAiGate";

function GitHubIntelligencePageInner() {
  const { showLimitGate } = usePlanGate();
  const { user, loading: authLoading } = useAuth();
  const [username, setUsername] = useState("");
  const [loading, setLoading] = useState(false);
  const [pdfGenerating, setPdfGenerating] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [analysis, setAnalysis] = useState<GitHubAnalysisResult | null>(null);
  const [selectedBadge, setSelectedBadge] = useState<any | null>(null);
  const [showVerifiedModal, setShowVerifiedModal] = useState(false);
  const [selectedProjectAudit, setSelectedProjectAudit] = useState<any | null>(null);
  const [imgError, setImgError] = useState(false);

  const handleDownloadReport = async () => {
    if (!analysis) return;
    setPdfGenerating(true);
    try {
      const { generateDeveloperReportPdf } = await import("@/lib/pdfDeveloperReport");
      await generateDeveloperReportPdf(analysis);
    } catch (err: any) {
      console.error("PDF generation failed:", err);
      setError("Failed to generate PDF report.");
    } finally {
      setPdfGenerating(false);
    }
  };

  const fetchAnalysis = async (forceRefresh = false) => {
    if (!username.trim()) {
      setError("Please enter a valid GitHub username.");
      return;
    }
    
    if (authLoading) return;
    
    if (!user) {
      setError("Your session has expired. Please sign in again.");
      return;
    }

    setLoading(true);
    setError(null);
    setImgError(false);

    try {
      let cleanUser = username.trim().replace(/^@/, "");
      if (cleanUser.includes("github.com/")) {
        const parts = cleanUser.split("github.com/")[1].split("/").filter(Boolean);
        cleanUser = parts[0] || cleanUser;
      }

      const idToken = await user.getIdToken();
      const res = await fetch(`/api/github-intelligence?username=${encodeURIComponent(cleanUser)}${forceRefresh ? "&refresh=true" : ""}`, {
        headers: {
          Authorization: `Bearer ${idToken}`
        }
      });
      const data = await res.json();

      if (res.status === 429 && data.limit !== undefined && data.plan) {
        showLimitGate("GitHub Intelligence", data.plan, data.limit);
        setLoading(false);
        return;
      }

      if (!res.ok) {
        throw new Error(data.error || "Failed to analyze GitHub profile");
      }

      setAnalysis(data);
    } catch (err: any) {
      setError(err.message || "An unexpected error occurred.");
    } finally {
      setLoading(false);
    }
  };

  const handleClear = () => {
    setUsername("");
    setAnalysis(null);
    setError(null);
    setImgError(false);
  };

  return (
    <div
      className="min-h-screen bg-transparent text-[#111827] relative overflow-hidden font-sans selection:bg-[#F0F4F2]"
    >
      {/* ── JSON-LD STRUCTURED DATA FOR SEO ── */}
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{
          __html: JSON.stringify({
            "@context": "https://schema.org",
            "@graph": [
              {
                "@type": "WebApplication",
                "@id": "https://www.paperino.site/github-intelligence#webapp",
                "name": "Paperino GitHub Intelligence",
                "url": "https://www.paperino.site/github-intelligence",
                "applicationCategory": "DeveloperApplication",
                "operatingSystem": "All",
                "description":
                  "Analyze your public GitHub profile with Paperino GitHub Intelligence. Discover project quality, technical skills, repository health, developer score, portfolio strengths and improvement opportunities.",
                "browserRequirements": "Requires JavaScript. Requires HTML5."
              },
              {
                "@type": "BreadcrumbList",
                "@id": "https://www.paperino.site/github-intelligence#breadcrumb",
                "itemListElement": [
                  {
                    "@type": "ListItem",
                    "position": 1,
                    "name": "Paperino",
                    "item": "https://www.paperino.site"
                  },
                  {
                    "@type": "ListItem",
                    "position": 2,
                    "name": "Paperino Labs",
                    "item": "https://www.paperino.site/#labs"
                  },
                  {
                    "@type": "ListItem",
                    "position": 3,
                    "name": "GitHub Intelligence",
                    "item": "https://www.paperino.site/github-intelligence"
                  }
                ]
              },
              {
                "@type": "FAQPage",
                "@id": "https://www.paperino.site/github-intelligence#faq",
                "mainEntity": [
                  {
                    "@type": "Question",
                    "name": "What is a GitHub profile analyzer?",
                    "acceptedAnswer": {
                      "@type": "Answer",
                      "text": "A GitHub profile analyzer inspects public GitHub repositories to evaluate code quality, technical depth, project completeness, documentation, and overall software engineering practices."
                    }
                  },
                  {
                    "@type": "Question",
                    "name": "How does Paperino GitHub Intelligence score a profile?",
                    "acceptedAnswer": {
                      "@type": "Answer",
                      "text": "Paperino GitHub Intelligence evaluates profiles using an evidence-based engine across 8 categories: Best Project Quality (30%), Overall Project Quality (20%), Technical Depth (15%), Engineering Practices (10%), Portfolio Depth (10%), Documentation (5%), Maintenance & Consistency (5%), and Collaboration (5%)."
                    }
                  },
                  {
                    "@type": "Question",
                    "name": "Does having more repositories increase my score?",
                    "acceptedAnswer": {
                      "@type": "Answer",
                      "text": "No. Raw repository counts, follower counts, and account age contribute ZERO direct points to the developer score. Quality of meaningful engineering work is prioritized over quantity."
                    }
                  },
                  {
                    "@type": "Question",
                    "name": "Are GitHub followers used to determine developer skill?",
                    "acceptedAnswer": {
                      "@type": "Answer",
                      "text": "No. Followers and repository counts are treated purely as context metadata and do not directly inflate the Developer Score."
                    }
                  },
                  {
                    "@type": "Question",
                    "name": "What does GitHub Intelligence analyze?",
                    "acceptedAnswer": {
                      "@type": "Answer",
                      "text": "GitHub Intelligence inspects frontend, backend, database, testing, CI/CD pipelines, documentation quality, repository classifications, and engineering depth."
                    }
                  },
                  {
                    "@type": "Question",
                    "name": "Can I download my GitHub developer report?",
                    "acceptedAnswer": {
                      "@type": "Answer",
                      "text": "Yes! Students can generate and download a comprehensive multi-page PDF developer report containing their profile quality breakdown, strengths, and actionable growth plan."
                    }
                  }
                ]
              }
            ]
          })
        }}
      />

      {/* Subtle Soft Violet Ambient Glows */}
      <div className="absolute top-[5%] left-[25%] w-[35vw] h-[35vw] bg-[#F0F4F2] rounded-full blur-[160px] pointer-events-none" />
      <div className="absolute top-[35%] right-[15%] w-[40vw] h-[40vw] bg-[#F0F4F2] rounded-full blur-[160px] pointer-events-none" />
      <div className="absolute top-[70%] left-[15%] w-[38vw] h-[38vw] bg-[#F0F4F2] rounded-full blur-[160px] pointer-events-none" />

      <div className="relative z-10 max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-12 md:py-16 space-y-12">
        {/* ── HERO LANDING SECTION ── */}
        <header className="text-center space-y-6 max-w-3xl mx-auto">
          <div className="inline-flex items-center gap-2 px-4 py-1.5 rounded-full text-xs font-medium bg-[#FFFFFF] border border-[#E5E7EB] text-[#52525B] shadow-xs">
            <span className="w-1.5 h-1.5 rounded-full bg-[#D4AF37]" />
            <FolderGit2 size={13} className="text-[#1E3A2F]" />
            <span>Paperino Labs • GitHub Insights</span>
          </div>

          <h1 className="font-serif text-4xl sm:text-5xl md:text-6xl leading-tight text-[#111827] tracking-tight">
            GitHub{" "}
            <span className="italic inline-block pr-1.5 bg-[linear-gradient(120deg,#A67C00_0%,#E3B92B_32%,#F7D959_50%,#C89A0E_68%,#E8C33C_86%,#997000_100%)] bg-clip-text text-transparent">
              Intelligence
            </span>
          </h1>

          <p className="text-[#52525B] text-base md:text-lg leading-relaxed">
            Analyze your GitHub profile and discover your real developer strengths.
          </p>
          <div className="mt-4">
            <AICreditsDisplay tool="github" />
          </div>

          {/* Search Box Input */}
          <div className="max-w-xl mx-auto pt-4 space-y-3">
            <div className="relative flex flex-col sm:flex-row items-stretch sm:items-center gap-3 p-2 rounded-2xl bg-[#FFFFFF] border border-[#E5E7EB] focus-within:border-[#1E3A2F] shadow-xs">
              <div className="relative flex-1 flex items-center pl-4">
                <Search size={18} className="text-[#52525B] shrink-0 mr-2" />
                <span className="text-[#52525B] text-sm font-semibold select-none mr-1">@</span>
                <input
                  type="text"
                  value={username}
                  onChange={(e) => setUsername(e.target.value)}
                  onKeyDown={(e) => e.key === "Enter" && fetchAnalysis(false)}
                  placeholder="Enter your GitHub username"
                  className="w-full py-2.5 bg-transparent text-[#111827] placeholder-[#52525B]/60 text-sm font-medium focus:outline-none"
                />
              </div>

              <div className="flex items-center gap-2 px-2 pb-2 sm:pb-0">
                <button
                  onClick={() => fetchAnalysis(false)}
                  disabled={loading || authLoading}
                  className="flex-1 sm:flex-none flex items-center justify-center gap-2 px-6 py-2.5 rounded-xl font-semibold text-xs bg-[#1E3A2F] hover:bg-[#142921] text-white transition-colors cursor-pointer disabled:opacity-50"
                >
                  {loading ? (
                    <>
                      <RefreshCw size={14} className="animate-spin" />
                      <span>Analyzing...</span>
                    </>
                  ) : (
                    <span>Analyze Profile</span>
                  )}
                </button>

                {analysis && (
                  <button
                    onClick={() => fetchAnalysis(true)}
                    disabled={loading || authLoading}
                    title="Refresh Analysis"
                    className="p-3 rounded-2xl bg-[#FAFAFA] hover:bg-[#F0F4F2] border border-[#E5E7EB] text-[#52525B] hover:text-[#B8890D] transition-all cursor-pointer disabled:opacity-50"
                  >
                    <RefreshCw size={14} className={loading ? "animate-spin" : ""} />
                  </button>
                )}

                {analysis && (
                  <button
                    onClick={handleClear}
                    className="px-3.5 py-3 rounded-2xl text-xs font-semibold text-[#52525B] hover:text-[#B8890D] bg-[#FAFAFA] hover:bg-[#F0F4F2] border border-[#E5E7EB] transition-all cursor-pointer"
                  >
                    Clear
                  </button>
                )}
              </div>
            </div>

            {error && (
              <div className="flex items-center gap-2.5 p-4 rounded-2xl bg-rose-500/10 border border-rose-500/30 text-rose-700 text-xs animate-in fade-in duration-200">
                <AlertCircle size={16} className="shrink-0 text-rose-600" />
                <span>{error}</span>
              </div>
            )}
          </div>
        </header>

        {/* ── ANALYSIS DASHBOARD ── */}
        {analysis ? (
          <main className="space-y-10 animate-in fade-in slide-in-from-bottom-6 duration-500">
            {/* ── HERO SECTION: AI DEVELOPER DASHBOARD CARD ── */}
            <section
              className="p-6 md:p-10 rounded-[2.5rem] relative overflow-hidden space-y-8"
              style={{}}
            >
              {/* Top Row: Profile info & Circular Score Gauge */}
              <div className="flex flex-col lg:flex-row items-center justify-between gap-8">
                {/* Left: Profile Meta & Rank Badges */}
                <div className="flex flex-col sm:flex-row items-center sm:items-start text-center sm:text-left gap-5 flex-1">
                  {!imgError && analysis.avatarUrl ? (
                    <img
                      src={analysis.avatarUrl}
                      alt={analysis.username}
                      onError={() => setImgError(true)}
                      className="w-24 h-24 rounded-3xl border-2 border-[#1E3A2F] object-cover shrink-0 shadow-sm"
                    />
                  ) : (
                    <div className="w-24 h-24 rounded-3xl border-2 border-[#1E3A2F] bg-[#1E3A2F] flex items-center justify-center shrink-0 text-white font-black text-3xl shadow-lg">
                      {(analysis.name || analysis.username).charAt(0).toUpperCase()}
                    </div>
                  )}

                  <div className="space-y-2">
                    <div className="flex flex-wrap items-center justify-center sm:justify-start gap-2">
                      <h2 className="text-2xl md:text-3xl font-black text-[#111827]">{analysis.name || analysis.username}</h2>
                      <span className="text-xs text-[#1E3A2F] font-bold bg-[#F0F4F2] px-3 py-1 rounded-full border border-[#E5E7EB]">
                        @{analysis.username}
                      </span>
                    </div>

                    {analysis.bio && <p className="text-xs md:text-sm text-[#52525B] max-w-xl leading-relaxed">{analysis.bio}</p>}

                    <div className="flex flex-wrap items-center justify-center sm:justify-start gap-3 pt-1">
                      <span className="px-3 py-1 rounded-full text-xs font-black tracking-wide bg-gradient-to-r from-amber-500/20 to-orange-500/20 text-[#9E7600] border border-amber-500/40 shadow-sm">
                        {analysis.developerMetrics?.level || "Advanced Developer"}
                      </span>
                      <span className="text-[#CA9A04] font-bold text-sm tracking-widest">
                        {analysis.developerMetrics?.stars || "★★★★★"}
                      </span>
                    </div>

                    <div className="flex flex-wrap items-center justify-center sm:justify-start gap-4 text-xs text-[#52525B] pt-1 font-medium">
                      <span className="flex items-center gap-1.5">
                        <FolderGit2 size={14} className="text-[#1E3A2F]" />
                        <strong className="text-[#111827] font-bold">{analysis.publicReposCount}</strong> Public Repos
                      </span>
                      <button
                        onClick={() => setShowVerifiedModal(true)}
                        className="flex items-center gap-1.5 px-3 py-1 rounded-full bg-emerald-500/15 border border-[#1E3A2F] text-[#1E3A2F] hover:bg-emerald-500/25 transition-all cursor-pointer shadow-sm"
                      >
                        <ShieldCheck size={14} className="text-emerald-700" />
                        <strong className="font-bold">{(analysis.developerMetrics as any)?.transparencyAudit?.meaningfulProjectsCount ?? (analysis.developerMetrics as any)?.transparencyAudit?.meaningfulProjects ?? 0}</strong> Verified Projects →
                      </button>
                      <span className="flex items-center gap-1.5">
                        <Users size={14} className="text-[#1E3A2F]" />
                        <strong className="text-[#111827] font-bold">{analysis.followers}</strong> followers
                      </span>
                      <span>Joined {analysis.createdAt}</span>
                    </div>
                  </div>
                </div>

                {/* Right: Circular Overall Developer Score Gauge */}
                <div className="flex flex-col items-center justify-center p-6 rounded-3xl bg-[#FFFFFF] border border-[#E5E7EB] shrink-0 text-center relative w-full lg:w-auto">
                  <div className="relative w-36 h-36 flex items-center justify-center">
                    <svg className="w-full h-full transform -rotate-90" viewBox="0 0 100 100">
                      <circle
                        cx="50"
                        cy="50"
                        r="42"
                        stroke="rgba(255, 255, 255, 0.08)"
                        strokeWidth="8"
                        fill="transparent"
                      />
                      <circle
                        cx="50"
                        cy="50"
                        r="42"
                        stroke="url(#scoreGradient)"
                        strokeWidth="8"
                        strokeDasharray={264}
                        strokeDashoffset={264 - (264 * (analysis.developerMetrics?.score || 85)) / 100}
                        strokeLinecap="round"
                        fill="transparent"
                        className="transition-all duration-1000 ease-out"
                      />
                      <defs>
                        <linearGradient id="scoreGradient" x1="0%" y1="0%" x2="100%" y2="100%">
                          <stop offset="0%" stopColor="#a855f7" />
                          <stop offset="50%" stopColor="#ec4899" />
                          <stop offset="100%" stopColor="#06b6d4" />
                        </linearGradient>
                      </defs>
                    </svg>

                    <div className="absolute flex flex-col items-center justify-center">
                      <span className="text-3xl font-black text-[#111827] leading-none">
                        {analysis.developerMetrics?.score || 85}
                      </span>
                      <span className="text-[10px] font-bold text-[#52525B] tracking-widest uppercase">/ 100</span>
                    </div>
                  </div>

                  <div className="mt-3 space-y-0.5">
                    <span className="text-xs font-bold text-[#111827]  block">
                      Developer Score
                    </span>
                    {analysis.developerMetrics?.rankPercentile ? (
                      <span className="text-[11px] text-[#52525B] font-semibold block">
                        Top <strong className="text-[#1E3A2F]">{analysis.developerMetrics.rankPercentile}%</strong> among developers
                      </span>
                    ) : (
                      <span className="text-[11px] text-[#52525B] font-semibold block">
                        Evidence-Based Quality Rating
                      </span>
                    )}
                  </div>

                  {/* Download Report Button */}
                  <button
                    onClick={handleDownloadReport}
                    disabled={pdfGenerating}
                    className="mt-4 w-full sm:w-auto px-5 py-2.5 rounded-2xl font-bold text-xs text-[#111827] transition-all duration-300 cursor-pointer flex items-center justify-center gap-2 shadow-sm hover:shadow-sm border border-purple-400/40 hover:scale-[1.02] disabled:opacity-50"
                    style={{}}
                  >
                    <FileText size={14} className={pdfGenerating ? "animate-pulse text-[#1E3A2F]" : "text-[#111827]"} />
                    <span>{pdfGenerating ? "Generating Report..." : "Download Developer Report"}</span>
                  </button>
                </div>
              </div>

              {/* Developer XP & Level Progress Bar */}
              <div className="p-5 rounded-3xl bg-[#FFFFFF] border border-[#E5E7EB] space-y-3">
                <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
                  <div className="flex items-center gap-2">
                    <Award size={18} className="text-[#CA9A04]" />
                    <span className="text-sm font-black text-[#111827]">Developer Level {analysis.developerMetrics?.levelNum || 1}</span>
                    <span className="text-xs text-[#9E7600] font-bold bg-amber-500/10 px-2.5 py-0.5 rounded-full border border-amber-500/20">
                      XP {analysis.developerMetrics?.xpCurrent || 0} / {analysis.developerMetrics?.xpMax || 100}
                    </span>
                  </div>

                  <div className="text-xs text-[#52525B] font-semibold flex items-center gap-1.5">
                    <span>Next Reward:</span>
                    <span className="text-[#1E3A2F] font-bold bg-[#F0F4F2] px-2.5 py-0.5 rounded-full border border-[#E5E7EB]">
                      {analysis.developerMetrics?.nextRewardBadge || "Elite Builder Badge"}
                    </span>
                  </div>
                </div>

                {/* Animated Progress Bar */}
                <div className="w-full h-3 rounded-full bg-[#F0F4F2] overflow-hidden border border-[#E5E7EB]">
                  <div
                    className="h-full rounded-full bg-gradient-to-r from-amber-400 via-[#D4AF37] to-cyan-400 transition-all duration-1000 ease-out"
                    style={{ width: `${analysis.developerMetrics?.xpPercentage || 0}%` }}
                  />
                </div>

                {/* Next Level Requirements Checklist */}
                <div className="flex flex-wrap items-center gap-2 text-xs pt-1">
                  <span className="text-[10px] text-[#52525B] font-bold uppercase tracking-wider">Next Level Requirements:</span>
                  {(analysis.developerMetrics?.nextLevelRequirements || ["+1 Repository", "+2 README Improvements"]).map((req, idx) => (
                    <span key={idx} className="px-2.5 py-1 rounded-xl text-[11px] font-semibold bg-[#FAFAFA] border border-[#E5E7EB] text-[#1E3A2F]">
                      {req}
                    </span>
                  ))}
                </div>
              </div>

              {/* ── SCORE BREAKDOWN & REPOSITORY AUDIT SECTION ── */}
              <div className="grid grid-cols-1 lg:grid-cols-2 gap-6 pt-2">
                {/* Score Breakdown Box */}
                <div className="p-5 rounded-3xl bg-[#FFFFFF] border border-[#E5E7EB] space-y-4">
                  <div className="flex items-center justify-between border-b border-[#E5E7EB] pb-3">
                    <span className="text-xs font-black uppercase tracking-wider text-[#1E3A2F]">Evidence-Based Score Breakdown</span>
                    <span className="text-xs font-mono font-bold text-[#111827] bg-[#F0F4F2] px-2.5 py-1 rounded-lg border border-[#E5E7EB]">
                      {analysis.developerMetrics?.score || 0} / 100
                    </span>
                  </div>

                  <div className="grid grid-cols-2 gap-2 text-xs">
                    {[
                      { label: "Best Project Quality", item: (analysis.developerMetrics as any)?.scoreBreakdown?.bestProjectQuality, max: 30 },
                      { label: "Overall Projects", item: (analysis.developerMetrics as any)?.scoreBreakdown?.overallProjectQuality, max: 20 },
                      { label: "Technical Depth", item: (analysis.developerMetrics as any)?.scoreBreakdown?.technicalDepth, max: 15 },
                      { label: "Engineering Practices", item: (analysis.developerMetrics as any)?.scoreBreakdown?.engineeringPractices, max: 10 },
                      { label: "Portfolio Depth", item: (analysis.developerMetrics as any)?.scoreBreakdown?.portfolioDepth, max: 10 },
                      { label: "Documentation", item: (analysis.developerMetrics as any)?.scoreBreakdown?.documentation, max: 5 },
                      { label: "Maintenance", item: (analysis.developerMetrics as any)?.scoreBreakdown?.maintenanceConsistency, max: 5 },
                      { label: "Collaboration", item: (analysis.developerMetrics as any)?.scoreBreakdown?.collaborationOpenSource, max: 5 },
                    ].map((entry) => {
                      const scoreVal = typeof entry.item === "number" ? entry.item : (entry.item?.score ?? 0);
                      return (
                        <div key={entry.label} className="p-2.5 rounded-xl bg-[#FAFAFA] border border-[#E5E7EB] flex justify-between items-center">
                          <span className="text-[#52525B] font-medium">{entry.label}</span>
                          <span className="font-mono font-bold text-[#1E3A2F]">{scoreVal} / {entry.max}</span>
                        </div>
                      );
                    })}
                  </div>

                  {/* Expandable Why this score? */}
                  <details className="group space-y-2 pt-2 border-t border-[#E5E7EB] text-xs">
                    <summary className="cursor-pointer font-bold text-[#1E3A2F] hover:text-[#1E3A2F] flex items-center justify-between py-1 transition-colors">
                      <span className="text-[11px] uppercase tracking-wider">Why this score?</span>
                      <span className="text-[10px] text-[#52525B] group-open:rotate-180 transition-transform">▼</span>
                    </summary>
                    <div className="space-y-1.5 pt-1">
                      {analysis.developerMetrics?.scoreExplanation?.strengths?.map((s, idx) => (
                        <div key={idx} className="flex items-center gap-2 text-[#1E3A2F]">
                          <CheckCircle2 size={13} className="shrink-0 text-emerald-700" />
                          <span>{s}</span>
                        </div>
                      ))}
                      {analysis.developerMetrics?.scoreExplanation?.needsImprovement?.map((imp, idx) => (
                        <div key={idx} className="flex items-center gap-2 text-[#9E7600]">
                          <AlertCircle size={13} className="shrink-0 text-[#CA9A04]" />
                          <span>{imp}</span>
                        </div>
                      ))}
                    </div>
                  </details>
                </div>

                {/* Data Transparency Audit Box */}
                <div className="p-5 rounded-3xl bg-[#FFFFFF] border border-[#E5E7EB] space-y-4 flex flex-col justify-between">
                  <div className="flex items-center justify-between border-b border-[#E5E7EB] pb-3">
                    <span className="text-xs font-black uppercase tracking-wider text-[#1E3A2F]">Portfolio & Repository Audit Statistics</span>
                    <span className="text-xs font-mono font-bold text-[#52525B]">
                      {(analysis.developerMetrics as any)?.transparencyAudit?.totalPublicRepos ?? analysis.publicReposCount} Public Repositories
                    </span>
                  </div>

                  <div className="grid grid-cols-2 sm:grid-cols-4 gap-2 text-xs">
                    <div className="p-2.5 rounded-xl bg-[#FAFAFA] border border-[#E5E7EB] flex justify-between items-center">
                      <span className="text-[#52525B] font-medium">Metadata Scanned</span>
                      <span className="font-mono font-bold text-[#111827]">
                        {(analysis.developerMetrics as any)?.transparencyAudit?.metadataReposFetched ?? analysis.publicReposCount}
                      </span>
                    </div>
                    <div className="p-2.5 rounded-xl bg-cyan-500/10 border border-cyan-500/20 flex justify-between items-center">
                      <span className="text-[#1E3A2F] font-medium">Deep Audited</span>
                      <span className="font-mono font-bold text-[#1E3A2F]">
                        {(analysis.developerMetrics as any)?.transparencyAudit?.deepAuditedRepos ?? 0}
                      </span>
                    </div>
                    <div className="p-2.5 rounded-xl bg-emerald-500/10 border border-emerald-500/20 flex justify-between items-center">
                      <span className="text-[#1E3A2F] font-medium">Verified (RQS ≥ 50)</span>
                      <span className="font-mono font-bold text-[#1E3A2F]">
                        {(analysis.developerMetrics as any)?.transparencyAudit?.verifiedRepos ?? 0}
                      </span>
                    </div>
                    <div className="p-2.5 rounded-xl bg-[#F0F4F2] border border-[#E5E7EB] flex justify-between items-center">
                      <span className="text-[#1E3A2F] font-medium">Substantial (RQS ≥ 65)</span>
                      <span className="font-mono font-bold text-[#1E3A2F]">
                        {(analysis.developerMetrics as any)?.transparencyAudit?.substantialRepos ?? 0}
                      </span>
                    </div>
                    <div className="p-2.5 rounded-xl bg-amber-500/10 border border-amber-500/20 flex justify-between items-center">
                      <span className="text-[#9E7600] font-medium">Strong (RQS ≥ 75)</span>
                      <span className="font-mono font-bold text-[#9E7600]">
                        {(analysis.developerMetrics as any)?.transparencyAudit?.strongRepos ?? 0}
                      </span>
                    </div>
                    <div className="p-2.5 rounded-xl bg-rose-500/10 border border-rose-500/20 flex justify-between items-center">
                      <span className="text-rose-700 font-medium">Evidence Excluded</span>
                      <span className="font-mono font-bold text-rose-700">
                        {(analysis.developerMetrics as any)?.transparencyAudit?.evidenceExcludedRepos ?? 0}
                      </span>
                    </div>
                    <div className="p-2.5 rounded-xl bg-gray-500/10 border border-gray-500/20 flex justify-between items-center col-span-2">
                      <span className="text-[#52525B] font-medium">Not Deep Audited (Outside Budget)</span>
                      <span className="font-mono font-bold text-[#52525B]">
                        {(analysis.developerMetrics as any)?.transparencyAudit?.notDeepAuditedRepos ?? 0}
                      </span>
                    </div>
                  </div>

                  <div className="p-3 rounded-2xl bg-[#FAFAFA] border border-[#E5E7EB] text-[11px] text-[#52525B] leading-relaxed flex items-start gap-2">
                    <AlertCircle size={14} className="mt-0.5 shrink-0 text-[#52525B]" />
                    <span><strong>Audit Policy:</strong> {(analysis.developerMetrics as any)?.transparencyAudit?.disclaimer || "Assessment is based on publicly accessible GitHub evidence. Repositories outside deep audit budget are marked 'Not Deep Audited' rather than excluded."}</span>
                  </div>
                </div>
              </div>

              {/* Bottom Row: 10 Animated Skill Progress Bars with Confidence Labels */}
              <div className="pt-6 border-t border-[#E5E7EB] space-y-4">
                <div className="flex items-center justify-between">
                  <div className="flex items-center gap-2 text-xs font-bold uppercase tracking-wider text-[#1E3A2F]">
                    <TrendingUp size={14} className="text-[#B8890D]" />
                    <span>Evidence-Based Skill Matrix (10 Core Competencies)</span>
                  </div>
                  <span className="text-[10px] text-[#52525B] font-semibold">Strictly Verified from Code & Dependencies</span>
                </div>

                <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-5 gap-4 text-xs">
                  {[
                    { label: "Frontend", key: "frontend", color: "from-[#1E3A2F] to-[#1E3A2F]" },
                    { label: "Backend", key: "backend", color: "from-blue-500 to-cyan-500" },
                    { label: "Database", key: "database", color: "from-emerald-500 to-teal-500" },
                    { label: "AI / ML", key: "aiMl", color: "from-[#1E3A2F] to-[#1E3A2F]" },
                    { label: "DevOps", key: "devOps", color: "from-amber-500 to-orange-500" },
                    { label: "Cloud", key: "cloud", color: "from-cyan-500 to-blue-500" },
                    { label: "Problem Solving", key: "problemSolving", color: "from-[#1E3A2F] to-[#1E3A2F]" },
                    { label: "Documentation", key: "documentation", color: "from-emerald-400 to-cyan-400" },
                    { label: "UI / UX", key: "uiUx", color: "from-[#1E3A2F] to-[#1E3A2F]" },
                    { label: "Testing", key: "testing", color: "from-[#1E3A2F] to-[#1E3A2F]" },
                  ].map((item) => {
                    const confObj = (analysis.developerMetrics as any)?.skillsConfidence?.[item.key] || {
                      score: (analysis.developerMetrics?.skillsBreakdown as any)?.[item.key] || 0,
                      confidence: "INSUFFICIENT EVIDENCE",
                      reason: "No code implementation detected.",
                    };
                    const isInsufficient = confObj.confidence === "INSUFFICIENT EVIDENCE";

                    return (
                      <div key={item.label} className="p-3 rounded-2xl bg-[#FFFFFF] border border-[#E5E7EB] space-y-2 flex flex-col justify-between">
                        <div className="space-y-1">
                          <div className="flex justify-between items-center text-[11px] font-semibold">
                            <span className="text-[#52525B] font-bold">{item.label}</span>
                            <span className="text-[#111827] font-mono">{isInsufficient ? "N/A" : `${confObj.score}%`}</span>
                          </div>

                          <span
                            className={`text-[8.5px] font-black uppercase px-2 py-0.5 rounded-full inline-block ${
                              confObj.confidence === "HIGH CONFIDENCE"
                                ? "bg-emerald-500/20 text-[#1E3A2F] border border-emerald-500/30"
                                : confObj.confidence === "MEDIUM CONFIDENCE"
                                ? "bg-[#F0F4F2] text-[#1E3A2F] border border-[#E5E7EB]"
                                : confObj.confidence === "LOW CONFIDENCE"
                                ? "bg-amber-500/20 text-[#9E7600] border border-amber-500/30"
                                : "bg-gray-500/20 text-[#52525B] border border-gray-500/30"
                            }`}
                          >
                            {confObj.confidence}
                          </span>
                        </div>

                        <div className="w-full h-1.5 rounded-full bg-[#F0F4F2] overflow-hidden">
                          <div
                            className={`h-full rounded-full bg-gradient-to-r ${item.color} transition-all duration-1000 ease-out`}
                            style={{ width: `${isInsufficient ? 0 : confObj.score}%` }}
                          />
                        </div>

                        <p className="text-[9.5px] text-[#52525B] line-clamp-2 leading-tight font-medium pt-0.5">
                          {confObj.reason}
                        </p>
                      </div>
                    );
                  })}
                </div>
              </div>
            </section>

            {/* ── DEVELOPER ACHIEVEMENT BADGES SECTION ── */}
            <section className="space-y-5">
              {/* Progress Header & Progress Bar */}
              <div className="p-6 rounded-3xl bg-[#FFFFFF] border border-[#E5E7EB] space-y-4">
                <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 border-b border-[#E5E7EB] pb-4">
                  <div>
                    <div className="flex items-center gap-2 text-[#9E7600] font-bold text-sm uppercase tracking-wider">
                      <Award size={20} className="text-[#CA9A04]" />
                      <span>DEVELOPER ACHIEVEMENT BADGES</span>
                    </div>
                    <p className="text-xs text-[#52525B] mt-0.5">Evidence-backed developer progression & milestone achievements</p>
                  </div>

                  <div className="flex items-center gap-3 shrink-0">
                    <span className="text-xs font-mono font-bold text-[#1E3A2F] bg-emerald-500/20 px-3.5 py-1.5 rounded-xl border border-emerald-500/30 shadow-sm">
                      {(analysis.developerMetrics?.badges || []).filter(b => b.unlocked).length} / {(analysis.developerMetrics?.badges || []).length || 10} UNLOCKED
                    </span>
                  </div>
                </div>

                {/* Progress Bar */}
                <div className="space-y-2">
                  <div className="flex justify-between items-center text-xs font-semibold">
                    <span className="text-[#1E3A2F]">
                      Next Achievement Goal:{" "}
                      <strong className="text-[#1E3A2F]">
                        {(analysis.developerMetrics?.badges || []).find(b => !b.unlocked)?.name || "Master Engineer"}
                      </strong>
                    </span>
                    <span className="text-[#52525B] font-mono">
                      {Math.round(
                        (((analysis.developerMetrics?.badges || []).filter(b => b.unlocked).length || 0) /
                          ((analysis.developerMetrics?.badges || []).length || 10)) *
                          100
                      )}
                      % Completed
                    </span>
                  </div>
                  <div className="w-full h-3 rounded-full bg-[#F0F4F2] overflow-hidden p-0.5 border border-[#E5E7EB]">
                    <div
                      className="h-full rounded-full bg-[#1E3A2F] transition-all duration-1000 ease-out shadow-sm"
                      style={{
                        width: `${Math.max(
                          10,
                          (((analysis.developerMetrics?.badges || []).filter(b => b.unlocked).length || 0) /
                            ((analysis.developerMetrics?.badges || []).length || 10)) *
                            100
                        )}%`,
                      }}
                    />
                  </div>
                </div>
              </div>

              {/* 10 Badges Responsive Grid (Desktop: 5 per row x 2 rows, Mobile/Tablet: 2-3 cols) */}
              <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-5 gap-4">
                {(analysis.developerMetrics?.badges || []).map((badge) => (
                  <div
                    key={badge.id}
                    onClick={() => setSelectedBadge(badge)}
                    className={`p-4 rounded-3xl border transition-all duration-300 flex flex-col items-center text-center space-y-2.5 relative overflow-hidden cursor-pointer ${
                      badge.unlocked
                        ? "bg-[#FAFAFA] border-[#1E3A2F] hover:scale-[1.03] shadow-sm"
                        : "bg-white/[0.015] border-[#E5E7EB] opacity-55 hover:opacity-85 hover:border-white/20"
                    }`}
                    style={badge.unlocked ? { boxShadow: `0 0 25px ${badge.glowColor}` } : {}}
                  >
                    {/* Badge Icon */}
                    <div
                      className={`w-12 h-12 rounded-2xl flex items-center justify-center transition-transform duration-300 ${
                        badge.unlocked ? "animate-bounce-subtle bg-[#F0F4F2]" : "grayscale opacity-60 bg-[#FAFAFA]"
                      }`}
                    >
                      <Emoji3D value={badge.icon} size={26} />
                    </div>

                    {/* Title & Short Description */}
                    <div className="space-y-1">
                      <h5 className={`font-extrabold text-xs ${badge.unlocked ? "text-[#111827]" : "text-[#52525B]"}`}>
                        {badge.name}
                      </h5>
                      <p className="text-[10px] text-[#52525B] leading-tight line-clamp-2">{badge.description}</p>
                    </div>

                    {/* Unlocked / Locked Pill */}
                    <span
                      className={`text-[9px] font-extrabold uppercase px-2.5 py-0.5 rounded-full mt-auto tracking-wider ${
                        badge.unlocked
                          ? "bg-emerald-500/20 text-[#1E3A2F] border border-[#1E3A2F] shadow-sm"
                          : "bg-gray-500/20 text-[#52525B] border border-gray-500/30"
                      }`}
                    >
                      {badge.unlocked ? "UNLOCKED" : "LOCKED"}
                    </span>
                  </div>
                ))}
              </div>

              {/* Badge Details Modal Dialog */}
              {selectedBadge && (
                <div
                  className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/80 backdrop-blur-md animate-fade-in"
                  onClick={() => setSelectedBadge(null)}
                >
                  <div
                    className="p-6 md:p-8 rounded-3xl bg-[#FFFFFF] border border-[#E5E7EB] max-w-lg w-full space-y-5 relative shadow-sm"
                    onClick={(e) => e.stopPropagation()}
                  >
                    <button
                      onClick={() => setSelectedBadge(null)}
                      className="absolute top-4 right-4 text-[#52525B] hover:text-[#B8890D] p-2 text-lg font-bold"
                    >
                      ✕
                    </button>

                    <div className="flex items-center gap-4">
                      <div className="w-16 h-16 rounded-2xl bg-[#F0F4F2] flex items-center justify-center border border-[#E5E7EB] shrink-0">
                        <Emoji3D value={selectedBadge.icon} size={34} />
                      </div>
                      <div>
                        <div className="flex items-center gap-2">
                          <h4 className="text-lg font-black text-[#111827]">{selectedBadge.name}</h4>
                          <span
                            className={`text-[10px] font-extrabold uppercase px-2.5 py-0.5 rounded-full inline-flex items-center gap-1 ${
                              selectedBadge.unlocked
                                ? "bg-emerald-500/20 text-[#1E3A2F] border border-[#1E3A2F]"
                                : "bg-gray-500/20 text-[#52525B] border border-gray-500/30"
                            }`}
                          >
                            {selectedBadge.unlocked ? "✓ UNLOCKED" : <><Lock size={12} /> LOCKED</>}
                          </span>
                        </div>
                        <p className="text-xs text-[#52525B] mt-1">{selectedBadge.description}</p>
                      </div>
                    </div>

                    {/* Explanation */}
                    <div className="p-4 rounded-2xl bg-[#FAFAFA] border border-[#E5E7EB] space-y-2 text-xs">
                      <span className="text-[10px] font-bold uppercase tracking-wider text-[#1E3A2F] block">
                        {selectedBadge.unlocked ? "Unlocked Reason" : "Lock Reason & Guidance"}
                      </span>
                      <p className="text-[#111827] leading-relaxed font-medium">{selectedBadge.unlockReason}</p>
                      {selectedBadge.suggestion && (
                        <p className="text-[#1E3A2F] pt-1 text-[11px] leading-normal font-semibold">
                          <strong>How to access:</strong> {selectedBadge.suggestion}
                        </p>
                      )}
                    </div>

                    {/* Evidence or Requirements Checklist */}
                    <div className="space-y-2 text-xs">
                      <span className="text-[10px] font-bold uppercase tracking-wider text-[#52525B] block">
                        {selectedBadge.unlocked ? "Evidence Detected in Repositories" : "Requirements Checklist"}
                      </span>
                      <div className="space-y-1.5 max-h-36 overflow-y-auto pr-1">
                        {selectedBadge.unlocked
                          ? (selectedBadge.evidenceList || []).map((ev: string, idx: number) => (
                              <div key={idx} className="p-2 rounded-xl bg-emerald-500/10 border border-emerald-500/20 text-[#1E3A2F] text-[11px]">
                                {ev}
                              </div>
                            ))
                          : (selectedBadge.requirementsChecklist || []).map((req: any, idx: number) => (
                              <div key={idx} className="flex items-center justify-between p-2 rounded-xl bg-[#FAFAFA] border border-[#E5E7EB] text-[11px]">
                                <span className={req.satisfied ? "text-[#1E3A2F]" : "text-[#52525B]"}>{req.text}</span>
                                <span className={req.satisfied ? "text-emerald-700 font-bold" : "text-[#CA9A04] font-bold"}>
                                  {req.satisfied ? "✓ Satisfied" : "✗ Missing"}
                                </span>
                              </div>
                            ))}
                      </div>
                    </div>

                    <button
                      onClick={() => setSelectedBadge(null)}
                      className="w-full py-2.5 rounded-xl bg-[#1E3A2F] hover:bg-[#142921] font-bold text-xs text-white transition-colors"
                    >
                      Close Window
                    </button>
                  </div>
                </div>
              )}
            </section>

            {/* ── AI DEVELOPER PERSONALITY SECTION ── */}
            <section
              className="p-6 md:p-8 rounded-[2.5rem] relative overflow-hidden space-y-6"
              
            >
              <div className="flex flex-col md:flex-row items-start md:items-center justify-between gap-4 pb-4 border-b border-[#E5E7EB]">
                <div className="space-y-1">
                  <div className="flex items-center gap-2 text-xs font-extrabold uppercase tracking-widest text-[#1E3A2F]">
                    <span>Developer Profile & Career Archetype</span>
                  </div>
                  <h3 className="text-xl md:text-2xl font-black text-[#111827]">
                    {analysis.developerPersonality?.archetype || "Full Stack Engineer & Builder"}
                  </h3>
                </div>

                <div className="flex items-center gap-2 shrink-0">
                  <span className="px-3.5 py-1.5 rounded-full text-xs font-bold bg-[#F0F4F2] text-[#1E3A2F] border border-[#E5E7EB] inline-flex items-center gap-1.5">
                    <Briefcase size={14} />
                    <span>{analysis.developerPersonality?.bestCareerPath || "Full Stack Product Engineer"}</span>
                  </span>
                </div>
              </div>

              {/* 4 Readiness Scores Progress Bars */}
              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4 text-xs">
                {/* Startup Readiness */}
                <div className="p-4 rounded-2xl bg-[#FFFFFF] border border-[#E5E7EB] space-y-2">
                  <div className="flex justify-between items-center font-bold">
                    <span className="text-[#52525B]">Startup Readiness</span>
                    <span className="text-[#1E3A2F] font-mono">{analysis.developerPersonality?.readinessScores?.startupReadiness || 85}%</span>
                  </div>
                  <div className="w-full h-2 rounded-full bg-[#F0F4F2] overflow-hidden">
                    <div
                      className="h-full rounded-full bg-[#1E3A2F] transition-all duration-1000"
                      style={{ width: `${analysis.developerPersonality?.readinessScores?.startupReadiness || 85}%` }}
                    />
                  </div>
                </div>

                {/* Enterprise Readiness */}
                <div className="p-4 rounded-2xl bg-[#FFFFFF] border border-[#E5E7EB] space-y-2">
                  <div className="flex justify-between items-center font-bold">
                    <span className="text-[#52525B]">Enterprise Readiness</span>
                    <span className="text-[#1E3A2F] font-mono">{analysis.developerPersonality?.readinessScores?.enterpriseReadiness || 75}%</span>
                  </div>
                  <div className="w-full h-2 rounded-full bg-[#F0F4F2] overflow-hidden">
                    <div
                      className="h-full rounded-full bg-gradient-to-r from-blue-500 to-cyan-400 transition-all duration-1000"
                      style={{ width: `${analysis.developerPersonality?.readinessScores?.enterpriseReadiness || 75}%` }}
                    />
                  </div>
                </div>

                {/* Freelancer Potential */}
                <div className="p-4 rounded-2xl bg-[#FFFFFF] border border-[#E5E7EB] space-y-2">
                  <div className="flex justify-between items-center font-bold">
                    <span className="text-[#52525B]">Freelancer Potential</span>
                    <span className="text-[#1E3A2F] font-mono">{analysis.developerPersonality?.readinessScores?.freelancerPotential || 80}%</span>
                  </div>
                  <div className="w-full h-2 rounded-full bg-[#F0F4F2] overflow-hidden">
                    <div
                      className="h-full rounded-full bg-gradient-to-r from-emerald-500 to-teal-400 transition-all duration-1000"
                      style={{ width: `${analysis.developerPersonality?.readinessScores?.freelancerPotential || 80}%` }}
                    />
                  </div>
                </div>

                {/* Leadership Potential */}
                <div className="p-4 rounded-2xl bg-[#FFFFFF] border border-[#E5E7EB] space-y-2">
                  <div className="flex justify-between items-center font-bold">
                    <span className="text-[#52525B]">Leadership Potential</span>
                    <span className="text-[#9E7600] font-mono">{analysis.developerPersonality?.readinessScores?.leadershipPotential || 70}%</span>
                  </div>
                  <div className="w-full h-2 rounded-full bg-[#F0F4F2] overflow-hidden">
                    <div
                      className="h-full rounded-full bg-gradient-to-r from-amber-500 to-orange-400 transition-all duration-1000"
                      style={{ width: `${analysis.developerPersonality?.readinessScores?.leadershipPotential || 70}%` }}
                    />
                  </div>
                </div>
              </div>

              {/* Developer Style Traits */}
              <div className="pt-2 space-y-2 text-xs">
                <span className="text-[10px] font-bold text-[#52525B] uppercase tracking-wider block">Observed Developer Style & Coding Habits</span>
                <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                  {(analysis.developerPersonality?.developerStyleTraits || []).map((trait: string, idx: number) => (
                    <div key={idx} className="p-3.5 rounded-2xl bg-[#FAFAFA] border border-[#E5E7EB] flex items-start gap-2.5 text-[#111827] leading-relaxed font-medium">
                      <CheckCircle2 size={14} className="text-[#1E3A2F] shrink-0 mt-0.5" />
                      <span>{trait}</span>
                    </div>
                  ))}
                </div>
              </div>
            </section>

            {/* ── DEVELOPER JOURNEY & PROJECT GROWTH SECTION ── */}
            <section className="grid grid-cols-1 lg:grid-cols-3 gap-6">
              {/* Left 2 Cols: Interactive Timeline */}
              <div className="lg:col-span-2 p-6 md:p-8 rounded-[2.5rem] bg-[#FFFFFF] border border-[#E5E7EB] space-y-6">
                <div className="flex items-center justify-between">
                  <div className="flex items-center gap-2 text-[#1E3A2F] font-bold text-sm uppercase tracking-wider">
                    <TrendingUp size={18} className="text-[#1E3A2F]" />
                    <span>Developer Journey & Career Milestones</span>
                  </div>
                  <span className="text-xs text-[#52525B] font-semibold">GitHub History</span>
                </div>

                <div className="relative pl-6 space-y-6 before:absolute before:left-3 before:top-3 before:bottom-3 before:w-0.5 before:bg-gradient-to-b before:from-[#1E3A2F] before:via-[#D4AF37] before:to-cyan-400">
                  {(analysis.developerJourney?.timeline || []).map((m: any, idx: number) => (
                    <div key={idx} className="relative group flex items-start gap-4">
                      {/* Node Bullet */}
                      <div className="absolute -left-6 top-1 w-6 h-6 rounded-full bg-[#FFFFFF] border-2 border-purple-400 flex items-center justify-center shadow-sm group-hover:scale-110 transition-transform">
                        <Emoji3D value={m.icon} size={13} />
                      </div>

                      <div className="p-4 rounded-2xl bg-[#FAFAFA] border border-[#E5E7EB] group-hover:border-[#E5E7EB] group-hover:bg-white/[0.07] transition-all flex-1 space-y-1">
                        <div className="flex items-center justify-between gap-2">
                          <h5 className="font-extrabold text-sm text-[#111827] group-hover:text-[#1E3A2F] transition-colors">
                            {m.title}
                          </h5>
                          {m.badgeText && (
                            <span className="px-2.5 py-0.5 rounded-full text-[10px] font-bold bg-[#F0F4F2] text-[#1E3A2F] border border-[#E5E7EB]">
                              {m.badgeText}
                            </span>
                          )}
                        </div>
                        <p className="text-xs text-[#52525B] font-light">{m.subtitle}</p>
                        <span className="text-[10px] text-[#52525B] font-mono block pt-1">{m.date}</span>
                      </div>
                    </div>
                  ))}
                </div>
              </div>

              {/* Right 1 Col: Project Growth Metrics */}
              <div className="p-6 md:p-8 rounded-[2.5rem] bg-[#FFFFFF] border border-[#E5E7EB] space-y-5 flex flex-col justify-between">
                <div className="space-y-4">
                  <div className="flex items-center gap-2 text-[#1E3A2F] font-bold text-sm uppercase tracking-wider">
                    <Activity size={18} className="text-[#1E3A2F]" />
                    <span>Project Growth Metrics</span>
                  </div>

                  <div className="space-y-3 text-xs">
                    <div className="p-3.5 rounded-2xl bg-[#FAFAFA] border border-[#E5E7EB] space-y-1">
                      <span className="text-[#52525B] font-medium block">Activity Trend</span>
                      <span className="font-bold text-sm text-emerald-700">
                        <TextWith3DIcons text={analysis.developerJourney?.growth?.activityTrend || "Consistent Project Growth"} iconSize={15} />
                      </span>
                    </div>

                    <div className="p-3.5 rounded-2xl bg-[#FAFAFA] border border-[#E5E7EB] space-y-1">
                      <span className="text-[#52525B] font-medium block">Most Productive Month</span>
                      <span className="font-bold text-sm text-[#1E3A2F]">
                        {analysis.developerJourney?.growth?.mostProductiveMonth || "Recent Months"}
                      </span>
                    </div>

                    {analysis.developerJourney?.growth?.latestProject && (
                      <div className="p-3.5 rounded-2xl bg-[#FAFAFA] border border-[#E5E7EB] space-y-1">
                        <span className="text-[#52525B] font-medium block">Latest Project</span>
                        <a
                          href={analysis.developerJourney.growth.latestProject.url}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="font-bold text-sm text-[#1E3A2F] hover:underline flex items-center justify-between"
                        >
                          <span className="truncate">{analysis.developerJourney.growth.latestProject.name}</span>
                          <ExternalLink size={12} className="shrink-0" />
                        </a>
                      </div>
                    )}

                    {analysis.developerJourney?.growth?.mostSuccessfulProject && (
                      <div className="p-3.5 rounded-2xl bg-[#FAFAFA] border border-[#E5E7EB] space-y-1">
                        <span className="text-[#52525B] font-medium block">Most Successful Project</span>
                        <a
                          href={analysis.developerJourney.growth.mostSuccessfulProject.url}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="font-bold text-sm text-[#9E7600] hover:underline flex items-center justify-between"
                        >
                          <span className="truncate">{analysis.developerJourney.growth.mostSuccessfulProject.name}</span>
                          <span className="flex items-center gap-0.5 text-xs text-[#CA9A04] font-bold shrink-0">
                            ★ {analysis.developerJourney.growth.mostSuccessfulProject.stars}
                          </span>
                        </a>
                      </div>
                    )}
                  </div>
                </div>

                <div className="p-4 rounded-2xl bg-[#F0F4F2] border border-[#E5E7EB] text-center space-y-1">
                  <span className="text-xs font-bold text-[#111827] block">Career Journey Progress</span>
                  <span className="text-[10px] text-[#52525B] block">
                    {analysis.publicReposCount} Published Repositories • {analysis.detectedSkills.length} Verified Tech Stacks
                  </span>
                </div>
              </div>
            </section>

            {/* ── HOW RECRUITERS SEE YOU SECTION ── */}
            <section
              className="p-6 md:p-8 rounded-[2.5rem] relative overflow-hidden space-y-6"
              style={{}}
            >
              <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4 pb-4 border-b border-[#E5E7EB]">
                <div className="space-y-1">
                  <div className="flex items-center gap-2 text-xs font-extrabold uppercase tracking-widest text-[#1E3A2F]">
                    <UserCheck size={16} />
                    <span>Recruiter Perspective & Profile Assessment</span>
                  </div>
                  <h3 className="text-xl md:text-2xl font-black text-[#111827]">
                    How Tech Recruiters & Engineering Managers See You
                  </h3>
                </div>

                <span className="px-3.5 py-1.5 rounded-full text-xs font-black bg-emerald-500/20 text-[#1E3A2F] border border-emerald-500/30 shrink-0">
                  {analysis.recruiterPerspective?.readinessStatus || "READY: Ready for Frontend & Full-Stack Internships"}
                </span>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                {/* Strengths Seen by Recruiters */}
                <div className="p-5 rounded-3xl bg-emerald-500/[0.04] border border-emerald-500/20 space-y-3">
                  <div className="flex items-center gap-2 text-xs font-bold uppercase tracking-wider text-emerald-700">
                    <CheckCircle2 size={16} />
                    <span>Profile Strengths</span>
                  </div>
                  <ul className="space-y-2 text-xs text-[#111827]">
                    {(analysis.recruiterPerspective?.recruiterStrengths || []).map((s: string, idx: number) => (
                      <li key={idx} className="flex items-start gap-2">
                        <span className="text-emerald-700 font-bold">•</span>
                        <span>{s}</span>
                      </li>
                    ))}
                  </ul>
                </div>

                {/* Areas to Improve */}
                <div className="p-5 rounded-3xl bg-amber-500/[0.04] border border-amber-500/20 space-y-3">
                  <div className="flex items-center gap-2 text-xs font-bold uppercase tracking-wider text-[#CA9A04]">
                    <AlertCircle size={16} />
                    <span>Areas to Strengthen</span>
                  </div>
                  <ul className="space-y-2 text-xs text-[#111827]">
                    {(analysis.recruiterPerspective?.areasToImprove || []).map((imp: string, idx: number) => (
                      <li key={idx} className="flex items-start gap-2">
                        <span className="text-[#CA9A04] font-bold">•</span>
                        <span>{imp}</span>
                      </li>
                    ))}
                  </ul>
                </div>
              </div>

              {/* Overall Impression Quote Card */}
              <div className="p-5 md:p-6 rounded-3xl bg-[#FFFFFF] border border-[#E5E7EB] space-y-2 relative overflow-hidden">
                <div className="flex items-center gap-2 text-xs font-bold text-[#1E3A2F] uppercase tracking-wider">
                  <span>Overall Recruiter Impression</span>
                </div>
                <blockquote className="text-sm text-[#111827] font-medium italic leading-relaxed pt-1">
                  "{analysis.recruiterPerspective?.overallImpression || "Looks internship-ready with strong frontend skills. Building one production-grade backend project and improving documentation would significantly strengthen this profile."}"
                </blockquote>
              </div>
            </section>

            {/* SECTION 2: Technology Intelligence & Language Distribution */}
            <section className="grid grid-cols-1 lg:grid-cols-2 gap-6">
              {/* Detected Skills */}
              <div className="p-6 md:p-8 rounded-[2.5rem] bg-[#FFFFFF] border border-[#E5E7EB] space-y-4">
                <div className="flex items-center gap-2 text-[#1E3A2F] font-bold text-sm uppercase tracking-wider">
                  <Code2 size={16} className="text-[#1E3A2F]" />
                  <span>Technology Intelligence (Detected Skills)</span>
                </div>
                <div className="flex flex-wrap gap-2 pt-2">
                  {analysis.detectedSkills.map((skill) => (
                    <span
                      key={skill}
                      className="px-3.5 py-1.5 rounded-2xl text-xs font-bold bg-[#F0F4F2] border border-[#E5E7EB] text-[#1E3A2F] shadow-sm"
                    >
                      {skill}
                    </span>
                  ))}
                </div>
              </div>

              {/* Technology Distribution */}
              <div className="p-6 md:p-8 rounded-[2.5rem] bg-[#FFFFFF] border border-[#E5E7EB] space-y-4">
                <div className="flex items-center gap-2 text-[#1E3A2F] font-bold text-sm uppercase tracking-wider">
                  <span>Most Used Languages & Distribution</span>
                </div>
                <div className="space-y-3 pt-2">
                  {analysis.mostUsedLanguages.map((item) => (
                    <div key={item.language} className="space-y-1.5">
                      <div className="flex justify-between text-xs font-semibold">
                        <span className="text-[#111827]">{item.language}</span>
                        <span className="text-[#1E3A2F] font-mono">{item.percentage}%</span>
                      </div>
                      <div className="w-full h-2 rounded-full bg-[#F0F4F2] overflow-hidden">
                        <div
                          className="h-full rounded-full bg-[#1E3A2F]"
                          style={{ width: `${item.percentage}%` }}
                        />
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            </section>

            {/* SECTION 3: Top Projects */}
            {analysis.bestProjects.length > 0 && (
              <section className="space-y-5">
                <div className="flex items-center gap-2 text-[#9E7600] font-bold text-sm uppercase tracking-wider">
                  <Star size={16} className="text-[#CA9A04]" />
                  <span>Top 3 Repositories & Best Projects</span>
                </div>

                <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
                  {analysis.bestProjects.map((repo) => (
                    <a
                      key={repo.name}
                      href={repo.url}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="group p-6 rounded-[2rem] bg-[#FFFFFF] border border-[#E5E7EB] hover:border-[#1E3A2F] hover:bg-[#FFFFFF] transition-all flex flex-col justify-between gap-4"
                    >
                      <div className="space-y-2">
                        <div className="flex items-center justify-between gap-2">
                          <h4 className="font-bold text-base text-[#111827] group-hover:text-[#1E3A2F] transition-colors truncate">
                            {repo.name}
                          </h4>
                          <ExternalLink size={14} className="text-[#52525B] group-hover:text-[#B8890D] shrink-0" />
                        </div>
                        <p className="text-xs text-[#52525B] line-clamp-3 leading-relaxed font-light">
                          {repo.description || "No description provided."}
                        </p>
                      </div>

                      <div className="flex items-center justify-between text-xs text-[#52525B] pt-3 border-t border-[#E5E7EB] font-medium">
                        {repo.language && <span className="font-bold text-[#1E3A2F]">{repo.language}</span>}
                        <div className="flex items-center gap-3">
                          <span className="flex items-center gap-1 text-[#CA9A04] font-bold">
                            <Star size={12} fill="#fbbf24" />
                            {repo.stars}
                          </span>
                          <span>{repo.updatedAt}</span>
                        </div>
                      </div>
                    </a>
                  ))}
                </div>
              </section>
            )}

            {/* SECTION 4 & 5: GitHub Health & Developer Activity */}
            <section className="grid grid-cols-1 lg:grid-cols-2 gap-6">
              {/* GitHub Health */}
              <div className="p-6 md:p-8 rounded-[2.5rem] bg-[#FFFFFF] border border-[#E5E7EB] space-y-5">
                <div className="flex items-center justify-between">
                  <div className="flex items-center gap-2 text-emerald-700 font-bold text-sm uppercase tracking-wider">
                    <ShieldCheck size={18} />
                    <span>GitHub Health Report</span>
                  </div>
                  <span className="px-3 py-1 rounded-full text-xs font-black bg-emerald-500/20 text-[#1E3A2F] border border-emerald-500/30">
                    {analysis.healthReport.score} / 100
                  </span>
                </div>

                <div className="space-y-3 text-xs">
                  {analysis.healthReport.strengths.map((s: string, idx: number) => (
                    <div key={idx} className="flex items-start gap-2.5 text-[#1E3A2F] font-medium">
                      <CheckCircle2 size={15} className="text-emerald-700 shrink-0 mt-0.5" />
                      <span>{s}</span>
                    </div>
                  ))}
                  {analysis.healthReport.improvements.map((imp: string, idx: number) => (
                    <div key={idx} className="flex items-start gap-2.5 text-[#9E7600] font-medium">
                      <TrendingUp size={15} className="text-[#CA9A04] shrink-0 mt-0.5" />
                      <span>{imp}</span>
                    </div>
                  ))}
                </div>
              </div>

              {/* Developer Activity Insights */}
              <div className="p-6 md:p-8 rounded-[2.5rem] bg-[#FFFFFF] border border-[#E5E7EB] space-y-5">
                <div className="flex items-center gap-2 text-[#1E3A2F] font-bold text-sm uppercase tracking-wider">
                  <Activity size={18} />
                  <span>Developer Activity Insights</span>
                </div>

                <div className="grid grid-cols-2 gap-3 text-xs">
                  <div className="p-3.5 rounded-2xl bg-[#FAFAFA] border border-[#E5E7EB] space-y-1">
                    <span className="text-[#52525B] font-medium block">Public Repos</span>
                    <span className="font-bold text-base text-[#111827]">{analysis.publicReposCount}</span>
                  </div>

                  <div className="p-3.5 rounded-2xl bg-[#FAFAFA] border border-[#E5E7EB] space-y-1">
                    <span className="text-[#52525B] font-medium block">Most Active Tech</span>
                    <span className="font-bold text-base text-[#1E3A2F]">{analysis.activityInsights.mostActiveLanguage || "N/A"}</span>
                  </div>
                </div>

                <div className="p-4 rounded-2xl bg-[#F0F4F2] border border-[#E5E7EB] text-xs text-[#1E3A2F] space-y-1">
                  <span className="font-bold uppercase text-[10px] text-[#1E3A2F] tracking-wider block">Activity Status</span>
                  <p>{analysis.activityInsights.recentActivityStatus}</p>
                </div>
              </div>
            </section>

            {/* SECTION 6 & 7: Portfolio Readiness & Learning Roadmap */}
            <section className="grid grid-cols-1 lg:grid-cols-2 gap-6">
              {/* Learning Roadmap */}
              <div className="p-6 md:p-8 rounded-[2.5rem] bg-[#FFFFFF] border border-[#E5E7EB] space-y-5">
                <div className="flex items-center gap-2 text-[#1E3A2F] font-bold text-sm uppercase tracking-wider">
                  <Compass size={18} />
                  <span>Personalized Learning Roadmap</span>
                </div>

                <div className="flex flex-wrap items-center gap-2 text-xs font-bold text-[#111827]">
                  {analysis.detectedSkills.slice(0, 3).map((sk, idx) => (
                    <React.Fragment key={sk}>
                      <span className="px-3 py-1.5 rounded-xl bg-[#F0F4F2] border border-[#E5E7EB] text-[#1E3A2F]">{sk}</span>
                      <ArrowRight size={12} className="text-[#1E3A2F]" />
                    </React.Fragment>
                  ))}
                  <span className="px-3 py-1.5 rounded-xl bg-cyan-500/20 border border-cyan-500/30 text-[#1E3A2F]">REST APIs & Backend</span>
                  <ArrowRight size={12} className="text-[#1E3A2F]" />
                  <span className="px-3 py-1.5 rounded-xl bg-emerald-500/20 border border-emerald-500/30 text-[#1E3A2F]">Docker & Deployment</span>
                </div>
              </div>

              {/* Portfolio Readiness */}
              <div className="p-6 md:p-8 rounded-[2.5rem] bg-[#FFFFFF] border border-[#E5E7EB] space-y-5">
                <div className="flex items-center justify-between">
                  <div className="flex items-center gap-2 text-[#1E3A2F] font-bold text-sm uppercase tracking-wider">
                    <Boxes size={18} />
                    <span>Portfolio Readiness Score</span>
                  </div>
                  <span className="px-3 py-1 rounded-full text-xs font-black bg-cyan-500/20 text-[#1E3A2F] border border-cyan-500/30">
                    {Math.min(95, analysis.healthReport.score + 5)}% Ready
                  </span>
                </div>

                <div className="space-y-2 text-xs text-[#52525B]">
                  <div className="flex items-center gap-2">
                    <CheckCircle2 size={14} className="text-emerald-700" />
                    <span>Public repositories published and accessible</span>
                  </div>
                  <div className="flex items-center gap-2">
                    <CheckCircle2 size={14} className="text-emerald-700" />
                    <span>Multiple technology stacks detected</span>
                  </div>
                </div>
              </div>
            </section>

            {/* SECTION 8 & 9: Best Developer Insights & AI Recommendations */}
            <section className="p-6 md:p-8 rounded-[2.5rem] bg-[#F0F4F2] border border-[#E5E7EB] space-y-5">
              <div className="flex items-center gap-2 text-[#9E7600] font-bold text-sm uppercase tracking-wider">
                <span>Developer Insights & Growth Recommendations</span>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
                {analysis.aiRecommendations.map((rec, idx) => (
                  <div key={idx} className="p-4 rounded-2xl bg-[#FAFAFA] border border-[#E5E7EB] space-y-2">
                    <span className="text-[10px] font-bold text-[#1E3A2F] uppercase tracking-wider block">Recommendation #{idx + 1}</span>
                    <p className="text-xs text-[#111827] leading-relaxed">{rec}</p>
                  </div>
                ))}
              </div>
            </section>

            {/* SECTION 10: Future Ready Integrations Banner */}
            <section className="p-6 rounded-[2rem] bg-white/[0.015] border border-[#E5E7EB] text-center space-y-3">
              <span className="text-[10px] font-bold uppercase tracking-widest text-[#52525B]">Reserved Integrations Coming Soon</span>
              <div className="flex flex-wrap justify-center gap-3 text-xs font-semibold text-[#52525B]">
                <span className="px-3 py-1 rounded-full bg-[#FAFAFA] border border-[#E5E7EB]">LeetCode Intelligence</span>
                <span className="px-3 py-1 rounded-full bg-[#FAFAFA] border border-[#E5E7EB]">HackerRank Intelligence</span>
                <span className="px-3 py-1 rounded-full bg-[#FAFAFA] border border-[#E5E7EB]">Codeforces Intelligence</span>
                <span className="px-3 py-1 rounded-full bg-[#FAFAFA] border border-[#E5E7EB]">Kaggle Intelligence</span>
              </div>
            </section>
          </main>
        ) : null}

        {/* ── CRAWLABLE ELEGANT INFORMATIONAL & FAQ SECTION ── */}
        <section className="w-full mt-24 pt-12 border-t border-[#E5E7EB] space-y-12 relative z-10">
          
          {/* Alpine Green Showcase Container for GitHub Profile Analytics & Engineering Standards */}
          <div className="w-full max-w-6xl mx-auto rounded-2xl sm:rounded-3xl p-6 sm:p-10 md:p-14 relative overflow-hidden bg-[#1E3A2F] border border-[#142921] text-white shadow-md">
            {/* Header Area */}
            <div className="text-center space-y-4 max-w-2xl mx-auto mb-10 sm:mb-12 relative z-10">
              <span className="inline-block text-[10px] font-bold uppercase tracking-widest text-[#F7D959] bg-white/10 px-3.5 py-1.5 rounded-full border border-[#D4AF37]/40">
                Developer Knowledge &amp; Overview
              </span>
              <h2 className="font-serif text-3xl sm:text-4xl md:text-5xl text-white tracking-tight leading-snug pt-1">
                GitHub Profile Analytics &amp;{" "}
                <span className="italic inline-block pr-1 bg-[linear-gradient(120deg,#F7D959_0%,#D4AF37_50%,#FFE55C_100%)] bg-clip-text text-transparent">
                  Engineering Standards
                </span>
              </h2>
              <p className="text-xs sm:text-sm text-white/80 leading-relaxed max-w-lg mx-auto">
                Understanding evidence-based developer scoring, repository quality metrics, and portfolio optimization.
              </p>
            </div>

            {/* 3 Information Cards Grid inside Showcase Panel */}
            <div className="grid grid-cols-1 md:grid-cols-3 gap-6 relative z-10">
              {/* Box 1 */}
              <div 
                className="p-6 rounded-2xl bg-[#FFFFFF] border border-[#E5E7EB] hover:border-[#D4AF37] space-y-3 transition-all duration-200 group shadow-xs"
              >
                <h3 className="text-sm font-bold text-[#111827] flex items-center gap-2">
                  <FolderGit2 size={16} className="text-[#1E3A2F]" />
                  <span>What GitHub Intelligence Analyzes</span>
                </h3>
                <p className="text-xs text-[#52525B] leading-relaxed">
                  Paperino GitHub Intelligence inspects public GitHub repositories to evaluate code quality, technical depth (Frontend, Backend, Database), documentation (README completeness), engineering practices (CI/CD, unit tests), and repository categorizations.
                </p>
              </div>

              {/* Box 2 */}
              <div 
                className="p-6 rounded-2xl bg-[#FFFFFF] border border-[#E5E7EB] hover:border-[#D4AF37] space-y-3 transition-all duration-200 group shadow-xs"
              >
                <h3 className="text-sm font-bold text-[#1E3A2F] flex items-center gap-2">
                  <ShieldCheck size={16} className="text-[#D4AF37]" />
                  <span>Quality Over Quantity</span>
                </h3>
                <p className="text-xs text-[#52525B] leading-relaxed">
                  Raw repository counts, followers, and contribution streaks contribute ZERO direct points to the Developer Score. A single complete, well-architected full-stack application achieves a much higher quality rating than 100 empty or tutorial repos.
                </p>
              </div>

              {/* Box 3 */}
              <div 
                className="p-6 rounded-2xl bg-[#FFFFFF] border border-[#E5E7EB] hover:border-[#D4AF37] space-y-3 transition-all duration-200 group shadow-xs"
              >
                <h3 className="text-sm font-bold text-[#9E7600] flex items-center gap-2">
                  <FileText size={16} className="text-[#1E3A2F]" />
                  <span>Developer Report Generation</span>
                </h3>
                <p className="text-xs text-[#52525B] leading-relaxed">
                  Students can generate a multi-page PDF developer report containing their overall profile score, project quality breakdown, verified strengths, technical gaps, and actionable step-by-step career growth recommendations.
                </p>
              </div>
            </div>
          </div>

          {/* FAQs Grid */}
          <div className="p-8 rounded-3xl bg-[#FFFFFF] border border-[#E5E7EB] space-y-6">
            <h3 className="text-lg font-bold text-[#111827] flex items-center gap-2">
              <HelpCircle size={18} className="text-[#1E3A2F]" />
              Frequently Asked Questions (FAQ)
            </h3>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-6 text-xs">
              <div className="space-y-1.5">
                <h4 className="font-bold text-[#1E3A2F]">What is a GitHub profile analyzer?</h4>
                <p className="text-[#52525B] leading-relaxed">
                  A GitHub profile analyzer inspects public GitHub repositories to evaluate code quality, technical depth, project completeness, documentation, and overall software engineering practices.
                </p>
              </div>

              <div className="space-y-1.5">
                <h4 className="font-bold text-[#1E3A2F]">How does Paperino GitHub Intelligence score a profile?</h4>
                <p className="text-[#52525B] leading-relaxed">
                  Paperino evaluates profiles using an evidence engine across 8 weighted categories: Best Project Quality (30%), Overall Quality (20%), Technical Depth (15%), Engineering Practices (10%), Portfolio Depth (10%), Documentation (5%), Maintenance (5%), and Collaboration (5%).
                </p>
              </div>

              <div className="space-y-1.5">
                <h4 className="font-bold text-[#1E3A2F]">Does having more repositories increase my score?</h4>
                <p className="text-[#52525B] leading-relaxed">
                  No. Raw repository counts and follower counts contribute ZERO direct points. Meaningful engineering evidence and project quality are prioritized over quantity.
                </p>
              </div>

              <div className="space-y-1.5">
                <h4 className="font-bold text-[#1E3A2F]">Can I download my GitHub developer report?</h4>
                <p className="text-[#52525B] leading-relaxed">
                  Yes! You can generate and download a comprehensive multi-page PDF report containing your profile quality breakdown, strengths, and actionable roadmap.
                </p>
              </div>
            </div>
          </div>

          {/* Internal Linking Banner */}
          <div className="p-6 rounded-2xl bg-[#F0F4F2] border border-[#E5E7EB] flex flex-col sm:flex-row items-center justify-between gap-4 text-xs">
            <div className="space-y-1">
              <h4 className="font-bold text-[#111827] text-sm">Explore live internships &amp; hackathons on Paperino Pulse</h4>
              <p className="text-[#52525B]">Browse daily updated Tamil Nadu internships, workshops, placements, and events.</p>
            </div>
            <a href="/pulse" className="px-5 py-2.5 rounded-xl bg-[#1E3A2F]  text-white font-bold transition-all shrink-0">
              Open Paperino Pulse →
            </a>
          </div>
        </section>

        {/* ── VERIFIED & EXCLUDED PROJECTS TRANSPARENCY MODAL ── */}
        {showVerifiedModal && analysis && (
          <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/80 backdrop-blur-xl animate-fade-in">
            <div className="relative w-full max-w-2xl max-h-[85vh] overflow-y-auto rounded-3xl bg-[#FFFFFF] border border-[#1E3A2F] p-6 md:p-8 space-y-6 shadow-sm">
              <div className="flex items-center justify-between border-b border-[#E5E7EB] pb-4">
                <div className="space-y-1">
                  <div className="flex items-center gap-2 text-xs font-bold uppercase tracking-wider text-emerald-700">
                    <ShieldCheck size={16} />
                    <span>Verified vs Excluded Repositories</span>
                  </div>
                  <h3 className="text-xl font-black text-[#111827]">Repository Evidence Breakdown</h3>
                </div>
                <button
                  onClick={() => setShowVerifiedModal(false)}
                  className="p-2 rounded-xl bg-[#FAFAFA] hover:bg-[#F0F4F2] text-[#52525B] hover:text-[#B8890D] transition-all"
                >
                  <X size={18} />
                </button>
              </div>

              {/* Verified Projects */}
              <div className="space-y-3">
                <div className="flex items-center justify-between text-xs font-bold">
                  <span className="text-[#1E3A2F] uppercase tracking-wider flex items-center gap-1.5">
                    <CheckCircle2 size={14} className="text-emerald-700" />
                    Verified Substantial / Meaningful Projects
                  </span>
                  <span className="text-emerald-700 font-mono">
                    {((analysis.developerMetrics as any)?.transparencyAudit?.verifiedProjectsList || []).length} Verified
                  </span>
                </div>

                <div className="space-y-2 max-h-48 overflow-y-auto pr-1">
                  {((analysis.developerMetrics as any)?.transparencyAudit?.verifiedProjectsList || []).length > 0 ? (
                    ((analysis.developerMetrics as any)?.transparencyAudit?.verifiedProjectsList || []).map((p: any, idx: number) => (
                      <button
                        key={idx}
                        onClick={() => setSelectedProjectAudit(p)}
                        className="w-full text-left p-3 rounded-2xl bg-emerald-500/10 hover:bg-emerald-500/20 border border-emerald-500/30 flex items-center justify-between text-xs transition-all cursor-pointer group"
                      >
                        <div className="space-y-0.5">
                          <div className="flex items-center gap-1.5">
                            <span className="font-bold text-[#111827] group-hover:text-[#1E3A2F] transition-colors">{p.name}</span>
                            <span className="text-[10px] text-emerald-700 font-semibold opacity-75 group-hover:opacity-100">Audit Details →</span>
                          </div>
                          <span className="text-[10px] text-[#1E3A2F] font-semibold block">{p.category}</span>
                        </div>
                        <span className="px-3 py-1 rounded-xl bg-emerald-500/20 text-[#1E3A2F] font-mono font-black text-xs border border-[#1E3A2F] shrink-0">
                          RQS: {p.rqs}/100
                        </span>
                      </button>
                    ))
                  ) : (
                    <div className="p-4 rounded-2xl bg-[#FAFAFA] text-xs text-[#52525B] text-center">
                      No repositories met substantial or meaningful project quality threshold (RQS &ge; 45).
                    </div>
                  )}
                </div>
              </div>

              {/* Excluded Repositories */}
              <div className="space-y-3 pt-2 border-t border-[#E5E7EB]">
                <div className="flex items-center justify-between text-xs font-bold">
                  <span className="text-[#9E7600] uppercase tracking-wider flex items-center gap-1.5">
                    <AlertCircle size={14} className="text-[#CA9A04]" />
                    Excluded Repositories (0 Direct Score Bonus)
                  </span>
                  <span className="text-[#CA9A04] font-mono">
                    {((analysis.developerMetrics as any)?.transparencyAudit?.excludedProjectsList || []).length} Excluded
                  </span>
                </div>

                <div className="space-y-2 max-h-48 overflow-y-auto pr-1">
                  {((analysis.developerMetrics as any)?.transparencyAudit?.excludedProjectsList || []).length > 0 ? (
                    ((analysis.developerMetrics as any)?.transparencyAudit?.excludedProjectsList || []).map((p: any, idx: number) => (
                      <div key={idx} className="p-3 rounded-2xl bg-[#FAFAFA] border border-[#E5E7EB] flex items-center justify-between text-xs">
                        <div className="space-y-0.5 max-w-[70%]">
                          <span className="font-bold text-[#111827] block truncate">{p.name}</span>
                          <span className="text-[10px] text-[#52525B] block">{p.reason}</span>
                        </div>
                        <span className="px-2.5 py-1 rounded-lg bg-[#FAFAFA] text-[#52525B] text-[10px] font-mono shrink-0">
                          {p.category}
                        </span>
                      </div>
                    ))
                  ) : (
                    <div className="p-4 rounded-2xl bg-[#FAFAFA] text-xs text-[#52525B] text-center">
                      No repositories excluded.
                    </div>
                  )}
                </div>
              </div>

              <div className="pt-2 text-center">
                <button
                  onClick={() => setShowVerifiedModal(false)}
                  className="px-6 py-2.5 rounded-xl bg-[#1E3A2F] hover:bg-[#142921] text-white font-bold text-xs transition-all cursor-pointer"
                >
                  Close Audit Transparency
                </button>
              </div>
            </div>
          </div>
        )}

        {/* ── PROJECT EVIDENCE AUDIT MODAL ── */}
        {selectedProjectAudit && (
          <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/85 backdrop-blur-2xl animate-fade-in">
            <div className="relative w-full max-w-3xl max-h-[85vh] overflow-y-auto rounded-3xl bg-[#FFFFFF] border border-[#1E3A2F] p-6 md:p-8 space-y-6 shadow-sm">
              {/* Header */}
              <div className="flex items-center justify-between border-b border-[#E5E7EB] pb-4">
                <div className="space-y-1">
                  <div className="flex items-center gap-2 text-xs font-bold uppercase tracking-wider text-emerald-700">
                    <Code2 size={16} />
                    <span>Project Evidence Audit</span>
                  </div>
                  <h3 className="text-2xl font-black text-[#111827]">{selectedProjectAudit.name}</h3>
                  <div className="flex flex-wrap items-center gap-3 text-xs text-[#52525B] pt-0.5">
                    <span className="px-2.5 py-0.5 rounded-full bg-emerald-500/20 text-[#1E3A2F] font-bold border border-emerald-500/30">
                      {selectedProjectAudit.category}
                    </span>
                    <span className="px-2.5 py-0.5 rounded-full bg-cyan-500/20 text-[#1E3A2F] font-bold border border-cyan-500/30">
                      Type: {selectedProjectAudit.projectType || "Application"}
                    </span>
                    <span>Confidence: <strong className="text-[#111827]">{selectedProjectAudit.auditDetails?.analysisConfidence || "HIGH"}</strong></span>
                  </div>
                </div>
                <button
                  onClick={() => setSelectedProjectAudit(null)}
                  className="p-2 rounded-xl bg-[#FAFAFA] hover:bg-[#F0F4F2] text-[#52525B] hover:text-[#B8890D] transition-all cursor-pointer"
                >
                  <X size={18} />
                </button>
              </div>

              {/* RQS Final Banner */}
              <div className="p-4 rounded-2xl bg-gradient-to-r from-emerald-950/40 to-purple-950/40 border border-emerald-500/30 flex items-center justify-between">
                <div>
                  <span className="text-[10px] font-bold uppercase tracking-widest text-emerald-700">Final Repository Quality Score</span>
                  <p className="text-xs text-[#52525B]">Sum of 8 verified technical evidence categories</p>
                </div>
                <div className="text-right">
                  <span className="text-3xl font-black font-mono text-[#1E3A2F]">
                    {selectedProjectAudit.rqs}
                  </span>
                  <span className="text-xs text-[#52525B]"> / 100</span>
                </div>
              </div>

              {/* Verified Technical Evidence Signals List */}
              {(selectedProjectAudit.auditDetails?.technicalSignals || []).length > 0 && (
                <div className="p-4 rounded-2xl bg-[#FFFFFF] border border-cyan-500/30 space-y-3">
                  <span className="text-[10px] font-bold uppercase tracking-wider text-[#1E3A2F] block">
                    VERIFIED TECHNICAL EVIDENCE SIGNALS ({selectedProjectAudit.auditDetails.technicalSignals.length})
                  </span>
                  <div className="space-y-2 text-xs">
                    {selectedProjectAudit.auditDetails.technicalSignals.map((ts: any, tsIdx: number) => (
                      <div key={tsIdx} className="p-3 rounded-xl bg-[#FAFAFA] border border-[#E5E7EB] space-y-1">
                        <div className="flex items-center justify-between font-bold">
                          <span className="text-[#1E3A2F] font-mono">✓ {ts.signal}</span>
                          <span className="text-emerald-700 font-mono">+{ts.points} pts</span>
                        </div>
                        <p className="text-[11px] text-[#52525B]">{ts.evidenceReason}</p>
                        <div className="flex flex-wrap gap-1 pt-1">
                          {ts.evidenceFiles.map((ef: string, efIdx: number) => (
                            <span key={efIdx} className="text-[10px] font-mono px-2 py-0.5 rounded bg-cyan-500/10 text-[#1E3A2F] border border-cyan-500/20">
                              {ef}
                            </span>
                          ))}
                        </div>
                      </div>
                    ))}
                  </div>
                </div>
              )}

              {/* Category Breakdown */}
              <div className="space-y-4">
                <h4 className="text-xs font-bold uppercase tracking-wider text-[#52525B]">EXACT RQS CATEGORY CALCULATION</h4>

                <div className="grid grid-cols-1 md:grid-cols-2 gap-3 text-xs">
                  {Object.entries(selectedProjectAudit.auditDetails?.categoryScores || {}).map(([key, cat]: [string, any], idx: number) => {
                    const titles: Record<string, string> = {
                      implementationDepth: "Implementation Depth",
                      architecture: "Architecture / Structure",
                      featureComplexity: "Technical Complexity",
                      completeness: "Completeness",
                      engineeringPractices: "Engineering Practices",
                      documentation: "Documentation",
                      testing: "Testing",
                      deploymentUsability: "Deployment / Usability",
                    };
                    return (
                      <div key={idx} className="p-3.5 rounded-2xl bg-[#FFFFFF] border border-[#E5E7EB] space-y-2">
                        <div className="flex items-center justify-between font-bold">
                          <span className="text-[#111827]">{titles[key] || key}</span>
                          <span className="font-mono text-emerald-700 bg-emerald-500/10 px-2 py-0.5 rounded-lg border border-emerald-500/20">
                            {cat.score} / {cat.max}
                          </span>
                        </div>
                        <div className="space-y-1 text-[11px] text-[#52525B]">
                          {(cat.evidence || []).map((ev: string, evIdx: number) => (
                            <div key={evIdx} className={`leading-relaxed ${ev.startsWith("✓") ? "text-[#1E3A2F]" : ev.startsWith("✗") ? "text-red-600/80" : "text-[#52525B]"}`}>
                              {ev}
                            </div>
                          ))}
                        </div>
                      </div>
                    );
                  })}
                </div>
              </div>

              {/* Files Inspected & Missing Evidence */}
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4 pt-2 border-t border-[#E5E7EB] text-xs">
                {/* Files Inspected */}
                <div className="space-y-2">
                  <span className="font-bold text-[#52525B] uppercase tracking-wider text-[10px] block">FILES INSPECTED</span>
                  <div className="p-3 rounded-2xl bg-[#FAFAFA] border border-[#E5E7EB] space-y-1 font-mono text-[11px] max-h-36 overflow-y-auto">
                    {(selectedProjectAudit.auditDetails?.filesInspected || []).length > 0 ? (
                      selectedProjectAudit.auditDetails.filesInspected.map((file: string, fIdx: number) => (
                        <div key={fIdx} className="text-emerald-700/90 truncate">
                          ✓ {file}
                        </div>
                      ))
                    ) : (
                      <span className="text-[#52525B] italic">Source evidence unavailable (Metadata mode)</span>
                    )}
                  </div>
                </div>

                {/* Evidence Missing */}
                <div className="space-y-2">
                  <span className="font-bold text-[#52525B] uppercase tracking-wider text-[10px] block">EVIDENCE MISSING</span>
                  <div className="p-3 rounded-2xl bg-[#FAFAFA] border border-[#E5E7EB] space-y-1 font-mono text-[11px] max-h-36 overflow-y-auto">
                    {(selectedProjectAudit.auditDetails?.evidenceMissing || []).length > 0 ? (
                      selectedProjectAudit.auditDetails.evidenceMissing.map((missing: string, mIdx: number) => (
                        <div key={mIdx} className="text-[#CA9A04]/80 truncate">
                          ✗ {missing}
                        </div>
                      ))
                    ) : (
                      <span className="text-emerald-700 italic">All key engineering evidence present</span>
                    )}
                  </div>
                </div>
              </div>

              <div className="pt-2 text-center">
                <button
                  onClick={() => setSelectedProjectAudit(null)}
                  className="px-6 py-2.5 rounded-xl bg-emerald-700 hover:bg-emerald-800 text-white font-bold text-xs transition-all cursor-pointer"
                >
                  Close Project Audit
                </button>
              </div>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}


export default function GitHubIntelligencePage() {
  return (
    <PremiumAiGate toolName="GitHub Intelligence">
      <GitHubIntelligencePageInner />
    </PremiumAiGate>
  );
}