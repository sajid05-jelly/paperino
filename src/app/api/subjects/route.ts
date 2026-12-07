import { NextRequest, NextResponse } from "next/server";
import { getAllDynamicSubjectsAndDepts } from "@/lib/dynamicSubjectsStore";

export const dynamic = "force-dynamic";

export async function GET(req: NextRequest) {
  try {
    const { searchParams } = new URL(req.url);
    const forceRefresh = searchParams.get("refresh") === "true";

    const data = await getAllDynamicSubjectsAndDepts(forceRefresh);

    return NextResponse.json(
      {
        success: true,
        departments: data.departments,
        subjects: data.subjects,
      },
      {
        headers: {
          "Cache-Control": forceRefresh
            ? "no-store, no-cache, must-revalidate"
            : "public, s-maxage=300, stale-while-revalidate=900",
        },
      }
    );
  } catch (err: any) {
    console.error("[GET /api/subjects] Failed to fetch dynamic subjects:", err);
    return NextResponse.json(
      {
        success: false,
        departments: [],
        subjects: [],
        error: err?.message || "Failed to fetch dynamic subjects",
      },
      { status: 500 }
    );
  }
}
