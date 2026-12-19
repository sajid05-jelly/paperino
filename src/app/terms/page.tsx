"use client";

import { FileText, Shield, Upload, Lock, User, AlertCircle, RefreshCw, Mail, Heart } from "lucide-react";

export default function TermsOfServicePage() {
  const sections = [
    {
      id: "acceptance-of-terms",
      title: "1. Acceptance of Terms",
      icon: <FileText className="text-[#1E3A2F]" size={20} />,
      content: (
        <p className="text-sm text-[#52525B] leading-relaxed">
          By accessing or using Paperino, you agree to be bound by these terms. If you do not agree, please do not use the platform.
        </p>
      )
    },
    {
      id: "use-of-service",
      title: "2. Use of Service",
      icon: <Shield className="text-[#1E3A2F]" size={20} />,
      content: (
        <p className="text-sm text-[#52525B] leading-relaxed">
          Paperino is a free academic resource platform. You may use it to access study materials, academic tools, and educational resources for personal, non-commercial academic purposes.
        </p>
      )
    },
    {
      id: "user-contributions",
      title: "3. User Contributions",
      icon: <Upload className="text-[#1E3A2F]" size={20} />,
      content: (
        <p className="text-sm text-[#52525B] leading-relaxed">
          Users may upload study materials and suggest subjects. By uploading content, you confirm that you have the right to share it and that it does not violate any copyright. Paperino reserves the right to review and remove uploaded content.
        </p>
      )
    },
    {
      id: "intellectual-property",
      title: "4. Intellectual Property",
      icon: <Lock className="text-[#1E3A2F]" size={20} />,
      content: (
        <p className="text-sm text-[#52525B] leading-relaxed">
          The Paperino platform design, branding, and original tools are the intellectual property of the Paperino team. Uploaded study materials remain the property of their respective authors.
        </p>
      )
    },
    {
      id: "account-responsibilities",
      title: "5. Account Responsibilities",
      icon: <User className="text-[#1E3A2F]" size={20} />,
      content: (
        <p className="text-sm text-[#52525B] leading-relaxed">
          You are responsible for maintaining the security of your account. Do not share your login credentials or use another user&apos;s account.
        </p>
      )
    },
    {
      id: "limitation-of-liability",
      title: "6. Limitation of Liability",
      icon: <AlertCircle className="text-[#1E3A2F]" size={20} />,
      content: (
        <p className="text-sm text-[#52525B] leading-relaxed">
          Paperino is provided as-is. While we strive to ensure accuracy, we do not guarantee that all study materials are error-free. Use materials as supplementary study aids.
        </p>
      )
    },
    {
      id: "modifications",
      title: "7. Modifications",
      icon: <RefreshCw className="text-[#1E3A2F]" size={20} />,
      content: (
        <p className="text-sm text-[#52525B] leading-relaxed">
          We may update these terms from time to time. Continued use of Paperino after changes constitutes acceptance of the updated terms.
        </p>
      )
    },
    {
      id: "contact",
      title: "8. Contact",
      icon: <Mail className="text-[#1E3A2F]" size={20} />,
      content: (
        <div className="text-sm text-[#52525B] leading-relaxed">
          <p className="mb-3">For questions about these terms, contact us at paperino.study@gmail.com.</p>
          <a
            href="https://mail.google.com/mail/?view=cm&fs=1&to=paperino.study@gmail.com&su=Paperino Terms of Service Inquiry"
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
          <div className="inline-flex items-center justify-center gap-2 px-4 py-1.5 rounded-full bg-[#FFFFFF] border border-[#E5E7EB] mb-6 shadow-xs">
            <FileText className="w-3.5 h-3.5 text-[#D4AF37]" />
            <span className="text-[11px] font-semibold uppercase tracking-widest bg-[linear-gradient(110deg,#9E7600_0%,#D4AF37_50%,#A67C00_100%)] bg-clip-text text-transparent">
              Legal
            </span>
          </div>

          <h1 className="font-serif text-4xl md:text-6xl tracking-tight text-[#111827] mb-4 leading-tight">
            Terms of{" "}
            <span className="italic inline-block pr-1.5 bg-[linear-gradient(120deg,#A67C00_0%,#E3B92B_32%,#F7D959_50%,#C89A0E_68%,#E8C33C_86%,#997000_100%)] bg-clip-text text-transparent">
              Service
            </span>
          </h1>

          <p className="text-base md:text-lg text-[#52525B] max-w-2xl mx-auto leading-relaxed">
            Please read these terms carefully before using Paperino.
          </p>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-6 mb-14">
          {sections.map((section, index) => (
            <div
              key={section.id}
              className={`alpine-feature-card rounded-2xl border border-[#E5E7EB] hover:border-[#1E3A2F] hover:ring-1 hover:ring-[#1E3A2F]/20 bg-[#FFFFFF] shadow-xs transition-all duration-200 p-7 flex flex-col ${index === 7 ? "md:col-span-2" : ""}`}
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
