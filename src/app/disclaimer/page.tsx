"use client";

import { AlertTriangle, FileSearch, GraduationCap, ExternalLink, Compass, ShieldOff, Shield, Heart } from "lucide-react";

export default function DisclaimerPage() {
  const sections = [
    {
      id: "general-disclaimer",
      title: "1. General Disclaimer",
      icon: <AlertTriangle className="text-[#1E3A2F]" size={20} />,
      content: (
        <p className="text-sm text-[#52525B] leading-relaxed">
          Paperino is an independent student-built academic platform. It is not officially affiliated with, endorsed by, or operated by SRM Institute of Science and Technology. All university names and trademarks belong to their respective owners.
        </p>
      )
    },
    {
      id: "content-accuracy",
      title: "2. Content Accuracy",
      icon: <FileSearch className="text-[#1E3A2F]" size={20} />,
      content: (
        <p className="text-sm text-[#52525B] leading-relaxed">
          Study materials, notes, and question papers are contributed by students and compiled for exam preparation. While submissions are reviewed, Paperino does not guarantee completeness or currency. Always verify with official university sources.
        </p>
      )
    },
    {
      id: "academic-use-only",
      title: "3. Academic Use Only",
      icon: <GraduationCap className="text-[#1E3A2F]" size={20} />,
      content: (
        <p className="text-sm text-[#52525B] leading-relaxed">
          All content on Paperino is intended solely for personal academic preparation. Do not use materials for any commercial purpose or academic dishonesty.
        </p>
      )
    },
    {
      id: "third-party-links",
      title: "4. Third-Party Links",
      icon: <ExternalLink className="text-[#1E3A2F]" size={20} />,
      content: (
        <p className="text-sm text-[#52525B] leading-relaxed">
          Paperino may contain links to external websites or services. We are not responsible for the content, privacy practices, or availability of those external resources.
        </p>
      )
    },
    {
      id: "automated-study-tools",
      title: "5. Automated Study & Career Tools",
      icon: <Compass className="text-[#1E3A2F]" size={20} />,
      content: (
        <p className="text-sm text-[#52525B] leading-relaxed">
          Certain utilities such as the ATS resume checker and career readiness tools generate automated insights. Outputs are provided strictly as study and career guidance, not formal professional advice.
        </p>
      )
    },
    {
      id: "no-warranty",
      title: "6. No Warranty",
      icon: <ShieldOff className="text-[#1E3A2F]" size={20} />,
      content: (
        <p className="text-sm text-[#52525B] leading-relaxed">
          Paperino is provided on an as-is basis without warranties of any kind, express or implied. We do not warrant uninterrupted service or error-free availability. Use Paperino at your own discretion.
        </p>
      )
    }
  ];

  return (
    <div className="min-h-screen bg-transparent text-[#111827] relative overflow-hidden pt-12 md:pt-16 pb-20 px-4 sm:px-8 lg:px-12 selection:bg-[#F0F4F2] selection:text-[#1E3A2F]">
      <div className="max-w-4xl mx-auto relative z-10">
        <div className="text-center mb-14">
          <p className="text-[11px] font-semibold uppercase tracking-[0.16em] bg-[linear-gradient(110deg,#9E7600_0%,#D4AF37_50%,#A67C00_100%)] bg-clip-text text-transparent mb-4">
            Legal Notice
          </p>

          <h1 className="font-serif text-4xl md:text-6xl tracking-tight text-[#111827] mb-4 leading-tight">
            Platform{" "}
            <span className="italic inline-block pr-1.5 bg-[linear-gradient(120deg,#A67C00_0%,#E3B92B_32%,#F7D959_50%,#C89A0E_68%,#E8C33C_86%,#997000_100%)] bg-clip-text text-transparent">
              Disclaimer
            </span>
          </h1>

          <p className="text-base md:text-lg text-[#52525B] max-w-2xl mx-auto leading-relaxed">
            Important information about the use of Paperino and its academic resources.
          </p>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-6 mb-14">
          {sections.map((section) => (
            <div
              key={section.id}
              className="alpine-feature-card rounded-2xl border border-[#E5E7EB] hover:border-[#1E3A2F] hover:ring-1 hover:ring-[#1E3A2F]/20 bg-[#FFFFFF] shadow-xs transition-all duration-200 p-7 flex flex-col"
            >
              <div className="flex items-center gap-3.5 mb-4 pb-4 border-b border-[#E5E7EB]">
                <div className="w-11 h-11 rounded-xl bg-[#F0F4F2] border border-[#E5E7EB] flex items-center justify-center shrink-0">
                  {section.icon}
                </div>
                <h2 className="font-serif text-2xl text-[#111827] tracking-tight">{section.title}</h2>
              </div>
              <div className="flex-1">
                {section.content}
              </div>
            </div>
          ))}
        </div>

        <div className="w-full h-px bg-[#E5E7EB] mb-10" />

        <div className="flex flex-col items-center justify-center text-center">
          <div className="inline-flex items-center gap-2 px-5 py-2.5 rounded-full bg-[#FFFFFF] border border-[#E5E7EB] shadow-xs">
            <Heart className="w-4 h-4 text-[#D4AF37]" />
            <span className="text-xs font-medium text-[#52525B] tracking-wide">
              Built for students, structured for clarity.
            </span>
          </div>
        </div>
      </div>
    </div>
  );
}
