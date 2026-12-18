"use client";

import { useState, useMemo, useEffect, useCallback } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { warmSubjectMaterials } from "@/lib/subjectPrefetch";
import { 
  Search, 
  Plus, 
  X, 
  BookOpen, 
  ChevronRight, 
  Loader2, 
  FileText,
  Building2,
  Repeat,
  ArrowLeft
} from "lucide-react";
import { useSubjects } from "@/context/SubjectsContext";
import AddSubjectModal from "@/components/AddSubjectModal";
import { getSubjectSeoPath } from "@/lib/seoUtils";
import PartnerSlot from "@/components/ads/PartnerSlot";
import AlpineContourSvg from "@/components/AlpineContourSvg";
import CoursesEditorialGuide from "@/components/CoursesEditorialGuide";

export default function CoursesPage() {
  const router = useRouter();
  const [searchQuery, setSearchQuery] = useState("");
  const [selectedUni, setSelectedUni] = useState<"srm" | null>(null);
  const [visibleCount, setVisibleCount] = useState(48);
  const [isAddModalOpen, setIsAddModalOpen] = useState(false);
  const { allSubjectsList, departments, loading, refreshSubjects } = useSubjects();

  useEffect(() => {
    if (typeof window !== "undefined") {
      const params = new URLSearchParams(window.location.search);
      if (params.get("uni") === "srm") setSelectedUni("srm");
    }
  }, []);

  const handleSelectSrm = () => {
    setSelectedUni("srm");
    if (typeof window !== "undefined") {
      const url = new URL(window.location.href);
      url.searchParams.set("uni", "srm");
      window.history.pushState({}, "", url.toString());
    }
  };

  const handleBackToUniversities = () => {
    setSelectedUni(null);
    setSearchQuery("");
    if (typeof window !== "undefined") {
      const url = new URL(window.location.href);
      url.searchParams.delete("uni");
      url.searchParams.delete("q");
      window.history.pushState({}, "", url.toString());
    }
  };

  // Load subjects catalog cleanly reusing client/CDN cache (mutations force-refresh via refreshSubjects(true))
  useEffect(() => {
    refreshSubjects(false);
  }, [refreshSubjects]);

  // Fast department name lookup map
  const deptMap = useMemo(() => {
    const map: Record<string, string> = {
      btech: "B.Tech",
      mca: "MCA",
      mba: "MBA",
      "me-cse": "M.E CSE",
      "me-se": "M.E Structural Engg",
    };
    if (Array.isArray(departments)) {
      departments.forEach((d) => {
        if (d && d.id && d.name) {
          map[d.id] = d.name;
        }
      });
    }
    return map;
  }, [departments]);

  // Restore search query from URL if present
  useEffect(() => {
    if (typeof window !== "undefined") {
      const urlParams = new URLSearchParams(window.location.search);
      const urlQuery = urlParams.get("q");
      if (urlQuery) {
        setSearchQuery(urlQuery);
      }
    }
  }, []);

  // Update search query and browser URL smoothly without sticky session lock
  const handleSearchChange = useCallback((val: string) => {
    setSearchQuery(val);
    setVisibleCount(48);
    if (typeof window !== "undefined") {
      const url = new URL(window.location.href);
      if (selectedUni) url.searchParams.set("uni", selectedUni);
      if (val.trim()) {
        url.searchParams.set("q", val.trim());
      } else {
        url.searchParams.delete("q");
      }
      window.history.replaceState({ ...window.history.state }, "", url.toString());
    }
  }, [selectedUni]);

  const handleClearSearch = useCallback(() => {
    setSearchQuery("");
    if (typeof window !== "undefined") {
      const url = new URL(window.location.href);
      url.searchParams.delete("q");
      window.history.replaceState({ ...window.history.state }, "", url.toString());
    }
  }, []);

  // Strictly isolate SRM subjects: never show Anna University subjects in SRM search or grid
  const srmSubjects = useMemo(() => {
    return allSubjectsList.filter((sub) => {
      const deptIdLower = String(sub.departmentId || "").toLowerCase();
      const deptNameLower = String(deptMap[sub.departmentId] || "").toLowerCase();
      const uniLower = String((sub as any).university || "").toLowerCase();
      return !deptIdLower.includes("anna") && !deptNameLower.includes("anna") && !uniLower.includes("anna");
    });
  }, [allSubjectsList, deptMap]);

  // Case-insensitive real-time search across SRM subject name, code, and id only
  const filteredSubjects = useMemo(() => {
    const searchLower = searchQuery.toLowerCase().trim();
    if (!searchLower) return srmSubjects;

    return srmSubjects.filter((sub) => {
      const nameMatch = (sub.name || "").toLowerCase().includes(searchLower);
      const codeMatch = (sub.code || "").toLowerCase().includes(searchLower);
      const idMatch = (sub.id || "").toLowerCase().includes(searchLower);
      return nameMatch || codeMatch || idMatch;
    });
  }, [srmSubjects, searchQuery]);

  // Keep DOM lightweight (48 cards initially) so clicking a subject transitions immediately without main-thread freeze
  const displayedSubjects = useMemo(() => {
    return filteredSubjects.slice(0, visibleCount);
  }, [filteredSubjects, visibleCount]);

  return (
    <div className="flex flex-col items-center w-full max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-12 relative min-h-[85vh] bg-transparent text-[#111827]">
      {/* Main Header & Flanking Ads Row */}
      <div className="w-full relative z-10 mb-8 sm:mb-10">
        <div className="flex items-center justify-center gap-4 lg:gap-6 xl:gap-8 w-full max-w-7xl mx-auto">
          {/* Left Flank Square Ad (Desktop lg+) */}
          <PartnerSlot
            placement="study_materials"
            className="hidden lg:block shrink-0 w-36 xl:w-44 2xl:w-48 aspect-square my-auto"
          />

          {/* Central Column: Main Header */}
          <div className="flex-1 w-full max-w-2xl xl:max-w-3xl mx-auto text-center">
            <p className="text-[11px] font-semibold uppercase tracking-[0.16em] text-[#52525B] mb-3.5">
              Study Materials Library · 2021 &amp; 2026 Regulations
            </p>
            <h1 className="font-serif text-4xl sm:text-5xl md:text-6xl text-[#111827] mb-4 tracking-tight leading-tight">
              All Subjects &amp; <span className="italic inline-block pr-1.5 bg-[linear-gradient(120deg,#A67C00_0%,#E3B92B_32%,#F7D959_50%,#C89A0E_68%,#E8C33C_86%,#997000_100%)] bg-clip-text text-transparent">Materials</span>
            </h1>
            <p className="text-[#52525B] text-sm sm:text-base font-normal leading-relaxed max-w-2xl mx-auto">
              Directly access previous year question papers (PYQs), lecture notes, and exam guides. We are actively uploading subjects and materials for both 2021 and the new 2026 Regulation.
            </p>
            <div className="mt-6 flex justify-center">
              <Link
                href="/repeated-vault"
                className="anna-gold-btn inline-flex items-center gap-2 px-5 py-2.5 rounded-lg bg-[linear-gradient(120deg,#A67C00_0%,#E3B92B_32%,#F7D959_50%,#C89A0E_68%,#E8C33C_86%,#997000_100%)] border border-[#A67C00]/45 hover:brightness-105 text-[#111827] text-xs sm:text-sm font-semibold shadow-xs transition-all cursor-pointer"
              >
                <Repeat size={15} />
                <span>4x Repeated Question Vault</span>
                <ChevronRight size={15} />
              </Link>
            </div>
          </div>

          {/* Right Flank Square Ad (Desktop lg+) */}
          <PartnerSlot
            placement="study_materials"
            className="hidden lg:block shrink-0 w-36 xl:w-44 2xl:w-48 aspect-square my-auto"
          />
        </div>
      </div>

      {/* Mobile AD 03 Square Showcase (Centered on screens < lg; returns null if no ad active) */}
      <PartnerSlot
        placement="study_materials"
        className="block lg:hidden w-44 sm:w-52 aspect-square mx-auto mb-6 relative z-10"
      />

      {!selectedUni && !searchQuery ? (
        <div className="w-full max-w-2xl mx-auto mb-16 relative z-10">
          <div className="grid grid-cols-1 gap-5">
            <button
              type="button"
              onClick={handleSelectSrm}
              className="group text-left rounded-2xl border border-[#E5E7EB] hover:border-[#1E3A2F] hover:ring-1 hover:ring-[#1E3A2F]/20 bg-[#FFFFFF] transition-all cursor-pointer shadow-xs"
            >
              <div className="h-full p-6 sm:p-7 flex flex-col justify-between gap-5">
                <div className="flex items-start gap-4">
                  <div className="w-12 h-12 rounded-xl bg-[#F0F4F2] border border-[#1E3A2F]/15 flex items-center justify-center shrink-0">
                    <Building2 size={22} className="text-[#1E3A2F]" />
                  </div>
                  <div>
                    <div className="flex items-center gap-2 mb-1.5">
                      <span className="text-[10px] font-semibold uppercase tracking-wider text-[#1E3A2F] bg-[#F0F4F2] border border-[#1E3A2F]/15 px-2.5 py-0.5 rounded">
                        SRM IST
                      </span>
                      <span className="text-[10px] text-emerald-700 font-medium bg-emerald-50 border border-emerald-200 px-2 py-0.5 rounded">
                        ● Active
                      </span>
                    </div>
                    <h2 className="text-xl font-semibold text-[#111827]">
                      SRM University
                    </h2>
                    <p className="text-xs sm:text-sm text-[#52525B] mt-1 leading-relaxed">
                      Access all SRM 2021 &amp; 2026 Regulation departments, semesters, PYQs, notes, and lab manuals.
                    </p>
                  </div>
                </div>
                <div className="flex items-center justify-end">
                  <span className="inline-flex items-center gap-1.5 px-4 py-2 rounded-lg bg-[#1E3A2F] group-hover:bg-[#142921] text-xs font-medium text-white transition-colors shadow-xs">
                    <span>Access Materials</span>
                    <ChevronRight size={14} className="group-hover:translate-x-0.5 transition-transform" />
                  </span>
                </div>
              </div>
            </button>
          </div>
        </div>
      ) : (
        <>
          <div className="w-full max-w-3xl mx-auto mb-4 relative z-10">
            <button
              type="button"
              onClick={handleBackToUniversities}
              className="inline-flex items-center gap-2 px-3.5 py-1.5 rounded-lg bg-[#FFFFFF] hover:bg-[#FAFAFA] border border-[#E5E7EB] text-xs font-medium text-[#111827] transition-colors cursor-pointer shadow-xs"
            >
              <ArrowLeft size={14} />
              <span>Back to Universities</span>
            </button>
          </div>

          {/* Search Bar & Add Subject Action Bar (Centered cleanly below heading section) */}
      <div className="w-full max-w-3xl mx-auto mb-10 relative z-10">
        <div className="flex flex-col sm:flex-row items-center gap-3">
          {/* Search Input Box */}
          <div className="relative flex-1 w-full">
            <Search className="absolute left-4 top-1/2 -translate-y-1/2 text-[#52525B] pointer-events-none" size={18} />
            <input
              type="text"
              value={searchQuery}
              onChange={(e) => handleSearchChange(e.target.value)}
              placeholder="Search any SRM subject by name or code (e.g. Python, Maths, 21CSE354T)..."
              className="w-full pl-11 pr-10 py-3 rounded-xl bg-[#FFFFFF] border border-[#E5E7EB] text-[#111827] placeholder-[#52525B] focus:outline-none focus:border-[#1E3A2F] text-sm transition-colors shadow-xs"
            />
            {searchQuery && (
              <button
                type="button"
                onClick={handleClearSearch}
                className="absolute right-3 top-1/2 -translate-y-1/2 text-[#52525B] hover:text-[#111827] p-1 rounded-full hover:bg-[#FAFAFA] transition-colors"
                aria-label="Clear search"
              >
                <X size={16} />
              </button>
            )}
          </div>

          {/* Add Subject Button */}
          <button
            type="button"
            onClick={() => setIsAddModalOpen(true)}
            className="w-full sm:w-auto shrink-0 flex items-center justify-center gap-2 px-5 py-3 rounded-xl bg-[#1E3A2F] hover:bg-[#142921] text-white font-medium text-sm transition-colors cursor-pointer whitespace-nowrap shadow-xs"
          >
            <Plus size={17} />
            <span>Add Subject</span>
          </button>
        </div>

        {/* Search status (shown only when searching) */}
        {searchQuery && (
          <div className="flex items-center justify-between text-xs text-[#52525B] mt-3 px-1 font-medium">
            <span>
              Matching &ldquo;{searchQuery}&rdquo; ({filteredSubjects.length} found)
            </span>
          </div>
        )}
      </div>

      {/* Content Section: Loading, Empty, or Subjects Grid */}
      <div className="w-full max-w-6xl mx-auto relative z-10">
        {loading ? (
          <div className="flex flex-col items-center justify-center py-24 w-full">
            <Loader2 className="w-8 h-8 text-[#1E3A2F] animate-spin mb-4" />
            <p className="text-[#52525B] text-sm">Loading study library...</p>
          </div>
        ) : filteredSubjects.length === 0 ? (
          /* Empty Search State */
          <div className="p-10 md:p-14 text-center rounded-2xl w-full max-w-2xl mx-auto border border-[#E5E7EB] bg-[#FFFFFF] my-8 shadow-xs">
            <div className="w-12 h-12 rounded-xl bg-[#F0F4F2] border border-[#1E3A2F]/15 flex items-center justify-center text-[#1E3A2F] mx-auto mb-5">
              <BookOpen size={22} />
            </div>
            <h3 className="font-serif text-2xl text-[#111827] mb-2">No subjects found</h3>
            <p className="text-[#52525B] text-sm md:text-base mb-6 max-w-md mx-auto">
              We couldn&apos;t find any subject matching <span className="text-[#111827] font-medium">&ldquo;{searchQuery}&rdquo;</span>.
            </p>
            <button
              type="button"
              onClick={() => setIsAddModalOpen(true)}
              className="inline-flex items-center gap-2 px-5 py-2.5 rounded-lg bg-[#1E3A2F] hover:bg-[#142921] text-white font-medium text-sm transition-colors cursor-pointer shadow-xs"
            >
              <Plus size={16} />
              <span>Add &ldquo;{searchQuery}&rdquo; as a new subject</span>
            </button>
          </div>
        ) : (
          /* Subjects Cards Grid */
          <>
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-5 w-full">
            {displayedSubjects.map((sub, index) => {
              const rawHref = getSubjectSeoPath(sub);
              const href = searchQuery.trim()
                ? `${rawHref}${rawHref.includes("?") ? "&" : "?"}refSearch=${encodeURIComponent(searchQuery.trim())}`
                : rawHref;

              const deptName = deptMap[sub.departmentId] || (sub.departmentId === "btech" ? "B.Tech" : (sub.departmentId || "").toUpperCase());

              const handleWarmSubject = () => {
                router.prefetch(href);
                warmSubjectMaterials({
                  deptId: sub.departmentId || "btech",
                  semId: sub.semesterId || "1",
                  subjectId: sub.id,
                });
              };

              return (
                <Link
                  key={`${sub.departmentId}_${sub.semesterId}_${sub.id}_${index}`}
                  href={href}
                  prefetch={false}
                  onMouseEnter={handleWarmSubject}
                  onFocus={() => router.prefetch(href)}
                  onTouchStart={handleWarmSubject}
                  className="flex subject-card-contain"
                >
                  <div className="p-6 rounded-2xl w-full border border-[#E5E7EB] hover:border-[#1E3A2F] hover:ring-1 hover:ring-[#1E3A2F]/20 bg-[#FFFFFF] transition-all duration-200 group cursor-pointer relative overflow-hidden flex flex-col justify-between shadow-xs">
                    <div>
                      {/* Top Badges Row */}
                      <div className="flex items-center justify-between gap-2 mb-3.5 relative z-10">
                        <div className="w-9 h-9 rounded-lg bg-[#F0F4F2] border border-[#1E3A2F]/15 flex items-center justify-center text-[#1E3A2F]">
                          <FileText size={17} />
                        </div>
                        {sub.code && (
                          <span className="text-[10px] font-semibold uppercase tracking-wider text-[#111827] bg-[#FAFAFA] border border-[#E5E7EB] px-2.5 py-0.5 rounded">
                            {sub.code}
                          </span>
                        )}
                      </div>

                      {/* Department on Top */}
                      <div className="flex items-center gap-1.5 flex-wrap mb-2 relative z-10">
                        <span className="inline-flex items-center gap-1 text-[10px] font-semibold text-[#1E3A2F] bg-[#F0F4F2] border border-[#1E3A2F]/15 px-2 py-0.5 rounded uppercase tracking-wider">
                          <Building2 size={10} className="text-[#1E3A2F] shrink-0" />
                          <span className="truncate max-w-[170px]">{deptName}</span>
                        </span>
                      </div>

                      {/* Subject Name */}
                      <h3 className="text-base md:text-lg font-semibold text-[#111827] mb-3 tracking-tight line-clamp-2 relative z-10">
                        {sub.name}
                      </h3>
                    </div>

                    {/* Bottom Row */}
                    <div className="pt-3.5 border-t border-[#E5E7EB] flex items-center justify-between text-xs text-[#52525B] group-hover:text-[#111827] transition-colors relative z-10">
                      <span className="text-[#52525B] text-[11px]">
                        PYQs &amp; Notes
                      </span>
                      <span className="inline-flex items-center gap-1 font-medium text-[#1E3A2F] group-hover:translate-x-0.5 transition-all">
                        <span>View Materials</span>
                        <ChevronRight size={14} />
                      </span>
                    </div>
                  </div>
                </Link>
              );
            })}
          </div>

          {displayedSubjects.length < filteredSubjects.length && (
            <div className="mt-8 flex flex-col items-center gap-3">
              <p className="text-xs text-[#52525B]">
                Showing {displayedSubjects.length} of {filteredSubjects.length} subjects
              </p>
              <div className="flex flex-wrap items-center justify-center gap-3">
                <button
                  type="button"
                  onClick={() => setVisibleCount((prev) => prev + 48)}
                  className="px-5 py-2.5 rounded-xl bg-[#1E3A2F] hover:bg-[#142921] text-white text-xs sm:text-sm font-medium transition-colors cursor-pointer shadow-xs"
                >
                  Load More Subjects (+{Math.min(48, filteredSubjects.length - displayedSubjects.length)})
                </button>
                <button
                  type="button"
                  onClick={() => setVisibleCount(filteredSubjects.length)}
                  className="px-4 py-2.5 rounded-xl bg-[#FFFFFF] hover:bg-[#FAFAFA] border border-[#E5E7EB] text-[#111827] text-xs sm:text-sm font-medium transition-colors cursor-pointer shadow-xs"
                >
                  Show All ({filteredSubjects.length})
                </button>
              </div>
            </div>
          )}
          </>
        )}
      </div>
        </>
      )}

      <CoursesEditorialGuide />

      {/* Add Subject Modal */}
      <AddSubjectModal
        isOpen={isAddModalOpen}
        onClose={() => {
          setIsAddModalOpen(false);
          refreshSubjects(true);
        }}
        initialSubjectName={searchQuery}
      />
    </div>
  );
}