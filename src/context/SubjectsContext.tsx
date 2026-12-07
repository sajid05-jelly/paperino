"use client";

import React, { createContext, useContext, useState, useEffect, useRef, useCallback } from "react";
import { collection, getDocs, serverTimestamp, setDoc, doc, query, where, getDoc, deleteDoc } from "firebase/firestore";
import { db, auth } from "@/lib/firebase";
import { SUBJECTS as STATIC_SUBJECTS, COMPREHENSIVE_CATALOG, DEFAULT_DEPARTMENTS } from "@/lib/subjects";
import { isSubjectDeleted, LEGACY_GLOBAL_DELETED_IDS } from "@/lib/deletedSubjects";

const DELETED_IDS_CACHE_KEY = "paperino_deleted_subject_ids_v1";
const DELETED_KEYS_CACHE_KEY = "paperino_deleted_subject_keys_v1";

function getLocalDeletedTombstones(): { deletedIds: string[]; deletedKeys: string[] } {
  const idSet = new Set<string>(LEGACY_GLOBAL_DELETED_IDS);
  const keySet = new Set<string>();
  if (typeof window !== "undefined") {
    try {
      const rawIds = localStorage.getItem(DELETED_IDS_CACHE_KEY);
      if (rawIds) {
        JSON.parse(rawIds).forEach((x: string) => x && idSet.add(String(x).toLowerCase().trim()));
      }
      const rawKeys = localStorage.getItem(DELETED_KEYS_CACHE_KEY);
      if (rawKeys) {
        JSON.parse(rawKeys).forEach((x: string) => x && keySet.add(String(x).toLowerCase().trim()));
      }
    } catch {}
  }
  return { deletedIds: Array.from(idSet), deletedKeys: Array.from(keySet) };
}

function clearLocalDeletedTombstoneForSubject(subjectId: string, deptId: string, semId: string) {
  if (typeof window === "undefined") return;
  try {
    const cleanId = String(subjectId || "").toLowerCase().trim();
    const normDept = String(deptId || "btech").toLowerCase().trim();
    const normSem = String(semId || "1").trim();
    const compositeKey = `${normDept}_${normSem}_${cleanId}`;

    const rawIds = localStorage.getItem(DELETED_IDS_CACHE_KEY);
    if (rawIds) {
      const filteredIds = (JSON.parse(rawIds) as string[]).filter((x) => String(x).toLowerCase().trim() !== cleanId);
      localStorage.setItem(DELETED_IDS_CACHE_KEY, JSON.stringify(filteredIds));
    }
    const rawKeys = localStorage.getItem(DELETED_KEYS_CACHE_KEY);
    if (rawKeys) {
      const filteredKeys = (JSON.parse(rawKeys) as string[]).filter((x) => String(x).toLowerCase().trim() !== compositeKey);
      localStorage.setItem(DELETED_KEYS_CACHE_KEY, JSON.stringify(filteredKeys));
    }
  } catch {}
}

export interface Department {
  id: string;
  name: string;
  code: string;
  totalSemesters: number;
  createdBy: string;
  contributorName?: string;
  status: "pending" | "approved" | "rejected";
  parentCourse?: string;
  createdAt?: any;
}

export interface Subject {
  id: string; // subjectId
  name: string; // subjectName
  code?: string; // subjectCode
  departmentId: string;
  semesterId: string;
  sections?: string[]; // configured material sections e.g. ["pyq", "notes", "questions"]
  status?: "pending" | "approved" | "rejected";
  contributorId?: string;
  contributorName?: string;
  createdAt?: any;
  hideSemester?: boolean;
}

interface SubjectsContextType {
  departments: Department[];
  subjects: Record<string, Record<string, Subject[]>>; // deptId -> semId -> subjects
  allSubjectsList: Subject[]; // flat list of all subjects
  deptMaterialCounts: Record<string, number>;
  loading: boolean;
  createDepartment: (
    name: string,
    code: string,
    totalSemesters: number,
    isContributor?: boolean,
    contributorId?: string,
    contributorName?: string
  ) => Promise<string>;
  createSubject: (
    deptId: string,
    semId: string,
    name: string,
    code?: string,
    isContributor?: boolean,
    contributorId?: string,
    contributorName?: string,
    sections?: string[]
  ) => Promise<string>;
  deleteSubject: (subjectId: string, deptId?: string, semId?: string) => Promise<void>;
  editSubject: (subjectId: string, name: string, code: string, deptId?: string, semId?: string) => Promise<void>;
  registerSubjectLocally: (subject: Subject) => void;
  refreshSubjects: (forceRefresh?: boolean) => Promise<void>;
  lazyLoadSubjects: (deptId: string, semId: string, force?: boolean) => Promise<void>;
  listenToDeptsWithMaterials: () => () => void;
}

// Convert COMPREHENSIVE_CATALOG to our Subject[] format across all departments and semesters
const getComprehensiveCatalogSubjects = (): Subject[] => {
  const map = new Map<string, Subject>();
  const { deletedIds, deletedKeys } = getLocalDeletedTombstones();

  COMPREHENSIVE_CATALOG.forEach((s) => {
    const dDept = (s.departmentId || "btech").toLowerCase().trim();
    const dSem = String(s.semesterId || "1").trim();
    const cleanId = (s.id || "").toLowerCase().trim();
    const key = `${dDept}_${dSem}_${cleanId}`;

    if (isSubjectDeleted({ id: cleanId, departmentId: dDept, semesterId: dSem }, deletedIds, deletedKeys)) {
      return;
    }

    if (!map.has(key)) {
      map.set(key, {
        id: cleanId,
        name: s.name,
        code: s.code || "",
        departmentId: dDept,
        semesterId: dSem,
        sections: s.sections,
        status: "approved",
        contributorId: s.contributorId || "system",
        contributorName: s.contributorName || "System",
        hideSemester: (s as any).hideSemester || false
      });
    }
  });

  return Array.from(map.values());
};

const getInitialDepartments = (): Department[] => {
  return DEFAULT_DEPARTMENTS.map(d => ({
    id: d.id,
    name: d.name,
    code: d.code,
    totalSemesters: d.totalSemesters,
    createdBy: "system",
    status: d.status
  }));
};

const SubjectsContext = createContext<SubjectsContextType>({
  departments: [],
  subjects: {},
  allSubjectsList: [],
  deptMaterialCounts: {},
  loading: true,
  createDepartment: async () => "",
  createSubject: async () => "",
  deleteSubject: async () => {},
  editSubject: async () => {},
  registerSubjectLocally: () => {},
  refreshSubjects: async () => {},
  lazyLoadSubjects: async () => {},
  listenToDeptsWithMaterials: () => () => {}
});

export const useSubjects = () => useContext(SubjectsContext);

export const SubjectsProvider = ({ children }: { children: React.ReactNode }) => {
  const [departments, setDepartments] = useState<Department[]>(() => getInitialDepartments());
  const [subjects, setSubjects] = useState<Record<string, Record<string, Subject[]>>>(() => {
    const initialList = getComprehensiveCatalogSubjects();
    const grouped: Record<string, Record<string, Subject[]>> = {};
    initialList.forEach((sub) => {
      if (!grouped[sub.departmentId]) grouped[sub.departmentId] = {};
      if (!grouped[sub.departmentId][sub.semesterId]) grouped[sub.departmentId][sub.semesterId] = [];
      grouped[sub.departmentId][sub.semesterId].push(sub);
    });
    return grouped;
  });
  const [allSubjectsList, setAllSubjectsList] = useState<Subject[]>(() => getComprehensiveCatalogSubjects());
  const [deptMaterialCounts, setDeptMaterialCounts] = useState<Record<string, number>>({});
  const [loading, setLoading] = useState(false);
  const loadedSemestersRef = useRef<Record<string, boolean | undefined>>({});
  const inFlightRequestsRef = useRef<Record<string, Promise<void> | undefined>>({});
  const initialFetchDone = useRef(false);
  const countsLoadedRef = useRef(false);
  const locallyRegisteredSubjectsRef = useRef<Subject[]>([]);

  const listenToDeptsWithMaterials = useCallback(() => {
    const dummyUnsub = () => {};

    if (countsLoadedRef.current) {
      return dummyUnsub;
    }

    if (typeof window !== "undefined") {
      const cached = sessionStorage.getItem("paperino_dept_material_counts");
      if (cached) {
        try {
          const parsed = JSON.parse(cached);
          setDeptMaterialCounts(parsed);
          countsLoadedRef.current = true;
          return dummyUnsub;
        } catch (e) {
          console.error("Failed to parse cached material counts:", e);
        }
      }
    }

    fetch("/api/stats/material-counts")
      .then((res) => res.json())
      .then((data) => {
        if (data?.departments) {
          setDeptMaterialCounts(data.departments);
          if (typeof window !== "undefined") {
            sessionStorage.setItem("paperino_dept_material_counts", JSON.stringify(data.departments));
          }
        }
        countsLoadedRef.current = true;
      })
      .catch((err) => {
        console.warn("[SubjectsContext] Material counts fetch notice:", err?.message || err);
        countsLoadedRef.current = true;
      });

    return dummyUnsub;
  }, []);

  const refreshSubjects = useCallback(async (forceRefresh: boolean = false) => {
    try {
      let deptList: Department[] = [];

      if (forceRefresh && typeof window !== "undefined") {
        try {
          localStorage.removeItem("paperino_cached_depts_v3");
          localStorage.removeItem("paperino_cached_depts_ts_v3");
          localStorage.removeItem("paperino_cached_dynamic_subs_v4");
          localStorage.removeItem("paperino_cached_dynamic_subs_ts_v4");
          localStorage.removeItem("paperino_cached_dynamic_subs_v5");
          localStorage.removeItem("paperino_cached_dynamic_subs_ts_v5");
          localStorage.removeItem("paperino_cached_dynamic_subs_v6");
          localStorage.removeItem("paperino_cached_dynamic_subs_ts_v6");
          localStorage.removeItem("paperino_cached_dynamic_subs_v7");
          localStorage.removeItem("paperino_cached_dynamic_subs_ts_v7");
          localStorage.removeItem("paperino_cached_dynamic_subs_v8");
          localStorage.removeItem("paperino_cached_dynamic_subs_ts_v8");
          localStorage.removeItem("paperino_cached_dynamic_subs_v9");
          localStorage.removeItem("paperino_cached_dynamic_subs_ts_v9");
          sessionStorage.removeItem("paperino_cached_depts_v3");
          sessionStorage.removeItem("paperino_cached_depts_ts_v3");
          sessionStorage.removeItem("paperino_cached_dynamic_subs_v4");
          sessionStorage.removeItem("paperino_cached_dynamic_subs_ts_v4");
          sessionStorage.removeItem("paperino_cached_dynamic_subs_v5");
          sessionStorage.removeItem("paperino_cached_dynamic_subs_ts_v5");
          sessionStorage.removeItem("paperino_cached_dynamic_subs_v6");
          sessionStorage.removeItem("paperino_cached_dynamic_subs_ts_v6");
          sessionStorage.removeItem("paperino_cached_dynamic_subs_v7");
          sessionStorage.removeItem("paperino_cached_dynamic_subs_ts_v7");
          sessionStorage.removeItem("paperino_cached_dynamic_subs_v8");
          sessionStorage.removeItem("paperino_cached_dynamic_subs_ts_v8");
          sessionStorage.removeItem("paperino_cached_dynamic_subs_v9");
          sessionStorage.removeItem("paperino_cached_dynamic_subs_ts_v9");
        } catch {}
        loadedSemestersRef.current = {};
      }

      // Check local cache first (24h TTL to protect Firestore quota)
      const DEPT_CACHE_TTL_MS = 24 * 60 * 60 * 1000;
      if (!forceRefresh && typeof window !== "undefined") {
        try {
          const cachedDepts = localStorage.getItem("paperino_cached_depts_v3") || sessionStorage.getItem("paperino_cached_depts_v3");
          const cacheTimestamp = localStorage.getItem("paperino_cached_depts_ts_v3") || sessionStorage.getItem("paperino_cached_depts_ts_v3");
          
          if (cachedDepts && cacheTimestamp) {
            const isFresh = (Date.now() - parseInt(cacheTimestamp)) < DEPT_CACHE_TTL_MS;
            if (isFresh) {
              try {
                deptList = JSON.parse(cachedDepts);
              } catch (e) {}
            }
          }
        } catch {}
      }

      // Defer client Firestore departments scan unless /api/subjects fails below (prevents redundant unauthenticated full-collection reads)
      const hadCachedDepts = deptList.length > 0;

      // Merge with default canonical departments so no department is ever hidden or lost
      const deptMap = new Map<string, Department>();
      getInitialDepartments().forEach(d => deptMap.set(d.id, d));
      deptList.forEach(d => {
        const cleanId = (d.id || "").toLowerCase().trim();
        deptMap.set(cleanId, {
          ...d,
          id: cleanId,
          totalSemesters: Number(d.totalSemesters) || 8,
          status: d.status || "approved"
        });
      });

      const finalDeptList = Array.from(deptMap.values());
      finalDeptList.sort((a, b) => a.code.localeCompare(b.code));
      setDepartments(finalDeptList);

      // 2. Fetch authoritative deleted-subject tombstones so deleted catalog/dynamic subjects never reappear
      const localTombstones = getLocalDeletedTombstones();
      const deletedIdSet = new Set<string>(localTombstones.deletedIds);
      const deletedKeySet = new Set<string>(localTombstones.deletedKeys);
      try {
        const delUrl = forceRefresh ? "/api/subjects/deleted?refresh=true" : "/api/subjects/deleted";
        const delRes = await fetch(delUrl, forceRefresh ? { cache: "no-store" } : undefined);
        if (delRes.ok) {
          const delData = await delRes.json();
          const serverIds: string[] = Array.isArray(delData.deletedIds) ? delData.deletedIds : [];
          const serverKeys: string[] = Array.isArray(delData.deletedKeys) ? delData.deletedKeys : [];
          serverIds.forEach((id) => id && deletedIdSet.add(String(id).toLowerCase().trim()));
          serverKeys.forEach((k) => k && deletedKeySet.add(String(k).toLowerCase().trim()));
          if (typeof window !== "undefined") {
            try {
              localStorage.setItem(DELETED_IDS_CACHE_KEY, JSON.stringify(Array.from(deletedIdSet)));
              localStorage.setItem(DELETED_KEYS_CACHE_KEY, JSON.stringify(Array.from(deletedKeySet)));
            } catch {}
          }
        }
      } catch (delErr) {
        console.warn("[SubjectsContext] Failed to fetch deleted subjects tombstone list:", delErr);
      }

      const deletedIds = Array.from(deletedIdSet);
      const deletedKeys = Array.from(deletedKeySet);

      // 3. Load dynamic subjects via resilient dual-DB Server API (/api/subjects reads MongoDB + Firestore)
      // and fall back to client Firestore only if API request itself fails.
      let dynamicSubs: Subject[] = [];
      const SUB_CACHE_TTL_MS = 15 * 60 * 1000; // 15 min TTL (invalidated immediately on mutations)
      let cachedSubsFound = false;

      if (!forceRefresh && typeof window !== "undefined") {
        try {
          const cachedSubs = localStorage.getItem("paperino_cached_dynamic_subs_v9") || sessionStorage.getItem("paperino_cached_dynamic_subs_v9");
          const cacheTs = localStorage.getItem("paperino_cached_dynamic_subs_ts_v9") || sessionStorage.getItem("paperino_cached_dynamic_subs_ts_v9");
          if (cachedSubs && cacheTs && (Date.now() - parseInt(cacheTs)) < SUB_CACHE_TTL_MS) {
            try {
              dynamicSubs = JSON.parse(cachedSubs);
              cachedSubsFound = true;
            } catch (e) {}
          }
        } catch {}
      }

      if (!cachedSubsFound) {
        let fetchedViaApi = false;
        try {
          const apiUrl = forceRefresh ? "/api/subjects?refresh=true" : "/api/subjects";
          const subRes = await fetch(apiUrl, forceRefresh ? { cache: "no-store" } : undefined);
          if (subRes.ok) {
            const subData = await subRes.json();
            if (Array.isArray(subData?.subjects)) {
              dynamicSubs = subData.subjects;
              fetchedViaApi = true;
            }
            if (Array.isArray(subData?.departments) && subData.departments.length > 0) {
              const apiDeptMap = new Map<string, Department>();
              finalDeptList.forEach((d) => apiDeptMap.set(d.id, d));
              subData.departments.forEach((d: Department) => {
                const cleanId = (d.id || "").toLowerCase().trim();
                if (cleanId && d.status !== "rejected") {
                  apiDeptMap.set(cleanId, {
                    ...d,
                    id: cleanId,
                    totalSemesters: Number(d.totalSemesters) || 8,
                    status: d.status || "approved",
                  });
                }
              });
              const mergedDepts = Array.from(apiDeptMap.values()).sort((a, b) => a.code.localeCompare(b.code));
              setDepartments(mergedDepts);
              if (typeof window !== "undefined") {
                try {
                  localStorage.setItem("paperino_cached_depts_v3", JSON.stringify(subData.departments));
                  localStorage.setItem("paperino_cached_depts_ts_v3", Date.now().toString());
                  sessionStorage.setItem("paperino_cached_depts_v3", JSON.stringify(subData.departments));
                  sessionStorage.setItem("paperino_cached_depts_ts_v3", Date.now().toString());
                } catch {}
              }
            }
          }
        } catch (apiErr) {
          console.warn("[SubjectsContext] /api/subjects fallback to client Firestore:", apiErr);
        }

        if (!fetchedViaApi && !hadCachedDepts) {
          try {
            const deptSnapshot = await getDocs(collection(db, "departments"));
            const fallbackDepts: Department[] = [];
            deptSnapshot.forEach((docSnap) => {
              const data = docSnap.data();
              if (data.status !== "rejected") {
                fallbackDepts.push({ id: docSnap.id, ...data } as Department);
              }
            });
            if (fallbackDepts.length > 0) {
              const fallbackDeptMap = new Map<string, Department>();
              finalDeptList.forEach((d) => fallbackDeptMap.set(d.id, d));
              fallbackDepts.forEach((d) => {
                const cleanId = (d.id || "").toLowerCase().trim();
                if (cleanId) {
                  fallbackDeptMap.set(cleanId, {
                    ...d,
                    id: cleanId,
                    totalSemesters: Number(d.totalSemesters) || 8,
                    status: d.status || "approved",
                  });
                }
              });
              setDepartments(Array.from(fallbackDeptMap.values()).sort((a, b) => a.code.localeCompare(b.code)));
              if (typeof window !== "undefined") {
                try {
                  localStorage.setItem("paperino_cached_depts_v3", JSON.stringify(fallbackDepts));
                  localStorage.setItem("paperino_cached_depts_ts_v3", Date.now().toString());
                } catch {}
              }
            }
          } catch (deptErr) {
            console.warn("[SubjectsContext] Firestore departments fallback notice:", deptErr);
          }
        }

        if (!fetchedViaApi) {
          try {
            const dynSnapshot = await getDocs(collection(db, "dynamic_subjects"));
            dynSnapshot.forEach((docSnap) => {
              const data = docSnap.data();
              // Never hide subjects: allow approved and pending contributor submissions
              if (data.status !== "rejected") {
                const dDept = (data.departmentId || "btech").toLowerCase().trim();
                const dSem = String(data.semesterId || "1").trim();
                const cleanId = (data.subjectId || docSnap.id || "").toLowerCase().trim();
                if (cleanId && data.name) {
                  dynamicSubs.push({
                    id: cleanId,
                    name: data.name,
                    code: data.code || "",
                    departmentId: dDept,
                    semesterId: dSem,
                    sections: Array.isArray(data.sections) ? data.sections : undefined,
                    status: data.status || "approved",
                    contributorId: data.contributorId || null,
                    contributorName: data.contributorName || null,
                    createdAt: data.createdAt,
                    hideSemester: data.hideSemester || false
                  });
                }
              }
            });
          } catch (dynErr) {
            console.warn("[SubjectsContext] Error fetching dynamic_subjects, using catalog fallback:", dynErr);
          }
        }

        if (typeof window !== "undefined" && (fetchedViaApi || dynamicSubs.length > 0)) {
          try {
            localStorage.setItem("paperino_cached_dynamic_subs_v9", JSON.stringify(dynamicSubs));
            localStorage.setItem("paperino_cached_dynamic_subs_ts_v9", Date.now().toString());
            sessionStorage.setItem("paperino_cached_dynamic_subs_v9", JSON.stringify(dynamicSubs));
            sessionStorage.setItem("paperino_cached_dynamic_subs_ts_v9", Date.now().toString());
          } catch {}
        }
      }

      // Merge base catalog subjects with Firestore live subjects (excluding any admin-deleted subjects)
      const combinedMap = new Map<string, Subject>();

      // Baseline: Add all comprehensive catalog subjects first (excluding deleted tombstones)
      getComprehensiveCatalogSubjects().forEach((s) => {
        if (isSubjectDeleted(s, deletedIds, deletedKeys)) return;
        const key = `${s.departmentId}_${s.semesterId}_${s.id.toLowerCase().trim()}`;
        combinedMap.set(key, s);
      });

      // Overlay locally registered subjects (optimistic creations) + live dynamic subjects (excluding deleted tombstones)
      for (const localSub of locallyRegisteredSubjectsRef.current) {
        if (isSubjectDeleted(localSub, deletedIds, deletedKeys)) continue;
        const key = `${localSub.departmentId}_${localSub.semesterId}_${localSub.id.toLowerCase().trim()}`;
        const existing = combinedMap.get(key);
        combinedMap.set(key, existing ? { ...existing, ...localSub } : localSub);
      }

      dynamicSubs.forEach((s) => {
        if (isSubjectDeleted(s, deletedIds, deletedKeys)) return;
        const key = `${s.departmentId}_${s.semesterId}_${s.id.toLowerCase().trim()}`;
        const existing = combinedMap.get(key);
        if (existing) {
          combinedMap.set(key, { ...existing, ...s });
        } else {
          combinedMap.set(key, s);
        }
      });

      const fullSubjectsList = Array.from(combinedMap.values());
      fullSubjectsList.sort((a, b) => (a.name || "").localeCompare(b.name || ""));

      setAllSubjectsList(fullSubjectsList);

      const grouped: Record<string, Record<string, Subject[]>> = {};
      fullSubjectsList.forEach((sub) => {
        if (!grouped[sub.departmentId]) {
          grouped[sub.departmentId] = {};
        }
        if (!grouped[sub.departmentId][sub.semesterId]) {
          grouped[sub.departmentId][sub.semesterId] = [];
        }
        grouped[sub.departmentId][sub.semesterId].push(sub);
      });

      setSubjects(grouped);
    } catch (error) {
      console.error("Error refreshing subjects catalog:", error);
    } finally {
      setLoading(false);
    }
  }, []);

  const lazyLoadSubjects = useCallback(async (deptId: string, semId: string, force: boolean = false): Promise<void> => {
    if (!deptId || !semId) return;

    const normDept = deptId.toLowerCase().trim();
    const normSem = String(semId).trim();
    const cacheKey = `${normDept}_${normSem}`;

    if (!force && loadedSemestersRef.current[cacheKey]) {
      return;
    }

    const inFlight = inFlightRequestsRef.current[cacheKey];
    if (inFlight) {
      return inFlight;
    }

    const fetchPromise = (async () => {
      try {
        const semNum = Number(normSem);
        const semValues = !isNaN(semNum) ? [normSem, semNum] : [normSem];

        const q = query(
          collection(db, "dynamic_subjects"),
          where("departmentId", "==", normDept),
          where("semesterId", "in", semValues)
        );
        
        let subSnapshot = await getDocs(q);

        if (subSnapshot.empty && normDept !== deptId) {
          const fallbackQ = query(
            collection(db, "dynamic_subjects"),
            where("departmentId", "==", deptId),
            where("semesterId", "in", semValues)
          );
          subSnapshot = await getDocs(fallbackQ);
        }

        const { deletedIds, deletedKeys } = getLocalDeletedTombstones();
        const newSubjects: Subject[] = [];

        subSnapshot.forEach((docSnap) => {
          const data = docSnap.data();
          const subId = data.subjectId || docSnap.id;
          if (
            data.status !== "rejected" &&
            data.name &&
            !isSubjectDeleted({ id: subId, departmentId: normDept, semesterId: normSem }, deletedIds, deletedKeys)
          ) {
            newSubjects.push({
              id: subId,
              name: data.name,
              code: data.code || "",
              departmentId: normDept,
              semesterId: normSem,
              sections: Array.isArray(data.sections) ? data.sections : undefined,
              status: data.status || "approved",
              contributorId: data.contributorId || null,
              contributorName: data.contributorName || null,
              createdAt: data.createdAt
            });
          }
        });

        // Update state in-memory merging with existing catalog
        setSubjects(prev => {
          const copy = { ...prev };
          if (!copy[deptId]) copy[deptId] = {};
          if (normDept !== deptId && !copy[normDept]) copy[normDept] = {};
          
          // Retain base catalog entries
          const catalogSubs = getComprehensiveCatalogSubjects().filter(s => 
            (s.departmentId === deptId || s.departmentId === normDept) && 
            String(s.semesterId) === normSem
          );
          const combined = [...catalogSubs];
          
          newSubjects.forEach(newSub => {
            const idx = combined.findIndex(s => s.id.toLowerCase() === newSub.id.toLowerCase());
            if (idx !== -1) {
              combined[idx] = { ...combined[idx], ...newSub };
            } else {
              combined.push(newSub);
            }
          });
          
          copy[deptId][normSem] = combined;
          if (normDept !== deptId) {
            copy[normDept][normSem] = combined;
          }
          return copy;
        });

        setAllSubjectsList(prev => {
          const withoutThisDeptSem = prev.filter(
            s => !(
              (s.departmentId === deptId || s.departmentId === normDept) && 
              String(s.semesterId) === normSem && 
              s.contributorId !== "system"
            )
          );
          return [...withoutThisDeptSem, ...newSubjects];
        });

        loadedSemestersRef.current[cacheKey] = true;
        if (normDept !== deptId) {
          loadedSemestersRef.current[`${deptId}_${normSem}`] = true;
        }
      } catch (err) {
        console.warn("[SubjectsContext] Failed to lazy load subjects from Firestore (retaining catalog):", err);
      } finally {
        delete inFlightRequestsRef.current[cacheKey];
      }
    })();

    inFlightRequestsRef.current[cacheKey] = fetchPromise;
    return fetchPromise;
  }, []);

  useEffect(() => {
    if (!initialFetchDone.current) {
      initialFetchDone.current = true;
      refreshSubjects();
    }
  }, []);

  const createDepartment = async (
    name: string,
    code: string,
    totalSemesters: number,
    isContributor: boolean = false,
    contributorId?: string,
    contributorName?: string
  ): Promise<string> => {
    const generatedId = name.toLowerCase().trim().replace(/[^a-z0-9]/g, "-");
    
    if (departments.find(d => d.id === generatedId)) {
      throw new Error("A department with this name already exists.");
    }

    await setDoc(doc(db, "departments", generatedId), {
      name: name.trim(),
      code: code.trim(),
      totalSemesters,
      createdBy: contributorId || "system",
      contributorName: contributorName || null,
      status: "approved",
      createdAt: serverTimestamp()
    });

    await refreshSubjects(true);
    return generatedId;
  };

  const registerSubjectLocally = useCallback((subject: Subject) => {
    const cleanId = String(subject.id || "").toLowerCase().trim();
    const deptId = String(subject.departmentId || "btech").toLowerCase().trim();
    const semId = String(subject.semesterId || "1").trim();
    if (!cleanId || !subject.name) return;

    const normalized: Subject = {
      ...subject,
      id: cleanId,
      departmentId: deptId,
      semesterId: semId,
      status: subject.status || "approved",
    };

    clearLocalDeletedTombstoneForSubject(cleanId, deptId, semId);
    const localIdx = locallyRegisteredSubjectsRef.current.findIndex(
      (s) => s.departmentId === deptId && String(s.semesterId) === semId && s.id.toLowerCase() === cleanId
    );
    if (localIdx !== -1) {
      locallyRegisteredSubjectsRef.current[localIdx] = normalized;
    } else {
      locallyRegisteredSubjectsRef.current.push(normalized);
    }
    if (typeof window !== "undefined") {
      try {
        localStorage.removeItem("paperino_cached_dynamic_subs_v9");
        localStorage.removeItem("paperino_cached_dynamic_subs_ts_v9");
        sessionStorage.removeItem("paperino_cached_dynamic_subs_v9");
        sessionStorage.removeItem("paperino_cached_dynamic_subs_ts_v9");
      } catch {}
    }

    setAllSubjectsList((prev) => {
      const idx = prev.findIndex(
        (s) =>
          s.departmentId === deptId &&
          String(s.semesterId) === semId &&
          s.id.toLowerCase() === cleanId
      );
      const next = [...prev];
      if (idx !== -1) {
        next[idx] = { ...next[idx], ...normalized };
      } else {
        next.push(normalized);
      }
      next.sort((a, b) => (a.name || "").localeCompare(b.name || ""));
      return next;
    });

    setSubjects((prev) => {
      const copy = { ...prev };
      copy[deptId] = { ...(copy[deptId] || {}) };
      const semList = [...(copy[deptId][semId] || [])];
      const idx = semList.findIndex((s) => s.id.toLowerCase() === cleanId);
      if (idx !== -1) {
        semList[idx] = { ...semList[idx], ...normalized };
      } else {
        semList.push(normalized);
      }
      copy[deptId][semId] = semList;
      return copy;
    });
  }, []);

  const createSubject = async (
    deptId: string,
    semId: string,
    name: string,
    code?: string,
    isContributor: boolean = false,
    contributorId?: string,
    contributorName?: string,
    sections: string[] = []
  ): Promise<string> => {
    const generatedId = code 
      ? code.toLowerCase().trim().replace(/[^a-z0-9]/g, "") 
      : name.toLowerCase().trim().replace(/[^a-z0-9]+/g, "-").replace(/^-+|-+$/g, "");
    
    if (subjects[deptId]?.[semId]?.find(s => s.id === generatedId)) {
      throw new Error("A subject with this code or name already exists in this semester.");
    }

    const docId = `${deptId}_sem${semId}_${generatedId}`;
    const deptObj = departments.find(d => d.id === deptId);
    const deptDisplayName = deptObj ? deptObj.name : deptId.toUpperCase();

    let apiSuccess = false;
    let createdSubject: Subject | null = null;
    const currentUser = auth.currentUser;
    if (currentUser) {
      let token = "";
      try {
        token = await currentUser.getIdToken();
      } catch (tokenErr) {
        console.warn("Token fetch warning before course creation:", tokenErr);
      }

      if (token) {
        let res: Response;
        try {
          res = await fetch("/api/courses/create", {
            method: "POST",
            headers: {
              "Content-Type": "application/json",
              "Authorization": `Bearer ${token}`
            },
            body: JSON.stringify({
              departmentId: deptId,
              departmentName: deptDisplayName,
              semesterId: semId,
              name: name.trim(),
              code: code ? code.trim() : "",
              sections: Array.isArray(sections) ? sections : [],
              isSuggestion: false,
              creatorName: contributorName || currentUser.displayName || currentUser.email?.split("@")[0],
              creatorEmail: currentUser.email
            })
          });
        } catch (networkErr: any) {
          throw new Error(networkErr?.message || "Network error while creating subject. Please try again.");
        }

        const errRes = await res.json().catch(() => ({}));
        if (!res.ok) {
          throw new Error(errRes?.error || "Failed to create subject on server.");
        }
        apiSuccess = true;
        if (errRes?.subject) {
          createdSubject = errRes.subject;
        }
      }
    }

    if (!apiSuccess) {
      await setDoc(doc(db, "dynamic_subjects", docId), {
        subjectId: generatedId,
        name: name.trim(),
        code: code ? code.trim() : "",
        departmentId: deptId,
        semesterId: semId,
        sections: Array.isArray(sections) ? sections : [],
        createdBy: contributorId || "system",
        contributorId: contributorId || null,
        contributorName: contributorName || null,
        status: "approved", // Immediately approved so it never hides
        createdAt: serverTimestamp()
      });
    }

    registerSubjectLocally(
      createdSubject || {
        id: generatedId,
        name: name.trim(),
        code: code ? code.trim() : "",
        departmentId: deptId,
        semesterId: semId,
        sections: Array.isArray(sections) ? sections : [],
        status: "approved",
        contributorId: contributorId || undefined,
        contributorName: contributorName || undefined,
      }
    );

    const cacheKey = `${deptId}_${semId}`;
    delete loadedSemestersRef.current[cacheKey];
    await refreshSubjects(true);

    return generatedId;
  };

  const deleteSubject = async (
    subjectId: string,
    deptId: string = "btech",
    semId: string = "1"
  ): Promise<void> => {
    let apiSuccess = false;
    const currentUser = auth.currentUser;
    if (currentUser) {
      try {
        const token = await currentUser.getIdToken();
        const res = await fetch("/api/admin/delete-subject", {
          method: "POST",
          headers: {
            "Content-Type": "application/json",
            "Authorization": `Bearer ${token}`
          },
          body: JSON.stringify({
            subjectId,
            departmentId: deptId,
            semesterId: semId
          })
        });

        if (res.ok) {
          apiSuccess = true;
        } else {
          const errData = await res.json().catch(() => ({}));
          throw new Error(errData.error || "Failed to delete subject via server API.");
        }
      } catch (apiErr: any) {
        console.warn("API delete subject error, checking client fallback:", apiErr);
        if (apiErr.message && !apiErr.message.includes("Failed to fetch")) {
          throw apiErr;
        }
      }
    }

    const cleanSubjectId = String(subjectId).toLowerCase().trim();
    const normDept = String(deptId || "btech").toLowerCase().trim();
    const normSem = String(semId || "1").trim();
    const compositeKey = `${normDept}_${normSem}_${cleanSubjectId}`;

    if (!apiSuccess) {
      const constructedDocId = `${normDept}_sem${normSem}_${cleanSubjectId}`;
      try {
        await deleteDoc(doc(db, "dynamic_subjects", constructedDocId));
      } catch (e) {}
      try {
        await deleteDoc(doc(db, "dynamic_subjects", cleanSubjectId));
      } catch (e) {}
    }

    if (typeof window !== "undefined") {
      try {
        const existingKeys = JSON.parse(localStorage.getItem(DELETED_KEYS_CACHE_KEY) || "[]");
        if (!existingKeys.includes(compositeKey)) {
          existingKeys.push(compositeKey);
          localStorage.setItem(DELETED_KEYS_CACHE_KEY, JSON.stringify(existingKeys));
        }
      } catch {}
      sessionStorage.removeItem("paperino_cached_dynamic_subs_v9");
      sessionStorage.removeItem("paperino_cached_dynamic_subs_ts_v9");
      localStorage.removeItem("paperino_cached_dynamic_subs_v9");
      localStorage.removeItem("paperino_cached_dynamic_subs_ts_v9");
    }

    // Optimistically strip deleted subject from live UI state immediately
    locallyRegisteredSubjectsRef.current = locallyRegisteredSubjectsRef.current.filter(
      (s) => !isSubjectDeleted(s, [], [compositeKey])
    );
    setAllSubjectsList((prev) =>
      prev.filter((s) => !isSubjectDeleted(s, [], [compositeKey]))
    );
    await refreshSubjects(true);
  };

  const editSubject = async (
    subjectId: string,
    name: string,
    code: string,
    deptId: string = "btech",
    semId: string = "1"
  ): Promise<void> => {
    let apiSuccess = false;
    const currentUser = auth.currentUser;
    if (currentUser) {
      try {
        const token = await currentUser.getIdToken();
        const res = await fetch("/api/admin/edit-subject", {
          method: "POST",
          headers: {
            "Content-Type": "application/json",
            "Authorization": `Bearer ${token}`
          },
          body: JSON.stringify({
            subjectId,
            name,
            code,
            departmentId: deptId,
            semesterId: semId
          })
        });

        if (res.ok) {
          apiSuccess = true;
        } else {
          const errData = await res.json().catch(() => ({}));
          throw new Error(errData.error || "Failed to edit subject.");
        }
      } catch (apiErr: any) {
        console.warn("API edit subject error:", apiErr);
        throw apiErr;
      }
    }

    if (typeof window !== "undefined") {
      sessionStorage.removeItem("paperino_cached_dynamic_subs_v3");
      sessionStorage.removeItem("paperino_cached_dynamic_subs_ts_v1");
    }
    await refreshSubjects(true);
  };

  return (
    <SubjectsContext.Provider
      value={{
        departments,
        subjects,
        allSubjectsList,
        deptMaterialCounts,
        loading,
        createDepartment,
        createSubject,
        deleteSubject,
        editSubject,
        registerSubjectLocally,
        refreshSubjects,
        lazyLoadSubjects,
        listenToDeptsWithMaterials
      }}
    >
      {children}
    </SubjectsContext.Provider>
  );
};
