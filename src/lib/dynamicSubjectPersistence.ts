export interface DynamicSubjectRecord {
  id: string;
  name: string;
  code: string;
  departmentId: string;
  semesterId: string;
  sections?: string[];
  status: string;
  createdBy?: string;
  contributorId?: string | null;
  contributorName?: string | null;
  createdAt?: any;
  updatedAt?: any;
  hideSemester?: boolean;
}

export interface UpsertDynamicSubjectInput {
  subjectId?: string;
  name: string;
  code?: string;
  departmentId: string;
  semesterId: string;
  sections?: string[];
  status?: "approved" | "pending";
  createdBy?: string;
  contributorId?: string | null;
  contributorName?: string | null;
  creatorName?: string;
  creatorEmail?: string | null;
}

export interface DualPersistenceResult {
  subjectId: string;
  docId: string;
  subject: DynamicSubjectRecord;
  persistedTo: {
    mongodb: boolean;
    firestore: boolean;
  };
}

/**
 * Generates a consistent lowercase URL-safe identifier from subject code or name.
 */
export function normalizeDynamicSubjectId(name: string, code?: string): string {
  const cleanCode = String(code || "").trim();
  if (cleanCode) {
    return cleanCode.toLowerCase().replace(/[^a-z0-9]/g, "");
  }
  return String(name || "")
    .toLowerCase()
    .trim()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "");
}

export function withTimeout<T>(promise: Promise<T>, ms: number, label: string): Promise<T> {
  return Promise.race([
    promise,
    new Promise<T>((_, reject) =>
      setTimeout(() => reject(new Error(`${label} timed out after ${ms}ms`)), ms)
    ),
  ]);
}

/**
 * Persists a dynamic subject to both MongoDB and Firestore via injected store adapters.
 * Succeeds if at least one persistent store succeeds (so Firestore quota exhaustion does
 * not lose subjects while MongoDB is healthy), and throws explicitly if BOTH fail.
 */
export async function upsertDynamicSubjectWithStores(
  input: UpsertDynamicSubjectInput,
  stores: {
    mongoDb?: any;
    firestoreDb?: any;
    fieldValue?: {
      serverTimestamp: () => any;
      arrayUnion: (...elements: any[]) => any;
      arrayRemove: (...elements: any[]) => any;
    };
    onSuccess?: () => void;
  }
): Promise<DualPersistenceResult> {
  const cleanName = String(input.name || "").trim();
  const cleanCode = String(input.code || "").trim();
  const deptId = String(input.departmentId || "btech").toLowerCase().trim() || "btech";
  const semId = String(input.semesterId || "1").replace(/^semester-/, "").trim() || "1";
  const subId =
    String(input.subjectId || "")
      .toLowerCase()
      .trim() || normalizeDynamicSubjectId(cleanName, cleanCode);

  if (!cleanName || !subId) {
    throw new Error("Subject name and valid identifier are required.");
  }

  const docId = `${deptId}_sem${semId}_${subId}`;
  const finalStatus = input.status === "pending" ? "pending" : "approved";
  const cleanSections = Array.from(
    new Set((input.sections || []).map((s) => String(s || "").trim()).filter(Boolean))
  );
  const nowIso = new Date().toISOString();
  const creatorLabel =
    input.contributorName ||
    input.creatorName ||
    (input.creatorEmail ? input.creatorEmail.split("@")[0] : null) ||
    "Contributor";

  const { mongoDb, firestoreDb, fieldValue, onSuccess } = stores;
  const errors: string[] = [];
  let mongoOk = false;
  let firestoreOk = false;

  const [mongoRes, firestoreRes] = await Promise.allSettled([
    (async () => {
      if (!mongoDb) throw new Error("MongoDB unavailable");
      const updateOp: Record<string, any> = {
        $set: {
          docId,
          subjectId: subId,
          name: cleanName,
          code: cleanCode,
          departmentId: deptId,
          semesterId: semId,
          status: finalStatus,
          contributorName: creatorLabel,
          creatorName: input.creatorName || creatorLabel,
          ...(input.creatorEmail ? { creatorEmail: input.creatorEmail } : {}),
          updatedAt: nowIso,
        },
        $setOnInsert: {
          createdBy: input.createdBy || input.contributorId || "system",
          contributorId: input.contributorId || input.createdBy || null,
          createdAt: nowIso,
          ...(cleanSections.length === 0 ? { sections: [] } : {}),
        },
      };
      if (cleanSections.length > 0) {
        updateOp.$addToSet = { sections: { $each: cleanSections } };
      }
      await withTimeout(
        mongoDb.collection("dynamic_subjects").updateOne({ docId }, updateOp, { upsert: true }),
        4500,
        "MongoDB dynamic_subjects upsert"
      );
      return true;
    })(),
    (async () => {
      if (!firestoreDb) throw new Error("Firestore Admin unavailable");
      const payload: Record<string, any> = {
        subjectId: subId,
        name: cleanName,
        code: cleanCode,
        departmentId: deptId,
        semesterId: semId,
        status: finalStatus,
        createdBy: input.createdBy || input.contributorId || "system",
        contributorId: input.contributorId ?? input.createdBy ?? null,
        contributorName: creatorLabel,
        creatorName: input.creatorName || creatorLabel,
        ...(input.creatorEmail ? { creatorEmail: input.creatorEmail } : {}),
        createdAt: fieldValue ? fieldValue.serverTimestamp() : nowIso,
        updatedAt: fieldValue ? fieldValue.serverTimestamp() : nowIso,
      };
      if (cleanSections.length > 0) {
        payload.sections = fieldValue ? fieldValue.arrayUnion(...cleanSections) : cleanSections;
      }
      await withTimeout(
        firestoreDb.collection("dynamic_subjects").doc(docId).set(payload, { merge: true }),
        4500,
        "Firestore dynamic_subjects upsert"
      );
      if (fieldValue) {
        const compositeKey = `${deptId}_${semId}_${subId}`;
        await withTimeout(
          firestoreDb
            .collection("platform_settings")
            .doc("deleted_subjects")
            .set(
              {
                deletedKeys: fieldValue.arrayRemove(compositeKey),
                deletedIds: fieldValue.arrayRemove(subId),
              },
              { merge: true }
            ),
          2000,
          "Clear deleted tombstone"
        ).catch(() => {});
      }
      return true;
    })(),
  ]);

  if (mongoRes.status === "fulfilled" && mongoRes.value) {
    mongoOk = true;
  } else if (mongoRes.status === "rejected") {
    errors.push(`MongoDB: ${mongoRes.reason?.message || mongoRes.reason}`);
  }

  if (firestoreRes.status === "fulfilled" && firestoreRes.value) {
    firestoreOk = true;
  } else if (firestoreRes.status === "rejected") {
    errors.push(`Firestore: ${firestoreRes.reason?.message || firestoreRes.reason}`);
  }

  if (!mongoOk && !firestoreOk) {
    throw new Error(`Failed to save subject '${cleanName}' to database. ${errors.join(" | ")}`);
  }

  onSuccess?.();

  return {
    subjectId: subId,
    docId,
    subject: {
      id: subId,
      name: cleanName,
      code: cleanCode,
      departmentId: deptId,
      semesterId: semId,
      sections: cleanSections.length > 0 ? cleanSections : undefined,
      status: finalStatus,
      contributorId: input.contributorId ?? input.createdBy ?? null,
      contributorName: creatorLabel,
      createdAt: nowIso,
      updatedAt: nowIso,
    },
    persistedTo: {
      mongodb: mongoOk,
      firestore: firestoreOk,
    },
  };
}
