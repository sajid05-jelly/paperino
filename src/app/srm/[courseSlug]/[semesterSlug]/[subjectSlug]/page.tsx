import { cache } from "react";
import { Metadata } from "next";
import { notFound } from "next/navigation";
import { getStaticUnifiedData } from "@/lib/unifiedSubjectData";
import { getAllDynamicSubjectsAndDepts } from "@/lib/dynamicSubjectsStore";
import { getSubjectSlug, matchSubjectBySlug, getSubjectCanonicalUrl, generateSubjectJsonLd } from "@/lib/seoUtils";
import { SITE_CONFIG } from "@/lib/siteConfig";
import SubjectClientComponent from "@/components/SubjectClientComponent";
import { adminDb } from "@/lib/firebase-admin";
import { getMongoDb } from "@/lib/mongodb";
import { isMatchingDepartment } from "@/lib/subjects";
import { sanitizePublicMaterialAttribution } from "@/lib/contributorAttribution";
import {
  resolveCandidateSubjectIds,
  filterVerifiedMaterials,
  mergeMaterialRecords,
  matchesSubjectCandidate,
  withTimeout,
} from "@/lib/materialMatcher";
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
  let subject = matchSubjectBySlug(courseSlug, semId, subjectSlug, subjects);
  if (!subject) {
    try {
      const dynamicData = await withTimeout(getAllDynamicSubjectsAndDepts(false), 1800, null);
      if (dynamicData && Array.isArray(dynamicData.subjects)) {
        subject = matchSubjectBySlug(courseSlug, semId, subjectSlug, dynamicData.subjects as any);
      }
    } catch {}
  }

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

  const serverMaterials = await fetchCachedServerMaterials(
    subject ? subject.departmentId : courseSlug,
    subject ? subject.semesterId : semId,
    subject ? subject.id : subjectSlug,
    subjectSlug,
    false
  );
  const hasMaterials = serverMaterials.length > 0;
  const isAliasDept = !canonicalUrl.toLowerCase().includes(`/srm/${courseSlug.toLowerCase()}/`);

  return {
    title,
    description,
    robots: hasMaterials && !isAliasDept
      ? {
          index: true,
          follow: true,
          "max-image-preview": "large",
          "max-snippet": -1,
        }
      : {
          // Prevent Thin Content or alias department indexing when a subject has zero approved materials yet
          index: false,
          follow: Boolean(subject),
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
const SERVER_MATS_CACHE_TTL = 5 * 60 * 1000; // 5-minute server cache TTL
const serverSemesterDocsCache = new Map<string, { docs: any[]; timestamp: number }>();
const SERVER_SEM_CACHE_TTL = 2 * 60 * 1000; // 2-minute semester-wide MongoDB cache

const fetchCachedServerMaterials = cache(async function fetchServerMaterials(
  deptId: string,
  semId: string,
  subjectId: string,
  subjectSlug?: string,
  isCrawler: boolean = false
) {
  const cleanSemId = String(semId).replace(/^semester-/, "").trim();
  const candidateIds = resolveCandidateSubjectIds({
    departmentId: deptId,
    semId: cleanSemId,
    subjectId,
    slug: subjectSlug,
  });

  const getStaticVerified = () =>
    filterVerifiedMaterials(verifiedMaterialsData as any[], {
      departmentId: deptId,
      semId: cleanSemId,
      candidateSubjectIds: candidateIds,
    });

  // During SSG build or crawler bots, serve static verified_materials.json directly (Zero DB reads)
  if (isCrawler || process.env.NEXT_PHASE === "phase-production-build" || process.env.IS_NEXT_BUILD === "true") {
    return getStaticVerified();
  }
  const cacheKey = `${deptId.toLowerCase()}_${cleanSemId}_${subjectId.toLowerCase()}`;
  const now = Date.now();
  const cached = serverMaterialsCache.get(cacheKey);
  if (cached && (now - cached.timestamp < SERVER_MATS_CACHE_TTL)) {
    return cached.data;
  }

  const verified = getStaticVerified();

  try {
    const materials: any[] = [];

    // Priority 1: MongoDB Atlas with semester cache + tight bounded timeout (0 Firestore reads)
    const mongoTimeoutMs = verified.length > 0 ? 400 : 2000;
    await withTimeout(
      (async () => {
        try {
          let docs: any[] | null = null;
          const semCached = serverSemesterDocsCache.get(cleanSemId);
          if (semCached && Date.now() - semCached.timestamp < SERVER_SEM_CACHE_TTL) {
            docs = semCached.docs;
          } else {
            const mongoDb = await getMongoDb("paperino", verified.length > 0 ? 350 : 1800);
            if (!mongoDb) return;
            const numSem = parseInt(cleanSemId, 10);
            docs = await mongoDb.collection("materials").find(
              {
                $or: [
                  { semesterId: cleanSemId },
                  { semesterId: `semester-${cleanSemId}` },
                  ...(!isNaN(numSem) ? [{ semesterId: numSem }] : []),
                ],
                status: "approved",
              },
              { projection: { fileData: 0 } }
            ).toArray();
            serverSemesterDocsCache.set(cleanSemId, { docs, timestamp: Date.now() });
          }

          for (const m of docs) {
            if (deptId && deptId !== "all" && !isMatchingDepartment(deptId, m.departmentId)) continue;
            if (matchesSubjectCandidate(m.subjectId, candidateIds, false)) {
              const { _id, ...rest } = m;
              materials.push(
                sanitizePublicMaterialAttribution({
                  id: m.id || String(_id),
                  ...rest,
                })
              );
            }
          }
        } catch {}
      })(),
      mongoTimeoutMs,
      undefined
    );

    // Priority 2: Fallback to Firestore only when MongoDB returned 0 docs and static store is empty (tight 1200ms race)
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

      const snaps = await withTimeout<any[] | null>(Promise.all(queries), 1200, null);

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
                  const safePublicData = sanitizePublicMaterialAttribution(data);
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

    const combined = mergeMaterialRecords(verified, materials);
    serverMaterialsCache.set(cacheKey, { data: combined, timestamp: now });
    return combined;
  } catch (e) {
    const verified = getStaticVerified();
    if (verified.length > 0) return verified;
    return cached ? cached.data : [];
  }
});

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
  if (!subject) {
    try {
      const dynamicData = await withTimeout(getAllDynamicSubjectsAndDepts(false), 1800, null);
      if (dynamicData && Array.isArray(dynamicData.subjects)) {
        subject = matchSubjectBySlug(courseSlug, semId, subjectSlug, dynamicData.subjects as any);
      }
    } catch {}
  }

  const serverMaterials = await fetchCachedServerMaterials(
    subject ? subject.departmentId : courseSlug,
    subject ? subject.semesterId : semId,
    subject ? subject.id : subjectSlug,
    subjectSlug,
    isCrawler
  );

  // Prevent Soft-404s: return genuine HTTP 404 when slug is neither in static catalog nor backed by DB materials
  if (!subject && serverMaterials.length === 0) {
    notFound();
  }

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
  
  // Safe cast since we guaranteed it exists or has approved materials
  const finalSubject = validSubject!;

  const deptObj = departments.find(d => d.id === finalSubject.departmentId);
  const deptName = deptObj ? deptObj.name : finalSubject.departmentId.toUpperCase();
  const deptCode = deptObj ? deptObj.code : (finalSubject.departmentId === "btech" ? "B.Tech" : finalSubject.departmentId.toUpperCase());
  const canonicalUrl = getSubjectCanonicalUrl(finalSubject);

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

  const isAliasDept = !canonicalUrl.toLowerCase().includes(`/srm/${courseSlug.toLowerCase()}/`);

  return (
    <div data-adsense-disabled={serverMaterials.length === 0 || isAliasDept ? "true" : undefined}>
      {/* JSON-LD Structured Data for Googlebot */}
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: JSON.stringify(jsonLd) }}
      />

      {/* Main Interactive Paperino Interface - all content rendered visibly */}
      <SubjectClientComponent params={clientParams} serverOverview={serverOverview} initialMaterials={serverMaterials} />
    </div>
  );
}