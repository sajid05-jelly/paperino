"use client";

import { useEffect } from "react";

export default function Error({
  error,
  reset,
}: {
  error: Error & { digest?: string };
  reset: () => void;
}) {
  useEffect(() => {
    console.error("[Paperino App Error Boundary]", error);
  }, [error]);

  return (
    <div className="min-h-[70vh] flex flex-col items-center justify-center px-4 text-center bg-transparent text-[#111827]">
      <div className="max-w-md w-full bg-[#FFFFFF] p-8 rounded-2xl border border-[#E5E7EB] shadow-sm space-y-5">
        <div className="w-12 h-12 mx-auto rounded-full bg-red-50 border border-red-200 flex items-center justify-center text-red-700 font-bold text-xl">
          !
        </div>
        <h2 className="font-serif text-2xl text-[#111827]">Something went wrong</h2>
        <p className="text-sm text-red-800 font-mono text-left bg-red-50 border border-red-200 p-3 rounded-lg overflow-auto max-h-32 mb-4">
          {error.message || "An unexpected error occurred."}
        </p>
        <p className="text-sm text-[#52525B]">
          Please take a screenshot of this error and share it.
        </p>
        <div className="flex gap-3 justify-center">
          <button
            onClick={() => reset()}
            className="px-5 py-2.5 rounded-lg bg-[#1E3A2F] hover:bg-[#142921] text-white font-medium text-sm transition-colors cursor-pointer shadow-xs"
          >
            Try Again
          </button>
          <button
            onClick={() => (window.location.href = "/")}
            className="px-5 py-2.5 rounded-lg bg-[#FFFFFF] hover:bg-[#FAFAFA] border border-[#E5E7EB] text-[#111827] font-medium text-sm transition-colors cursor-pointer shadow-xs"
          >
            Go Home
          </button>
        </div>
      </div>
    </div>
  );
}