import {
  SUBJECTS as STATIC_SUBJECTS,
  COMPREHENSIVE_CATALOG,
  isMatchingDepartment,
} from "@/lib/subjects";

export interface ResolveSubjectInput {
  departmentId?: string;
  semId: string;
  subjectId?: string;
  slug?: string;
  aliases?: string[];
}

/** Normalize a subject slug or identifier cleanly for matching across routes and catalogs. */
export function normalizeSubjectSlug(nameOrId: string): string {
  return String(nameOrId || "")
    .toLowerCase()
    .replace(/[^a-z0-9\s-]/g, "")
    .trim()
    .replace(/\s+/g, "-");
}

function normalizeAlnum(val: string): string {
  return String(val || "").toLowerCase().replace(/[^a-z0-9]/g, "");
}

/**
 * Resolve all candidate subject IDs, codes, and slugs (e.g. "dld" <-> "digital-logic-design",
 * "ml5" <-> "machine-learning", or course codes in COMPREHENSIVE_CATALOG).
 */
export function resolveCandidateSubjectIds(input: ResolveSubjectInput): Set<string> {
  const cleanSemId = String(input.semId || "").replace(/^semester-/, "").trim();
  const candidates = new Set<string>();

  const addCand = (val?: string | null) => {
    if (!val) return;
    const trimmed = String(val).trim();
    if (!trimmed) return;
    candidates.add(trimmed);
    candidates.add(trimmed.toLowerCase());
  };

  addCand(input.subjectId);
  addCand(input.slug);
  (input.aliases || []).forEach(addCand);

  const normCands = new Set<string>();
  const syncNormCands = () => {
    candidates.forEach((c) => {
      const n = normalizeAlnum(c);
      if (n) normCands.add(n);
    });
  };
  syncNormCands();

  const semSubs = STATIC_SUBJECTS[cleanSemId] || [];
  const catalogSubs = (COMPREHENSIVE_CATALOG || []).filter(
    (s) => String(s.semesterId).replace(/^semester-/, "").trim() === cleanSemId
  );

  // Two passes ensure catalog entry -> slug -> canonical STATIC_SUBJECTS short ID (and vice versa)
  for (let pass = 0; pass < 2; pass++) {
    for (const sub of semSubs) {
      const sSlug = normalizeSubjectSlug(sub.name);
      if (
        normCands.has(normalizeAlnum(sub.id)) ||
        normCands.has(normalizeAlnum(sSlug)) ||
        normCands.has(normalizeAlnum(sub.name))
      ) {
        addCand(sub.id);
        addCand(sSlug);
      }
    }

    for (const cat of catalogSubs) {
      if (
        input.departmentId &&
        input.departmentId !== "all" &&
        cat.departmentId &&
        !isMatchingDepartment(input.departmentId, cat.departmentId)
      ) {
        continue;
      }
      const cSlug = normalizeSubjectSlug(cat.name);
      if (
        normCands.has(normalizeAlnum(cat.id)) ||
        normCands.has(normalizeAlnum(cSlug)) ||
        normCands.has(normalizeAlnum(cat.name)) ||
        (cat.code && normCands.has(normalizeAlnum(cat.code)))
      ) {
        addCand(cat.id);
        addCand(cSlug);
        if (cat.code) addCand(cat.code);
      }
    }
    syncNormCands();
  }

  return candidates;
}

/** Check whether a material's subjectId matches any candidate subject ID/slug. */
export function matchesSubjectCandidate(
  matSubjectId: string | undefined | null,
  candidateSubjectIds: Set<string>,
  exactOnly: boolean = false
): boolean {
  const mSub = String(matSubjectId || "").toLowerCase().trim();
  if (!mSub) return false;
  const mSubClean = normalizeAlnum(mSub);
  if (!mSubClean) return false;

  for (const rawCand of candidateSubjectIds) {
    const cand = rawCand.toLowerCase().trim();
    const candClean = normalizeAlnum(cand);
    if (!candClean) continue;

    if (mSub === cand || mSubClean === candClean) return true;
    if (
      !exactOnly &&
      ((mSubClean.length >= 3 && candClean.includes(mSubClean)) ||
        (candClean.length >= 3 && mSubClean.includes(candClean)))
    ) {
      return true;
    }
  }
  return false;
}

/**
 * Filter verified_materials.json records cleanly with progressive resilience:
 * 1) Same semester + matching department + candidate ID/slug match
 * 2) If empty, same semester + exact subject ID/slug match (handles legacy items tagged under "btech" for b---sc/mba/mca/science/allied-health)
 * 3) If still empty, matching department across semesters with exact subject ID/slug match
 */
export function filterVerifiedMaterials<T extends Record<string, any>>(
  records: T[],
  options: {
    departmentId?: string;
    semId: string;
    candidateSubjectIds: Set<string>;
  }
): T[] {
  const cleanSem = String(options.semId || "").replace(/^semester-/, "").trim();
  const normDept = (options.departmentId || "").toLowerCase().trim();

  // Pass 1: Strict semester + matching department
  const strict = records.filter((m) => {
    const matchSem = String(m.semesterId || "").replace(/^semester-/, "").trim() === cleanSem;
    if (!matchSem) return false;
    const matchDept = !normDept || normDept === "all" || isMatchingDepartment(normDept, m.departmentId);
    if (!matchDept) return false;
    return matchesSubjectCandidate(m.subjectId, options.candidateSubjectIds, false);
  });
  if (strict.length > 0) return strict;

  // Pass 2: Same semester + exact subjectId/slug across departments (legacy btech-tagged multi-course assets)
  const crossDeptSameSem = records.filter((m) => {
    const matchSem = String(m.semesterId || "").replace(/^semester-/, "").trim() === cleanSem;
    if (!matchSem) return false;
    return matchesSubjectCandidate(m.subjectId, options.candidateSubjectIds, true);
  });
  if (crossDeptSameSem.length > 0) return crossDeptSameSem;

  // Pass 3: Matching department across any semester with exact subjectId/slug match
  const sameDeptAnySem = records.filter((m) => {
    const matchDept = !normDept || normDept === "all" || isMatchingDepartment(normDept, m.departmentId);
    if (!matchDept) return false;
    return matchesSubjectCandidate(m.subjectId, options.candidateSubjectIds, true);
  });
  return sameDeptAnySem;
}

/** Deduplicate and sort materials newest-first while letting live DB records overlay static verified baselines. */
export function mergeMaterialRecords<T extends Record<string, any>>(
  verifiedBaseline: T[],
  liveRecords: T[]
): T[] {
  const combinedMap = new Map<string, T>();
  for (const m of verifiedBaseline) {
    const key = m.fileId ? `fid_${m.fileId}` : `title_${String(m.title || "").toLowerCase().trim()}`;
    combinedMap.set(key, m);
  }
  for (const m of liveRecords) {
    const key = m.fileId ? `fid_${m.fileId}` : `title_${String(m.title || "").toLowerCase().trim()}`;
    combinedMap.set(key, m);
  }
  const merged = Array.from(combinedMap.values());
  merged.sort((a, b) => (Number(b.createdAt) || 0) - (Number(a.createdAt) || 0));
  return merged;
}

/** Race any DB call against a tight timeout so quota exhaustion or network stalls never hang SSR/API routes. */
export async function withTimeout<T>(promise: Promise<T>, ms: number, fallback: T): Promise<T> {
  let timer: ReturnType<typeof setTimeout> | undefined;
  try {
    return await Promise.race([
      promise,
      new Promise<T>((resolve) => {
        timer = setTimeout(() => resolve(fallback), ms);
      }),
    ]);
  } catch {
    return fallback;
  } finally {
    if (timer) clearTimeout(timer);
  }
}
