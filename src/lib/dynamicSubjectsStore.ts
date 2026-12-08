import { FieldValue } from "firebase-admin/firestore";
import { adminDb } from "@/lib/firebase-admin";
import { getMongoDb } from "@/lib/mongodb";
import { invalidateDeletedSubjectsCache } from "@/lib/deletedSubjectsStore";
import { invalidateUnifiedDataCache } from "@/lib/unifiedSubjectData";
import {
  DynamicSubjectRecord,
  DualPersistenceResult,
  UpsertDynamicSubjectInput,
  normalizeDynamicSubjectId,
  upsertDynamicSubjectWithStores,
  withTimeout,
} from "./dynamicSubjectPersistence";

export { normalizeDynamicSubjectId };
export type { DynamicSubjectRecord, DualPersistenceResult, UpsertDynamicSubjectInput };

export interface DynamicDepartmentRecord {
  id: string;
  name: string;
  code: string;
  totalSemesters: number;
  createdBy: string;
  contributorName?: string;
  status: string;
  parentCourse?: string;
  createdAt?: any;
}

let cachedState: {
  departments: DynamicDepartmentRecord[];
  subjects: DynamicSubjectRecord[];
} | null = null;
let cachedAt = 0;
const CACHE_TTL_MS = 5 * 60 * 1000; // 5m server cache (invalidated immediately on mutations)

export function invalidateDynamicSubjectsCache(): void {
  cachedState = null;
  cachedAt = 0;
}

function serializeTimestamp(ts: any): string | null {
  if (!ts) return null;
  if (typeof ts?.toDate === "function") return ts.toDate().toISOString();
  if (typeof ts?._seconds === "number") return new Date(ts._seconds * 1000).toISOString();
  return String(ts);
}

/**
 * Persists a newly created or updated dynamic subject to both MongoDB Atlas and Firestore.
 */
export async function upsertDynamicSubject(
  input: UpsertDynamicSubjectInput
): Promise<DualPersistenceResult> {
  const mongoDb = await getMongoDb("paperino");
  return upsertDynamicSubjectWithStores(input, {
    mongoDb,
    firestoreDb: adminDb,
    fieldValue: FieldValue,
    onSuccess: () => {
      invalidateDynamicSubjectsCache();
      invalidateDeletedSubjectsCache();
      invalidateUnifiedDataCache();
    },
  });
}

/**
 * Deletes a dynamic subject from MongoDB Atlas cleanly alongside Firestore cleanup.
 */
export async function deleteDynamicSubjectFromMongo(
  subjectId: string,
  departmentId: string,
  semesterId: string
): Promise<void> {
  try {
    const mdb = await getMongoDb("paperino");
    if (!mdb) return;
    const cleanSub = String(subjectId || "").toLowerCase().trim();
    const deptId = String(departmentId || "btech").toLowerCase().trim();
    const semId = String(semesterId || "1").trim();
    const docId = `${deptId}_sem${semId}_${cleanSub}`;

    await mdb.collection("dynamic_subjects").deleteMany({
      $or: [
        { docId },
        { subjectId: cleanSub, departmentId: deptId, semesterId: semId },
      ],
    });
    await mdb.collection("materials").deleteMany({
      subjectId: { $in: [cleanSub, subjectId] },
      departmentId: deptId,
      semesterId: { $in: [semId, `semester-${semId}`] },
    });
  } catch (err) {
    console.warn("[dynamicSubjectsStore] MongoDB delete cleanup warn:", err);
  } finally {
    invalidateDynamicSubjectsCache();
    invalidateUnifiedDataCache();
  }
}

/**
 * Fetches and merges all dynamic subjects and departments across MongoDB and Firestore.
 */
export async function getAllDynamicSubjectsAndDepts(
  forceRefresh: boolean = false
): Promise<{
  departments: DynamicDepartmentRecord[];
  subjects: DynamicSubjectRecord[];
}> {
  const now = Date.now();
  if (!forceRefresh && cachedState && now - cachedAt < CACHE_TTL_MS) {
    return cachedState;
  }

  const deptMap = new Map<string, DynamicDepartmentRecord>();
  const subjectMap = new Map<string, DynamicSubjectRecord>();

  const allDeptDocs: any[] = [];
  const allSubDocs: any[] = [];

  // Priority 1: Read from MongoDB Atlas first so dynamic subject/department lookups consume 0 Firestore reads.
  let loadedFromMongo = false;
  try {
    const mongoRes = await withTimeout(
      (async () => {
        const mdb = await getMongoDb("paperino", 4500);
        if (!mdb) return null;
        const [subs, depts] = await Promise.all([
          mdb.collection("dynamic_subjects").find({}).toArray(),
          mdb.collection("departments").find({}).toArray(),
        ]);
        return { depts, subs };
      })(),
      4800,
      "MongoDB dynamic subjects fetch"
    );
    if (mongoRes && (mongoRes.depts.length > 0 || mongoRes.subs.length > 0)) {
      allDeptDocs.push(...mongoRes.depts);
      allSubDocs.push(...mongoRes.subs);
      loadedFromMongo = true;
    }
  } catch (mongoErr) {
    console.warn("[dynamicSubjectsStore] MongoDB fetch warn, falling back to Firestore:", mongoErr);
  }

  // Priority 2: Fallback to Firestore only if MongoDB was unavailable or empty.
  if (!loadedFromMongo && adminDb) {
    try {
      const [deptSnap, subSnap] = await withTimeout(
        Promise.all([
          adminDb.collection("departments").get(),
          adminDb.collection("dynamic_subjects").get(),
        ]),
        3500,
        "Firestore dynamic subjects fetch"
      );
      allDeptDocs.push(...deptSnap.docs.map((d) => ({ id: d.id, ...(d.data() || {}) })));
      allSubDocs.push(...subSnap.docs.map((d) => ({ id: d.id, ...(d.data() || {}) })));
    } catch (fsErr) {
      console.warn("[dynamicSubjectsStore] Firestore fallback warn:", fsErr);
    }
  }

  for (const d of allDeptDocs) {
    if (d && d.status !== "rejected") {
      const cleanId = String(d.id || "").toLowerCase().trim();
      if (!cleanId) continue;
      deptMap.set(cleanId, {
        id: cleanId,
        name: d.name || cleanId.toUpperCase(),
        code: d.code || d.name || cleanId.toUpperCase(),
        totalSemesters: Number(d.totalSemesters) || 8,
        createdBy: d.createdBy || "system",
        contributorName: d.contributorName,
        status: d.status || "approved",
        parentCourse: d.parentCourse,
        createdAt: serializeTimestamp(d.createdAt),
      });
    }
  }

  for (const s of allSubDocs) {
    if (!s || s.status === "rejected") continue;
    const deptId = String(s.departmentId || "btech").toLowerCase().trim();
    const semId = String(s.semesterId || "1").trim();
    const cleanId = String(s.subjectId || s.id || "").toLowerCase().trim();
    if (!cleanId || !s.name) continue;

    const mapKey = `${deptId}_${semId}_${cleanId}`;
    const existing = subjectMap.get(mapKey);
    const incomingSections: string[] = Array.isArray(s.sections) ? s.sections : [];
    const mergedSections = existing?.sections
      ? Array.from(new Set([...existing.sections, ...incomingSections]))
      : incomingSections.length > 0
      ? incomingSections
      : undefined;

    subjectMap.set(mapKey, {
      id: cleanId,
      name: s.name,
      code: s.code || existing?.code || "",
      departmentId: deptId,
      semesterId: semId,
      sections: mergedSections,
      status:
        existing?.status === "approved" || s.status === "approved"
          ? "approved"
          : s.status || existing?.status || "approved",
      contributorId: s.contributorId || existing?.contributorId || null,
      contributorName: s.contributorName || existing?.contributorName || null,
      createdAt: serializeTimestamp(s.createdAt) || existing?.createdAt || null,
      updatedAt: serializeTimestamp(s.updatedAt) || existing?.updatedAt || null,
      hideSemester: Boolean(s.hideSemester ?? existing?.hideSemester),
    });
  }

  const result = {
    departments: Array.from(deptMap.values()),
    subjects: Array.from(subjectMap.values()),
  };

  if (result.subjects.length > 0 || result.departments.length > 0) {
    cachedState = result;
    cachedAt = now;
  }

  return result;
}
