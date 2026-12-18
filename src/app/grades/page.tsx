import React from "react";
import type { Metadata } from "next";
import { getAbsoluteUrl } from "@/lib/siteConfig";

export const metadata: Metadata = {
  title: "University Grading System & Grade Points",
  description:
    "Reference table for SRM University grading scale, minimum/maximum percentage thresholds, and result classifications on Paperino.",
  robots: {
    index: true,
    follow: true,
  },
  alternates: {
    canonical: getAbsoluteUrl("/grades"),
  },
};

export default function GradesPage() {
  const gradesData = [
    { grade: "O", min: "91.00", max: "Above", result: "PASS" },
    { grade: "A+", min: "81.00", max: "Above", result: "PASS" },
    { grade: "A", min: "71.00", max: "Above", result: "PASS" },
    { grade: "B+", min: "61.00", max: "Above", result: "PASS" },
    { grade: "B", min: "56.00", max: "Above", result: "PASS" },
    { grade: "C", min: "50.00", max: "Above", result: "PASS" },
    { grade: "Ab", min: "0.00", max: "100.00", result: "INCOMPLETE" },
    { grade: "*", min: "0.00", max: "100.00", result: "WITHHELD" },
    { grade: "I", min: "0.00", max: "100.00", result: "FAIL" },
    { grade: "W", min: "0.00", max: "100.00", result: "FAIL" },
    { grade: "F", min: "0.00", max: "Below 50", result: "FAIL" },
  ];

  return (
    <div className="max-w-4xl mx-auto px-4 sm:px-6 py-12 md:py-16 bg-transparent text-[#111827]">
      <div className="text-center mb-10 md:mb-12">
        <h1 className="font-serif text-4xl md:text-5xl text-[#111827] mb-3 md:mb-4">Grading System</h1>
        <p className="text-[#52525B] text-sm md:text-base">Detailed breakdown of the university grading scale and criteria.</p>
      </div>

      <div className="bg-[#FFFFFF] border border-[#E5E7EB] rounded-2xl overflow-hidden shadow-xs">
        <div className="overflow-x-auto w-full">
          <table className="w-full text-left border-collapse table-auto">
            <thead>
              <tr className="border-b border-[#E5E7EB] bg-[#F0F4F2]">
                <th className="py-4 px-3 sm:py-4 sm:px-6 font-semibold text-[#1E3A2F] text-sm sm:text-base">Grade</th>
                <th className="py-4 px-3 sm:py-4 sm:px-6 font-semibold text-[#1E3A2F] text-sm sm:text-base">Min.%</th>
                <th className="py-4 px-3 sm:py-4 sm:px-6 font-semibold text-[#1E3A2F] text-sm sm:text-base">Max%.</th>
                <th className="py-4 px-3 sm:py-4 sm:px-6 font-semibold text-[#1E3A2F] text-sm sm:text-base">Result</th>
              </tr>
            </thead>
            <tbody className="text-[#111827] font-medium text-xs sm:text-sm md:text-base">
              {gradesData.map((row, index) => (
                <tr key={index} className="border-b border-[#E5E7EB] hover:bg-[#FAFAFA] transition-colors">
                  <td className="py-3 px-3 sm:py-4 sm:px-6 font-semibold text-[#111827]">{row.grade}</td>
                  <td className="py-3 px-3 sm:py-4 sm:px-6 text-[#52525B]">{row.min}</td>
                  <td className="py-3 px-3 sm:py-4 sm:px-6 text-[#52525B]">{row.max}</td>
                  <td className="py-3 px-3 sm:py-4 sm:px-6">
                    <span className={`px-2.5 py-0.5 sm:px-3 sm:py-1 rounded-full text-[10px] sm:text-xs font-semibold uppercase tracking-wider whitespace-nowrap border ${
                      row.result === 'PASS' ? 'bg-[#F0F4F2] text-[#1E3A2F] border-[#1E3A2F]/15' :
                      row.result === 'FAIL' ? 'bg-red-50 text-red-700 border-red-200' :
                      'bg-amber-50 text-amber-800 border-amber-200'
                    }`}>
                      {row.result}
                    </span>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}