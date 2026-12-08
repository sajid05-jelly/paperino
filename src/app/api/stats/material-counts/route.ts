import { NextResponse } from "next/server";
import { adminDb } from "@/lib/firebase-admin";

export const dynamic = "force-dynamic";

const COUNTS_HEADERS = {
  "Cache-Control": "public, max-age=120, s-maxage=600, stale-while-revalidate=1800",
  "Vercel-CDN-Cache-Control": "public, s-maxage=900, stale-while-revalidate=3600",
};

let cachedDepartments: Record<string, unknown> | null = null;
let cachedAt = 0;
const CACHE_TTL_MS = 5 * 60 * 1000;

export async function GET() {
  const now = Date.now();
  if (cachedDepartments !== null && now - cachedAt < CACHE_TTL_MS) {
    return NextResponse.json(
      { success: true, departments: cachedDepartments, cached: true },
      { headers: COUNTS_HEADERS }
    );
  }

  try {
    if (adminDb) {
      const snap = await adminDb.collection("platform_stats").doc("materialCounts").get();
      const departments = snap.exists ? snap.data()?.departments || {} : {};
      cachedDepartments = departments;
      cachedAt = now;
      return NextResponse.json(
        {
          success: true,
          departments,
        },
        { headers: COUNTS_HEADERS }
      );
    }
    cachedDepartments = {};
    cachedAt = now;
    return NextResponse.json({ success: true, departments: {} }, { headers: COUNTS_HEADERS });
  } catch (error: any) {
    console.warn("[API: material-counts] Error fetching material counts:", error?.message);
    return NextResponse.json(
      { success: false, departments: cachedDepartments || {} },
      { headers: { "Cache-Control": "public, max-age=30, s-maxage=120" } }
    );
  }
}
