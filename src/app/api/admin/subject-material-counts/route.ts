import { NextRequest, NextResponse } from "next/server";
import { adminDb } from "@/lib/firebase-admin";
import verifiedMaterialsData from "@/data/verified_materials.json";

export const dynamic = "force-dynamic";

export async function GET(req: NextRequest) {
  try {
    const counts: Record<string, number> = {};

    // 1. Calculate counts from verified_materials.json baseline (972 verified files)
    const seenFileIds = new Set<string>();
    const seenTitles = new Set<string>();

    (verifiedMaterialsData as any[]).forEach((m) => {
      const sId = String(m.subjectId || "").toLowerCase().trim();
      if (sId) {
        counts[sId] = (counts[sId] || 0) + 1;
        if (m.fileId) seenFileIds.add(String(m.fileId));
        if (m.title) seenTitles.add(`${sId}_${String(m.title).toLowerCase().trim()}`);
      }
    });

    // 2. Supplement with live Firestore materials (bypasses client permissions & limits)
    if (adminDb) {
      try {
        const snap = await adminDb.collection("materials").get();
        snap.docs.forEach((doc) => {
          const data = doc.data();
          if (data.status === "rejected") return;

          const sId = String(data.subjectId || "").toLowerCase().trim();
          if (!sId) return;

          const fileId = data.fileId ? String(data.fileId) : "";
          const titleKey = `${sId}_${String(data.title || "").toLowerCase().trim()}`;

          // Avoid double counting if already present in verified_materials
          if (fileId && seenFileIds.has(fileId)) return;
          if (titleKey && seenTitles.has(titleKey)) return;

          counts[sId] = (counts[sId] || 0) + 1;
          if (fileId) seenFileIds.add(fileId);
          if (titleKey) seenTitles.add(titleKey);
        });
      } catch (dbErr) {
        console.warn("[subject-material-counts] Firestore fetch notice:", dbErr);
      }
    }

    return NextResponse.json(
      {
        success: true,
        counts,
        totalSubjectsWithMaterials: Object.keys(counts).length,
      },
      {
        headers: {
          "Cache-Control": "public, s-maxage=60, stale-while-revalidate=120",
        },
      }
    );
  } catch (error: any) {
    console.error("[subject-material-counts] Error:", error);
    return NextResponse.json({ success: false, counts: {} }, { status: 500 });
  }
}
