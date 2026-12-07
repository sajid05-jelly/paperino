import { NextRequest, NextResponse } from "next/server";
import { adminDb } from "@/lib/firebase-admin";
import { verifyServerAuth } from "@/lib/auth-verify";
import verifiedMaterialsData from "@/data/verified_materials.json";

export const dynamic = "force-dynamic";

const COUNTS_CACHE_TTL_MS = 5 * 60 * 1000;
let cachedCountsPayload: { counts: Record<string, number>; totalSubjectsWithMaterials: number } | null = null;
let cachedCountsAt = 0;

export async function GET(req: NextRequest) {
  try {
    const authHeader = req.headers.get("authorization");
    const verifiedUser = await verifyServerAuth(authHeader).catch(() => null);
    if (!verifiedUser || (verifiedUser.role !== "admin" && verifiedUser.role !== "lead_admin")) {
      return NextResponse.json({ success: false, error: "Unauthorized" }, { status: 403 });
    }

    const { searchParams } = new URL(req.url);
    const forceRefresh = searchParams.get("refresh") === "true";
    const now = Date.now();
    if (!forceRefresh && cachedCountsPayload && now - cachedCountsAt < COUNTS_CACHE_TTL_MS) {
      return NextResponse.json(
        {
          success: true,
          ...cachedCountsPayload,
          cached: true,
        },
        {
          headers: {
            "Cache-Control": "private, max-age=60",
          },
        }
      );
    }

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

    // 2. Supplement with live Firestore materials using field projection & bounded timeout
    if (adminDb) {
      let timer: ReturnType<typeof setTimeout> | undefined;
      try {
        const snap = await Promise.race([
          adminDb
            .collection("materials")
            .select("subjectId", "status", "fileId", "title")
            .get(),
          new Promise<never>((_, reject) => {
            timer = setTimeout(() => reject(new Error("Firestore subject-material-counts timeout (3000ms)")), 3000);
          }),
        ]);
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
      } finally {
        if (timer) clearTimeout(timer);
      }
    }

    const payload = {
      counts,
      totalSubjectsWithMaterials: Object.keys(counts).length,
    };
    cachedCountsPayload = payload;
    cachedCountsAt = now;

    return NextResponse.json(
      {
        success: true,
        ...payload,
      },
      {
        headers: {
          "Cache-Control": "private, max-age=60",
        },
      }
    );
  } catch (error: any) {
    console.error("[subject-material-counts] Error:", error);
    return NextResponse.json({ success: false, counts: {} }, { status: 500 });
  }
}
