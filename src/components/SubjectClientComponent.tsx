"use client";

import { useState, useEffect, use, useCallback, useRef } from "react";
import { useRouter } from "next/navigation";
import { db } from "@/lib/firebase";
import { collection, query, where, getDocs } from "firebase/firestore";
import Link from "next/link";
import { FileText, Loader2, Download, Check, History, BookOpen, HelpCircle, Upload, Clock, Lock, Eye, Trash2, Plus, ArrowLeft, Award } from "lucide-react";
import { useSubjects } from "@/context/SubjectsContext";
import { useAuth } from "@/context/AuthContext";
import dynamic from "next/dynamic";

const QuickUploadModal = dynamic(() => import("@/components/QuickUploadModal"), { ssr: false });
const SuggestSubjectModal = dynamic(() => import("@/components/SuggestSubjectModal"), { ssr: false });
import { triggerSecureDownload, extractDriveFileId, getDriveViewUrl } from "@/lib/driveUtils";
import { useToast } from "@/components/Toast";
import { logFirestoreRead, logFirestoreCacheHit } from "@/lib/firestoreDiagnostics";

import { getSubjectSlug } from "@/lib/seoUtils";
import { buildSubjectStudyGuide } from "@/lib/subjectGuideBuilder";
import { SITE_CONFIG } from "@/lib/siteConfig";
import { SUBJECTS as STATIC_SUBJECTS, COMPREHENSIVE_CATALOG, isMatchingDepartment } from "@/lib/subjects";
import { resolveContributorCreditName } from "@/lib/contributorAttribution";
import {
  resolveCandidateSubjectIds,
  filterVerifiedMaterials,
  mergeMaterialRecords,
  withTimeout,
} from "@/lib/materialMatcher";
import verifiedMaterialsData from "@/data/verified_materials.json";

const contributorCache: Record<string, string> = {};
const getCachedContributorLevel = (uid: string): string | null => {
  if (contributorCache[uid]) return contributorCache[uid];
  if (typeof window !== "undefined") {
    try {
      const stored = sessionStorage.getItem("paperino_contributor_cache");
      if (stored) {
        const parsed = JSON.parse(stored);
        if (parsed[uid]) {
          contributorCache[uid] = parsed[uid];
          return parsed[uid];
        }
      }
    } catch {}
  }
  return null;
};

const setCachedContributorLevel = (uid: string, level: string) => {
  contributorCache[uid] = level;
  if (typeof window !== "undefined") {
    try {
      const stored = sessionStorage.getItem("paperino_contributor_cache");
      const parsed = stored ? JSON.parse(stored) : {};
      parsed[uid] = level;
      sessionStorage.setItem("paperino_contributor_cache", JSON.stringify(parsed));
    } catch {}
  }
};
const subjectDataCache: Record<string, { materials: any[], sections?: string[], timestamp: number, fetched?: boolean, isLive?: boolean }> = {};
const CACHE_TTL_MS = 2 * 60 * 1000; // 2-minute fresh window; older caches still render immediately via SWR

interface ServerOverview {
  subjectName: string;
  subjectCode: string;
  deptName: string;
  deptCode: string;
  semId: string;
  universityName: string;
  materialsCount: number;
  notesCount: number;
  pyqsCount: number;
  questionsCount: number;
}

export default function SubjectClientComponent({
  params,
  serverOverview,
  initialMaterials
}: {
  params: Promise<{ deptId: string, semId: string, subjectId: string }>;
  serverOverview?: ServerOverview;
  initialMaterials?: any[];
}) {
  const router = useRouter();
  const resolvedParams = use(params);
  const { deptId, semId, subjectId } = resolvedParams;
  const { user, isAdmin, isContributor, loading: authLoading } = useAuth();
  const { showToast, dismissToast } = useToast();
  const { subjects: dynamicSubjects, lazyLoadSubjects, deleteSubject, departments } = useSubjects();
  const currentDeptName = serverOverview?.deptName || departments.find(d => d.id === deptId)?.name || (deptId === "btech" ? "B.Tech" : (deptId || "").toUpperCase());

  useEffect(() => {
    if (deptId && semId && lazyLoadSubjects) {
      lazyLoadSubjects(deptId, semId);
    }
  }, [deptId, semId, lazyLoadSubjects]);
  
  const [materials, setMaterials] = useState<any[]>(initialMaterials || []);
  const materialsRef = useRef<any[]>(materials);
  materialsRef.current = materials;
  const fetchedSubjectKeysRef = useRef<Set<string>>(new Set());
  const [subjectSections, setSubjectSections] = useState<string[] | null>(() => {
    if (Array.isArray(initialMaterials)) {
      return Array.from(
        new Set(
          initialMaterials
            .filter((m: any) => m.status === "approved" || (!m.status && !m.rejectedAt))
            .map((m: any) => m.category)
            .filter((c: any) => ["pyq", "notes", "questions"].includes(c))
        )
      );
    }
    return null;
  });
  const [loading, setLoading] = useState<boolean>(() => !Array.isArray(initialMaterials) || initialMaterials.length === 0);
  const [fetchError, setFetchError] = useState<string | null>(null);
  const [isUploadModalOpen, setIsUploadModalOpen] = useState(false);
  const [uploadCategory, setUploadCategory] = useState<"pyq" | "notes" | "questions">("pyq");
  const [downloadingId, setDownloadingId] = useState<string | null>(null);
  const [downloadedId, setDownloadedId] = useState<string | null>(null);
  const [showDeleteSubjectModal, setShowDeleteSubjectModal] = useState(false);
  const [isDeletingSubject, setIsDeletingSubject] = useState(false);
  const [backUrl, setBackUrl] = useState("/courses");

  useEffect(() => {
    if (typeof window !== "undefined") {
      const urlParams = new URLSearchParams(window.location.search);
      const refSearch = urlParams.get("refSearch");
      const savedSearch = sessionStorage.getItem("paperino_courses_search");
      const activeSearch = refSearch || savedSearch;
      if (activeSearch && activeSearch.trim()) {
        setBackUrl(`/courses?q=${encodeURIComponent(activeSearch.trim())}`);
      }
    }
  }, []);

  const handleBackToMaterials = (e: React.MouseEvent) => {
    e.preventDefault();
    if (typeof window !== "undefined") {
      const urlParams = new URLSearchParams(window.location.search);
      const refSearch = urlParams.get("refSearch");
      const savedSearch = sessionStorage.getItem("paperino_courses_search");
      const activeSearch = refSearch || savedSearch;

      if (activeSearch && activeSearch.trim()) {
        router.push(`/courses?q=${encodeURIComponent(activeSearch.trim())}`);
        return;
      }
      if (window.history.length > 1) {
        router.back();
        return;
      }
    }
    router.push("/courses");
  };

  const handleDeleteSubject = async () => {
    setIsDeletingSubject(true);
    try {
      if (deleteSubject) {
        await deleteSubject(subjectId, deptId, semId);
      }
      showToast(`Subject and all its materials have been deleted.`, "success");
      setShowDeleteSubjectModal(false);
      router.replace("/courses");
    } catch (err: any) {
      console.error("Failed to delete subject:", err);
      showToast(err.message || "Failed to delete subject.", "error");
    } finally {
      setIsDeletingSubject(false);
    }
  };

  const handlePreviewClick = (mat: any) => {
    const driveId = extractDriveFileId(mat.fileId || "") || extractDriveFileId(mat.fileUrl || "");
    if (driveId) {
      window.open(getDriveViewUrl(driveId), "_blank", "noopener,noreferrer");
      return;
    }
    if (mat.fileUrl) {
      window.open(mat.fileUrl, "_blank", "noopener,noreferrer");
      return;
    }
    showToast("No file available to view", "error");
  };

  const handleDownloadMaterial = async (mat: any) => {
    if (downloadingId === mat.id) return;
    setDownloadingId(mat.id);
    const success = await triggerSecureDownload(mat, showToast, dismissToast, (loading) => {
      if (!loading) setDownloadingId(null);
    });
    if (success) {
      setDownloadedId(mat.id);
      setTimeout(() => {
        setDownloadedId(prev => (prev === mat.id ? null : prev));
      }, 2500);
    }
  };

  const semesterSubjects = dynamicSubjects[deptId]?.[semId] || [];
  const cleanSemKey = String(semId).replace(/^semester-/, "");
  const staticSemesterSubs = STATIC_SUBJECTS[cleanSemKey] || [];
  const catalogSubs = (COMPREHENSIVE_CATALOG || []).filter(
    s => (s.departmentId === deptId || s.departmentId === (deptId || "").toLowerCase()) && String(s.semesterId) === cleanSemKey
  );
  // Put static semester subjects first so canonical SRM IDs (e.g. 'acca', 'calc') are prioritized
  const allKnownSubjects = [...staticSemesterSubs, ...semesterSubjects, ...catalogSubs];

  const foundSubject = allKnownSubjects.find(
    s => s.id.toLowerCase() === subjectId.toLowerCase() || 
         getSubjectSlug(s) === subjectId.toLowerCase() ||
         s.name.toLowerCase() === subjectId.toLowerCase()
  );
  const realSubjectId = foundSubject ? foundSubject.id : subjectId;
  const subject = foundSubject || allKnownSubjects.find(s => s.id === subjectId);
  const subjectName = subject?.name || subjectId.replace(/([a-zA-Z]+)(\d+)/, '$1 $2').toUpperCase();

  const fetchMaterials = useCallback(async (forceRefetch = false) => {
    const cacheKey = `paperino_subject_v8_cache_${deptId}_${semId}_${realSubjectId}`;
    
    if (forceRefetch) {
      delete subjectDataCache[cacheKey];
      if (typeof window !== "undefined") {
        sessionStorage.removeItem(cacheKey);
      }
    }

    const now = Date.now();
    let cachedData = subjectDataCache[cacheKey];

    // Try to recover from sessionStorage if in-memory cache is empty (e.g. after navigation/remount)
    if (!cachedData && typeof window !== "undefined") {
      try {
        const stored = sessionStorage.getItem(cacheKey) || localStorage.getItem(cacheKey);
        if (stored) {
          cachedData = JSON.parse(stored);
          subjectDataCache[cacheKey] = cachedData; // Restore to memory
        }
      } catch (e) {
        console.warn("Failed to parse subject cache from storage", e);
      }
    }

    const hasCachedContent = !!cachedData && Array.isArray(cachedData.materials) && cachedData.materials.length > 0;
    if (!forceRefetch && hasCachedContent) {
      setMaterials(cachedData.materials);
      if (Array.isArray(cachedData.sections)) {
        setSubjectSections(cachedData.sections);
      }
      setFetchError(null);
      setLoading(false);

      if (!isAdmin && cachedData.isLive === true && (now - cachedData.timestamp < CACHE_TTL_MS)) {
        logFirestoreCacheHit(`SubjectClientComponent (${cacheKey})`, "Serving materials from session cache");
        return;
      }
    }

    // Resolve all possible candidate IDs/slugs for this subject across static + comprehensive catalogs
    const allCandidateIds = resolveCandidateSubjectIds({
      departmentId: deptId,
      semId: cleanSemKey,
      subjectId: realSubjectId,
      slug: subjectId,
    });
    allKnownSubjects.forEach(s => {
      const sSlug = getSubjectSlug(s).toLowerCase();
      if (allCandidateIds.has(s.id.toLowerCase()) || allCandidateIds.has(sSlug) || allCandidateIds.has(s.name.toLowerCase())) {
        allCandidateIds.add(s.id);
        allCandidateIds.add(s.id.toLowerCase());
        allCandidateIds.add(sSlug);
      }
    });
    const candidateList = Array.from(allCandidateIds);

    // Pre-compute static verified baseline immediately so network/quota errors can NEVER wipe materials
    const verifiedList = filterVerifiedMaterials(verifiedMaterialsData as any[], {
      departmentId: deptId,
      semId: cleanSemKey,
      candidateSubjectIds: allCandidateIds,
    });

    if ((!materialsRef.current || materialsRef.current.length === 0) && verifiedList.length > 0) {
      const baselineCats = Array.from(
        new Set(
          verifiedList
            .filter((m: any) => m.status === "approved" || (!m.status && !m.rejectedAt))
            .map((m: any) => m.category)
            .filter((c: any) => ["pyq", "notes", "questions"].includes(c))
        )
      );
      setMaterials(verifiedList);
      setSubjectSections(baselineCats);
      setLoading(false);
    } else if (!materialsRef.current || materialsRef.current.length === 0) {
      setLoading(true);
    }
    setFetchError(null);

    try {
      let matList: any[] | null = null;

      // Strategy 1: First try resilient first-party server API (/api/materials) with bounded mobile timeout
      try {
        const queryParams = new URLSearchParams({
          deptId,
          semId,
          subjectId: realSubjectId,
          slug: subjectId,
          aliases: candidateList.join(","),
          ...(forceRefetch ? { refresh: "true" } : {})
        });
        const controller = new AbortController();
        const abortTimer = setTimeout(() => controller.abort(), 7000);
        try {
          const res = await fetch(`/api/materials?${queryParams.toString()}`, {
            signal: controller.signal,
          });
          if (res.ok) {
            const apiJson = await res.json();
            if (apiJson && Array.isArray(apiJson.materials)) {
              matList = apiJson.materials;
              if (Array.isArray(apiJson.sections) && apiJson.sections.length > 0) {
                setSubjectSections(apiJson.sections);
              }
            }
          }
        } finally {
          clearTimeout(abortTimer);
        }
      } catch (apiErr) {
        console.warn("Direct API materials fetch failed, falling back to client SDK:", apiErr);
      }

      // Strategy 2: Bounded fallback to Firebase Client SDK if API was unavailable (never skip verifiedList on throw)
      if (matList === null && db) {
        try {
          logFirestoreRead(`materials (${cacheKey})`, "Fetching subject materials from Firestore SDK");

          const cleanSem = String(semId).replace(/^semester-/, "").trim();
          const numSem = parseInt(cleanSem, 10);

          const clientQueries: any[] = [];
          candidateList.forEach(sId => {
            clientQueries.push(
              getDocs(query(
                collection(db, "materials"),
                where("semesterId", "==", cleanSem),
                where("subjectId", "==", sId)
              ))
            );
            if (!isNaN(numSem)) {
              clientQueries.push(
                getDocs(query(
                  collection(db, "materials"),
                  where("semesterId", "==", numSem),
                  where("subjectId", "==", sId)
                ))
              );
            }
          });

          const snapshots = await withTimeout<any[] | null>(Promise.all(clientQueries), 3000, null);
          if (snapshots && Array.isArray(snapshots)) {
            const seenDocIds = new Set<string>();
            const collected: any[] = [];
            snapshots.forEach(snap => {
              if (snap && snap.docs) {
                snap.docs.forEach((d: any) => {
                  if (!seenDocIds.has(d.id)) {
                    seenDocIds.add(d.id);
                    collected.push({ id: d.id, ...d.data() });
                  }
                });
              }
            });
            matList = collected;
          }
        } catch (sdkErr) {
          console.warn("Client SDK materials fallback failed (serving verified baseline):", sdkErr);
        }
      }

      // Smoothly combine static verified materials + live API/Firestore materials
      const combinedMaterials = mergeMaterialRecords(verifiedList, matList || []);

      // Only include categories that actually have approved materials uploaded!
      const categoriesWithApprovedMaterials = Array.from(
        new Set(
          combinedMaterials
            .filter((m: any) => m.status === "approved" || (!m.status && !m.rejectedAt))
            .map((m: any) => m.category)
            .filter((c: any) => ["pyq", "notes", "questions"].includes(c))
        )
      );

      const finalCacheData = {
        materials: combinedMaterials,
        sections: categoriesWithApprovedMaterials,
        timestamp: Date.now(),
        fetched: true,
        isLive: true
      };

      if (combinedMaterials.length > 0) {
        // Save to memory cache
        subjectDataCache[cacheKey] = finalCacheData;
        
        // Save to sessionStorage and localStorage cache to survive navigations and offline quota periods
        if (typeof window !== "undefined") {
          try {
            sessionStorage.setItem(cacheKey, JSON.stringify(finalCacheData));
            localStorage.setItem(cacheKey, JSON.stringify(finalCacheData));
          } catch (e) {
            console.warn("Failed to persist subject cache to storage", e);
          }
        }
      }

      setMaterials(combinedMaterials);
      setSubjectSections(categoriesWithApprovedMaterials);
      setFetchError(null);
    } catch (error: any) {
      console.error("Error fetching subject data:", error);
      if (verifiedList.length > 0) {
        const baselineCats = Array.from(
          new Set(
            verifiedList
              .filter((m: any) => m.status === "approved" || (!m.status && !m.rejectedAt))
              .map((m: any) => m.category)
              .filter((c: any) => ["pyq", "notes", "questions"].includes(c))
          )
        );
        setMaterials(verifiedList);
        setSubjectSections(baselineCats);
        setFetchError(null);
      } else if ((materialsRef.current && materialsRef.current.length > 0) || (initialMaterials && initialMaterials.length > 0)) {
        setFetchError(null);
      } else {
        // Check if persistent storage has cached materials before giving up
        let restoredFromLocal = false;
        if (typeof window !== "undefined") {
          try {
            const localRaw = localStorage.getItem(cacheKey) || sessionStorage.getItem(cacheKey);
            if (localRaw) {
              const parsed = JSON.parse(localRaw);
              if (parsed && Array.isArray(parsed.materials) && parsed.materials.length > 0) {
                setMaterials(parsed.materials);
                setSubjectSections(parsed.sections || []);
                restoredFromLocal = true;
              }
            }
          } catch {}
        }
        if (!restoredFromLocal) {
          setMaterials([]);
          setSubjectSections([]);
        }
        setFetchError(null);
      }
    } finally {
      setLoading(false);
    }
  }, [deptId, semId, realSubjectId, subjectId, initialMaterials]);

  // Synchronize cache ONLY when SSR initialMaterials includes live DB records (never mark static baseline as live-fetched)
  useEffect(() => {
    if (Array.isArray(initialMaterials) && initialMaterials.length > 0) {
      const hasLiveSource = initialMaterials.some((m: any) => !m.isVerifiedStore);
      if (!hasLiveSource) return;

      const cacheKey = `paperino_subject_v8_cache_${deptId}_${semId}_${realSubjectId}`;
      const approvedCats = Array.from(
        new Set(
          initialMaterials
            .filter((m: any) => m.status === "approved" || (!m.status && !m.rejectedAt))
            .map((m: any) => m.category)
            .filter((c: any) => ["pyq", "notes", "questions"].includes(c))
        )
      );
      const cachePayload = {
        materials: initialMaterials,
        sections: approvedCats,
        timestamp: Date.now(),
        fetched: true,
        isLive: true
      };
      subjectDataCache[cacheKey] = cachePayload;
      if (typeof window !== "undefined") {
        try {
          sessionStorage.setItem(cacheKey, JSON.stringify(cachePayload));
        } catch {}
      }
    }
  }, [deptId, semId, realSubjectId, initialMaterials]);

  const currentKey = `${deptId}_${semId}_${realSubjectId}`;
  useEffect(() => {
    // If SSR already provided initial materials, user sees content instantly (no skeleton)
    if (Array.isArray(initialMaterials) && initialMaterials.length > 0) {
      setLoading(false);
    }

    if (fetchedSubjectKeysRef.current.has(currentKey)) {
      return;
    }
    fetchedSubjectKeysRef.current.add(currentKey);

    // Always run background revalidation to pick up newly uploaded materials
    void fetchMaterials(isAdmin ? true : false);
  }, [currentKey, isAdmin, initialMaterials, fetchMaterials]);

  // Analytics tracking for Most Visited Subject (deduplicated per session)
  useEffect(() => {
    if (subjectId) {
      const sessionKey = `tracked_subj_${subjectId}`;
      if (typeof window !== "undefined" && !sessionStorage.getItem(sessionKey)) {
        sessionStorage.setItem(sessionKey, "1");
        fetch("/api/track", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ action: "visit_subject", id: subjectId, name: subjectName })
        }).catch(err => console.error("Analytics tracking failed:", err));
      }
    }
  }, [subjectId, subjectName]);

  // Private Workspace Security Gate
  const subjectRecord = subject as any;
  if (subjectRecord && subjectRecord.status === "pending") {
    const isOwner = isContributor && user?.uid === subjectRecord.contributorId;
    if (!isAdmin && !isOwner) {
      return (
        <div className="flex flex-col items-center justify-center min-h-[50vh] text-center px-4 animate-in fade-in zoom-in duration-500">
          <div className="w-20 h-20 bg-amber-500/10 rounded-full flex items-center justify-center mb-6 border border-amber-500/20 shadow-sm">
            <Clock size={40} className="text-amber-400" />
          </div>
          <h1 className="text-3xl font-bold text-white mb-4">Course Pending Approval</h1>
          <p className="text-gray-400 max-w-md mx-auto">This course has been suggested by a contributor and is currently waiting for admin approval before it becomes public.</p>
        </div>
      );
    }
  }

  // Filter materials: only approved materials are publicly visible to other students.
  // Admins and the material uploader can see pending materials.
  const visibleMaterials = materials.filter(m => {
    if (m.status === "approved" || (!m.status && !m.rejectedAt)) return true;
    if (isAdmin) return true;
    if (user && m.uploaderId === user.uid) return true;
    return false;
  });

  const pyqs = visibleMaterials.filter(m => m.category === "pyq");
  const notes = visibleMaterials.filter(m => m.category === "notes");
  const questions = visibleMaterials.filter(m => m.category === "questions");

  // Determine active sections:
  // Only categories that actually have uploaded materials are displayed as active section cards.
  // Empty sections without materials remain hidden, exactly matching the Image 1 & 2 flow.
  const activeSections: string[] = Array.from(
    new Set(
      visibleMaterials
        .map((m: any) => m.category)
        .filter((c: any) => ["pyq", "notes", "questions"].includes(c))
    )
  );




  const gridLayoutClass =
    activeSections.length === 1
      ? "grid-cols-1 max-w-xl mx-auto"
      : activeSections.length === 2
      ? "grid-cols-1 md:grid-cols-2 max-w-5xl mx-auto"
      : "grid-cols-1 lg:grid-cols-3";

  const ALL_SECTION_KEYS: Array<"pyq" | "notes" | "questions"> = ["pyq", "notes", "questions"];
  const SECTION_CONFIG = {
    pyq: {
      label: "Question Papers",
      shortLabel: "PYQs",
      icon: History,
      color: "text-[#F0F4F2]",
      bg: "bg-[#1E3A2F] border-white/15 text-white",
      btnColor: "hover:bg-[#142921] text-white border-white/15"
    },
    notes: {
      label: "Notes",
      shortLabel: "Notes",
      icon: BookOpen,
      color: "text-[#F0F4F2]",
      bg: "bg-[#1E3A2F] border-white/15 text-white",
      btnColor: "hover:bg-[#142921] text-white border-white/15"
    },
    questions: {
      label: "Important Questions",
      shortLabel: "Questions",
      icon: HelpCircle,
      color: "text-[#F0F4F2]",
      bg: "bg-[#1E3A2F] border-white/15 text-white",
      btnColor: "hover:bg-[#142921] text-white border-white/15"
    }
  };

  const handleSectionClick = (category: "pyq" | "notes" | "questions") => {
    if (activeSections.includes(category)) {
      // Already created: open / focus the section without creating a duplicate
      const el = document.getElementById(`section-card-${category}`);
      if (el) {
        el.scrollIntoView({ behavior: "smooth", block: "start" });
        el.classList.add("ring-2", "ring-purple-400/60");
        setTimeout(() => {
          el.classList.remove("ring-2", "ring-purple-400/60");
        }, 1200);
      }
      return;
    }

    // Section does not exist: show the upload interface for that selected category.
    // Simply clicking a category must NOT create a section record.
    openUploadModal(category);
  };

  const openUploadModal = (category: "pyq" | "notes" | "questions") => {
    setUploadCategory(category);
    setIsUploadModalOpen(true);
  };

  const getStatusBadge = (status?: string) => {
    if (!status || status === "approved") return null;
    if (status === "pending") {
      return <span className="text-[9px] font-bold text-amber-400 bg-amber-500/10 px-1.5 py-0.5 rounded border border-amber-500/20 uppercase tracking-wider">Pending</span>;
    }
    if (status === "rejected") {
      return <span className="text-[9px] font-bold text-red-400 bg-red-500/10 px-1.5 py-0.5 rounded border border-red-500/20 uppercase tracking-wider">Rejected</span>;
    }
    return null;
  };

  const renderMaterialRow = (mat: any) => {
    const creditName = resolveContributorCreditName(mat);
    const driveId = extractDriveFileId(mat.fileId || "") || extractDriveFileId(mat.fileUrl || "");
    const driveViewHref = driveId ? getDriveViewUrl(driveId) : "";
    return (
      <div key={mat.id} className="p-3 bg-[#142921] border border-white/15 hover:border-white/35 rounded-xl flex items-center justify-between transition-colors group">
        <div className="min-w-0 pr-2">
          <p className="text-sm text-white font-medium truncate" title={`${subjectName} ${mat.title}`} aria-label={`${subjectName} ${mat.title}`}>{mat.title}</p>
          <div className="flex items-center gap-2 mt-1">
            <span className="text-[10px] text-white/65 font-semibold truncate">{mat.fileName}</span>
            {getStatusBadge(mat.status)}
          </div>
          {creditName && (
            <div className="mt-1.5 flex items-center">
              <span
                className="inline-flex items-center gap-1 text-[10px] font-semibold text-[#F0F4F2] bg-white/10 border border-white/20 px-2 py-0.5 rounded-full max-w-full truncate"
                title={`Contributed by ${creditName}`}
              >
                <Award size={10} className="shrink-0 text-[#F0F4F2]" />
                <span className="truncate">Contributed by {creditName}</span>
              </span>
            </div>
          )}
        </div>
        <div className="flex items-center justify-center gap-1.5 shrink-0">
          {driveViewHref ? (
            <a
              href={driveViewHref}
              target="_blank"
              rel="noopener noreferrer"
              className="p-2.5 text-white/85 hover:text-[#1E3A2F] bg-white/10 hover:bg-[#FFFFFF] rounded-xl transition-colors border border-white/15 hover:border-white cursor-pointer inline-flex items-center justify-center"
              title={`View in Google Drive — ${subjectName} ${mat.title}`}
              aria-label={`View ${subjectName} ${mat.title}`}
            >
              <Eye size={14} />
            </a>
          ) : (
            <button
              onClick={() => handlePreviewClick(mat)}
              className="p-2.5 text-white/85 hover:text-[#1E3A2F] bg-white/10 hover:bg-[#FFFFFF] rounded-xl transition-colors border border-white/15 hover:border-white cursor-pointer inline-flex items-center justify-center"
              title={`View ${subjectName} ${mat.title}`}
              aria-label={`View ${subjectName} ${mat.title}`}
            >
              <Eye size={14} />
            </button>
          )}
          {driveViewHref ? (
            <a
              href={driveViewHref}
              target="_blank"
              rel="noopener noreferrer"
              onClick={() => {
                setDownloadedId(mat.id);
                setTimeout(() => {
                  setDownloadedId(prev => (prev === mat.id ? null : prev));
                }, 2500);
              }}
              className={`p-2.5 rounded-xl transition-colors border cursor-pointer inline-flex items-center justify-center ${
                downloadedId === mat.id
                  ? "text-[#1E3A2F] bg-[#F0F4F2] border-white"
                  : "text-[#1E3A2F] bg-[#FFFFFF] hover:bg-[#F0F4F2] border-white/20"
              }`}
              title={`Open in Google Drive — ${subjectName} ${mat.title}`}
              aria-label={`Download ${subjectName} ${mat.title}`}
            >
              {downloadedId === mat.id ? (
                <Check size={14} className="text-[#1E3A2F]" />
              ) : (
                <Download size={14} />
              )}
            </a>
          ) : (
            <button 
              disabled={downloadingId === mat.id}
              onClick={() => handleDownloadMaterial(mat)} 
              className={`p-2.5 rounded-xl transition-colors border cursor-pointer disabled:opacity-75 disabled:cursor-not-allowed inline-flex items-center justify-center ${
                downloadedId === mat.id
                  ? "text-[#1E3A2F] bg-[#F0F4F2] border-white"
                  : "text-[#1E3A2F] bg-[#FFFFFF] hover:bg-[#F0F4F2] border-white/20"
              }`}
              title={
                downloadingId === mat.id
                  ? "Downloading..."
                  : downloadedId === mat.id
                  ? "Downloaded"
                  : `Download ${subjectName} ${mat.title}`
              }
              aria-label={`Download ${subjectName} ${mat.title}`}
            >
              {downloadingId === mat.id ? (
                <Loader2 size={14} className="text-[#1E3A2F] animate-spin" />
              ) : downloadedId === mat.id ? (
                <Check size={14} className="text-[#1E3A2F]" />
              ) : (
                <Download size={14} />
              )}
            </button>
          )}
        </div>
      </div>
    );
  };

  return (
    <div className="alpine-subject-root w-full min-h-screen bg-transparent text-[#111827] py-12 relative overflow-hidden">
      <div className="max-w-6xl mx-auto px-4 sm:px-6 lg:px-8 relative z-10">
        
        {/* Top Navigation & Admin Actions */}
        <div className="flex items-center justify-between gap-4 mb-8">
          <Link 
            href={backUrl}
            onClick={handleBackToMaterials}
            className="group inline-flex items-center gap-2 text-xs font-medium text-[#111827] hover:text-[#1E3A2F] transition-colors bg-[#FFFFFF] px-4 py-2 rounded-lg border border-[#E5E7EB] hover:border-gray-300 shadow-xs cursor-pointer"
          >
            <ArrowLeft size={14} className="group-hover:-translate-x-0.5 transition-transform" />
            <span>Back to Materials</span>
          </Link>

          {isAdmin && (
            <button
              onClick={() => setShowDeleteSubjectModal(true)}
              className="inline-flex items-center gap-2 px-3.5 py-2 rounded-lg bg-red-50 hover:bg-red-100 text-red-700 border border-red-200 text-xs font-semibold transition-colors cursor-pointer shadow-xs"
              title="Admin: Delete this entire subject and all its materials"
            >
              <Trash2 size={13} />
              <span>Delete Entire Subject</span>
            </button>
          )}
        </div>

        {/* Header */}
        <div className="mb-10 relative">
          <p className="text-xs font-semibold uppercase tracking-[0.14em] text-[#1E3A2F] mb-2 relative z-10">SRM University • {currentDeptName}{!(subject as any)?.hideSemester ? ` • Semester ${semId}` : ""}</p>
          <h1 className="font-serif text-4xl md:text-5xl tracking-tight text-[#111827] mb-3 relative z-10">{subjectName}</h1>
          <p className="text-[#52525B] text-sm md:text-base max-w-2xl leading-relaxed relative z-10">
            Access {subjectName} notes, syllabus, previous year question papers (PYQs), important questions and study materials for SRM Institute of Science and Technology students on Paperino.
          </p>

          {/* Visible Subject Overview Card */}
          {serverOverview && (
            <div className="mt-8 vision-glass p-6 rounded-2xl border border-[#142921] relative overflow-hidden">
              <div className="relative z-10">
                <div className="flex flex-wrap gap-2.5 mb-4">
                  {serverOverview.subjectCode && (
                    <span className="text-[10px] font-semibold uppercase tracking-wider text-[#1E3A2F] bg-[#FFFFFF] px-2.5 py-1 rounded">
                      {serverOverview.subjectCode}
                    </span>
                  )}
                  <span className="text-[10px] font-semibold uppercase tracking-wider text-white bg-[#142921] border border-white/15 px-2.5 py-1 rounded">
                    {serverOverview.universityName}
                  </span>
                </div>
                {(() => {
                  const mCount = materials.length > 0 ? materials.length : (serverOverview.materialsCount || 0);
                  const nCount = materials.length > 0 ? materials.filter((m: any) => m.category === "notes").length : (serverOverview.notesCount || 0);
                  const pCount = materials.length > 0 ? materials.filter((m: any) => m.category === "pyq").length : (serverOverview.pyqsCount || 0);
                  const qCount = materials.length > 0 ? materials.filter((m: any) => m.category === "questions").length : (serverOverview.questionsCount || 0);

                  return (
                    <p className="text-white/90 text-sm leading-relaxed">
                      Study materials, lecture notes, and previous year question papers for {serverOverview.subjectName} at {serverOverview.universityName}.
                      {mCount > 0
                        ? ` This subject currently has ${mCount} verified study ${mCount === 1 ? 'resource' : 'resources'} available on Paperino, including ${nCount > 0 ? `${nCount} set${nCount === 1 ? '' : 's'} of notes` : ''}${nCount > 0 && pCount > 0 ? ', ' : ''}${pCount > 0 ? `${pCount} previous year question paper${pCount === 1 ? '' : 's'}` : ''}${(nCount > 0 || pCount > 0) && qCount > 0 ? ', and ' : ''}${qCount > 0 ? `${qCount} question bank${qCount === 1 ? '' : 's'}` : ''}.`
                        : ` Browse syllabus-aligned resources, community lecture notes, and exam preparation guides for ${serverOverview.subjectName}. Verified PDFs uploaded by students and contributors are organized by Previous Year Question Papers (PYQs), Notes, and Question Banks.`
                      }
                    </p>
                  );
                })()}
                {(() => {
                  const activeMats = materials.length > 0 ? materials : initialMaterials;
                  const guide = buildSubjectStudyGuide({
                    subjectName: serverOverview.subjectName,
                    subjectCode: serverOverview.subjectCode,
                    deptName: serverOverview.deptName,
                    deptCode: serverOverview.deptCode,
                    semId: serverOverview.semId,
                    materials: activeMats,
                  });

                  return (
                    <>
                      {guide.coverageSummary && (
                        <p className="mt-3 text-xs text-white/85 leading-relaxed">
                          {guide.coverageSummary}
                        </p>
                      )}

                      {(guide.examSessions.length > 0 || guide.unitLabels.length > 0) && (
                        <div className="flex flex-wrap gap-1.5 mt-3">
                          {guide.examSessions.map((session) => (
                            <span
                              key={session}
                              className="text-[10px] font-medium px-2 py-0.5 rounded bg-white/10 text-white border border-white/15"
                            >
                              {session} PYQ
                            </span>
                          ))}
                          {guide.unitLabels.map((unit) => (
                            <span
                              key={unit}
                              className="text-[10px] font-medium px-2 py-0.5 rounded bg-[#142921] text-white/90 border border-white/15"
                            >
                              {unit}
                            </span>
                          ))}
                        </div>
                      )}

                      <div className="grid grid-cols-1 md:grid-cols-3 gap-4 mt-5 pt-5 border-t border-white/15 text-xs text-white/80">
                        <div>
                          <h2 className="text-white font-semibold mb-1">{guide.focusHeading}</h2>
                          <p className="leading-relaxed">{guide.focusBody}</p>
                        </div>
                        <div>
                          <h2 className="text-white font-semibold mb-1">{guide.examHeading}</h2>
                          <p className="leading-relaxed">{guide.examBody}</p>
                        </div>
                        <div>
                          <h2 className="text-white font-semibold mb-1">{guide.toolsHeading}</h2>
                          <p className="leading-relaxed">
                            Use our{" "}
                            {guide.guideLinks.map((gLink, idx) => (
                              <span key={gLink.href}>
                                {idx > 0 && (idx === guide.guideLinks.length - 1 ? " and " : ", ")}
                                <Link href={gLink.href} className="text-white hover:underline underline">
                                  {gLink.label}
                                </Link>
                              </span>
                            ))}
                            .
                          </p>
                        </div>
                      </div>

                      {guide.highlights.length > 0 && (
                        <div className="mt-4 pt-4 border-t border-white/15">
                          <p className="text-[11px] font-semibold uppercase tracking-wider text-white/90 mb-2">
                            Available Study Resources for {serverOverview.subjectName}
                          </p>
                          <ul className="grid grid-cols-1 sm:grid-cols-2 gap-1.5 text-xs text-white/80">
                            {guide.highlights.map((item, idx) => (
                              <li key={idx} className="truncate">• {item}</li>
                            ))}
                          </ul>
                        </div>
                      )}

                      {guide.faqs.length > 0 && (
                        <div className="mt-4 pt-4 border-t border-white/15 space-y-2.5">
                          <p className="text-[11px] font-semibold uppercase tracking-wider text-white/90">
                            Frequently Asked Questions
                          </p>
                          <div className="grid grid-cols-1 md:grid-cols-3 gap-3 text-xs">
                            {guide.faqs.map((faq, idx) => (
                              <div key={idx} className="rounded-lg bg-black/15 border border-white/10 p-3">
                                <h3 className="text-white font-semibold mb-1 leading-snug">{faq.question}</h3>
                                <p className="text-white/75 leading-relaxed">{faq.answer}</p>
                              </div>
                            ))}
                          </div>
                        </div>
                      )}
                    </>
                  );
                })()}
              </div>
            </div>
          )}

        </div>

        {/* ── Material Categories / Section Options ── */}
        {!fetchError && (
          <div className="mb-8 flex flex-wrap items-center gap-2.5">
            {ALL_SECTION_KEYS.map((key) => {
              const conf = SECTION_CONFIG[key];
              const Icon = conf.icon;
              const isEnabled = activeSections.includes(key);

              return (
                <button
                  key={key}
                  id={`section-btn-${key}`}
                  onClick={() => handleSectionClick(key)}
                  className={`inline-flex items-center gap-2 px-4 py-2 rounded-lg text-xs font-medium transition-colors cursor-pointer border shadow-xs ${
                    isEnabled
                      ? "bg-[#1E3A2F] border-[#142921] text-white hover:bg-[#142921]"
                      : "bg-[#FFFFFF] hover:bg-[#FAFAFA] border-[#E5E7EB] text-[#111827]"
                  }`}
                  title={isEnabled ? `${conf.label} (Active)` : `Upload to create ${conf.label} section`}
                >
                  <Icon size={14} className={isEnabled ? "text-white" : "text-[#1E3A2F]"} />
                  <span>{conf.label}</span>
                  {!isEnabled && (
                    <span className="text-[10px] px-1.5 py-0.2 rounded bg-[#F0F4F2] text-[#1E3A2F] border border-[#1E3A2F]/15">
                      + Upload
                    </span>
                  )}
                </button>
              );
            })}
          </div>
        )}

        {fetchError ? (
          <div className="py-16 text-center max-w-md mx-auto bg-[#FFFFFF] p-8 rounded-2xl border border-[#E5E7EB] shadow-xs">
            <p className="text-[#111827] font-semibold mb-2">{fetchError}</p>
            <p className="text-xs text-[#52525B] mb-6">Network or server error occurred while retrieving study materials.</p>
            <button
              onClick={() => fetchMaterials(true)}
              className="px-5 py-2.5 rounded-lg bg-[#1E3A2F] hover:bg-[#142921] text-white text-xs font-medium transition-colors shadow-xs cursor-pointer"
            >
              Retry Loading
            </button>
          </div>
        ) : loading ? (
          <div className="grid grid-cols-1 md:grid-cols-3 gap-6 animate-pulse" data-testid="section-loading-skeleton">
            {[1, 2, 3].map((i) => (
              <div key={i} className="vision-glass p-6 rounded-2xl border border-[#142921] min-h-[300px] flex flex-col justify-between">
                <div>
                  <div className="flex items-center justify-between mb-6">
                    <div className="h-6 w-36 bg-white/15 rounded-lg" />
                    <div className="h-6 w-16 bg-white/10 rounded-lg" />
                  </div>
                  <div className="space-y-3">
                    <div className="h-12 bg-white/10 rounded-xl border border-white/10" />
                    <div className="h-12 bg-white/10 rounded-xl border border-white/10" />
                    <div className="h-12 bg-white/10 rounded-xl border border-white/10" />
                  </div>
                </div>
                <div className="h-9 bg-white/10 rounded-xl mt-4" />
              </div>
            ))}
          </div>
        ) : activeSections.length === 0 ? (
          <div className="py-14 text-center max-w-2xl mx-auto vision-glass p-8 rounded-2xl border border-[#142921] space-y-6" data-testid="section-empty-state">
            <div>
              <FileText className="mx-auto mb-3 text-white/80" size={40} />
              <h3 className="font-serif text-2xl text-white mb-2">No Material Sections Enabled Yet</h3>
              <p className="text-xs text-white/80 max-w-md mx-auto">
                Submit study material for any category below to initiate section creation:
              </p>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 pt-2">
              {ALL_SECTION_KEYS.map((key) => {
                const conf = SECTION_CONFIG[key];
                const Icon = conf.icon;

                return (
                  <button
                    key={key}
                    onClick={() => openUploadModal(key)}
                    className="p-5 rounded-xl bg-[#142921] hover:bg-[#142921]/80 border border-white/15 hover:border-white/40 flex flex-col items-center justify-center gap-2.5 transition-colors group cursor-pointer"
                  >
                    <div className="p-3 rounded-lg bg-[#1E3A2F] border border-white/15">
                      <Icon size={20} className="text-white" />
                    </div>
                    <span className="text-xs font-semibold text-white">
                      {conf.label}
                    </span>
                    <span className="text-[10px] text-white/75 flex items-center gap-1">
                      <Upload size={10} /> Upload Material
                    </span>
                  </button>
                );
              })}
            </div>

            {isAdmin && (
              <div className="pt-4 border-t border-white/15">
                <Link
                  href="/admin/subjects"
                  className="inline-flex items-center gap-2 px-4 py-2 rounded-lg bg-[#FFFFFF] hover:bg-[#F0F4F2] text-[#1E3A2F] text-xs font-semibold transition-colors cursor-pointer"
                >
                  Manage All Subjects in Admin
                </Link>
              </div>
            )}
          </div>
        ) : (
          <div className={`grid ${gridLayoutClass} gap-6 items-start`}>
            
            {/* PYQ Section */}
            {activeSections.includes("pyq") && (
              <div id="section-card-pyq" className="vision-glass p-6 rounded-2xl border border-[#142921] relative flex flex-col justify-between min-h-[300px] shadow-xs transition-colors duration-200">
                <div>
                  <div className="flex justify-between items-center mb-6">
                    <h2 className="text-lg font-semibold text-white flex items-center gap-2">
                      <History className="text-white/85" size={18} /> Past Papers (PYQs)
                    </h2>
                    {user && (
                      <button onClick={() => openUploadModal("pyq")} className="text-xs text-[#1E3A2F] bg-[#FFFFFF] hover:bg-[#F0F4F2] font-semibold flex items-center gap-1 px-2.5 py-1.5 rounded-lg transition-colors cursor-pointer">
                        <Upload size={12} /> Upload
                      </button>
                    )}
                  </div>

                  {loading ? (
                    <div className="py-12 text-center text-white/80 space-y-2">
                      <Loader2 className="animate-spin text-white mx-auto" size={24} />
                      <p className="text-xs font-mono">Loading PYQs...</p>
                    </div>
                  ) : pyqs.length === 0 ? (
                    <div className="py-12 text-center text-white/70">
                      <FileText className="mx-auto mb-2 opacity-40" size={36} />
                      <p className="text-sm">Help Build the PYQ Library</p>
                    </div>
                  ) : (
                    <div className="space-y-3">
                      {pyqs.map(renderMaterialRow)}
                    </div>
                  )}
                </div>
              </div>
            )}

            {/* Notes Section */}
            {activeSections.includes("notes") && (
              <div id="section-card-notes" className="vision-glass p-6 rounded-2xl border border-[#142921] relative flex flex-col justify-between min-h-[300px] shadow-xs transition-colors duration-200">
                <div>
                  <div className="flex justify-between items-center mb-6">
                    <h2 className="text-lg font-semibold text-white flex items-center gap-2">
                      <BookOpen className="text-white/85" size={18} /> Syllabus &amp; Notes
                    </h2>
                    {user && (
                      <button onClick={() => openUploadModal("notes")} className="text-xs text-[#1E3A2F] bg-[#FFFFFF] hover:bg-[#F0F4F2] font-semibold flex items-center gap-1 px-2.5 py-1.5 rounded-lg transition-colors cursor-pointer">
                        <Upload size={12} /> Upload
                      </button>
                    )}
                  </div>

                  {loading ? (
                    <div className="py-12 text-center text-white/80 space-y-2">
                      <Loader2 className="animate-spin text-white mx-auto" size={24} />
                      <p className="text-xs font-mono">Loading Notes...</p>
                    </div>
                  ) : notes.length === 0 ? (
                    <div className="py-12 text-center text-white/70">
                      <FileText className="mx-auto mb-2 opacity-40" size={36} />
                      <p className="text-sm">Expand the Notes Library</p>
                    </div>
                  ) : (
                    <div className="space-y-3">
                      {notes.map(renderMaterialRow)}
                    </div>
                  )}
                </div>
              </div>
            )}

            {/* Important Questions Section */}
            {activeSections.includes("questions") && (
              <div id="section-card-questions" className="vision-glass p-6 rounded-2xl border border-[#142921] relative flex flex-col justify-between min-h-[300px] shadow-xs transition-colors duration-200">
                <div>
                  <div className="flex justify-between items-center mb-6">
                    <h2 className="text-lg font-semibold text-white flex items-center gap-2">
                      <HelpCircle className="text-white/85" size={18} /> Key Questions &amp; Guides
                    </h2>
                    {user && (
                      <button onClick={() => openUploadModal("questions")} className="text-xs text-[#1E3A2F] bg-[#FFFFFF] hover:bg-[#F0F4F2] font-semibold flex items-center gap-1 px-2.5 py-1.5 rounded-lg transition-colors cursor-pointer">
                        <Upload size={12} /> Upload
                      </button>
                    )}
                  </div>

                  {loading ? (
                    <div className="py-12 text-center text-white/80 space-y-2">
                      <Loader2 className="animate-spin text-white mx-auto" size={24} />
                      <p className="text-xs font-mono">Loading Key Questions...</p>
                    </div>
                  ) : questions.length === 0 ? (
                    <div className="py-12 text-center text-white/70">
                      <FileText className="mx-auto mb-2 opacity-40" size={36} />
                      <p className="text-sm">Build the Exam Guide</p>
                    </div>
                  ) : (
                    <div className="space-y-3">
                      {questions.map(renderMaterialRow)}
                    </div>
                  )}
                </div>
              </div>
            )}

          </div>
        )}

      </div>

      {/* Upload Modal */}
      {isUploadModalOpen && (
        <QuickUploadModal
          isOpen={isUploadModalOpen}
          onClose={() => setIsUploadModalOpen(false)}
          onSuccess={() => fetchMaterials(true)}
          departmentId={deptId}
          semesterId={semId}
          subjectId={realSubjectId}
          category={uploadCategory}
        />
      )}

      {/* Admin Subject Delete Confirmation Modal */}
      {showDeleteSubjectModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/50 backdrop-blur-xs animate-in fade-in duration-150">
          <div className="bg-[#FFFFFF] border border-[#E5E7EB] p-6 rounded-2xl max-w-md w-full shadow-xl">
            <div className="w-11 h-11 rounded-xl bg-red-50 border border-red-200 flex items-center justify-center text-red-700 mb-4">
              <Trash2 size={20} />
            </div>

            <h3 className="font-serif text-2xl text-[#111827] mb-2">Delete Entire Subject?</h3>
            
            <p className="text-sm text-[#52525B] mb-4 leading-relaxed">
              Are you sure you want to permanently delete <strong className="text-[#111827]">&ldquo;{subjectName}&rdquo;</strong>?
            </p>

            <div className="bg-red-50 border border-red-200 rounded-xl p-3.5 mb-6 text-xs text-red-800 space-y-1">
              <p className="font-semibold flex items-center gap-1.5">
                Permanent Subject Deletion
              </p>
              <p className="text-red-700">
                This will delete the subject from the platform and remove all study materials associated with it. This action cannot be undone.
              </p>
            </div>

            <div className="flex items-center justify-end gap-3">
              <button
                type="button"
                onClick={() => setShowDeleteSubjectModal(false)}
                disabled={isDeletingSubject}
                className="px-4 py-2 rounded-lg border border-[#E5E7EB] text-[#111827] hover:bg-[#FAFAFA] text-sm font-medium transition-colors cursor-pointer disabled:opacity-50"
              >
                Cancel
              </button>

              <button
                type="button"
                onClick={handleDeleteSubject}
                disabled={isDeletingSubject}
                className="flex items-center gap-2 px-4 py-2 rounded-lg bg-red-600 hover:bg-red-700 text-white text-sm font-medium shadow-xs transition-colors cursor-pointer disabled:opacity-50"
              >
                {isDeletingSubject ? (
                  <>
                    <Loader2 size={16} className="animate-spin" />
                    <span>Deleting...</span>
                  </>
                ) : (
                  <>
                    <Trash2 size={16} />
                    <span>Yes, Delete Subject</span>
                  </>
                )}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}