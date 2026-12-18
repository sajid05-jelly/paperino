import Link from "next/link";
import { CalendarDays, Compass, ShieldCheck } from "lucide-react";

export default function PulseEditorialGuide() {
  return (
    <section
      aria-label="Paperino Pulse Campus Opportunities Guide"
      className="max-w-7xl mx-auto mt-14 px-4 sm:px-6 lg:px-10"
    >
      <div className="rounded-2xl border border-[#E5E7EB] bg-[#FFFFFF] p-6 sm:p-8 shadow-xs space-y-6">
        <div>
          <p className="text-[11px] font-semibold uppercase tracking-[0.16em] text-[#1E3A2F] mb-2">
            Student Feed Guide
          </p>
          <h2 className="font-serif text-2xl sm:text-3xl text-[#111827] tracking-tight mb-3">
            Navigating Internships, Hackathons &amp; Campus Announcements
          </h2>
          <p className="text-sm text-[#52525B] leading-relaxed">
            Paperino Pulse curates technical hackathons, summer internships, placement drives, workshops, and academic notices relevant to university students. Instead of losing registration deadlines inside crowded group chats, you can filter opportunities by category, inspect eligibility criteria, and bookmark events you plan to attend.
          </p>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
          <div className="rounded-xl border border-[#E5E7EB] bg-[#FAFAFA] p-5 space-y-2">
            <div className="flex items-center gap-2 text-sm font-semibold text-[#111827]">
              <Compass size={16} className="text-[#1E3A2F]" />
              <span>Category Filtering &amp; Deadlines</span>
            </div>
            <p className="text-xs text-[#52525B] leading-relaxed">
              Switch between Internships, Hackathons, Workshops, Placements, and Campus Events to prioritize immediate deadlines. Expired notices are cleanly separated under Out of Date so active drives stand out first.
            </p>
          </div>

          <div className="rounded-xl border border-[#E5E7EB] bg-[#FAFAFA] p-5 space-y-2">
            <div className="flex items-center gap-2 text-sm font-semibold text-[#111827]">
              <ShieldCheck size={16} className="text-[#1E3A2F]" />
              <span>Source &amp; Eligibility Verification</span>
            </div>
            <p className="text-xs text-[#52525B] leading-relaxed">
              Always review team size, registration fee status, location/mode (online vs. on-campus), and official organizer links directly inside each notice card before submitting personal academic details.
            </p>
          </div>

          <div className="rounded-xl border border-[#E5E7EB] bg-[#FAFAFA] p-5 space-y-2">
            <div className="flex items-center gap-2 text-sm font-semibold text-[#111827]">
              <CalendarDays size={16} className="text-[#1E3A2F]" />
              <span>Placement &amp; Exam Preparation</span>
            </div>
            <p className="text-xs text-[#52525B] leading-relaxed">
              Preparing for upcoming technical drives? Combine campus updates with our{" "}
              <Link href="/blog/srm-campus-placement-dsa-and-projects-roadmap" className="text-[#1E3A2F] font-semibold underline underline-offset-2">
                Campus Placement Roadmap
              </Link>{" "}
              and free{" "}
              <Link href="/courses" className="text-[#1E3A2F] font-semibold underline underline-offset-2">
                Subject Notes &amp; PYQs
              </Link>
              .
            </p>
          </div>
        </div>
      </div>
    </section>
  );
}
