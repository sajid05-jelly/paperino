"use client";

import { Shield, Database, Lock, Eye, CheckCircle2, Cloud, Layers, Mail, FileText, Heart } from "lucide-react";

export default function PrivacyPolicyPage() {
  const sections = [
    {
      id: "information-we-collect",
      title: "1. Information We Collect",
      icon: <Database className="text-[#1E3A2F]" size={20} />,
      content: (
        <ul className="space-y-2.5 text-sm text-[#52525B]">
          <li className="flex items-center gap-2.5"><CheckCircle2 size={15} className="text-[#B8890D] shrink-0" /> Name</li>
          <li className="flex items-center gap-2.5"><CheckCircle2 size={15} className="text-[#B8890D] shrink-0" /> Email address</li>
          <li className="flex items-center gap-2.5"><CheckCircle2 size={15} className="text-[#B8890D] shrink-0" /> Uploaded study materials</li>
          <li className="flex items-center gap-2.5"><CheckCircle2 size={15} className="text-[#B8890D] shrink-0" /> Resume files for ATS analysis</li>
        </ul>
      )
    },
    {
      id: "how-we-use-information",
      title: "2. How We Use Information",
      icon: <Layers className="text-[#1E3A2F]" size={20} />,
      content: (
        <ul className="space-y-2.5 text-sm text-[#52525B]">
          <li className="flex items-center gap-2.5"><CheckCircle2 size={15} className="text-[#B8890D] shrink-0" /> Improve student experience</li>
          <li className="flex items-center gap-2.5"><CheckCircle2 size={15} className="text-[#B8890D] shrink-0" /> Provide ATS analysis</li>
          <li className="flex items-center gap-2.5"><CheckCircle2 size={15} className="text-[#B8890D] shrink-0" /> Manage admin access</li>
          <li className="flex items-center gap-2.5"><CheckCircle2 size={15} className="text-[#B8890D] shrink-0" /> Enhance website features</li>
        </ul>
      )
    },
    {
      id: "resume-file-privacy",
      title: "3. Resume & File Privacy",
      icon: <FileText className="text-[#1E3A2F]" size={20} />,
      content: (
        <p className="text-sm text-[#52525B] leading-relaxed">
          Uploaded resumes and files are used exclusively for automated ATS resume checks and PYQ tools and are{" "}
          <strong className="text-[#111827]">never shared publicly</strong> or stored long-term.
        </p>
      )
    },
    {
      id: "google-authentication",
      title: "4. Google Authentication",
      icon: <Lock className="text-[#1E3A2F]" size={20} />,
      content: (
        <p className="text-sm text-[#52525B] leading-relaxed">
          Paperino uses secure Google Sign-In authentication. We do not store your passwords.
        </p>
      )
    },
    {
      id: "student-platform-notice",
      title: "5. Student Platform Notice",
      icon: <Shield className="text-[#1E3A2F]" size={20} />,
      content: (
        <p className="text-sm text-[#52525B] leading-relaxed">
          Paperino is built for university students to simplify academic preparation, GPA tracking, and resource access.
        </p>
      )
    },
    {
      id: "data-security",
      title: "6. Data Security",
      icon: <Eye className="text-[#1E3A2F]" size={20} />,
      content: (
        <p className="text-sm text-[#52525B] leading-relaxed">
          We implement secure authentication flows and strict database access rules to protect your information against unauthorized access.
        </p>
      )
    },
    {
      id: "third-party-services",
      title: "7. Third-Party Services",
      icon: <Cloud className="text-[#1E3A2F]" size={20} />,
      content: (
        <div className="text-sm text-[#52525B]">
          <p className="mb-3">Paperino may securely interface with:</p>
          <ul className="space-y-2.5">
            <li className="flex items-center gap-2.5"><CheckCircle2 size={15} className="text-[#B8890D] shrink-0" /> Firebase</li>
            <li className="flex items-center gap-2.5"><CheckCircle2 size={15} className="text-[#B8890D] shrink-0" /> Automated Document Processing Services</li>
            <li className="flex items-center gap-2.5"><CheckCircle2 size={15} className="text-[#B8890D] shrink-0" /> Google Authentication</li>
            <li className="flex items-center gap-2.5"><CheckCircle2 size={15} className="text-[#B8890D] shrink-0" /> Google AdSense &amp; Analytics</li>
          </ul>
        </div>
      )
    },
    {
      id: "cookies-and-advertising",
      title: "8. Cookies & Google Advertising",
      icon: <Eye className="text-[#1E3A2F]" size={20} />,
      content: (
        <div className="text-sm text-[#52525B] leading-relaxed space-y-3">
          <p>
            Paperino uses cookies and similar storage technologies to maintain sessions, remember your preferences, and support platform operations.
          </p>
          <p>
            Third-party vendors, including <strong className="text-[#111827]">Google AdSense</strong>, use cookies to serve ads based on your prior visits to Paperino or other websites on the internet. Google&apos;s use of advertising cookies enables it and its partners to serve personalized ads based on browsing patterns.
          </p>
          <p>
            You may opt out of personalized advertising at any time by visiting{" "}
            <a
              href="https://adssettings.google.com"
              target="_blank"
              rel="noopener noreferrer"
              className="text-[#1E3A2F] hover:text-[#B8890D] font-medium underline underline-offset-2"
            >
              Google Ads Settings
            </a>{" "}
            or by visiting{" "}
            <a
              href="https://www.aboutads.info"
              target="_blank"
              rel="noopener noreferrer"
              className="text-[#1E3A2F] hover:text-[#B8890D] font-medium underline underline-offset-2"
            >
              aboutads.info
            </a>
            .
          </p>
        </div>
      )
    },
    {
      id: "contact",
      title: "9. Contact",
      icon: <Mail className="text-[#1E3A2F]" size={20} />,
      content: (
        <div className="text-sm text-[#52525B] leading-relaxed">
          <p className="mb-3">For support, data deletion requests, or other issues, please contact us:</p>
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
    }
  ];

  return (
    <div className="min-h-screen bg-transparent text-[#111827] relative overflow-hidden pt-12 md:pt-16 pb-20 px-4 sm:px-8 lg:px-12 selection:bg-[#F0F4F2] selection:text-[#1E3A2F]">
      <div className="max-w-4xl mx-auto relative z-10">
        <div className="text-center mb-14">
          <p className="text-[11px] font-semibold uppercase tracking-[0.16em] bg-[linear-gradient(110deg,#9E7600_0%,#D4AF37_50%,#A67C00_100%)] bg-clip-text text-transparent mb-4">
            Legal &amp; Transparency
          </p>

          <h1 className="font-serif text-4xl md:text-6xl tracking-tight text-[#111827] mb-4 leading-tight">
            Privacy{" "}
            <span className="italic inline-block pr-1.5 bg-[linear-gradient(120deg,#A67C00_0%,#E3B92B_32%,#F7D959_50%,#C89A0E_68%,#E8C33C_86%,#997000_100%)] bg-clip-text text-transparent">
              Policy
            </span>
          </h1>

          <p className="text-base md:text-lg text-[#52525B] max-w-2xl mx-auto leading-relaxed">
            Your privacy and data security matter to us. We are committed to protecting your personal information.
          </p>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-6 mb-14">
          {sections.map((section, index) => (
            <div
              key={section.id}
              className={`alpine-feature-card rounded-2xl border border-[#E5E7EB] hover:border-[#1E3A2F] hover:ring-1 hover:ring-[#1E3A2F]/20 bg-[#FFFFFF] shadow-xs transition-all duration-200 p-7 flex flex-col ${index === 7 || index === sections.length - 1 ? "md:col-span-2" : ""}`}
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
