import Link from "next/link";
import { BookOpen, CheckCircle2, FileText, HelpCircle } from "lucide-react";

export default function CoursesEditorialGuide() {
  return (
    <section
      aria-label="SRM Study Materials Directory Guide"
      className="w-full max-w-5xl mx-auto mt-14 relative z-10 space-y-6"
    >
      <div className="rounded-2xl border border-[#E5E7EB] bg-[#FFFFFF] p-6 sm:p-8 shadow-xs space-y-6">
        <div>
          <p className="text-[11px] font-semibold uppercase tracking-[0.16em] text-[#1E3A2F] mb-2">
            Curriculum &amp; Resource Guide
          </p>
          <h2 className="font-serif text-2xl sm:text-3xl text-[#111827] tracking-tight mb-3">
            How Paperino Organizes SRM University Study Materials
          </h2>
          <p className="text-sm text-[#52525B] leading-relaxed">
            Finding reliable question papers and unit-wise notes right before Cycle Tests or end-semester examinations should not require digging through broken drive links or outdated WhatsApp forwards. Paperino structures engineering, management, science, and postgraduate subjects cleanly by degree, semester, and official subject code across SRM 2021 and 2026 Regulations.
          </p>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-3 gap-4 pt-2">
          <div className="rounded-xl border border-[#E5E7EB] bg-[#FAFAFA] p-5 space-y-2">
            <div className="flex items-center gap-2 text-[#1E3A2F] font-semibold text-sm">
              <FileText size={16} />
              <span>Previous Year Question Papers</span>
            </div>
            <p className="text-xs text-[#52525B] leading-relaxed">
              Includes end-semester papers, Cycle Test 1 &amp; Cycle Test 2 sets, and repeated Part B &amp; Part C problem patterns sorted chronologically so you can spot high-weightage modules quickly.
            </p>
          </div>

          <div className="rounded-xl border border-[#E5E7EB] bg-[#FAFAFA] p-5 space-y-2">
            <div className="flex items-center gap-2 text-[#1E3A2F] font-semibold text-sm">
              <BookOpen size={16} />
              <span>Verified Lecture Notes &amp; Manuals</span>
            </div>
            <p className="text-xs text-[#52525B] leading-relaxed">
              Concise faculty decks, handwritten topper notebooks, syllabus breakdowns, and practical laboratory manuals reviewed for readability, missing pages, and syllabus alignment before publishing.
            </p>
          </div>

          <div className="rounded-xl border border-[#E5E7EB] bg-[#FAFAFA] p-5 space-y-2">
            <div className="flex items-center gap-2 text-[#1E3A2F] font-semibold text-sm">
              <CheckCircle2 size={16} />
              <span>Regulation 2021 &amp; 2026 Coverage</span>
            </div>
            <p className="text-xs text-[#52525B] leading-relaxed">
              Covers foundational B.Tech mathematics, physics, programming, core CSE/ECE/EEE/Mechanical papers, MCA, MBA, M.E specializations, and electives under one unified searchable library.
            </p>
          </div>
        </div>

        <div className="border-t border-[#E5E7EB] pt-5 grid grid-cols-1 md:grid-cols-2 gap-6 text-xs text-[#52525B] leading-relaxed">
          <div className="space-y-2">
            <h3 className="text-sm font-semibold text-[#111827] flex items-center gap-1.5">
              <HelpCircle size={15} className="text-[#1E3A2F]" />
              <span>Why verify subject codes before downloading?</span>
            </h3>
            <p>
              Multiple SRM departments share core concepts under slightly different subject codes (for example 21CSC, 21CSE, or 18CSC prefixes). Searching by both subject title and code guarantees you download the exact module order tested in your regulation.
            </p>
          </div>
          <div className="space-y-2">
            <h3 className="text-sm font-semibold text-[#111827] flex items-center gap-1.5">
              <HelpCircle size={15} className="text-[#1E3A2F]" />
              <span>Pair materials with GPA &amp; Attendance tracking</span>
            </h3>
            <p>
              After revising from the{" "}
              <Link href="/repeated-vault" className="text-[#1E3A2F] font-semibold underline underline-offset-2">
                4x Repeated Question Vault
              </Link>
              , estimate your target internal + external scores with our{" "}
              <Link href="/gpa" className="text-[#1E3A2F] font-semibold underline underline-offset-2">
                SRM GPA &amp; CGPA Calculator
              </Link>
              , check official grade boundaries on the{" "}
              <Link href="/grades" className="text-[#1E3A2F] font-semibold underline underline-offset-2">
                Grading Scale
              </Link>
              , or read practical{" "}
              <Link href="/blog" className="text-[#1E3A2F] font-semibold underline underline-offset-2">
                Exam Strategy Guides
              </Link>
              .
            </p>
          </div>
        </div>
      </div>
    </section>
  );
}
