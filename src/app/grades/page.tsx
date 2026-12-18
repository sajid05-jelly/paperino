import React from "react";
import type { Metadata } from "next";
import Link from "next/link";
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

      <section className="mt-10 rounded-2xl bg-[#FFFFFF] border border-[#E5E7EB] p-6 sm:p-8 shadow-xs space-y-6">
        <div>
          <h2 className="font-serif text-2xl text-[#111827] mb-2">
            Understanding Grade Points, SGPA &amp; Result Codes
          </h2>
          <p className="text-sm text-[#52525B] leading-relaxed">
            In the choice-based credit system (CBCS) followed across B.Tech, MCA, MBA, and postgraduate regulations, each final percentage mark out of 100 maps to a letter grade and a corresponding 10-point grade value used to compute semester GPA (SGPA) and cumulative CGPA.
          </p>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-6 text-xs sm:text-sm text-[#52525B] leading-relaxed">
          <div className="space-y-2">
            <h3 className="font-semibold text-[#111827]">Letter Grade to Point Mapping</h3>
            <ul className="space-y-1.5 list-disc pl-4">
              <li><strong className="text-[#111827]">O (Outstanding):</strong> 10 Grade Points (91% and above)</li>
              <li><strong className="text-[#111827]">A+ (Excellent):</strong> 9 Grade Points (81% – 90%)</li>
              <li><strong className="text-[#111827]">A (Very Good):</strong> 8 Grade Points (71% – 80%)</li>
              <li><strong className="text-[#111827]">B+ (Good):</strong> 7 Grade Points (61% – 70%)</li>
              <li><strong className="text-[#111827]">B (Above Average):</strong> 6 Grade Points (56% – 60%)</li>
              <li><strong className="text-[#111827]">C (Average Pass):</strong> 5 Grade Points (50% – 55%)</li>
            </ul>
          </div>

          <div className="space-y-2">
            <h3 className="font-semibold text-[#111827]">Minimum Pass &amp; Special Status Rules</h3>
            <p>
              To earn a passing grade (C or above), students must secure at least 50% overall aggregate combining continuous internal assessments (Cycle Tests, assignments, and lab records) and the end-semester university examination.
            </p>
            <p>
              Codes such as <strong className="text-[#111827]">Ab</strong> (Absent), <strong className="text-[#111827]">I</strong> (Incomplete / Detention), <strong className="text-[#111827]">W</strong> (Withdrawn), and <strong className="text-[#111827]">*</strong> (Result Withheld) carry 0 grade points until cleared in subsequent supplementary or arrear exams.
            </p>
            <p className="pt-1">
              Ready to compute your semester score? Try the{" "}
              <Link href="/gpa" className="text-[#1E3A2F] font-semibold underline underline-offset-2">
                Paperino SRM GPA &amp; CGPA Calculator
              </Link>{" "}
              or read our{" "}
              <Link href="/blog/how-to-score-9-cgpa-in-srm" className="text-[#1E3A2F] font-semibold underline underline-offset-2">
                9+ CGPA Strategy Guide
              </Link>
              .
            </p>
          </div>
        </div>
      </section>
    </div>
  );
}