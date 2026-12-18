"use client";

import { useState } from "react";
import Link from "next/link";
import { Search, Book, Building2, Calendar } from "lucide-react";
import { getSubjectSeoPath } from "@/lib/seoUtils";

export default function GlobalSubjectSearch({ 
  subjects, 
  departments,
  baseRoute = "/courses"
}: { 
  subjects: any[], 
  departments: any[],
  baseRoute?: string
}) {
  const [searchQuery, setSearchQuery] = useState("");

  const searchLower = searchQuery.toLowerCase().trim();
  
  const matchedSubjects = searchLower
    ? subjects.filter((s) => {
        const deptLower = String(s.departmentId || "").toLowerCase();
        const uniLower = String((s as any).university || "").toLowerCase();
        if (deptLower.includes("anna") || uniLower.includes("anna")) return false;
        return (
          s.name.toLowerCase().includes(searchLower) ||
          (s.code || "").toLowerCase().includes(searchLower)
        );
      })
    : [];

  return (
    <div className="w-full">
      <div className="relative flex-1 w-full max-w-3xl mx-auto group mb-8">
        <div className="relative flex items-center bg-[#FFFFFF] border border-[#E5E7EB] group-focus-within:border-[#1E3A2F] rounded-xl p-1.5 shadow-xs transition-colors">
          <div className="pl-3.5 pr-2 text-[#52525B] group-focus-within:text-[#1E3A2F] transition-colors">
            <Search size={18} />
          </div>
          <input 
            type="text" 
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            placeholder="Search subjects (e.g. Engineering Mathematics)..." 
            className="w-full bg-transparent border-none text-[#111827] focus:ring-0 focus:outline-none placeholder-[#52525B] text-sm py-2 px-2"
          />
        </div>
      </div>

      {searchLower && (
        <div className="mb-12">
          <h3 className="font-serif text-2xl text-[#111827] mb-6">Subject Search Results</h3>
          {matchedSubjects.length > 0 ? (
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-5">
              {matchedSubjects.map((sub, i) => {
                const deptName = departments.find(d => d.id === sub.departmentId)?.name || sub.departmentId;
                const linkHref = getSubjectSeoPath(sub);
                  
                return (
                  <Link key={`${sub.departmentId}-${sub.semesterId}-${sub.id}-${i}`} href={linkHref} prefetch={false}>
                    <div className="p-6 rounded-2xl bg-[#FFFFFF] group cursor-pointer h-full flex flex-col justify-between min-h-[160px] relative overflow-hidden border border-[#E5E7EB] hover:border-[#1E3A2F] hover:ring-1 hover:ring-[#1E3A2F]/20 shadow-xs transition-all">
                      <div className="flex items-center justify-between mb-4 relative z-10">
                        <div className="w-10 h-10 rounded-xl bg-[#F0F4F2] border border-[#1E3A2F]/15 flex items-center justify-center text-[#1E3A2F] transition-colors">
                          <Book size={18} />
                        </div>
                      </div>
                      <div className="relative z-10">
                        {/* Department on Top */}
                        <div className="flex items-center gap-1.5 flex-wrap mb-2">
                          <span className="inline-flex items-center text-[11px] font-semibold text-[#1E3A2F] bg-[#F0F4F2] border border-[#1E3A2F]/15 px-2 py-0.5 rounded uppercase tracking-wider">
                            <Building2 size={11} className="mr-1 text-[#1E3A2F] shrink-0" /> {(deptName || sub.departmentId || "").toUpperCase()}
                          </span>
                        </div>
                        <h3 className="text-lg font-semibold text-[#111827] mb-2 tracking-tight">
                          {sub.name}
                        </h3>
                      </div>
                    </div>
                  </Link>
                );
              })}
            </div>
          ) : (
            <div className="text-center py-12 bg-[#FFFFFF] rounded-2xl border border-[#E5E7EB] shadow-xs">
              <Search size={32} className="mx-auto text-[#52525B] mb-4 opacity-70" />
              <h3 className="text-lg font-medium text-[#111827] mb-2">No subjects found</h3>
              <p className="text-[#52525B] text-sm">We couldn&apos;t find any subjects matching &ldquo;{searchQuery}&rdquo;.</p>
            </div>
          )}
        </div>
      )}
    </div>
  );
}
