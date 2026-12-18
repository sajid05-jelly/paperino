'use client';

import { ChevronUp } from 'lucide-react';
import { useEffect, useState } from 'react';

export default function BackToTop() {
  const [visible, setVisible] = useState(false);

  useEffect(() => {
    let ticking = false;
    const handleScroll = () => {
      if (!ticking) {
        window.requestAnimationFrame(() => {
          setVisible(window.scrollY > 400);
          ticking = false;
        });
        ticking = true;
      }
    };

    // Set initial state in case page is already scrolled on mount
    handleScroll();

    window.addEventListener('scroll', handleScroll, { passive: true });
    return () => window.removeEventListener('scroll', handleScroll);
  }, []);

  const scrollToTop = () => {
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  return (
    <div
      className={[
        'fixed bottom-6 left-1/2 -translate-x-1/2 z-[9800]',
        'transition-all duration-300 ease-in-out',
        visible
          ? 'opacity-100 translate-y-0 pointer-events-auto'
          : 'opacity-0 translate-y-4 pointer-events-none',
      ].join(' ')}
    >
      <button
        onClick={scrollToTop}
        aria-label="Back to top"
        className={[
          // shape & spacing
          'flex items-center gap-1.5 px-4 py-2 rounded-full',
          // editorial surface
          'bg-[#FFFFFF]/95 backdrop-blur-md shadow-sm',
          // border & text
          'border border-[#E5E7EB] text-[#111827] text-xs font-semibold',
          // hover states
          'hover:border-[#1E3A2F] hover:text-[#1E3A2F]',
          'hover:shadow-md',
          // smooth transitions
          'transition-all duration-200 ease-in-out',
          // cursor
          'cursor-pointer select-none',
        ].join(' ')}
      >
        <ChevronUp size={14} strokeWidth={2.5} aria-hidden="true" />
        <span>Top</span>
      </button>
    </div>
  );
}
