import React from 'react';
import Image from 'next/image';

export function SantaLogoCap({ className = "" }: { className?: string }) {
  return (
    <svg
      viewBox="0 0 44 30"
      fill="none"
      aria-hidden="true"
      className={`pointer-events-none select-none ${className}`}
    >
      {/* Classic crimson cap cone draping slightly to the right */}
      <path
        d="M8 20 C10 9, 20 3, 29 6 C33 7.5, 36 11, 36 15.5 C32 14, 28 14.5, 25 19.5 Z"
        fill="#DC2626"
        stroke="#991B1B"
        strokeWidth="1.15"
        strokeLinejoin="round"
      />
      {/* Subtle festive fabric highlight */}
      <path
        d="M12.5 16.5 C14.5 10, 20.5 6.5, 26.5 7.5"
        stroke="#FCA5A5"
        strokeWidth="1.2"
        strokeLinecap="round"
        opacity="0.55"
      />
      {/* Hanging white pom-pom */}
      <circle
        cx="36.5"
        cy="15.5"
        r="3.8"
        fill="#FFFFFF"
        stroke="#D4D4D8"
        strokeWidth="1"
      />
      {/* Fluffy white fur brim */}
      <rect
        x="5.5"
        y="17.5"
        width="23.5"
        height="6.2"
        rx="3.1"
        fill="#FFFFFF"
        stroke="#D4D4D8"
        strokeWidth="1"
      />
    </svg>
  );
}

export default function Logo({ className = "" }: { className?: string }) {
  return (
    <Image 
      src="/logo-final.png" 
      alt="Paperino Logo" 
      width={128}
      height={128}
      quality={100}
      priority
      className={className}
      unoptimized={false}
    />
  );
}
