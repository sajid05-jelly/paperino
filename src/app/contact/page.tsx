"use client";

import { Mail, AlertCircle, BookOpen, Shield, Clock, Heart } from "lucide-react";

export default function ContactPage() {
  const sections = [
    {
      id: "email-support",
      title: "Email Support",
      icon: <Mail className="text-[#1E3A2F]" size={20} />,
      content: (
        <div className="text-sm text-[#52525B] leading-relaxed">
          <p className="mb-4">
            For general inquiries, feedback, or support requests, email us at paperino.study@gmail.com.
          </p>
          <a
            href="https://mail.google.com/mail/?view=cm&fs=1&to=paperino.study@gmail.com&su=Paperino Support"
            target="_blank"
            rel="noopener noreferrer"
            className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl bg-[#1E3A2F] hover:bg-[#142921] text-white font-medium text-xs transition-colors w-full sm:w-auto justify-center shadow-xs"
          >
            <Mail size={15} className="pointer-events-none" />
            <span className="pointer-events-none">paperino.study@gmail.com</span>
          </a>
        </div>
      )
    },
    {
      id: "report-an-issue",
      title: "Report an Issue",
      icon: <AlertCircle className="text-[#1E3A2F]" size={20} />,
      content: (
        <p className="text-sm text-[#52525B] leading-relaxed">
          Found a bug or broken link? Let us know by sending feedback via the feedback button available on every page, or{" "}
          <a
            href="https://mail.google.com/mail/?view=cm&fs=1&to=paperino.study@gmail.com&su=Paperino Bug Report"
            target="_blank"
            rel="noopener noreferrer"
            className="text-[#1E3A2F] hover:text-[#B8890D] font-medium underline underline-offset-2 transition-colors"
          >
            email us directly
          </a>
          .
        </p>
      )
    },
    {
      id: "content-requests",
      title: "Content Requests",
      icon: <BookOpen className="text-[#1E3A2F]" size={20} />,
      content: (
        <p className="text-sm text-[#52525B] leading-relaxed">
          Need study materials for a specific subject? Use the &apos;Suggest a Subject&apos; feature available on course pages, or{" "}
          <a
            href="https://mail.google.com/mail/?view=cm&fs=1&to=paperino.study@gmail.com&su=Paperino Subject Request"
            target="_blank"
            rel="noopener noreferrer"
            className="text-[#1E3A2F] hover:text-[#B8890D] font-medium underline underline-offset-2 transition-colors"
          >
            email us
          </a>{" "}
          with your department, semester, and subject details.
        </p>
      )
    },
    {
      id: "data-privacy",
      title: "Data & Privacy",
      icon: <Shield className="text-[#1E3A2F]" size={20} />,
      content: (
        <p className="text-sm text-[#52525B] leading-relaxed">
          For data deletion requests or privacy-related concerns, contact us at{" "}
          <a
            href="https://mail.google.com/mail/?view=cm&fs=1&to=paperino.study@gmail.com&su=Paperino Privacy Request"
            target="_blank"
            rel="noopener noreferrer"
            className="text-[#1E3A2F] hover:text-[#B8890D] font-medium underline underline-offset-2 transition-colors"
          >
            paperino.study@gmail.com
          </a>
          . We take your privacy seriously and respond promptly.
        </p>
      )
    },
    {
      id: "response-time",
      title: "Response Time",
      icon: <Clock className="text-[#1E3A2F]" size={20} />,
      content: (
        <p className="text-sm text-[#52525B] leading-relaxed">
          We typically respond to emails within 24–48 hours. For urgent academic resource requests, please mention{" "}
          <strong className="text-[#B8890D] font-semibold">&apos;Urgent&apos;</strong> in your email subject.
        </p>
      )
    }
  ];

  return (
    <div className="min-h-screen bg-transparent text-[#111827] relative overflow-hidden pt-12 md:pt-16 pb-20 px-4 sm:px-8 lg:px-12 selection:bg-[#F0F4F2] selection:text-[#1E3A2F]">
      <div className="max-w-4xl mx-auto relative z-10">
        {/* Header Section */}
        <div className="text-center mb-14">
          <p className="text-[11px] font-semibold uppercase tracking-[0.16em] bg-[linear-gradient(110deg,#9E7600_0%,#D4AF37_50%,#A67C00_100%)] bg-clip-text text-transparent mb-4">
            Get in Touch
          </p>

          <h1 className="font-serif text-4xl md:text-6xl tracking-tight text-[#111827] mb-4 leading-tight">
            Contact{" "}
            <span className="italic inline-block pr-1.5 bg-[linear-gradient(120deg,#A67C00_0%,#E3B92B_32%,#F7D959_50%,#C89A0E_68%,#E8C33C_86%,#997000_100%)] bg-clip-text text-transparent">
              Us
            </span>
          </h1>

          <p className="text-base md:text-lg text-[#52525B] max-w-2xl mx-auto leading-relaxed">
            Have questions, feedback, or need support? Reach out to our academic team anytime.
          </p>
        </div>

        {/* Content Grid */}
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
