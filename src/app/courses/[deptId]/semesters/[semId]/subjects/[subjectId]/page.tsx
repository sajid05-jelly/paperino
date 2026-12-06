import { Metadata } from "next";
import { headers } from "next/headers";
import { getStaticUnifiedData, getSubjectDetails, isCrawlerUserAgent } from "@/lib/unifiedSubjectData";
import { getSubjectCanonicalUrl, generateSubjectJsonLd, getSubjectSeoPath } from "@/lib/seoUtils";
import { SITE_CONFIG } from "@/lib/siteConfig";
import SubjectClientComponent from "@/components/SubjectClientComponent";
import { adminDb } from "@/lib/firebase-admin";
import { isMatchingDepartment } from "@/lib/subjects";
import { sanitizePublicMaterialAttribution } from "@/lib/contributorAttribution";
import {
  resolveCandidateSubjectIds,
  filterVerifiedMaterials,
  mergeMaterialRecords,
  withTimeout,
} from "@/lib/materialMatcher";
import verifiedMaterialsData from "@/data/verified_materials.json";

export const dynamicParams = true;
export const revalidate = 86400; // 24-hour Edge CDN caching (ISR) with stale-while-revalidate

export async function generateStaticParams() {
  const { subjects } = getStaticUnifiedData();
  return subjects.map((s) => ({
    deptId: s.departmentId,
    semId: s.semesterId,
    subjectId: s.id,
  }));
}

export async function generateMetadata({ params }: { params: Promise<{ deptId: string, semId: string, subjectId: string }> }): Promise<Metadata> {
  const { deptId, semId, subjectId } = await params;
  const { subjects, departments } = getStaticUnifiedData(deptId, semId);
  
  const foundSubject = subjects.find(s => s.departmentId === deptId && String(s.semesterId) === String(semId) && s.id === subjectId);
  const { subjectName, subjectCode, deptName, deptCode } = await getSubjectDetails(deptId, semId, subjectId);

  const codeDisplay = subjectCode ? ` (${subjectCode})` : "";
  const title = `${subjectName}${codeDisplay} Notes, PYQs & Study Materials | ${deptCode} Sem ${semId} | ${SITE_CONFIG.siteName}`;
  const description = `Access ${subjectName}${codeDisplay} study materials, notes, previous year question papers (PYQs), important questions, and academic resources for ${SITE_CONFIG.universityShortName} ${deptCode} Semester ${semId} students on ${SITE_CONFIG.siteName}.`;
  
  const canonicalUrl = foundSubject ? getSubjectCanonicalUrl(foundSubject) : getSubjectCanonicalUrl({ id: subjectId, name: subjectName, code: subjectCode, departmentId: deptId, semesterId: semId });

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
      images: [{ url: SITE_CONFIG.defaultOgImage, width: 1200, height: 630, alt: `${subjectName}${codeDisplay} Study Materials - ${SITE_CONFIG.siteName}` }],
    },
    twitter: {
      card: "summary_large_image",
      title,
      description,
      images: [SITE_CONFIG.defaultOgImage],
    },
  };
}

const serverMaterialsCache = new Map<string, { data: any[]; timestamp: number }>();
const SERVER_MATS_CACHE_TTL = 60 * 1000; // 1-minute server cache TTL

async function fetchServerMaterials(deptId: string, semId: string, subjectId: string, isCrawler: boolean = false) {
  const cleanSemId = String(semId).replace(/^semester-/, "").trim();
  const candidateIds = resolveCandidateSubjectIds({
    departmentId: deptId,
    semId: cleanSemId,
    subjectId,
  });

  const verified = filterVerifiedMaterials(verifiedMaterialsData as any[], {
    departmentId: deptId,
    semId: cleanSemId,
    candidateSubjectIds: candidateIds,
  });

  // During SSG static build generation or for crawlers, return static verified materials (Zero DB reads)
  if (isCrawler || process.env.NEXT_PHASE === "phase-production-build" || process.env.IS_NEXT_BUILD === "true") {
    return verified;
  }
  if (!adminDb) return verified;

  const cacheKey = `${deptId.toLowerCase()}_${cleanSemId}_${subjectId.toLowerCase()}`;
  const now = Date.now();
  const cached = serverMaterialsCache.get(cacheKey);
  if (cached && (now - cached.timestamp < SERVER_MATS_CACHE_TTL)) {
    return cached.data;
  }

  try {
    const materials: any[] = [];
    if (verified.length === 0) {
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

      const snaps = await withTimeout<any[] | null>(Promise.all(queries), 1800, null);
      if (snaps && Array.isArray(snaps)) {
        const seenIds = new Set<string>();
        snaps.forEach((snap: any) => {
          if (snap && snap.docs) {
            snap.docs.forEach((d: any) => {
              if (!seenIds.has(d.id)) {
                seenIds.add(d.id);
                const data = docData(d);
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
    if (verified.length > 0) return verified;
    return cached ? cached.data : [];
  }
}

function docData(d: any) {
  return d.data();
}

export default async function SubjectPage({ params }: { params: Promise<{ deptId: string, semId: string, subjectId: string }> }) {
  const { deptId, semId, subjectId } = await params;
  let isCrawler = false;
  try {
    const reqHeaders = await headers();
    isCrawler = isCrawlerUserAgent(reqHeaders.get("user-agent"));
  } catch {}

  const { subjects, departments } = getStaticUnifiedData(deptId, semId);
  
  const foundSubject = subjects.find(s => s.departmentId === deptId && String(s.semesterId) === String(semId) && s.id === subjectId);
  const { subjectName, subjectCode, deptName, deptCode } = await getSubjectDetails(deptId, semId, subjectId);

  const canonicalUrl = foundSubject ? getSubjectCanonicalUrl(foundSubject) : getSubjectCanonicalUrl({ id: subjectId, name: subjectName, code: subjectCode, departmentId: deptId, semesterId: semId });

  const serverMaterials = await fetchServerMaterials(deptId, semId, subjectId, isCrawler);
  const pyqs = serverMaterials.filter((m: any) => m.category === "pyq");
  const notes = serverMaterials.filter((m: any) => m.category === "notes");
  const questions = serverMaterials.filter((m: any) => m.category === "questions");

  const jsonLd = generateSubjectJsonLd({
    subjectName,
    subjectCode,
    deptName,
    semId: String(semId),
    canonicalUrl,
    materialsCount: serverMaterials.length,
  });

  const serverOverview = {
    subjectName,
    subjectCode,
    deptName,
    deptCode,
    semId: String(semId),
    universityName: SITE_CONFIG.universityName,
    materialsCount: serverMaterials.length,
    notesCount: notes.length,
    pyqsCount: pyqs.length,
    questionsCount: questions.length,
  };

  return (
    <>
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: JSON.stringify(jsonLd) }}
      />

      <SubjectClientComponent params={params} serverOverview={serverOverview} initialMaterials={serverMaterials} />
    </>
  );
}
