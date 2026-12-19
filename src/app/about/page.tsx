"use client";

import { BookOpen, Target, Layers, Users, Heart, CheckCircle2 } from "lucide-react";

export default function AboutPage() {
  const sections = [
    {
      id: "what-is-paperino",
      title: "What is Paperino?",
      icon: <BookOpen className="text-[#1E3A2F]" size={20} />,
      content: (
        <p className="text-sm text-[#52525B] leading-relaxed">
          Paperino is a free academic platform built by and for students at SRM Institute of Science and Technology. It provides semester-wise study materials, previous year question papers, notes, GPA calculators, and other academic tools to help students prepare more effectively.
        </p>
      )
    },
    {
      id: "our-mission",
      title: "Our Mission",
      icon: <Target className="text-[#1E3A2F]" size={20} />,
      content: (
        <p className="text-sm text-[#52525B] leading-relaxed">
          To make quality academic resources freely accessible to every student. We believe no student should struggle to find notes, question papers, or study guidance for their courses.
        </p>
      )
    },
    {
      id: "what-we-offer",
      title: "What We Offer",
      icon: <Layers className="text-[#1E3A2F]" size={20} />,
      content: (
        <ul className="space-y-2.5 text-sm text-[#52525B]">
          <li className="flex items-center gap-2.5"><CheckCircle2 size={15} className="text-[#B8890D] shrink-0" /> Semester-wise study materials and notes</li>
          <li className="flex items-center gap-2.5"><CheckCircle2 size={15} className="text-[#B8890D] shrink-0" /> Previous year question papers (PYQs)</li>
          <li className="flex items-center gap-2.5"><CheckCircle2 size={15} className="text-[#B8890D] shrink-0" /> GPA and CGPA calculator</li>
          <li className="flex items-center gap-2.5"><CheckCircle2 size={15} className="text-[#B8890D] shrink-0" /> ATS resume analyzer</li>
          <li className="flex items-center gap-2.5"><CheckCircle2 size={15} className="text-[#B8890D] shrink-0" /> Repeated Q&amp;A &amp; PYQ study tools</li>
          <li className="flex items-center gap-2.5"><CheckCircle2 size={15} className="text-[#B8890D] shrink-0" /> Career &amp; internship readiness tools</li>
        </ul>
      )
    },
    {
      id: "built-by-students",
      title: "Built By Students",
      icon: <Users className="text-[#1E3A2F]" size={20} />,
      content: (
        <p className="text-sm text-[#52525B] leading-relaxed">
          Paperino is maintained by a dedicated team of engineering students and alumni who understand university academics firsthand. Every feature is crafted around real student workflows.
        </p>
      )
    },
    {
      id: "community-driven",
      title: "Community Driven",
      icon: <Heart className="text-[#1E3A2F]" size={20} />,
      content: (
        <p className="text-sm text-[#52525B] leading-relaxed">
          Our platform grows through student contributions. Anyone can suggest subjects, upload clean study notes, and help fellow students prepare with clarity.
        </p>
      )
    }
  ];

  return (
    <div className="min-h-screen bg-transparent text-[#111827] relative overflow-hidden pt-12 md:pt-16 pb-20 px-4 sm:px-8 lg:px-12 selection:bg-[#F0F4F2] selection:text-[#1E3A2F]">
      <div className="max-w-4xl mx-auto relative z-10">
        <div className="text-center mb-14">
          <p className="text-[11px] font-semibold uppercase tracking-[0.16em] bg-[linear-gradient(110deg,#9E7600_0%,#D4AF37_50%,#A67C00_100%)] bg-clip-text text-transparent mb-4">
            About Us
          </p>

          <h1 className="font-serif text-4xl md:text-6xl tracking-tight text-[#111827] mb-4 leading-tight">
            About{" "}
            <span className="italic inline-block pr-1.5 bg-[linear-gradient(120deg,#A67C00_0%,#E3B92B_32%,#F7D959_50%,#C89A0E_68%,#E8C33C_86%,#997000_100%)] bg-clip-text text-transparent">
              Paperino
            </span>
          </h1>

          <p className="text-base md:text-lg text-[#52525B] max-w-2xl mx-auto leading-relaxed">
            A student-built academic platform designed to simplify university study materials, exam preparation, and placement utilities.
          </p>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-6 mb-14">
          {sections.map((section, index) => (
            <div
              key={section.id}
              className={`alpine-feature-card rounded-2xl border border-[#E5E7EB] hover:border-[#1E3A2F] hover:ring-1 hover:ring-[#1E3A2F]/20 bg-[#FFFFFF] shadow-xs transition-all duration-200 p-7 flex flex-col ${index === sections.length - 1 ? "md:col-span-2" : ""}`}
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
