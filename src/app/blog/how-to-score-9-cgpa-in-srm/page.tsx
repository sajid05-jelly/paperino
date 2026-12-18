import type { Metadata } from "next";
import Link from "next/link";
import { ArrowLeft, Clock, Calendar, BookOpen, Target, CheckCircle2, Award } from "lucide-react";
import { SITE_CONFIG } from "@/lib/siteConfig";

export const metadata: Metadata = {
  title: "How to Score 9+ CGPA in SRM University: Proven Semester Study Strategies",
  description: "A comprehensive guide for SRM engineering students on balancing internal marks, semester exams, credit distribution, and practical study routines to achieve a 9+ CGPA.",
  alternates: {
    canonical: `${SITE_CONFIG.baseUrl}/blog/how-to-score-9-cgpa-in-srm`,
  },
};

export default function CgpaGuidePage() {
  return (
    <article className="min-h-screen bg-transparent text-[#111827] relative overflow-hidden py-20 px-6 sm:px-12 selection:bg-[#F0F4F2] selection:text-[#1E3A2F]">
      <div className="max-w-3xl mx-auto relative z-10">
        <Link
          href="/blog"
          className="inline-flex items-center gap-2 text-xs font-bold text-[#1E3A2F] hover:text-[#B8890D] transition-colors mb-8 group"
        >
          <ArrowLeft size={14} className="group-hover:-translate-x-1 transition-transform" />
          <span>Back to All Guides</span>
        </Link>

        <div className="mb-8">
          <span className="text-xs font-bold uppercase tracking-wider text-[#1E3A2F] bg-[#F0F4F2] border border-[#1E3A2F]/15 px-3 py-1 rounded">
            Academic Success
          </span>
          <h1 className="font-serif text-3xl sm:text-4xl md:text-5xl text-[#111827] tracking-tight leading-tight mt-4 mb-4">
            How to Score 9+ CGPA in SRM University: Proven Semester Study Strategies
          </h1>
          <div className="flex items-center gap-4 text-xs text-[#52525B] border-b border-[#E5E7EB] pb-6">
            <span className="flex items-center gap-1.5"><Calendar size={13} className="text-[#1E3A2F]" /> November 25, 2026</span>
            <span>•</span>
            <span className="flex items-center gap-1.5"><Clock size={13} className="text-[#1E3A2F]" /> 8 min read</span>
            <span>•</span>
            <span>By Paperino Academic Team</span>
          </div>
        </div>

        <div className="space-y-8 text-[#52525B] leading-relaxed text-base sm:text-lg">
          <p>
            Securing a cumulative grade point average (CGPA) above 9.0 in engineering at SRM Institute of Science and Technology is one of the highest leverage milestones for a student. A 9+ CGPA not only qualifies you for Tier-1 dream company placements and top overseas master&apos;s programs but also opens doors to academic scholarships and research fellowships.
          </p>

          <h2 className="text-2xl font-bold text-[#111827] tracking-tight flex items-center gap-2 pt-4">
            <Target className="text-[#1E3A2F]" size={22} />
            1. Master the Internal Assessment Blueprint (CLA &amp; Cycle Tests)
          </h2>
          <p>
            Many students mistakenly believe that semester end examinations decide their grade. In SRM&apos;s curriculum, continuous internal evaluation (Continuous Learning Assessments, Assignments, and Cycle Tests) carries significant weight. Scoring full marks in internals relieves immense pressure during final exams.
          </p>
          <ul className="space-y-2.5 pl-4 border-l-2 border-[#1E3A2F]/25">
            <li className="flex items-start gap-2">
              <CheckCircle2 size={18} className="text-[#1E3A2F] shrink-0 mt-1" />
              <span><strong>Never miss CLA deadlines:</strong> Submission timeliness often determines whether you get top-tier assignment marks.</span>
            </li>
            <li className="flex items-start gap-2">
              <CheckCircle2 size={18} className="text-[#1E3A2F] shrink-0 mt-1" />
              <span><strong>Aim for 90%+ in Cycle Tests:</strong> Internal test questions are typically direct applications of classroom examples. Solving tutorial sheets guarantees high scores.</span>
            </li>
          </ul>

          <h2 className="text-2xl font-bold text-[#111827] tracking-tight flex items-center gap-2 pt-4">
            <BookOpen className="text-[#1E3A2F]" size={22} />
            2. The 80/20 Rule for Engineering Syllabi
          </h2>
          <p>
            Engineering courses have extensive course outcomes. However, the Pareto Principle strongly applies: roughly 80% of university exam marks originate from 20% of core concepts, derivations, and problem types.
          </p>
          <p>
            Using Paperino&apos;s curated subject notes and semester materials allows you to pinpoint these high-yield topics without getting overwhelmed by 600-page foreign author textbooks.
          </p>

          <h2 className="text-2xl font-bold text-[#111827] tracking-tight flex items-center gap-2 pt-4">
            <Award className="text-[#1E3A2F]" size={22} />
            3. Prioritize High-Credit Courses
          </h2>
          <p>
            Your GPA is a credit-weighted average. A 4-credit mathematics or data structures course impacts your GPA twice as much as a 2-credit elective. Calculate your semester goals using the Paperino GPA Calculator before the semester begins to visualize where to invest your daily study hours.
          </p>

          <div className="p-6 rounded-2xl border border-[#E5E7EB] bg-[#FFFFFF] shadow-xs my-8">
            <h3 className="text-lg font-bold text-[#111827] mb-2">Key Takeaway</h3>
            <p className="text-sm text-[#52525B]">
              Consistency outperforms cramming. Spending 45 minutes every evening reviewing lecture slides and solving one previous year question paper is all it takes to maintain a 9+ CGPA throughout your 4 years at SRM.
            </p>
          </div>
        </div>
      </div>
    </article>
  );
}