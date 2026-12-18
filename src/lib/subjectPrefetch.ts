"use client";

const warmedMaterialKeys = new Set<string>();

/**
 * Warms the `/api/materials` endpoint and populates `sessionStorage` on card hover/touch
 * so clicking into a subject renders cached materials right away without waiting for a cold query.
 */
export function warmSubjectMaterials(params: {
  deptId: string;
  semId: string | number;
  subjectId: string;
  slug?: string;
}) {
  if (typeof window === "undefined") return;

  const deptId = String(params.deptId || "btech").trim();
  const semId = String(params.semId || "1").replace(/^semester-/, "").trim();
  const subjectId = String(params.subjectId || "").trim();
  if (!subjectId) return;

  const cacheKey = `paperino_subject_v8_cache_${deptId}_${semId}_${subjectId}`;
  if (warmedMaterialKeys.has(cacheKey)) return;
  warmedMaterialKeys.add(cacheKey);

  try {
    const existing = sessionStorage.getItem(cacheKey);
    if (existing) {
      const parsed = JSON.parse(existing);
      if (parsed && Date.now() - (parsed.timestamp || 0) < 60_000) {
        return;
      }
    }
  } catch {}

  const queryParams = new URLSearchParams({
    deptId,
    semId,
    subjectId,
    slug: params.slug || subjectId,
  });

  fetch(`/api/materials?${queryParams.toString()}`, { priority: "low" as RequestPriority })
    .then((res) => (res.ok ? res.json() : null))
    .then((data) => {
      if (data && Array.isArray(data.materials) && data.materials.length > 0) {
        const sections =
          Array.isArray(data.sections) && data.sections.length > 0
            ? data.sections
            : Array.from(
                new Set(
                  data.materials
                    .filter((m: any) => m.status === "approved" || (!m.status && !m.rejectedAt))
                    .map((m: any) => m.category)
                    .filter((c: any) => ["pyq", "notes", "questions"].includes(c))
                )
              );
        try {
          sessionStorage.setItem(
            cacheKey,
            JSON.stringify({
              materials: data.materials,
              sections,
              timestamp: Date.now(),
              fetched: true,
              isLive: true,
            })
          );
        } catch {}
      }
    })
    .catch(() => {
      // Non-critical speculative warmup; let the target page handle retries
    });
}
