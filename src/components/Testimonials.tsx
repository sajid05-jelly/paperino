"use client";

import { Star } from "lucide-react";

const REVIEWS = [
  { name: "Sanjay", text: "Paperino made finding PYQs and notes super easy before exams." },
  { name: "Mahalakshmi", text: "The UI feels premium and very student-friendly. Loved the experience." },
  { name: "Priya Dharshini", text: "ATS Analyzer and GPA tools are honestly very useful." },
  { name: "Sushmitha", text: "Best academic platform created for SRM students." },
  { name: "Daniel", text: "The clean editorial layout makes studying effortless." },
  { name: "Sajitha", text: "Paperino saves so much time searching for materials." },
  { name: "Lenin", text: "Very clean platform with useful semester resources." },
  { name: "Francis", text: "Leaderboard and contributor system is a great motivation." },
  { name: "Kanishka", text: "One of the most creative student platforms I’ve used." },
  { name: "Aravind", text: "PYQ Analyzer predictions were surprisingly helpful." },
  { name: "Keerthana", text: "Everything is organized semester-wise perfectly." },
  { name: "Naveen", text: "The contributor certificates idea is brilliant." },
  { name: "Harini", text: "Feels like a professional student ecosystem." },
  { name: "Vignesh", text: "The animations and UI quality are next level." },
  { name: "Deepika", text: "Paperino genuinely helps students prepare smarter." }
];

export default function Testimonials() {
  const row1 = REVIEWS.slice(0, 8);
  const row2 = REVIEWS.slice(8, 15);

  const TestimonialCard = ({ review }: { review: { name: string, text: string } }) => (
    <div className="w-[300px] md:w-[400px] shrink-0 p-6 md:p-7 rounded-2xl bg-[#FFFFFF] border border-[#E5E7EB] hover:border-gray-300 shadow-sm transition-colors duration-200 group relative overflow-hidden flex flex-col justify-between h-full">
      <div>
        <div className="flex items-center mb-5">
          <div className="flex gap-1 text-[#EAB308] rounded-full px-2.5 py-1 bg-[#FAFAFA] border border-[#E5E7EB]">
            {[1, 2, 3, 4, 5].map((star) => (
              <Star key={star} size={13} fill="currentColor" aria-hidden="true" />
            ))}
          </div>
        </div>
        
        <p className="text-[#111827] text-sm md:text-base leading-relaxed mb-6 relative z-10 font-normal">
          &ldquo;{review.text}&rdquo;
        </p>
      </div>
      
      <div className="flex items-center gap-3.5 relative z-10 mt-auto pt-4 border-t border-[#E5E7EB]">
        <div className="w-9 h-9 md:w-10 md:h-10 rounded-full bg-[#F0F4F2] border border-[#1E3A2F]/15 flex items-center justify-center text-[#1E3A2F] font-semibold text-sm shrink-0">
          {review.name[0]}
        </div>
        <div className="flex flex-col justify-center">
          <span className="font-medium text-[#111827] text-sm">{review.name}</span>
        </div>
      </div>
    </div>
  );

  return (
    <section className="w-screen relative py-20 md:py-28 overflow-hidden left-1/2 right-1/2 -ml-[50vw] -mr-[50vw] bg-transparent border-t border-[#E5E7EB]">
      {/* Header */}
      <div className="flex flex-col items-center text-center mb-14 px-6 relative z-10">
        <p className="text-[11px] font-semibold uppercase tracking-[0.16em] bg-[linear-gradient(110deg,#9E7600_0%,#D4AF37_50%,#A67C00_100%)] bg-clip-text text-transparent mb-3">
          Loved by Students
        </p>
        <h2 className="font-serif text-4xl md:text-5xl text-[#111827] tracking-tight leading-tight">
          See what students are <br className="hidden md:block" />
          <span className="italic inline-block pr-1.5 bg-[linear-gradient(120deg,#A67C00_0%,#E3B92B_32%,#F7D959_50%,#C89A0E_68%,#E8C33C_86%,#997000_100%)] bg-clip-text text-transparent">saying about Paperino</span>
        </h2>
      </div>

      {/* Marquee Animation Styles */}
      <style dangerouslySetInnerHTML={{__html: `
        @keyframes scroll-left {
          0% { transform: translateX(0); }
          100% { transform: translateX(-50%); }
        }
        @keyframes scroll-right {
          0% { transform: translateX(-50%); }
          100% { transform: translateX(0); }
        }
        .animate-marquee-left {
          animation: scroll-left 50s linear infinite;
          will-change: transform;
          transform: translateZ(0);
        }
        .animate-marquee-right {
          animation: scroll-right 60s linear infinite;
          will-change: transform;
          transform: translateZ(0);
        }
        .animate-marquee-left:hover, .animate-marquee-right:hover {
          animation-play-state: paused;
        }
      `}} />

      {/* Marquee Container */}
      <div className="testimonials-marquee-fade relative w-full overflow-hidden flex flex-col gap-5 md:gap-6 z-10 before:absolute before:left-0 before:top-0 before:bottom-0 before:w-6 md:before:w-24 lg:before:w-48 before:bg-gradient-to-r before:from-[#EEF1EB] before:to-transparent before:z-20 after:absolute after:right-0 after:top-0 after:bottom-0 after:w-6 md:after:w-24 lg:after:w-48 after:bg-gradient-to-l after:from-[#EEF1EB] after:to-transparent after:z-20">
        
        {/* Top Row - Scrolls Right */}
        <div className="flex w-max animate-marquee-right gap-6 md:gap-8 pr-6 md:pr-8 items-stretch">
          {[...row1, ...row1, ...row1, ...row1].map((review, i) => (
            <TestimonialCard key={`top-${i}`} review={review} />
          ))}
        </div>

        {/* Bottom Row - Scrolls Left */}
        <div className="hidden md:flex w-max animate-marquee-left gap-6 md:gap-8 pr-6 md:pr-8 items-stretch">
          {[...row2, ...row2, ...row2, ...row2].map((review, i) => (
            <TestimonialCard key={`bottom-${i}`} review={review} />
          ))}
        </div>

      </div>
    </section>
  );
}