"use client";

import React, { useMemo } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { Book, ChevronRight } from "lucide-react";
import { warmSubjectMaterials } from "@/lib/subjectPrefetch";
import { getSubjectSeoPath } from "@/lib/seoUtils";
import { useSubjects } from "@/context/SubjectsContext";
import { UnifiedSubject } from "@/lib/unifiedSubjectData";

interface SemesterSubjectGridProps {
  initialData: UnifiedSubject[];
  deptId: string;
  semId: string;
}

export default function SemesterSubjectGrid({ initialData, deptId, semId }: SemesterSubjectGridProps) {
  const router = useRouter();
  const { subjects: clientSubjectsState, lazyLoadSubjects, departments } = useSubjects();
  const [clientLoaded, setClientLoaded] = React.useState(false);
  const currentDeptName = departments.find(d => d.id === deptId)?.name || (deptId === "btech" ? "B.Tech" : (deptId || "").toUpperCase());

  // Trigger client-side synchronization on mount so newly added, renamed, or deleted subjects reflect immediately
  React.useEffect(() => {
    let isMounted = true;
    if (deptId && semId && lazyLoadSubjects) {
      lazyLoadSubjects(deptId, semId).finally(() => {
        if (isMounted) setClientLoaded(true);
      });
    }
    return () => {
      isMounted = false;
    };
  }, [deptId, semId, lazyLoadSubjects]);

  // Client subjects from Firestore are authoritative once loaded.
  // Server initialData is used as the instant SSR fallback before client hydration/fetch completes.
  const displaySubjects = useMemo(() => {
    const clientSubs = clientSubjectsState?.[deptId]?.[semId];

    if (!clientLoaded || !clientSubs) {
      return initialData;
    }

    return clientSubs
      .filter((s) => s.status !== "rejected")
      .map((s) => ({
        id: s.id,
        name: s.name,
        code: s.code || "",
        departmentId: s.departmentId,
        semesterId: s.semesterId,
        status: s.status,
        createdAt: s.createdAt,
      }));
  }, [initialData, clientSubjectsState, deptId, semId, clientLoaded]);

  if (displaySubjects.length === 0) {
    return (
      <div className="bg-[#FFFFFF] border border-[#E5E7EB] p-12 text-center rounded-2xl flex flex-col items-center shadow-xs">
        <Book className="text-[#1E3A2F] mb-4" size={40} />
        <h2 className="font-serif text-2xl text-[#111827] mb-2">No Subjects Listed</h2>
        <p className="text-[#52525B] text-sm">Subjects for Semester {semId} will appear here as they are added.</p>
      </div>
    );
  }

  return (
    <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-5">
      {displaySubjects.map((sub) => {
        // Format object correctly for getSubjectSeoPath
        const seoPath = getSubjectSeoPath(sub);
        const handleWarm = () => {
          router.prefetch(seoPath);
          warmSubjectMaterials({
            deptId: sub.departmentId || deptId || "btech",
            semId: sub.semesterId || semId || "1",
            subjectId: sub.id,
          });
        };
        return (
          <Link 
            key={sub.id} 
            href={seoPath}
            prefetch={false}
            onMouseEnter={handleWarm}
            onFocus={() => router.prefetch(seoPath)}
            onTouchStart={handleWarm}
            className="p-6 rounded-2xl bg-[#FFFFFF] h-full block group cursor-pointer relative overflow-hidden border border-[#E5E7EB] hover:border-[#1E3A2F] hover:ring-1 hover:ring-[#1E3A2F]/20 shadow-xs transition-all text-left no-underline"
          >
            <div className="flex items-center justify-between mb-4">
              <div className="w-10 h-10 rounded-xl bg-[#F0F4F2] border border-[#1E3A2F]/15 flex items-center justify-center text-[#1E3A2F] transition-colors">
                <Book size={18} />
              </div>
              <ChevronRight size={18} className="text-[#52525B] group-hover:text-[#111827] transition-colors" />
            </div>
            {/* Department on Top */}
            <div className="flex items-center gap-1.5 flex-wrap mb-2">
              <span className="text-[10px] font-semibold text-[#1E3A2F] bg-[#F0F4F2] border border-[#1E3A2F]/15 px-2 py-0.5 rounded uppercase tracking-wider">
                {currentDeptName}
              </span>
            </div>
            <h2 className="text-lg font-semibold text-[#111827] mb-1.5">{sub.name}</h2>
            {sub.code && (
              <p className="text-xs font-medium text-[#1E3A2F] uppercase tracking-widest mb-2.5">{sub.code}</p>
            )}
            <p className="text-xs text-[#52525B]">View PYQs, Notes, and Important Questions.</p>
          </Link>
        );
      })}
    </div>
  );
}
