"use client";

import { MessageCircle } from "lucide-react";

export default function FloatingFeedback() {
  
  return (
    <div className="fixed bottom-6 md:bottom-12 right-4 md:right-8 z-[9999] flex flex-col items-center gap-3">
      <a
        href="https://mail.google.com/mail/?view=cm&fs=1&to=paperino.study@gmail.com&su=Paperino%20Feedback"
        target="_blank"
        rel="noopener noreferrer"
        
        className="relative group w-12 h-12 md:w-14 md:h-14 rounded-full flex items-center justify-center transition-all duration-300 shadow-sm hover:shadow-md hover:scale-105 bg-[#FFFFFF] border border-[#E5E7EB] hover:border-[#1E3A2F] text-[#1E3A2F] hover:bg-[#F0F4F2] no-underline"
        title="Send Feedback"
      >
        <MessageCircle size={28} />
      </a>
    </div>
  );
}

