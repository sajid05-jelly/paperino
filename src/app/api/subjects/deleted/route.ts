import { NextResponse } from "next/server";
import { getDeletedSubjectsState } from "@/lib/deletedSubjectsStore";

export const dynamic = "force-dynamic";

export async function GET() {
  const state = await getDeletedSubjectsState();
  return NextResponse.json(
    {
      success: true,
      deletedIds: state.deletedIds,
      deletedKeys: state.deletedKeys,
    },
    {
      headers: {
        "Cache-Control": "public, max-age=30, s-maxage=120, stale-while-revalidate=300",
        "Vercel-CDN-Cache-Control": "public, s-maxage=300, stale-while-revalidate=600",
      },
    }
  );
}
