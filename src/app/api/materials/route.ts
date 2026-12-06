import { NextRequest, NextResponse } from "next/server";
import { randomUUID } from "node:crypto";
import { adminDb } from "@/lib/firebase-admin";
import { verifyServerAuth } from "@/lib/auth-verify";
import { SUBJECTS as STATIC_SUBJECTS, COMPREHENSIVE_CATALOG, isMatchingDepartment } from "@/lib/subjects";
import { getStoredSections } from "@/lib/sections-store";
import { getMongoDb } from "@/lib/mongodb";
import { normalizeDynamicSubjectId, upsertDynamicSubject } from "@/lib/dynamicSubjectsStore";
import { formatContributorDisplayName } from "@/lib/contributorAttribution";
import verifiedMaterialsData from "@/data/verified_materials.json";

export const dynamic = "force-dynamic";

interface MaterialRecord {
  id: string;
  [key: string]: unknown;
}

async function getMongoMaterials(departmentId: string, semId: string, candidateSubjectIds: Set<string>): Promise<MaterialRecord[]> {
  try {
    const mongoDb = await getMongoDb("paperino");
    if (!mongoDb) return [];
    const col = mongoDb.collection("materials");
    const cleanSem = String(semId).replace(/^semester-/, "");
    const cands = Array.from(candidateSubjectIds).map(c => c.toLowerCase());

    const docs = await col.find({
      $or: [
        { semesterId: cleanSem },
        { semesterId: `semester-${cleanSem}` },
        { semesterId: parseInt(cleanSem, 10) }
      ],
      status: "approved"
    }).toArray();

    return docs.filter((m: any) => {
      const matchDept = !departmentId || departmentId === "all" || isMatchingDepartment(departmentId, m.departmentId);
      if (!matchDept) return false;
      const mSub = String(m.subjectId || "").toLowerCase();
      const mSubClean = mSub.replace(/[^a-z0-9]/g, "");
      return cands.some(cand => {
        const candClean = cand.replace(/[^a-z0-9]/g, "");
        return mSub === cand || 
               mSubClean === candClean || 
               (mSubClean.length >= 3 && candClean.includes(mSubClean)) || 
               (candClean.length >= 3 && mSubClean.includes(candClean));
      });
    }).map((m: any) => ({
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
      uploaderName: m.uploaderName || m.creatorName || null,
      creatorName: m.creatorName || m.uploaderName || "Contributor",
      createdAt: m.createdAt || Date.now(),
      isMongoStore: true
    }));
  } catch (err) {
    console.warn("[MongoDB Materials Query Warn]:", err);
    return [];
  }
}

function getVerifiedFallbackMaterials(departmentId: string, semId: string, candidateSubjectIds: Set<string>): MaterialRecord[] {
  const normDept = (departmentId || "").toLowerCase();
  const cleanSem = String(semId).replace(/^semester-/, "").trim();
  const cands = Array.from(candidateSubjectIds).map(c => c.toLowerCase());

  return (verifiedMaterialsData as any[]).filter(m => {
    const matchSem = String(m.semesterId).replace(/^semester-/, "") === cleanSem;
    if (!matchSem) return false;
    const matchDept = !normDept || normDept === "all" || isMatchingDepartment(normDept, m.departmentId);
    if (!matchDept) return false;

    const mSub = String(m.subjectId || "").toLowerCase();
    const mSubClean = mSub.replace(/[^a-z0-9]/g, "");

    return cands.some(cand => {
      const candClean = cand.replace(/[^a-z0-9]/g, "");
      return mSub === cand || 
             mSubClean === candClean || 
             (mSubClean.length >= 3 && candClean.includes(mSubClean)) ||
             (candClean.length >= 3 && mSubClean.includes(candClean));
    });
  }).map(m => ({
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
    creatorName: m.creatorName || "Contributor",
    createdAt: m.createdAt || Date.now(),
    isVerifiedStore: true
  }));
}

// Server-side in-memory cache for materials (60-second TTL)
const materialsApiCache = new Map<string, { materials: MaterialRecord[]; timestamp: number }>();
const CACHE_TTL_MS = 60 * 1000;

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

  // Resolve all candidate subject IDs (e.g. "calc" <-> "calculus-and-linear-algebra")
  const candidateSubjectIds = new Set<string>();
  if (subjectId) candidateSubjectIds.add(subjectId);
  if (slug) candidateSubjectIds.add(slug);
  aliases.forEach(a => candidateSubjectIds.add(a));

  const semSubs = STATIC_SUBJECTS[semId] || [];
  const catalogSubs = (COMPREHENSIVE_CATALOG || []).filter(
    (s) => String(s.semesterId) === semId
  );
  const allSubs = [...semSubs, ...catalogSubs];
  for (const sub of allSubs) {
    const sSlug = sub.name.toLowerCase().replace(/[^a-z0-9\s-]/g, "").trim().replace(/\s+/g, "-");
    if (candidateSubjectIds.has(sub.id.toLowerCase()) || candidateSubjectIds.has(sSlug)) {
      candidateSubjectIds.add(sub.id.toLowerCase());
      candidateSubjectIds.add(sSlug);
    }
  }

  const cacheKey = `${departmentId || "all"}_${semId}_${subjectId || slug}`;
  const now = Date.now();

  try {
    if (!forceRefresh) {
      const cached = materialsApiCache.get(cacheKey);
      if (cached && (now - cached.timestamp < CACHE_TTL_MS)) {
        return NextResponse.json(
          { success: true, materials: cached.materials, count: cached.materials.length, source: "cache" },
          {
            headers: {
              "Cache-Control": "public, s-maxage=10, stale-while-revalidate=60",
            },
          }
        );
      }
    }

    const materials: MaterialRecord[] = [];

    // PRIORITY 1: Check MongoDB Atlas (Zero Firestore reads, unlimited daily queries)
    const mongoMaterials = await getMongoMaterials(departmentId, semId, candidateSubjectIds);
    if (mongoMaterials.length > 0) {
      materials.push(...mongoMaterials);
    }

    // PRIORITY 2: If MongoDB returned no materials, query Firestore
    if (materials.length === 0 && adminDb) {
      const materialsRef = adminDb.collection("materials");
      const numericSemId = parseInt(semId, 10);
      const queries: Promise<any>[] = [];

      const idList = Array.from(candidateSubjectIds);
      if (idList.length === 0) {
        // Query by semester only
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

      const snapshots = await Promise.all(queries);
      const seenIds = new Set<string>();

      snapshots.forEach((snap: any) => {
        if (snap && snap.docs) {
          snap.docs.forEach((doc: any) => {
            if (!seenIds.has(doc.id)) {
              seenIds.add(doc.id);
              const data = doc.data();

              // Only return approved materials for public route
              const isApproved = data.status === "approved" || (!data.status && !data.rejectedAt);
              if (!isApproved) return;

              // Resilient department filter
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

              const { uploaderEmail: _omitEmail, ...safePublicData } = data;
              materials.push({
                id: doc.id,
                ...safePublicData,
                createdAt: createdAtMillis,
              });
            }
          });
        }
      });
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
    const verifiedList = getVerifiedFallbackMaterials(departmentId, semId, candidateSubjectIds);
    const combinedMap = new Map<string, MaterialRecord>();
    verifiedList.forEach((m) => {
      const key = m.fileId ? `fid_${m.fileId}` : `title_${String(m.title).toLowerCase().trim()}`;
      combinedMap.set(key, m);
    });
    materials.forEach((m) => {
      const key = m.fileId ? `fid_${m.fileId}` : `title_${String(m.title).toLowerCase().trim()}`;
      combinedMap.set(key, m);
    });
    materials.length = 0;
    materials.push(...Array.from(combinedMap.values()));

    if (materials.length === 0 && matchingSections.length > 0) {
      matchingSections.forEach((sec: any) => {
        const cat = sec.sectionType as "pyq" | "notes" | "questions";
        const catName = cat === "pyq" ? "Past Question Papers" : cat === "notes" ? "Lecture Notes & Syllabus" : "Important Questions";
        materials.push({
          id: sec.id,
          title: `${sec.subjectName || subjectId} — ${catName}`,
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

    // Cache the result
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
        source: materials.some(m => m.isVerifiedStore) ? "verified_store" : "firestore",
      },
      {
        headers: {
          "Cache-Control": "public, s-maxage=10, stale-while-revalidate=60",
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
            title: `${sec.subjectName || subjectId} — ${catName}`,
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
    const resolvedUploaderName =
      formatContributorDisplayName(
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
      creatorName: resolvedUploaderName,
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
        contributorName: verifiedUser.email ? verifiedUser.email.split("@")[0] : "Contributor",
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
