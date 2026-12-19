import { Metadata } from "next";
import Link from "next/link";
import { Megaphone, Mail, ShieldCheck, ArrowRight, Layout, CheckCircle2 } from "lucide-react";
import { getAbsoluteUrl } from "@/lib/siteConfig";

export const metadata: Metadata = {
  title: "Advertise With Us",
  description: "Promote your brand, educational programs, and developer tools directly to thousands of engineering students across SRM University and partner colleges on Paperino.",
  alternates: {
    canonical: getAbsoluteUrl("/advertise"),
  },
};

export default function AdvertisePage() {
  const placements = [
    {
      code: "AD 01",
      name: "Homepage Top Banner",
      ratio: "8:1 ratio (Desktop & Mobile)",
      desc: "Prime horizontal placement positioned immediately beneath the main navigation bar, greeting every visitor upon arrival.",
    },
    {
      code: "AD 02",
      name: "Homepage Featured Showcase",
      ratio: "3:1 or 4:1 ratio (Image & Video)",
      desc: "High-impact visual showcase below the semester stats, perfect for brand storytelling, product launches, or hackathon drives.",
    },
    {
      code: "AD 03",
      name: "Study Materials Grid Slot",
      ratio: "3.5:1 ratio",
      desc: "Non-intrusive placement integrated cleanly between subject material categories for contextual relevance.",
    },
    {
      code: "AD 04",
      name: "Desktop Sidebar Placement",
      ratio: "1:2 vertical ratio",
      desc: "Dedicated desktop sidebar position visible alongside course directories and catalog pages.",
    },
    {
      code: "AD 05",
      name: "Paperino Pulse Feed Placement",
      ratio: "3:1 ratio",
      desc: "Contextual showcase embedded inside the live opportunity feed among internships, hackathons, and announcements.",
    },
  ];

  return (
    <div className="min-h-screen bg-transparent text-[#111827] relative overflow-x-hidden pt-12 md:pt-16 pb-20 px-4 sm:px-8 lg:px-12 selection:bg-[#F0F4F2] selection:text-[#1E3A2F]">
      <div className="w-full max-w-5xl mx-auto relative z-10 space-y-14">
        {/* Header Hero */}
        <section className="text-center space-y-5 max-w-3xl mx-auto">
          <div className="inline-flex items-center gap-2 px-4 py-1.5 rounded-full border border-[#E5E7EB] bg-[#FFFFFF] text-xs shadow-xs">
            <Megaphone size={13} className="text-[#D4AF37]" />
            <span className="font-semibold uppercase tracking-widest bg-[linear-gradient(110deg,#9E7600_0%,#D4AF37_50%,#A67C00_100%)] bg-clip-text text-transparent">
              Direct Brand Partnerships
            </span>
          </div>

          <h1 className="font-serif text-4xl md:text-6xl text-[#111827] tracking-tight leading-tight">
            Connect Directly With <br />
            <span className="italic inline-block pr-1.5 bg-[linear-gradient(120deg,#A67C00_0%,#E3B92B_32%,#F7D959_50%,#C89A0E_68%,#E8C33C_86%,#997000_100%)] bg-clip-text text-transparent">
              Future Engineers
            </span>
          </h1>

          <p className="text-[#52525B] text-base md:text-lg leading-relaxed">
            Paperino provides educational institutions, tech startups, developer platforms, and student-focused brands
            with direct, curated sponsorship placements across our academic ecosystem.
          </p>

          <div className="pt-2 flex flex-wrap items-center justify-center gap-3.5">
            <a
              href="mailto:paperino.study@gmail.com?subject=Paperino%20Sponsorship%20Inquiry"
              className="inline-flex items-center gap-2 px-6 py-3 rounded-xl bg-[#1E3A2F] hover:bg-[#142921] text-white font-semibold text-sm shadow-xs transition-colors cursor-pointer"
            >
              <Mail size={16} />
              <span>Contact Sponsorship Team</span>
            </a>
            <Link
              href="/"
              className="inline-flex items-center gap-2 px-6 py-3 rounded-xl bg-[#FFFFFF] border border-[#E5E7EB] hover:border-[#1E3A2F] text-[#111827] hover:text-[#1E3A2F] font-semibold text-sm shadow-xs transition-colors"
            >
              <span>Explore Platform</span>
              <ArrowRight size={14} />
            </Link>
          </div>
        </section>

        {/* Available Placements Grid */}
        <section className="space-y-6">
          <div className="text-center space-y-2">
            <h2 className="font-serif text-3xl text-[#111827]">Curated Advertisement Placements</h2>
            <p className="text-xs md:text-sm text-[#52525B]">
              Every placement is engineered to preserve student reading flow while ensuring clear brand visibility.
            </p>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5">
            {placements.map((slot) => (
              <div
                key={slot.code}
                className="alpine-feature-card p-6 rounded-2xl border border-[#E5E7EB] border-t-4 border-t-[#1E3A2F] bg-[#FFFFFF] hover:border-[#1E3A2F] hover:ring-1 hover:ring-[#1E3A2F]/20 transition-all duration-200 shadow-xs flex flex-col justify-between group"
              >
                <div className="space-y-3">
                  <div className="flex items-center justify-between">
                    <span className="text-[10px] font-bold uppercase tracking-wider px-2.5 py-1 rounded-full bg-[#F0F4F2] text-[#1E3A2F] border border-[#E5E7EB]">
                      {slot.code}
                    </span>
                    <Layout size={16} className="text-[#52525B] group-hover:text-[#1E3A2F] transition-colors" />
                  </div>
                  <h3 className="font-serif text-xl text-[#111827] group-hover:text-[#1E3A2F] transition-colors">
                    {slot.name}
                  </h3>
                  <p className="text-xs text-[#52525B] leading-relaxed">{slot.desc}</p>
                </div>
                <div className="pt-4 mt-4 border-t border-[#E5E7EB] text-[11px] font-mono font-semibold text-[#B8890D]">
                  {slot.ratio}
                </div>
              </div>
            ))}
          </div>
        </section>

        {/* Editorial & Security Guidelines */}
        <section className="p-8 md:p-10 rounded-2xl border border-[#1E3A2F] bg-[#1E3A2F] text-white space-y-6 shadow-sm">
          <div className="flex items-center gap-3.5">
            <div className="w-11 h-11 rounded-xl bg-white/10 text-[#E5C76B] flex items-center justify-center border border-[#D4AF37]/40 shrink-0">
              <ShieldCheck size={20} />
            </div>
            <div>
              <h2 className="font-serif text-2xl text-white">Direct Sponsorship Standards</h2>
              <p className="text-xs text-white/75">We maintain uncompromising standards for our student community.</p>
            </div>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-6 text-xs">
            <div className="space-y-2 p-4 rounded-xl bg-white/5 border border-white/10">
              <div className="flex items-center gap-2 text-[#E5C76B] font-semibold">
                <CheckCircle2 size={15} />
                <span>Zero Third-Party Ad Networks</span>
              </div>
              <p className="text-white/80 leading-relaxed">
                We do not use invasive ad networks, popups, or tracking pixels. Every campaign is vetted and directly booked.
              </p>
            </div>

            <div className="space-y-2 p-4 rounded-xl bg-white/5 border border-white/10">
              <div className="flex items-center gap-2 text-[#E5C76B] font-semibold">
                <CheckCircle2 size={15} />
                <span>Educational Alignment</span>
              </div>
              <p className="text-white/80 leading-relaxed">
                Priority is granted to hackathons, student software discounts, internships, tech hiring, and academic tools.
              </p>
            </div>

            <div className="space-y-2 p-4 rounded-xl bg-white/5 border border-white/10">
              <div className="flex items-center gap-2 text-[#E5C76B] font-semibold">
                <CheckCircle2 size={15} />
                <span>Zero Page Layout Shift</span>
              </div>
              <p className="text-white/80 leading-relaxed">
                Placements are engineered with bounded aspect ratios so student reading and download flows remain frictionless.
              </p>
            </div>
          </div>

          <div className="pt-6 border-t border-white/15 flex flex-col sm:flex-row items-center justify-between gap-4">
            <div className="text-xs text-white/80 text-center sm:text-left">
              <span>Ready to book a sponsorship slot? Email us at </span>
              <a href="mailto:paperino.study@gmail.com" className="text-[#F7D959] font-semibold underline underline-offset-2">
                paperino.study@gmail.com
              </a>
            </div>
            <a
              href="mailto:paperino.study@gmail.com?subject=Paperino%20Sponsorship%20Inquiry"
              className="inline-flex items-center gap-2 px-5 py-2.5 rounded-xl bg-[#D4AF37] hover:bg-[#E5C76B] text-[#0F0F0F] font-semibold text-xs shadow-xs transition-colors shrink-0"
            >
              <Mail size={14} />
              <span>Inquire via Email</span>
            </a>
          </div>
        </section>
      </div>
    </div>
  );
}
