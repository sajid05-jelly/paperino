"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useAuth } from "@/context/AuthContext";
import { usePlanGate } from "@/context/PlanGateContext";
import { BookOpen, Layers, FileText, Calculator, FileSearch, Download, GraduationCap, Heart, ArrowRight, Building2, ChevronRight, Landmark, ShieldAlert } from "lucide-react";
import dynamic from "next/dynamic";
import { useSubjects } from "@/context/SubjectsContext";
import { sortDepartments } from "@/lib/courseSorting";
import PartnerSlot from "@/components/ads/PartnerSlot";
import AlpineContourSvg from "@/components/AlpineContourSvg";

const Testimonials = dynamic(() => import("@/components/Testimonials"), { ssr: false });
const AmbientOrbs = dynamic(() => import("@/components/AmbientOrbs"), { ssr: false });

export default function Home() {
  const router = useRouter();
  const { plan, isAdmin } = useAuth();
  const { showPlanGate } = usePlanGate();
  const { departments, deptMaterialCounts, listenToDeptsWithMaterials, loading } = useSubjects();
  
  useEffect(() => {
    const unsub = listenToDeptsWithMaterials();
    return () => unsub();
  }, [listenToDeptsWithMaterials]);

  const approvedDepts = departments.filter(d => d.status === "approved" && !d.parentCourse);

  return (
    <div className="flex flex-col items-center w-full overflow-x-hidden bg-transparent text-[#111827] relative">
      <div className="w-full relative z-10">
        {/* AD 01: Top Banner */}
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 pt-4">
          <PartnerSlot placement="home_top" />
        </div>

      {/* Editorial Hero Section */}
      <section className="relative hero-grid pt-16 pb-16 sm:pt-24 sm:pb-20 px-4 sm:px-6 lg:px-8 w-full">
        <div className="pointer-events-none absolute inset-0 bg-gradient-to-b from-transparent via-transparent to-[#EEF1EB]/60" />
        <div className="relative max-w-4xl mx-auto text-center">
          <div className="flex flex-col sm:flex-row items-center justify-center gap-1 sm:gap-2 text-[11px] sm:text-xs font-semibold uppercase tracking-[0.12em] sm:tracking-[0.14em] text-[#52525B] mb-6 leading-relaxed">
            <span className="bg-[linear-gradient(110deg,#9E7600_0%,#D4AF37_50%,#A67C00_100%)] bg-clip-text text-transparent">
              Paperino Academic Hub
            </span>
            <span className="hidden sm:inline text-[#9CA3AF]" aria-hidden="true">·</span>
            <span className="text-[10px] sm:text-xs tracking-[0.08em] sm:tracking-[0.14em]">
              Prepare for semester exams &amp; placements
            </span>
          </div>

          <h1 className="font-serif text-5xl sm:text-7xl lg:text-[84px] leading-[1.03] tracking-tight text-[#111827] mb-6">
            The Universe of <br />
            <span className="italic text-[#1E3A2F]">
              Study Materials
            </span>
          </h1>

          <p className="max-w-xl mx-auto text-base sm:text-lg text-[#52525B] leading-relaxed mb-10">
            Access semester-wise question papers, notes, and lab manuals for SRM 2021 &amp; 2026 Regulation students in one place.
          </p>

          <div className="flex flex-col sm:flex-row items-center justify-center gap-3.5">
            <Link
              href="/courses"
              className="w-full sm:w-auto inline-flex items-center justify-center gap-2 px-6 py-3 rounded-lg bg-[#1E3A2F] hover:bg-[#142921] text-white text-sm font-medium transition-colors shadow-xs"
            >
              <span>Browse Materials</span>
              <ArrowRight size={16} />
            </Link>
            <Link
              href="/gpa"
              className="w-full sm:w-auto inline-flex items-center justify-center gap-2 px-6 py-3 rounded-lg bg-[#FFFFFF] border border-[#E5E7EB] text-[#111827] text-sm font-medium hover:border-gray-300 hover:bg-[#FAFAFA] transition-colors shadow-xs"
            >
              <Calculator size={16} className="text-[#52525B]" />
              <span>Calculate GPA</span>
            </Link>
          </div>
        </div>
      </section>

      {/* Clean Stats Row with Crisp Dividers */}
      {(() => {
        const totalSems = approvedDepts.reduce((sum, d) => sum + (d.totalSemesters || 8), 0);
        const semsDisplay = totalSems > 0 ? `${totalSems}+` : "15+";

        return (
          <section className="w-screen relative left-1/2 right-1/2 -ml-[50vw] -mr-[50vw] pb-20">
            <div className="w-full border-t border-b border-[#E5E7EB] bg-[#FFFFFF]/85 shadow-xs">
              <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-9 sm:py-11 grid grid-cols-1 sm:grid-cols-3 divide-y sm:divide-y-0 sm:divide-x divide-[#E5E7EB]">
                {[
                  { label: "Semesters", value: semsDisplay, highlight: false },
                  { label: "Study Materials", value: "500+", highlight: false },
                  { label: "Study Tools", value: "7+", highlight: true }
                ].map((stat, i) => (
                  <div key={i} className="py-6 sm:py-0 sm:px-8 text-center flex flex-col items-center justify-center">
                    <span className={`font-serif text-4xl sm:text-5xl tracking-tight mb-1.5 ${stat.highlight ? "inline-block pr-1 bg-[linear-gradient(120deg,#A67C00_0%,#E3B92B_32%,#F7D959_50%,#C89A0E_68%,#E8C33C_86%,#997000_100%)] bg-clip-text text-transparent" : "text-[#111827]"}`}>
                      {stat.value}
                    </span>
                    <span className="text-[11px] font-semibold tracking-[0.14em] uppercase text-[#52525B]">
                      {stat.label}
                    </span>
                  </div>
                ))}
              </div>
            </div>
          </section>
        );
      })()}

      {/* AD 02: Featured Brand Showcase */}
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <PartnerSlot placement="home_featured" />
      </div>

      <section className="w-full max-w-4xl mx-auto px-4 sm:px-6 lg:px-8 mb-24 cv-auto">
        <div className="flex flex-col items-center justify-center text-center mb-10">
          <p className="text-[11px] font-semibold uppercase tracking-[0.16em] text-[#52525B] mb-3">
            Colleges Directory
          </p>
          <h2 className="font-serif text-3xl sm:text-5xl text-[#111827] tracking-tight">
            Explore <span className="italic inline-block pr-1.5 bg-[linear-gradient(120deg,#A67C00_0%,#E3B92B_32%,#F7D959_50%,#C89A0E_68%,#E8C33C_86%,#997000_100%)] bg-clip-text text-transparent">Colleges</span>
          </h2>
          <p className="text-[#52525B] text-sm sm:text-base mt-2.5 max-w-lg">
            Select your university to access department courses, study materials, and past exam papers.
          </p>
        </div>

        <div className="w-full space-y-4">
          {/* SRM University Card */}
          <Link href="/courses" className="block group">
            <div className="p-6 sm:p-8 rounded-2xl cursor-pointer transition-colors duration-200 border border-[#E5E7EB] bg-[#FFFFFF] hover:border-gray-300 shadow-xs">
              <div className="flex flex-col md:flex-row md:items-center justify-between gap-5 sm:gap-6">
                <div className="flex flex-col sm:flex-row items-start sm:items-center gap-4 sm:gap-5">
                  <div className="flex items-center gap-4 sm:block">
                    <div className="w-12 h-12 sm:w-14 sm:h-14 rounded-xl bg-[#F0F4F2] border border-[#1E3A2F]/15 flex items-center justify-center text-[#1E3A2F] shrink-0">
                      <Building2 size={24} />
                    </div>
                    <div className="sm:hidden">
                      <div className="flex items-center gap-1.5 mb-0.5 flex-wrap">
                        <span className="text-[10px] font-semibold uppercase tracking-wider text-[#1E3A2F] bg-[#F0F4F2] px-2 py-0.5 rounded">
                          SRM IST
                        </span>
                        <span className="text-[10px] text-emerald-700 font-medium bg-emerald-50 border border-emerald-200 px-2 py-0.5 rounded">
                          ● Active
                        </span>
                      </div>
                      <h3 className="text-xl font-semibold text-[#111827] tracking-tight">
                        SRM University
                      </h3>
                    </div>
                  </div>

                  <div className="w-full">
                    <div className="hidden sm:flex items-center gap-2 mb-1.5 flex-wrap">
                      <span className="text-[10px] font-semibold uppercase tracking-wider text-[#1E3A2F] bg-[#F0F4F2] border border-[#1E3A2F]/15 px-2.5 py-0.5 rounded">
                        SRM IST
                      </span>
                      <span className="text-[10px] text-emerald-700 font-medium bg-emerald-50 border border-emerald-200 px-2 py-0.5 rounded inline-flex items-center gap-1">
                        ● Active Campus
                      </span>
                    </div>
                    <h3 className="hidden sm:block text-2xl font-semibold text-[#111827] tracking-tight">
                      SRM University
                    </h3>
                    <p className="text-[#52525B] text-xs md:text-sm mt-1 max-w-xl leading-relaxed">
                      Access notes, question papers &amp; study materials across all SRM University campuses throughout India.
                    </p>
                  </div>
                </div>

                <div className="flex items-center justify-between sm:justify-end gap-2 pt-3 sm:pt-0 border-t border-[#E5E7EB] sm:border-t-0 shrink-0 w-full sm:w-auto">
                  <span className="inline-flex items-center gap-1.5 px-4 py-2 rounded-lg bg-[#1E3A2F] group-hover:bg-[#142921] text-xs font-medium text-white transition-colors shadow-xs">
                    <span>Access Materials</span>
                    <ChevronRight size={15} className="group-hover:translate-x-0.5 transition-transform duration-200" />
                  </span>
                </div>
              </div>
            </div>
          </Link>
        </div>
      </section>

      <section className="w-full max-w-6xl mx-auto mb-24 px-4 sm:px-6 lg:px-8 cv-auto">
        <div className="flex flex-col items-center justify-center text-center mb-12 w-full">
          <p className="text-[11px] font-semibold uppercase tracking-[0.16em] text-[#52525B] mb-3">
            Smart Student Tools
          </p>
          <h2 className="font-serif text-3xl sm:text-5xl text-[#111827] tracking-tight leading-tight">
            Built-in academic <span className="italic text-[#1E3A2F]">student tools</span>
          </h2>
          <p className="text-[#52525B] mt-3 max-w-xl text-sm sm:text-base mx-auto">
            Academic and placement utilities for students. Analyze your resume or review important exam patterns cleanly.
          </p>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5 md:gap-6 w-full">
          <Link href="/pyq" className="w-full flex">
            <div className="relative w-full h-full rounded-2xl bg-[#FFFFFF] border border-[#E5E7EB] hover:border-gray-300 shadow-xs p-7 flex flex-col group cursor-pointer transition-colors duration-200">
              <div className="flex flex-col h-full">
                <div className="w-11 h-11 rounded-xl bg-[#F0F4F2] border border-[#1E3A2F]/15 flex items-center justify-center text-[#1E3A2F] mb-6">
                  <Layers size={20} aria-hidden="true" />
                </div>
                <h3 className="text-lg font-semibold text-[#111827] mb-2 tracking-tight">PYQ Predictor</h3>
                <p className="text-[#52525B] flex-grow leading-relaxed text-sm">Upload multiple Previous Year Question papers and cross-reference them to spot high-priority concepts for your next exam.</p>
                <div className="mt-6 inline-flex items-center gap-1.5 text-[#1E3A2F] font-medium text-xs group-hover:text-[#142921]">
                  <span>Try Predictor</span>
                  <ArrowRight size={13} className="group-hover:translate-x-1 transition-transform duration-200" aria-hidden="true" />
                </div>
              </div>
            </div>
          </Link>

          <Link href="/ats" className="w-full flex">
            <div className="relative w-full h-full rounded-2xl bg-[#FFFFFF] border border-[#E5E7EB] hover:border-gray-300 shadow-xs p-7 flex flex-col group cursor-pointer transition-colors duration-200">
              <div className="flex flex-col h-full">
                <div className="w-11 h-11 rounded-xl bg-[#F0F4F2] border border-[#1E3A2F]/15 flex items-center justify-center text-[#1E3A2F] mb-6">
                  <FileSearch size={20} aria-hidden="true" />
                </div>
                <h3 className="text-lg font-semibold text-[#111827] mb-2 tracking-tight">ATS Analyzer</h3>
                <p className="text-[#52525B] flex-grow leading-relaxed text-sm">Ensure your resume passes screening. Get a detailed breakdown of your formatting, missing skills, and keyword optimization.</p>
                <div className="mt-6 inline-flex items-center gap-1.5 text-[#1E3A2F] font-medium text-xs group-hover:text-[#142921]">
                  <span>Analyze Resume</span>
                  <ArrowRight size={13} className="group-hover:translate-x-1 transition-transform duration-200" aria-hidden="true" />
                </div>
              </div>
            </div>
          </Link>

          <Link href="/career-dna" className="w-full flex">
            <div className="relative w-full h-full rounded-2xl bg-[#FFFFFF] border border-[#E5E7EB] hover:border-gray-300 shadow-xs p-7 flex flex-col group cursor-pointer transition-colors duration-200">
              <div className="flex flex-col h-full">
                <div className="w-11 h-11 rounded-xl bg-[#F0F4F2] border border-[#1E3A2F]/15 flex items-center justify-center text-[#1E3A2F] mb-6">
                  <GraduationCap size={20} aria-hidden="true" />
                </div>
                <h3 className="text-lg font-semibold text-[#111827] mb-2 tracking-tight">Internship DNA</h3>
                <p className="text-[#52525B] flex-grow leading-relaxed text-sm">Build your academic profile. Map your parameters to placement readiness and explore focused internship pathways.</p>
                <div className="mt-6 inline-flex items-center gap-1.5 text-[#1E3A2F] font-medium text-xs group-hover:text-[#142921]">
                  <span>Build Internship DNA</span>
                  <ArrowRight size={13} className="group-hover:translate-x-1 transition-transform duration-200" aria-hidden="true" />
                </div>
              </div>
            </div>
          </Link>

          <Link href="/attendance-mafia" className="w-full flex">
            <div className="relative w-full h-full rounded-2xl bg-[#FFFFFF] border border-[#E5E7EB] hover:border-gray-300 shadow-xs p-7 flex flex-col group cursor-pointer transition-colors duration-200">
              <div className="flex flex-col h-full">
                <div className="w-11 h-11 rounded-xl bg-[#F0F4F2] border border-[#1E3A2F]/15 flex items-center justify-center text-[#1E3A2F] mb-6">
                  <Calculator size={20} aria-hidden="true" />
                </div>
                <h3 className="text-lg font-semibold text-[#111827] mb-2 tracking-tight">Attendance Shield</h3>
                <p className="text-[#52525B] flex-grow leading-relaxed text-sm">Manage class targets easily. Calculate how many classes you can skip or need to attend to stay safely above the 75% line.</p>
                <div className="mt-6 inline-flex items-center gap-1.5 text-[#1E3A2F] font-medium text-xs group-hover:text-[#142921]">
                  <span>Configure Shield</span>
                  <ArrowRight size={13} className="group-hover:translate-x-1 transition-transform duration-200" aria-hidden="true" />
                </div>
              </div>
            </div>
          </Link>

          <div 
            onClick={() => {
              if (!isAdmin && plan !== "premium") {
                showPlanGate("Exam Emergency Mode", "premium", "Upgrade to Paperino Premium (₹99) to access Exam Emergency Mode.");
              } else {
                router.push("/exam-emergency");
              }
            }} 
            className="w-full flex"
          >
            <div className="relative w-full h-full rounded-2xl bg-[#FFFFFF] border border-[#E5E7EB] hover:border-gray-300 shadow-xs p-7 flex flex-col group cursor-pointer transition-colors duration-200">
              <div className="flex flex-col h-full">
                <div className="w-11 h-11 rounded-xl bg-[#F0F4F2] border border-[#1E3A2F]/15 flex items-center justify-center text-[#1E3A2F] mb-6">
                  <ShieldAlert size={20} aria-hidden="true" />
                </div>
                <h3 className="text-lg font-semibold text-[#111827] mb-2 tracking-tight">Exam Emergency</h3>
                <p className="text-[#52525B] flex-grow leading-relaxed text-sm">Last-minute exam prep? Get instant access to essential study packets, crash course notes, and focused revision guides.</p>
                <div className="mt-6 inline-flex items-center gap-1.5 text-[#1E3A2F] font-medium text-xs group-hover:text-[#142921]">
                  <span>Open Emergency</span>
                  <ArrowRight size={13} className="group-hover:translate-x-1 transition-transform duration-200" aria-hidden="true" />
                </div>
              </div>
            </div>
          </div>

        </div>
      </section>

      <section id="about" className="w-full max-w-5xl mx-auto mb-24 px-4 sm:px-6 lg:px-8 cv-auto">
        <div className="relative rounded-2xl border border-[#E5E7EB] bg-[#FFFFFF] text-[#111827] overflow-hidden shadow-xs">
          <div className="relative p-8 md:p-12 lg:p-14 flex flex-col items-center text-center z-10">
            <p className="text-[11px] font-semibold uppercase tracking-[0.16em] text-[#52525B] mb-4">
              About The Platform
            </p>

            <h2 className="font-serif text-3xl md:text-5xl tracking-tight text-[#111827] mb-5">
              What is <span className="italic inline-block pr-1.5 bg-[linear-gradient(120deg,#A67C00_0%,#E3B92B_32%,#F7D959_50%,#C89A0E_68%,#E8C33C_86%,#997000_100%)] bg-clip-text text-transparent">Paperino?</span>
            </h2>

            <p className="text-sm sm:text-base md:text-lg text-[#52525B] max-w-2xl leading-relaxed mb-10">
              <strong className="text-[#111827] font-semibold">Paperino</strong> is a focused academic platform built for university students to access semester-wise study materials, previous year question papers, lecture notes, GPA/CGPA calculators, and placement utilities in one fast place.
            </p>

            <div className="w-full grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 gap-3.5 mb-10">
              {[
                { icon: <BookOpen className="w-4 h-4 text-[#1E3A2F]" aria-hidden="true" />, title: "Semester-wise Materials" },
                { icon: <FileText className="w-4 h-4 text-[#1E3A2F]" aria-hidden="true" />, title: "Previous Year Papers" },
                { icon: <Calculator className="w-4 h-4 text-[#1E3A2F]" aria-hidden="true" />, title: "GPA & CGPA Calculator" },
                { icon: <FileSearch className="w-4 h-4 text-[#1E3A2F]" aria-hidden="true" />, title: "ATS Resume Analyzer" },
                { icon: <Download className="w-4 h-4 text-[#1E3A2F]" aria-hidden="true" />, title: "Instant Downloads" },
                { icon: <GraduationCap className="w-4 h-4 text-[#1E3A2F]" aria-hidden="true" />, title: "Important Study Resources" },
              ].map((feature, i) => (
                <div key={i} className="flex items-center gap-3.5 p-4 rounded-xl bg-[#FAFAFA] border border-[#E5E7EB]">
                  <div className="w-9 h-9 rounded-lg bg-[#F0F4F2] flex items-center justify-center border border-[#1E3A2F]/15 flex-shrink-0">
                    {feature.icon}
                  </div>
                  <span className="text-sm font-medium text-[#111827] text-left">{feature.title}</span>
                </div>
              ))}
            </div>

            <div className="w-full max-w-md h-px bg-[#E5E7EB] mb-8" />

            <div className="flex flex-col items-center max-w-2xl text-center space-y-5">
              <p className="text-lg md:text-xl text-[#1E3A2F] font-serif italic tracking-wide">
                &ldquo;Built to support students in preparing clearly and graduating with confidence.&rdquo;
              </p>
              
              <div className="flex flex-col sm:flex-row items-center justify-center gap-2 text-xs sm:text-sm text-[#52525B] bg-[#FAFAFA] py-2.5 px-5 rounded-full border border-[#E5E7EB]">
                <Heart className="w-4 h-4 text-[#1E3A2F] flex-shrink-0" aria-hidden="true" />
                <p>
                  Thank you for using Paperino. All the best for your semester exams and career.
                </p>
              </div>
            </div>

          </div>
        </div>
      </section>

      <Testimonials />
      </div>
    </div>
  );
}