"use client";

import { Mail, Code2, Cpu, Globe, Library, BookOpen, Megaphone } from "lucide-react";
import Image from "next/image";

// Inline Brand SVGs
const GithubIcon = ({ className }: { className?: string }) => (
  <svg viewBox="0 0 24 24" fill="currentColor" stroke="none" className={`w-5 h-5 ${className}`}>
    <path d="M12 2C6.477 2 2 6.477 2 12c0 4.42 2.865 8.166 6.839 9.489.5.092.682-.217.682-.482 0-.237-.008-.866-.013-1.7-2.782.603-3.369-1.34-3.369-1.34-.454-1.156-1.11-1.462-1.11-1.462-.908-.62.069-.608.069-.608 1.003.07 1.531 1.03 1.531 1.03.892 1.529 2.341 1.087 2.91.831.092-.646.35-1.086.636-1.336-2.22-.253-4.555-1.11-4.555-4.943 0-1.091.39-1.984 1.03-2.682-.103-.253-.447-1.27.098-2.646 0 0 .84-.269 2.75 1.025A9.578 9.578 0 0112 6.836c.85.004 1.705.114 2.504.336 1.909-1.294 2.747-1.025 2.747-1.025.546 1.376.202 2.394.1 2.646.64.699 1.026 1.591 1.026 2.682 0 3.841-2.337 4.687-4.565 4.935.359.309.678.919.678 1.852 0 1.336-.012 2.415-.012 2.743 0 .267.18.578.688.48C19.138 20.161 22 16.418 22 12c0-5.523-4.477-10-10-10z" />
  </svg>
);

const LinkedinIcon = ({ className }: { className?: string }) => (
  <svg viewBox="0 0 24 24" fill="currentColor" stroke="none" className={`w-5 h-5 ${className}`}>
    <path d="M20.447 20.452h-3.554v-5.569c0-1.328-.027-3.037-1.852-3.037-1.853 0-2.136 1.445-2.136 2.939v5.667H9.351V9h3.414v1.561h.046c.477-.9 1.637-1.85 3.37-1.85 3.601 0 4.267 2.37 4.267 5.455v6.286zM5.337 7.433c-1.144 0-2.063-.926-2.063-2.065 0-1.138.92-2.063 2.063-2.063 1.14 0 2.064.925 2.064 2.063 0 1.139-.925 2.065-2.064 2.065zm1.782 13.019H3.555V9h3.564v11.452zM22.225 0H1.771C.792 0 0 .774 0 1.729v20.542C0 23.227.792 24 1.771 24h20.451C23.2 24 24 23.227 24 22.271V1.729C24 .774 23.2 0 22.222 0h.003z"/>
  </svg>
);

const InstagramIcon = ({ className }: { className?: string }) => (
  <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" className={`w-5 h-5 ${className}`}>
    <rect x="2" y="2" width="20" height="20" rx="5" ry="5"></rect>
    <path d="M16 11.37A4 4 0 1 1 12.63 8 4 4 0 0 1 16 11.37z"></path>
    <line x1="17.5" y1="6.5" x2="17.51" y2="6.5"></line>
  </svg>
);

export default function DeveloperPage() {
  return (
    <div className="bg-transparent text-[#111827] relative overflow-hidden pt-12 md:pt-16 pb-16 px-4 sm:px-8 lg:px-12 selection:bg-[#F0F4F2] selection:text-[#1E3A2F]">
      <div className="max-w-5xl mx-auto relative z-10">
        
        {/* --- MAIN DEVELOPER SECTION --- */}
        <div className="flex flex-col items-center justify-center mb-16 animate-in fade-in slide-in-from-bottom-6 duration-500">
          
          <p className="text-[11px] font-semibold uppercase tracking-[0.16em] bg-[linear-gradient(110deg,#9E7600_0%,#D4AF37_50%,#A67C00_100%)] bg-clip-text text-transparent mb-4">
            Lead Developer
          </p>

          <div className="alpine-feature-card w-full max-w-2xl rounded-2xl border border-[#E5E7EB] hover:border-[#1E3A2F] hover:ring-1 hover:ring-[#1E3A2F]/20 bg-[#FFFFFF] shadow-xs transition-all duration-200">
            <div className="p-8 md:p-10 flex flex-col items-center text-center">
              
              {/* Profile Image */}
              <div className="relative w-28 h-28 md:w-32 md:h-32 mb-5 flex-shrink-0 mx-auto rounded-full p-1 bg-[linear-gradient(135deg,#D4AF37_0%,#F7D959_50%,#A67C00_100%)]">
                <div className="w-full h-full bg-[#FFFFFF] rounded-full overflow-hidden border-2 border-[#FFFFFF]">
                  <img 
                    src="/developer-profile.png" 
                    alt="Developer Profile"
                    onError={(e) => { e.currentTarget.src = "/developer-profile.jpeg"; }}
                    className="w-full h-full object-cover object-center rounded-full" 
                  />
                </div>
              </div>

              <h1 className="font-serif text-3xl md:text-5xl tracking-tight text-[#111827] mb-2 leading-tight">
                S. Mohamed{" "}
                <span className="italic inline-block pr-1.5 bg-[linear-gradient(120deg,#A67C00_0%,#E3B92B_32%,#F7D959_50%,#C89A0E_68%,#E8C33C_86%,#997000_100%)] bg-clip-text text-transparent">
                  Sajid
                </span>
              </h1>
              
              <p className="text-xs font-semibold text-[#52525B] tracking-[0.16em] uppercase mb-5">
                B.Tech Computer Science
              </p>

              <p className="text-lg md:text-xl font-serif italic text-[#1E3A2F] tracking-wide mb-8">
                &ldquo;Conquer for all works&rdquo;
              </p>

              <div className="w-full max-w-[200px] h-px bg-[#E5E7EB] mb-8" />

              {/* Social Icons */}
              <div className="flex flex-wrap items-center justify-center gap-3.5">
                <a href="https://github.com/sajid05-jelly" target="_blank" rel="noopener noreferrer" aria-label="GitHub" className="w-11 h-11 rounded-xl border border-[#E5E7EB] bg-[#FAFAFA] hover:border-[#1E3A2F] hover:text-[#1E3A2F] text-[#52525B] flex items-center justify-center transition-colors">
                  <GithubIcon className="w-5 h-5" />
                </a>
                <a href="https://www.linkedin.com/in/s-mohamed-sajid-50397933b/" target="_blank" rel="noopener noreferrer" aria-label="LinkedIn" className="w-11 h-11 rounded-xl border border-[#E5E7EB] bg-[#FAFAFA] hover:border-[#1E3A2F] hover:text-[#1E3A2F] text-[#52525B] flex items-center justify-center transition-colors">
                  <LinkedinIcon className="w-5 h-5" />
                </a>
                <a href="https://www.instagram.com/vibe_x_sajii/" target="_blank" rel="noopener noreferrer" aria-label="Instagram" className="w-11 h-11 rounded-xl border border-[#E5E7EB] bg-[#FAFAFA] hover:border-[#1E3A2F] hover:text-[#1E3A2F] text-[#52525B] flex items-center justify-center transition-colors">
                  <InstagramIcon className="w-5 h-5" />
                </a>
                <a
                  href="https://mail.google.com/mail/?view=cm&fs=1&to=mohamedsajid.sa@gmail.com&su=Contacting the Developer"
                  target="_blank"
                  rel="noopener noreferrer"
                  aria-label="Email Developer"
                  className="w-11 h-11 rounded-xl border border-[#E5E7EB] bg-[#FAFAFA] hover:border-[#1E3A2F] hover:text-[#1E3A2F] text-[#52525B] flex items-center justify-center transition-colors"
                >
                  <Mail className="w-5 h-5" />
                </a>
              </div>

            </div>
          </div>
        </div>


        {/* --- COMMUNITY ADMINS SECTION --- */}
        <div className="mt-16 relative z-20">
          <div className="text-center mb-12">
            <h2 className="font-serif text-3xl md:text-5xl text-[#111827] mb-3 tracking-tight">
              Community{" "}
              <span className="italic inline-block pr-1.5 bg-[linear-gradient(120deg,#A67C00_0%,#E3B92B_32%,#F7D959_50%,#C89A0E_68%,#E8C33C_86%,#997000_100%)] bg-clip-text text-transparent">
                Admins
              </span>
            </h2>
            <p className="text-[#52525B] text-sm max-w-2xl mx-auto">
              The dedicated core team designing, managing, and scaling the Paperino ecosystem.
            </p>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
            
            {/* Admin 1 */}
            <div className="alpine-feature-card rounded-2xl border border-[#E5E7EB] hover:border-[#1E3A2F] hover:ring-1 hover:ring-[#1E3A2F]/20 bg-[#FFFFFF] p-8 flex flex-col items-center text-center shadow-xs transition-all">
              <div className="w-24 h-24 mb-5 rounded-full border-2 border-[#E5E7EB] overflow-hidden">
                <img 
                  src="/admin-photo.png" 
                  alt="Admin Profile"
                  className="w-full h-full object-cover object-center rounded-full" 
                />
              </div>
              
              <h3 className="text-lg font-semibold text-[#111827] mb-2">Sudha Lakshmi</h3>
              <p className="text-[10px] font-semibold text-[#1E3A2F] uppercase tracking-wider mb-6 inline-flex items-center justify-center gap-1.5 px-3 py-1 bg-[#F0F4F2] rounded-full border border-[#1E3A2F]/15">
                <Library size={12} /> Resource Manager
              </p>
              
              <div className="flex items-center gap-4 mt-auto">
                <a href="https://github.com/sudhalakshmi7205" target="_blank" rel="noopener noreferrer" className="text-[#52525B] hover:text-[#B8890D] transition-colors"><GithubIcon className="w-4 h-4" /></a>
                <a href="https://www.linkedin.com/in/sudha-lakshmi-826009333/" target="_blank" rel="noopener noreferrer" className="text-[#52525B] hover:text-[#B8890D] transition-colors"><LinkedinIcon className="w-4 h-4" /></a>
                <a href="https://www.instagram.com/quite_pretty_7?utm_source=ig_web_button_share_sheet&igsh=ZDNlZDc0MzIxNw==" target="_blank" rel="noopener noreferrer" className="text-[#52525B] hover:text-[#B8890D] transition-colors"><InstagramIcon className="w-4 h-4" /></a>
                <a href="https://mail.google.com/mail/?view=cm&fs=1&to=sudharajsekar2005@gmail.com&su=Contacting Sudha Lakshmi" target="_blank" rel="noopener noreferrer" className="text-[#52525B] hover:text-[#B8890D] transition-colors"><Mail className="w-4 h-4" /></a>
              </div>
            </div>

            {/* Admin 2 */}
            <div className="alpine-feature-card rounded-2xl border border-[#E5E7EB] hover:border-[#1E3A2F] hover:ring-1 hover:ring-[#1E3A2F]/20 bg-[#FFFFFF] p-8 flex flex-col items-center text-center shadow-xs transition-all">
              <div className="w-24 h-24 mb-5 rounded-full border-2 border-[#E5E7EB] overflow-hidden">
                <img 
                  src="/admin2-profile.png" 
                  alt="Admin Profile"
                  className="w-full h-full object-cover object-center rounded-full" 
                />
              </div>
              
              <h3 className="text-lg font-semibold text-[#111827] mb-2">Irfan Naseer</h3>
              <p className="text-[10px] font-semibold text-[#1E3A2F] uppercase tracking-wider mb-6 inline-flex items-center justify-center gap-1.5 px-3 py-1 bg-[#F0F4F2] rounded-full border border-[#1E3A2F]/15">
                <Megaphone size={12} /> Social &amp; Brand Administrator
              </p>
              
              <div className="flex items-center gap-4 mt-auto">
                <a href="https://github.com/IrfanNaseer27" target="_blank" rel="noopener noreferrer" className="text-[#52525B] hover:text-[#B8890D] transition-colors"><GithubIcon className="w-4 h-4" /></a>
                <a href="https://www.linkedin.com/in/irfan-naseer-30683b2b7?utm_source=share_via&utm_content=profile&utm_medium=member_android" target="_blank" rel="noopener noreferrer" className="text-[#52525B] hover:text-[#B8890D] transition-colors"><LinkedinIcon className="w-4 h-4" /></a>
                <a href="https://www.instagram.com/irfan_27_02?igsh=MWw5cGhsZGR6dmUzZg==" target="_blank" rel="noopener noreferrer" className="text-[#52525B] hover:text-[#B8890D] transition-colors"><InstagramIcon className="w-4 h-4" /></a>
                <a href="https://mail.google.com/mail/?view=cm&fs=1&to=irfanrahimansuntop@gmail.com&su=Contacting Irfan Naseer" target="_blank" rel="noopener noreferrer" className="text-[#52525B] hover:text-[#B8890D] transition-colors"><Mail className="w-4 h-4" /></a>
              </div>
            </div>

            {/* Admin 3 */}
            <div className="alpine-feature-card rounded-2xl border border-[#E5E7EB] hover:border-[#1E3A2F] hover:ring-1 hover:ring-[#1E3A2F]/20 bg-[#FFFFFF] p-8 flex flex-col items-center text-center shadow-xs transition-all">
              <div className="w-24 h-24 mb-5 rounded-full border-2 border-[#E5E7EB] overflow-hidden">
                <img 
                  src="/admin3-profile.PNG" 
                  alt="Admin Profile"
                  className="w-full h-full object-cover object-center rounded-full" 
                />
              </div>
              
              <h3 className="text-lg font-semibold text-[#111827] mb-2">Samuel Jebaraj</h3>
              <p className="text-[10px] font-semibold text-[#1E3A2F] uppercase tracking-wider mb-6 inline-flex items-center justify-center gap-1.5 px-3 py-1 bg-[#F0F4F2] rounded-full border border-[#1E3A2F]/15">
                <Globe size={12} /> Community
              </p>
              
              <div className="flex items-center gap-4 mt-auto">
                <a href="https://github.com/samuel8877" target="_blank" rel="noopener noreferrer" className="text-[#52525B] hover:text-[#B8890D] transition-colors"><GithubIcon className="w-4 h-4" /></a>
                <a href="https://www.linkedin.com/in/s-samuel-jebaraj-38396028b?utm_source=share_via&utm_content=profile&utm_medium=member_android" target="_blank" rel="noopener noreferrer" className="text-[#52525B] hover:text-[#B8890D] transition-colors"><LinkedinIcon className="w-4 h-4" /></a>
                <a href="https://www.instagram.com/sam_joel_77?igsh=bjdwbWMzcXVncHlx" target="_blank" rel="noopener noreferrer" className="text-[#52525B] hover:text-[#B8890D] transition-colors"><InstagramIcon className="w-4 h-4" /></a>
                <a href="https://mail.google.com/mail/?view=cm&fs=1&to=Ssamueljr51@gmail.com&su=Contacting Samuel Jebaraj" target="_blank" rel="noopener noreferrer" className="text-[#52525B] hover:text-[#B8890D] transition-colors"><Mail className="w-4 h-4" /></a>
              </div>
            </div>

          </div>
        </div>

        {/* Platform Vision & Architecture Story */}
        <div className="alpine-feature-card mt-14 max-w-4xl mx-auto rounded-2xl bg-[#FFFFFF] border border-[#E5E7EB] p-6 md:p-10 space-y-4 shadow-xs">
          <h2 className="font-serif text-2xl md:text-3xl text-[#111827]">About Building Paperino</h2>
          <p className="text-sm text-[#52525B] leading-relaxed">
            Paperino started at SRM Institute of Science and Technology to solve a practical everyday problem: scattered Google Drive folders, broken notes links, and unorganized previous year question papers during exam week. Together with our student contributors and resource managers, we structured semester-wise subjects, verified PYQs, a credit-weighted SRM GPA/CGPA calculator, and practical study and placement tools under one fast, free platform.
          </p>
          <p className="text-xs text-[#52525B] leading-relaxed">
            Have feedback, technical suggestions, or academic material contributions? Reach out via our Contact page or browse our engineering study guides to learn more about Paperino&apos;s mission.
          </p>
        </div>

      </div>
    </div>
  );
}