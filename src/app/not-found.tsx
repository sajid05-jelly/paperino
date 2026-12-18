import Link from 'next/link';
import { ArrowLeft } from 'lucide-react';

export default function NotFound() {
  return (
    <main
      className="relative min-h-[80vh] flex items-center justify-center overflow-hidden bg-transparent text-[#111827]"
    >
      {/* ── Main content ──────────────────────────────────────── */}
      <div className="relative z-10 flex flex-col items-center text-center px-6 gap-5">

        {/* 404 number */}
        <h1
          className="font-serif leading-none select-none text-[#1E3A2F]"
          style={{
            fontSize: 'clamp(7rem, 20vw, 11.25rem)',
          }}
        >
          404
        </h1>

        {/* Heading */}
        <h2 className="font-serif text-3xl text-[#111827] -mt-2">
          Page Not Found
        </h2>

        {/* Subtitle */}
        <p className="text-base text-[#52525B] max-w-md mx-auto">
          The page you&apos;re looking for could not be found on Paperino.
        </p>

        {/* CTA - return home */}
        <Link
          href="/"
          className="group mt-2 inline-flex items-center gap-2 rounded-lg px-6 py-3 font-medium bg-[#1E3A2F] hover:bg-[#142921] text-white text-sm transition-colors shadow-xs"
        >
          <ArrowLeft
            size={16}
            className="transition-transform duration-200 group-hover:-translate-x-1"
          />
          Return to Paperino
        </Link>

        {/* Secondary link */}
        <Link
          href="/courses"
          className="text-sm font-medium text-[#1E3A2F] hover:underline"
        >
          Browse Study Materials
        </Link>
      </div>

      {/* Keyframe for floating circles */}
      <style>{`
        @keyframes nf-bounce {
          0%, 100% { transform: translateY(0);     opacity: 0.7; }
          50%       { transform: translateY(-18px); opacity: 1;   }
        }
      `}</style>
    </main>
  );
}