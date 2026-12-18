import { NextRequest, NextResponse } from "next/server";
import { randomUUID } from "node:crypto";
import { adminDb } from "@/lib/firebase-admin";
import { verifyServerAuth } from "@/lib/auth-verify";
import { isMatchingDepartment } from "@/lib/subjects";
import { getStoredSections } from "@/lib/sections-store";
import { getMongoDb } from "@/lib/mongodb";
import { normalizeDynamicSubjectId, upsertDynamicSubject } from "@/lib/dynamicSubjectsStore";
import { formatContributorDisplayName, sanitizePublicMaterialAttribution } from "@/lib/contributorAttribution";
import {
  resolveCandidateSubjectIds,
  filterVerifiedMaterials,
  mergeMaterialRecords,
  matchesSubjectCandidate,
  withTimeout,
} from "@/lib/materialMatcher";
import verifiedMaterialsData from "@/data/verified_materials.json";

export const dynamic = "force-dynamic";
export const maxDuration = 30;

interface MaterialRecord {
  id: string;
  [key: string]: unknown;
}

const semesterMongoCache = new Map<string, { docs: any[]; timestamp: number }>();
const SEMESTER_MONGO_CACHE_TTL = 2 * 60 * 1000;

async function getMongoMaterials(
  departmentId: string,
  semId: string,
  candidateSubjectIds: Set<string>,
  forceRefresh: boolean = false,
  mongoTimeoutMs: number = 3500
): Promise<MaterialRecord[]> {
  try {
    const cleanSem = String(semId).replace(/^semester-/, "").trim();
    const cachedSem = !forceRefresh ? semesterMongoCache.get(cleanSem) : undefined;
    let docs: any[];

    if (cachedSem && Date.now() - cachedSem.timestamp < SEMESTER_MONGO_CACHE_TTL) {
      docs = cachedSem.docs;
    } else {
      const mongoDb = await getMongoDb("paperino", mongoTimeoutMs);
      if (!mongoDb) return [];
      const col = mongoDb.collection("materials");
      const numSem = parseInt(cleanSem, 10);

      docs = await col.find(
        {
          $or: [
            { semesterId: cleanSem },
            { semesterId: `semester-${cleanSem}` },
            ...(!isNaN(numSem) ? [{ semesterId: numSem }] : []),
          ],
          status: "approved",
        },
        { projection: { fileData: 0 } }
      ).toArray();

      semesterMongoCache.set(cleanSem, { docs, timestamp: Date.now() });
    }

    return docs.filter((m: any) => {
      const matchDept = !departmentId || departmentId === "all" || isMatchingDepartment(departmentId, m.departmentId);
      if (!matchDept) return false;
      return matchesSubjectCandidate(m.subjectId, candidateSubjectIds, false);
    }).map((m: any) =>
      sanitizePublicMaterialAttribution({
        id: m.id || String(m._id),
        title: m.title,
        fileName: m.fileName,
        fileId: m.fileId,
        fileUrl: m.fileUrl,
        category: m.category,
        departmentId: m.departmentId,
        semesterId: String(m.semesterId),
        subjectId: m.subjectId,
        status: "approved",
        uploadedBy: m.uploadedBy || null,
        uploaderEmail: m.uploaderEmail || null,
        uploaderName: m.uploaderName || m.creatorName || null,
        creatorName: m.creatorName || m.uploaderName || "Contributor",
        createdAt: m.createdAt || Date.now(),
        isMongoStore: true
      })
    );
  } catch (err) {
    console.warn("[MongoDB Materials Query Warn]:", err);
    return [];
  }
}

function getVerifiedFallbackMaterials(departmentId: string, semId: string, candidateSubjectIds: Set<string>): MaterialRecord[] {
  return filterVerifiedMaterials(verifiedMaterialsData as any[], {
    departmentId,
    semId,
    candidateSubjectIds,
  }).map((m) =>
    sanitizePublicMaterialAttribution({
      id: m.id,
      title: m.title,
      fileName: m.fileName,
      fileId: m.fileId,
      fileUrl: m.fileUrl,
      category: m.category,
      departmentId: m.departmentId,
      semesterId: String(m.semesterId),
      subjectId: m.subjectId,
      status: "approved",
      uploadedBy: m.uploadedBy || null,
      uploaderEmail: m.uploaderEmail || null,
      creatorName: m.creatorName || "Contributor",
      createdAt: m.createdAt || Date.now(),
      isVerifiedStore: true,
    })
  );
}

// Server-side in-memory cache for materials (5-minute TTL for populated, 60s for empty)
const materialsApiCache = new Map<string, { materials: MaterialRecord[]; timestamp: number }>();
const CACHE_TTL_MS = 5 * 60 * 1000;
const EMPTY_CACHE_TTL_MS = 60 * 1000;
const MATERIALS_EDGE_CACHE = "public, max-age=60, s-maxage=300, stale-while-revalidate=600";
const MATERIALS_VERCEL_CDN_CACHE = "public, s-maxage=600, stale-while-revalidate=1800";

export async function GET(req: NextRequest) {
  const { searchParams } = new URL(req.url);
  const departmentId = (searchParams.get("departmentId") || searchParams.get("deptId") || "").toLowerCase().trim();
  const rawSemId = searchParams.get("semesterId") || searchParams.get("semId") || "";
  const semId = rawSemId.replace(/^semester-/, "").trim();
  const subjectId = (searchParams.get("subjectId") || "").toLowerCase().trim();
  const slug = (searchParams.get("slug") || "").toLowerCase().trim();
  const aliases = (searchParams.get("aliases") || "").split(",").map(s => s.toLowerCase().trim()).filter(Boolean);
  const forceRefresh = searchParams.get("refresh") === "true";

  if (!semId && !subjectId && !slug) {
    return NextResponse.json(
      { error: "semesterId and subjectId are required" },
      { status: 400 }
    );
  }

  // Resolve all candidate subject IDs (e.g. "calc" <-> "calculus-and-linear-algebra", "dld" <-> "digital-logic-design")
  const candidateSubjectIds = resolveCandidateSubjectIds({
    departmentId,
    semId,
    subjectId,
    slug,
    aliases,
  });

  const cacheKey = `${departmentId || "all"}_${semId}_${subjectId || slug}`;
  const now = Date.now();
  const verifiedList = getVerifiedFallbackMaterials(departmentId, semId, candidateSubjectIds);

  try {
    if (!forceRefresh) {
      const cached = materialsApiCache.get(cacheKey);
      const ttl = cached && cached.materials.length === 0 ? EMPTY_CACHE_TTL_MS : CACHE_TTL_MS;
      if (cached && (now - cached.timestamp < ttl)) {
        return NextResponse.json(
          { success: true, materials: cached.materials, count: cached.materials.length, source: "cache" },
          {
            headers: {
              "Cache-Control": cached.materials.length > 0 ? MATERIALS_EDGE_CACHE : "public, max-age=30, s-maxage=60, stale-while-revalidate=120",
              "Vercel-CDN-Cache-Control": cached.materials.length > 0 ? MATERIALS_VERCEL_CDN_CACHE : "public, s-maxage=60, stale-while-revalidate=120",
            },
          }
        );
      }
    }

    const materials: MaterialRecord[] = [];
    const mongoTimeout = verifiedList.length > 0 ? 2500 : 4000;
    const fsTimeout = verifiedList.length > 0 ? 2200 : 3000;

    // Query MongoDB Atlas and Firestore IN PARALLEL so SRM (Firestore) never waits sequentially on MongoDB
    const [mongoMaterials, firestoreMaterials] = await Promise.all([
      withTimeout(
        getMongoMaterials(departmentId, semId, candidateSubjectIds, forceRefresh, mongoTimeout - 200),
        mongoTimeout,
        []
      ),
      (async (): Promise<MaterialRecord[]> => {
        if (!adminDb) return [];
        const fsResults: MaterialRecord[] = [];
        try {
          const materialsRef = adminDb.collection("materials");
          const numericSemId = parseInt(semId, 10);
          const queries: Promise<any>[] = [];

          const idList = Array.from(candidateSubjectIds);
          if (idList.length === 0) {
            queries.push(materialsRef.where("semesterId", "==", semId).get());
            if (!isNaN(numericSemId)) {
              queries.push(materialsRef.where("semesterId", "==", numericSemId).get());
            }
          } else {
            idList.forEach((sId) => {
              queries.push(
                materialsRef
                  .where("semesterId", "==", semId)
                  .where("subjectId", "==", sId)
                  .get()
              );
              if (!isNaN(numericSemId)) {
                queries.push(
                  materialsRef
                    .where("semesterId", "==", numericSemId)
                    .where("subjectId", "==", sId)
                    .get()
                );
              }
            });
          }

          const snapshots = await withTimeout<any[] | null>(Promise.all(queries), fsTimeout, null);
          const seenIds = new Set<string>();

          if (snapshots && Array.isArray(snapshots)) {
            snapshots.forEach((snap: any) => {
              if (snap && snap.docs) {
                snap.docs.forEach((doc: any) => {
                  if (!seenIds.has(doc.id)) {
                    seenIds.add(doc.id);
                    const data = doc.data();

                    const isApproved = data.status === "approved" || (!data.status && !data.rejectedAt);
                    if (!isApproved) return;

                    if (departmentId && departmentId !== "all" && data.departmentId) {
                      if (!isMatchingDepartment(departmentId, data.departmentId)) {
                        return;
                      }
                    }

                    const createdAtMillis = data.createdAt?.toMillis
                      ? data.createdAt.toMillis()
                      : typeof data.createdAt === "number"
                      ? data.createdAt
                      : data.createdAt
                      ? new Date(data.createdAt).getTime()
                      : 0;

                    const safePublicData = sanitizePublicMaterialAttribution(data);
                    fsResults.push({
                      id: doc.id,
                      ...safePublicData,
                      createdAt: createdAtMillis,
                    });
                  }
                });
              }
            });
          }
        } catch (firestoreErr) {
          console.warn("[Materials API Firestore Fallback Warn]:", firestoreErr);
        }
        return fsResults;
      })(),
    ]);

    if (firestoreMaterials.length > 0 || mongoMaterials.length > 0) {
      materials.push(...mergeMaterialRecords(firestoreMaterials, mongoMaterials));
    }

    // Check configured sections store to supplement sections or provide fallback
    const storedSections = getStoredSections();
    const matchingSections = storedSections.filter((sec: any) => {
      const matchSem = String(sec.semesterId) === String(semId);
      const matchSub = candidateSubjectIds.has(String(sec.subjectId).toLowerCase()) ||
                       (sec.subjectName && candidateSubjectIds.has(String(sec.subjectName).toLowerCase().replace(/[^a-z0-9\s-]/g, "").trim().replace(/\s+/g, "-")));
      const matchDept = isMatchingDepartment(departmentId, sec.departmentId);
      return matchSem && matchSub && matchDept;
    });

    // Always merge baseline verified materials with live database records
    const merged = mergeMaterialRecords(verifiedList, materials);
    materials.length = 0;
    materials.push(...merged);

    if (materials.length === 0 && matchingSections.length > 0) {
      matchingSections.forEach((sec: any) => {
        const cat = sec.sectionType as "pyq" | "notes" | "questions";
        const catName = cat === "pyq" ? "Past Question Papers" : cat === "notes" ? "Lecture Notes & Syllabus" : "Important Questions";
        materials.push({
          id: sec.id,
          title: `${sec.subjectName || subjectId} - ${catName}`,
          fileName: `${sec.subjectId}_${cat}.pdf`,
          category: cat,
          departmentId: sec.departmentId,
          semesterId: String(sec.semesterId),
          subjectId: sec.subjectId,
          status: "approved",
          creatorName: sec.creatorName || "Contributor",
          createdAt: sec.createdAt ? new Date(sec.createdAt).getTime() : now,
          isConfiguredFallback: true,
        });
      });
    }

    // Sort newest first
    materials.sort((a, b) => (Number(b.createdAt) || 0) - (Number(a.createdAt) || 0));

    // Cache results (populated for 5m, empty for 60s so 0-material subjects don't repeat cold DB lookups)
    materialsApiCache.set(cacheKey, { materials, timestamp: now });

    const availableSections = Array.from(
      new Set([
        ...materials.map((m: any) => m.category).filter((c: any) => ["pyq", "notes", "questions"].includes(c)),
        ...matchingSections.map((s: any) => s.sectionType)
      ])
    );

    return NextResponse.json(
      {
        success: true,
        materials,
        sections: availableSections,
        count: materials.length,
        source: materials.some(m => m.isMongoStore)
          ? "mongodb"
          : materials.some(m => m.isVerifiedStore)
          ? "verified_store"
          : "firestore",
      },
      {
        headers: forceRefresh
          ? { "Cache-Control": "no-store, no-cache, must-revalidate" }
          : {
              "Cache-Control": MATERIALS_EDGE_CACHE,
              "Vercel-CDN-Cache-Control": MATERIALS_VERCEL_CDN_CACHE,
            },
      }
    );
  } catch (error: unknown) {
    const errMessage = error instanceof Error ? error.message : "Failed to fetch materials";
    console.error("[Materials API Error]:", error);

    // PRIORITY 1: Fallback to verified materials store (direct real files from Google Drive)
    const verifiedList = getVerifiedFallbackMaterials(departmentId, semId, candidateSubjectIds);
    if (verifiedList.length > 0) {
      const availableSections = Array.from(
        new Set(verifiedList.map(m => String(m.category || "")).filter(c => ["pyq", "notes", "questions"].includes(c)))
      );
      materialsApiCache.set(cacheKey, { materials: verifiedList, timestamp: Date.now() });
      return NextResponse.json(
        {
          success: true,
          materials: verifiedList,
          sections: availableSections,
          count: verifiedList.length,
          source: "verified_materials_store"
        },
        {
          headers: {
            "Cache-Control": "public, s-maxage=3600, stale-while-revalidate=86400",
          },
        }
      );
    }

    try {
      const storedSections = getStoredSections();
      const matchingSections = storedSections.filter((sec: any) => {
        const matchSem = String(sec.semesterId) === String(semId);
        const matchSub = candidateSubjectIds.has(String(sec.subjectId).toLowerCase()) ||
                         (sec.subjectName && candidateSubjectIds.has(String(sec.subjectName).toLowerCase().replace(/[^a-z0-9\s-]/g, "").trim().replace(/\s+/g, "-")));
        const matchDept = isMatchingDepartment(departmentId, sec.departmentId);
        return matchSem && matchSub && matchDept;
      });

      if (matchingSections.length > 0) {
        const fallbackMats: MaterialRecord[] = matchingSections.map((sec: any) => {
          const cat = sec.sectionType as "pyq" | "notes" | "questions";
          const catName = cat === "pyq" ? "Past Question Papers" : cat === "notes" ? "Lecture Notes & Syllabus" : "Important Questions";
          return {
            id: sec.id,
            title: `${sec.subjectName || subjectId} - ${catName}`,
            fileName: `${sec.subjectId}_${cat}.pdf`,
            category: cat,
            departmentId: sec.departmentId,
            semesterId: String(sec.semesterId),
            subjectId: sec.subjectId,
            status: "approved",
            creatorName: sec.creatorName || "Contributor",
            createdAt: sec.createdAt ? new Date(sec.createdAt).getTime() : Date.now(),
            isConfiguredFallback: true
          };
        });

        materialsApiCache.set(cacheKey, { materials: fallbackMats, timestamp: Date.now() });

        return NextResponse.json({
          success: true,
          materials: fallbackMats,
          sections: Array.from(new Set(matchingSections.map((s: any) => s.sectionType))),
          count: fallbackMats.length,
          source: "stored_sections_fallback"
        });
      }
    } catch (fallbackErr) {
      console.warn("Fallback sections resolution failed:", fallbackErr);
    }

    return NextResponse.json(
      { success: true, materials: [], count: 0 },
      { status: 200 }
    );
  }
}

export async function POST(req: NextRequest) {
  try {
    const authHeader = req.headers.get("Authorization");
    const verifiedUser = await verifyServerAuth(authHeader);

    if (!verifiedUser) {
      return NextResponse.json(
        { error: "Please sign in to upload study materials." },
        { status: 401 }
      );
    }

    const body = await req.json();
    const {
      departmentId = "btech",
      semesterId = "1",
      subjectId,
      title,
      category = "pyq",
      fileId,
      fileName,
      fileUrl,
      isContributor = false,
      status: requestedStatus,
      isNewSubjectRequest = false,
      newSubjectData,
      subjectName,
      subjectCode
    } = body;

    if (!title || !String(title).trim()) {
      return NextResponse.json({ error: "Material title is required." }, { status: 400 });
    }

    const adminEmails = [
      "mohamedsajid.sa@gmail.com",
      "sudharajsekar2005@gmail.com",
      "admin.paperinoirfan27@gmail.com",
      "admin.paperinosam14@gmail.com",
      "gameplayitlifeitis@gmail.com",
      "gameplayitlifeis@gmail.com",
      "gameplayitlife@gmail.com",
      "dejasvini28@gmail.com",
      "kaushika13official@gmail.com"
    ];
    const isAdminUser = verifiedUser.role === "admin" || (verifiedUser.email && adminEmails.includes(verifiedUser.email.toLowerCase().trim()));
    const status = isAdminUser ? "approved" : "pending";
    const uploadedBy = isAdminUser ? "admin" : "contributor";

    const cleanSubName = String(newSubjectData?.name || subjectName || "").trim();
    const cleanSubCode = String(newSubjectData?.code || subjectCode || "").trim();
    const cleanDeptId = String(newSubjectData?.departmentId || departmentId || "btech").toLowerCase().trim() || "btech";
    const cleanSemId = String(newSubjectData?.semesterId || semesterId || "1").replace(/^semester-/, "").trim() || "1";
    const cleanCategory = String(category || "pyq").trim();
    const resolvedSubjectId =
      String(subjectId || "").toLowerCase().trim() ||
      (cleanSubName ? normalizeDynamicSubjectId(cleanSubName, cleanSubCode) : "");

    const rawBodyName = typeof body.uploaderName === "string" ? body.uploaderName.trim() : "";
    const rawTokenName = typeof (verifiedUser as any).name === "string" ? (verifiedUser as any).name.trim() : "";
    const resolvedUploaderName = isAdminUser
      ? null
      : formatContributorDisplayName(
          rawBodyName && !["contributor", "student", "user"].includes(rawBodyName.toLowerCase())
            ? rawBodyName
            : rawTokenName || (verifiedUser.email ? verifiedUser.email.split("@")[0] : "")
        ) || "Contributor";

    const newMaterial = {
      departmentId: cleanDeptId,
      semesterId: cleanSemId,
      subjectId: resolvedSubjectId,
      title: String(title).trim(),
      category: cleanCategory,
      fileId: fileId || null,
      fileName: fileName || null,
      fileUrl: fileUrl || "",
      status,
      uploadedBy,
      uploaderId: verifiedUser.uid,
      uploaderName: resolvedUploaderName,
      creatorName: isAdminUser ? "Paperino Admin" : resolvedUploaderName,
      uploaderEmail: verifiedUser.email ? verifiedUser.email.toLowerCase().trim() : null,
      createdAt: Date.now(),
      ...(isNewSubjectRequest ? { isNewSubjectRequest: true, newSubjectData, subjectName: cleanSubName, subjectCode: cleanSubCode } : {})
    };

    const recordId = adminDb ? adminDb.collection("materials").doc().id : randomUUID();

    // Persist material to BOTH Firestore & MongoDB in parallel so Firestore quota exhaustion
    // never drops uploads while MongoDB is healthy; fail closed if BOTH stores fail.
    const [fsMatRes, mongoMatRes] = await Promise.allSettled([
      (async () => {
        if (!adminDb) throw new Error("Firestore unavailable");
        await adminDb.collection("materials").doc(recordId).set(newMaterial);
        return true;
      })(),
      (async () => {
        const mongoDb = await getMongoDb("paperino");
        if (!mongoDb) throw new Error("MongoDB unavailable");
        await mongoDb.collection("materials").updateOne(
          { id: recordId },
          { $set: { id: recordId, ...newMaterial, updatedAt: new Date() } },
          { upsert: true }
        );
        return true;
      })(),
    ]);

    const matSavedToFirestore = fsMatRes.status === "fulfilled" && fsMatRes.value;
    const matSavedToMongo = mongoMatRes.status === "fulfilled" && mongoMatRes.value;
    if (!matSavedToFirestore && !matSavedToMongo) {
      const fsErr = fsMatRes.status === "rejected" ? fsMatRes.reason?.message : "unknown";
      const mErr = mongoMatRes.status === "rejected" ? mongoMatRes.reason?.message : "unknown";
      return NextResponse.json(
        { error: `Failed to persist study material. Firestore: ${fsErr} | MongoDB: ${mErr}` },
        { status: 500 }
      );
    }

    // Bust in-memory read caches so newly uploaded/approved materials appear immediately
    materialsApiCache.clear();
    semesterMongoCache.clear();

    // If this is a new subject request, register/establish the subject atomically across stores.
    // Never swallow total persistence failure and return success!
    let createdSubjectRecord = null;
    if (isNewSubjectRequest && (newSubjectData || cleanSubName)) {
      const persistedSubject = await upsertDynamicSubject({
        subjectId: resolvedSubjectId,
        name: cleanSubName || resolvedSubjectId,
        code: cleanSubCode,
        departmentId: cleanDeptId,
        semesterId: cleanSemId,
        sections: [cleanCategory],
        status: isAdminUser ? "approved" : "pending",
        createdBy: verifiedUser.uid,
        contributorId: verifiedUser.uid,
        contributorName: isAdminUser ? "Paperino Admin" : (resolvedUploaderName || "Contributor"),
        creatorEmail: verifiedUser.email || null,
      });
      createdSubjectRecord = persistedSubject.subject;
    } else if (resolvedSubjectId) {
      // Ensure the subject's dynamic record includes the uploaded category in sections when present
      try {
        const mongoDb = await getMongoDb("paperino");
        if (mongoDb) {
          const subjectDocId = `${cleanDeptId}_sem${cleanSemId}_${resolvedSubjectId}`;
          await mongoDb.collection("dynamic_subjects").updateOne(
            { docId: subjectDocId },
            { $addToSet: { sections: cleanCategory } }
          );
        }
        if (adminDb) {
          const subjectDocId = `${cleanDeptId}_sem${cleanSemId}_${resolvedSubjectId}`;
          const subjectDocRef = adminDb.collection("dynamic_subjects").doc(subjectDocId);
          const subSnap = await subjectDocRef.get();
          if (subSnap.exists) {
            const currSections = Array.isArray(subSnap.data()?.sections) ? subSnap.data()?.sections : [];
            if (!currSections.includes(cleanCategory)) {
              await subjectDocRef.set({ sections: [...currSections, cleanCategory] }, { merge: true });
            }
          }
        }
      } catch (e) {
        console.warn("[Materials API] Failed to update dynamic_subjects sections:", e);
      }
    }

    // Invalidate in-memory server cache so new materials appear immediately
    materialsApiCache.clear();

    return NextResponse.json({
      success: true,
      id: recordId,
      material: { id: recordId, ...newMaterial },
      ...(createdSubjectRecord ? { subject: createdSubjectRecord } : {}),
    });
  } catch (error: unknown) {
    const errMessage = error instanceof Error ? error.message : "Failed to save material";
    console.error("[Materials API POST Error]:", error);
    return NextResponse.json({ error: errMessage }, { status: 500 });
  }
}
