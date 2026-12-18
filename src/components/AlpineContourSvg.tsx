"use client";

import React from "react";

/**
 * Subtle, non-interactive vector topographic contour lines for #1A3A2A Alpine Green sections.
 */
export default function AlpineContourSvg({
  className = "",
  stroke = "#E5C76B",
  opacity = 0.11,
}: {
  className?: string;
  stroke?: string;
  opacity?: number;
}) {
  return (
    <svg
      aria-hidden="true"
      viewBox="0 0 1200 600"
      preserveAspectRatio="xMidYMid slice"
      className={`pointer-events-none select-none absolute inset-0 w-full h-full ${className}`}
    >
      <g
        fill="none"
        stroke={stroke}
        strokeWidth="1.15"
        strokeOpacity={opacity}
      >
        <path d="M-80 140 C 140 60, 310 210, 520 120 S 880 30, 1280 130" />
        <path d="M-80 185 C 155 100, 325 245, 535 160 S 890 75, 1280 175" />
        <path d="M-80 235 C 175 145, 345 280, 555 205 S 900 120, 1280 225" />
        <path d="M-80 290 C 195 195, 370 320, 580 250 S 915 170, 1280 275" />
        <path d="M-80 350 C 215 255, 395 365, 610 300 S 935 225, 1280 330" />
        <path d="M-80 415 C 240 315, 420 415, 640 355 S 960 285, 1280 390" />
        <path d="M-80 485 C 265 385, 450 470, 675 415 S 985 350, 1280 455" />
        <path d="M 160 640 C 290 500, 480 540, 710 475 S 1020 420, 1280 520" />
        <ellipse cx="940" cy="180" rx="165" ry="72" transform="rotate(-12 940 180)" />
        <ellipse cx="940" cy="180" rx="115" ry="48" transform="rotate(-12 940 180)" />
        <ellipse cx="940" cy="180" rx="68" ry="26" transform="rotate(-12 940 180)" />
        <ellipse cx="220" cy="430" rx="150" ry="62" transform="rotate(8 220 430)" />
        <ellipse cx="220" cy="430" rx="95" ry="38" transform="rotate(8 220 430)" />
      </g>
    </svg>
  );
}
