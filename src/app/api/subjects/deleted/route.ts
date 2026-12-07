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
        "Cache-Control": "public, s-maxage=60, stale-while-revalidate=180",
      },
    }
  );
}
