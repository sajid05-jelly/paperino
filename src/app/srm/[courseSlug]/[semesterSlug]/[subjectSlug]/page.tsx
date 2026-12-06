import { Metadata } from "next";
import { notFound } from "next/navigation";
import { getStaticUnifiedData } from "@/lib/unifiedSubjectData";
import { getSubjectSlug, matchSubjectBySlug, getSubjectCanonicalUrl, generateSubjectJsonLd } from "@/lib/seoUtils";
import { SITE_CONFIG } from "@/lib/siteConfig";
import SubjectClientComponent from "@/components/SubjectClientComponent";
import { adminDb } from "@/lib/firebase-admin";
import { getMongoDb } from "@/lib/mongodb";
import { SUBJECTS as STATIC_SUBJECTS, isMatchingDepartment } from "@/lib/subjects";
import verifiedMaterialsData from "@/data/verified_materials.json";

export const dynamicParams = true;
export const revalidate = 86400; // Cache pages for 24 hours (ISR) to protect Firestore read quota from crawler traffic

/**
 * Generate static params for all subjects during SSG build
 */
export async function generateStaticParams() {
  const { subjects } = getStaticUnifiedData();
  return subjects.map((s) => ({
    courseSlug: s.departmentId.toLowerCase(),
    semesterSlug: `semester-${s.semesterId}`,
    subjectSlug: getSubjectSlug(s),
  }));
}

/**
 * Generate unique, dynamic metadata for each subject page
 */
export async function generateMetadata({
  params,
}: {
  params: Promise<{ courseSlug: string; semesterSlug: string; subjectSlug: string }>;
}): Promise<Metadata> {
  const resolvedParams = await params;
  const { courseSlug, semesterSlug, subjectSlug } = resolvedParams;
  const rawSemId = semesterSlug || "";
  const semId = rawSemId.replace(/^semester-/, "");
  const { subjects, departments } = getStaticUnifiedData(courseSlug, semId);
  const subject = matchSubjectBySlug(courseSlug, semId, subjectSlug, subjects);

  let validSubject = subject;
  if (!validSubject) {
    const titleCaseName = subjectSlug
      .split("-")
      .map(word => word.charAt(0).toUpperCase() + word.slice(1))
      .join(" ");

    validSubject = {
      id: subjectSlug,
      name: titleCaseName,
      code: "",
      departmentId: courseSlug,
      semesterId: semId,
    } as any;
  }
  
  const finalSubject = validSubject!;

  const deptObj = departments.find(d => d.id === finalSubject.departmentId);
  const deptName = deptObj ? deptObj.name : finalSubject.departmentId.toUpperCase();
  const deptCode = deptObj ? deptObj.code : (finalSubject.departmentId === "btech" ? "B.Tech" : finalSubject.departmentId.toUpperCase());
  const codeDisplay = finalSubject.code ? ` (${finalSubject.code})` : "";

  const semLabelTitle = (finalSubject as any).hideSemester ? "" : ` Sem ${semId}`;
  const semLabelDesc = (finalSubject as any).hideSemester ? "" : ` Semester ${semId}`;
  const title = `${finalSubject.name}${codeDisplay} Notes, PYQs & Study Materials | ${deptCode}${semLabelTitle}`;
  const description = `Access ${finalSubject.name}${codeDisplay} study materials, notes, previous year question papers (PYQs), important questions, and academic resources for ${SITE_CONFIG.universityShortName} ${deptCode}${semLabelDesc} students on ${SITE_CONFIG.siteName}.`;
  const canonicalUrl = getSubjectCanonicalUrl(finalSubject);

  return {
    title,
    description,
    robots: {
      index: true,
      follow: true,
      "max-image-preview": "large",
      "max-snippet": -1,
    },
    alternates: {
      canonical: canonicalUrl,
    },
    openGraph: {
      title,
      description,
      url: canonicalUrl,
      type: "website",
      siteName: SITE_CONFIG.siteName,
      images: [
        {
          url: SITE_CONFIG.defaultOgImage,
          width: 1200,
          height: 630,
          alt: `${finalSubject.name}${codeDisplay} Study Materials – ${SITE_CONFIG.siteName}`,
        },
      ],
    },
    twitter: {
      card: "summary_large_image",
      title,
      description,
      images: [SITE_CONFIG.defaultOgImage],
    },
  };
}

/**
 * Fetch materials for server-side HTML rendering so search engine crawlers (Googlebot)
 * see real crawlable text without needing JavaScript interaction.
 */
const serverMaterialsCache = new Map<string, { data: any[]; timestamp: number }>();
const SERVER_MATS_CACHE_TTL = 60 * 1000; // 1-minute server cache TTL

async function fetchServerMaterials(deptId: string, semId: string, subjectId: string, subjectSlug?: string, isCrawler: boolean = false) {
  const cleanSemId = String(semId).replace(/^semester-/, "").trim();
  const candidateIds = new Set<string>();
  if (subjectId) candidateIds.add(subjectId);
  if (subjectSlug) candidateIds.add(subjectSlug);

  const semSubs = STATIC_SUBJECTS[cleanSemId] || [];
  for (const sub of semSubs) {
    const sSlug = sub.name.toLowerCase().replace(/[^a-z0-9\s-]/g, "").trim().replace(/\s+/g, "-");
    if (candidateIds.has(sub.id.toLowerCase()) || candidateIds.has(sSlug)) {
      candidateIds.add(sub.id);
      candidateIds.add(sub.id.toLowerCase());
      candidateIds.add(sSlug);
    }
  }

  const getStaticVerified = () => {
    const cands = Array.from(candidateIds).map(c => c.toLowerCase());
    return (verifiedMaterialsData as any[]).filter(m => {
      const matchSem = String(m.semesterId).replace(/^semester-/, "") === cleanSemId;
      const matchDept = !deptId || deptId === "all" || isMatchingDepartment(deptId, m.departmentId);
      const mSub = String(m.subjectId || "").toLowerCase();
      const mSubClean = mSub.replace(/[^a-z0-9]/g, "");
      const matchSub = cands.some(cand => {
        const candClean = cand.replace(/[^a-z0-9]/g, "");
        return mSub === cand || mSubClean === candClean || (mSubClean.length >= 3 && candClean.includes(mSubClean)) || (candClean.length >= 3 && mSubClean.includes(candClean));
      });
      return matchSem && matchDept && matchSub;
    });
  };

  // During SSG build, serve static verified_materials.json directly (Zero DB reads)
  if (isCrawler || process.env.NEXT_PHASE === "phase-production-build" || process.env.IS_NEXT_BUILD === "true") {
    return getStaticVerified();
  }
  const cacheKey = `${deptId.toLowerCase()}_${cleanSemId}_${subjectId.toLowerCase()}`;
  const now = Date.now();
  const cached = serverMaterialsCache.get(cacheKey);
  if (cached && (now - cached.timestamp < SERVER_MATS_CACHE_TTL)) {
    return cached.data;
  }

  try {
    const materials: any[] = [];

    // Priority 1: MongoDB Atlas (0 Firestore reads)
    try {
      const mongoDb = await getMongoDb("paperino");
      if (mongoDb) {
        const cands = Array.from(candidateIds).map((c) => c.toLowerCase());
        const numSem = parseInt(cleanSemId, 10);
        const docs = await mongoDb.collection("materials").find({
          $or: [
            { semesterId: cleanSemId },
            { semesterId: `semester-${cleanSemId}` },
            ...(!isNaN(numSem) ? [{ semesterId: numSem }] : []),
          ],
          status: "approved",
        }).toArray();

        for (const m of docs) {
          if (deptId && deptId !== "all" && !isMatchingDepartment(deptId, m.departmentId)) continue;
          const mSub = String(m.subjectId || "").toLowerCase();
          const mSubClean = mSub.replace(/[^a-z0-9]/g, "");
          const matchSub = cands.some((cand) => {
            const candClean = cand.replace(/[^a-z0-9]/g, "");
            return (
              mSub === cand ||
              mSubClean === candClean ||
              (mSubClean.length >= 3 && candClean.includes(mSubClean)) ||
              (candClean.length >= 3 && mSubClean.includes(candClean))
            );
          });
          if (matchSub) {
            materials.push({
              id: m.id || String(m._id),
              ...m,
              _id: undefined,
            });
          }
        }
      }
    } catch {}

    // Priority 2: Fallback to Firestore only when MongoDB returned 0 docs and static store is empty
    const verified = getStaticVerified();
    if (materials.length === 0 && verified.length === 0 && adminDb) {
      const numericSemId = parseInt(cleanSemId, 10);
      const queries: Promise<any>[] = [];
      candidateIds.forEach((sId) => {
        queries.push(
          adminDb!
            .collection("materials")
            .where("semesterId", "==", cleanSemId)
            .where("subjectId", "==", sId)
            .get()
        );
        if (!isNaN(numericSemId)) {
          queries.push(
            adminDb!
              .collection("materials")
              .where("semesterId", "==", numericSemId)
              .where("subjectId", "==", sId)
              .get()
          );
        }
      });

      const fetchPromise = Promise.all(queries);
      const timeoutPromise = new Promise((resolve) => setTimeout(() => resolve(null), 6000));
      const snaps: any = await Promise.race([fetchPromise, timeoutPromise]);

      if (snaps && Array.isArray(snaps)) {
        const seenIds = new Set<string>();
        snaps.forEach((snap: any) => {
          if (snap && snap.docs) {
            snap.docs.forEach((d: any) => {
              if (!seenIds.has(d.id)) {
                seenIds.add(d.id);
                const data = d.data();
                const isApproved = data.status === "approved" || (!data.status && !data.rejectedAt);
                const matchesDept = isMatchingDepartment(deptId, data.departmentId);

                if (isApproved && matchesDept) {
                  const { uploaderEmail: _omitEmail, ...safePublicData } = data;
                  materials.push({
                    id: d.id,
                    ...safePublicData,
                    createdAt: data.createdAt?.toDate ? data.createdAt.toDate().toISOString() : data.createdAt || null,
                    uploadedAt: data.uploadedAt?.toDate ? data.uploadedAt.toDate().toISOString() : data.uploadedAt || null,
                  });
                }
              }
            });
          }
        });
      }
    }

    const combinedMap = new Map<string, any>();
    verified.forEach((m: any) => {
      const key = m.fileId ? `fid_${m.fileId}` : `title_${String(m.title).toLowerCase().trim()}`;
      combinedMap.set(key, m);
    });
    materials.forEach((m: any) => {
      const key = m.fileId ? `fid_${m.fileId}` : `title_${String(m.title).toLowerCase().trim()}`;
      combinedMap.set(key, m);
    });

    const combined = Array.from(combinedMap.values());
    serverMaterialsCache.set(cacheKey, { data: combined, timestamp: now });
    return combined;
  } catch (e) {
    const verified = getStaticVerified();
    if (verified.length > 0) return verified;
    return cached ? cached.data : [];
  }
}

export default async function SubjectSeoPage({
  params,
}: {
  params: Promise<{ courseSlug: string; semesterSlug: string; subjectSlug: string }>;
}) {
  const resolvedParams = await params;
  const { courseSlug, semesterSlug, subjectSlug } = resolvedParams;
  // Intentionally avoid reading headers() so Vercel Edge ISR (revalidate = 86400) stays active
  const isCrawler = false;

  const rawSemId = semesterSlug || "";
  const semId = rawSemId.replace(/^semester-/, "");
  const { subjects, departments } = getStaticUnifiedData(courseSlug, semId);
  let subject = matchSubjectBySlug(courseSlug, semId, subjectSlug, subjects);

  // Fallback: If the subject isn't in the static cache, we construct a "shell" subject from the URL parameters. 
  // The client-side SubjectClientComponent will hydrate the real data from its own Context.
  let validSubject = subject;
  if (!validSubject) {
    const titleCaseName = subjectSlug
      .split("-")
      .map(word => word.charAt(0).toUpperCase() + word.slice(1))
      .join(" ");

    validSubject = {
      id: subjectSlug,
      name: titleCaseName,
      code: "",
      departmentId: courseSlug,
      semesterId: semId,
    } as any;
  }
  
  // Safe cast since we guaranteed it exists
  const finalSubject = validSubject!;

  const deptObj = departments.find(d => d.id === finalSubject.departmentId);
  const deptName = deptObj ? deptObj.name : finalSubject.departmentId.toUpperCase();
  const deptCode = deptObj ? deptObj.code : (finalSubject.departmentId === "btech" ? "B.Tech" : finalSubject.departmentId.toUpperCase());
  const canonicalUrl = getSubjectCanonicalUrl(finalSubject);

  // Fetch materials server-side (Zero reads for crawlers)
  const serverMaterials = await fetchServerMaterials(finalSubject.departmentId, finalSubject.semesterId, finalSubject.id, subjectSlug, isCrawler);
  const pyqs = serverMaterials.filter((m: any) => m.category === "pyq");
  const notes = serverMaterials.filter((m: any) => m.category === "notes");
  const questions = serverMaterials.filter((m: any) => m.category === "questions");

  const jsonLd = generateSubjectJsonLd({
    subjectName: finalSubject.name,
    subjectCode: finalSubject.code || "",
    deptName,
    semId: String(finalSubject.semesterId),
    canonicalUrl,
    materialsCount: serverMaterials.length,
  });

  // Client Component expects deptId, semId, subjectId params
  const clientParams = Promise.resolve({
    deptId: finalSubject.departmentId,
    semId: String(finalSubject.semesterId),
    subjectId: finalSubject.id,
  });

  // Build a plain-object overview for the client component to render visibly
  const serverOverview = {
    subjectName: finalSubject.name,
    subjectCode: finalSubject.code || "",
    deptName,
    deptCode,
    semId: String(finalSubject.semesterId),
    universityName: SITE_CONFIG.universityName,
    materialsCount: serverMaterials.length,
    notesCount: notes.length,
    pyqsCount: pyqs.length,
    questionsCount: questions.length,
  };

  return (
    <>
      {/* JSON-LD Structured Data for Googlebot */}
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: JSON.stringify(jsonLd) }}
      />

      {/* Main Interactive Paperino Interface — all content rendered visibly */}
      <SubjectClientComponent params={clientParams} serverOverview={serverOverview} initialMaterials={serverMaterials} />
    </>
  );
}
