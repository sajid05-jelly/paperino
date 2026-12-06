import { NextRequest, NextResponse } from "next/server";
import { getOverallWeeklyLeaderboard } from "@/lib/challengeLeaderboard";
import { adminDb } from "@/lib/firebase-admin";
import { verifyServerAuth } from "@/lib/auth-verify";

export const dynamic = "force-dynamic";

export async function GET(req: NextRequest) {
  try {
    // Weekly Challenges & leaderboard are enabled for administrators only
    const authHeader = req.headers.get("authorization");
    if (!authHeader) {
      return NextResponse.json(
        { leaderboard: [], restricted: true, message: "Weekly Challenges leaderboard is enabled for administrators only." },
        { status: 200, headers: { "Cache-Control": "no-store, no-cache, must-revalidate" } }
      );
    }

    const user = await verifyServerAuth(authHeader).catch(() => null);
    const isAdmin = Boolean(user && (user.role === "admin" || user.role === "lead_admin"));
    if (!isAdmin) {
      return NextResponse.json(
        { leaderboard: [], restricted: true, message: "Weekly Challenges leaderboard is enabled for administrators only." },
        { status: 200, headers: { "Cache-Control": "no-store, no-cache, must-revalidate" } }
      );
    }

    if (adminDb) {
      try {
        const configSnap = await adminDb.collection("settings").doc("weeklyChallenges").get();
        if (configSnap.exists) {
          const cfg = configSnap.data() || {};
          if (cfg.leaderboardEnabled === false) {
            return NextResponse.json(
              { leaderboard: [], disabled: true, message: "Global leaderboard is currently disabled." },
              { status: 200, headers: { "Cache-Control": "no-store, no-cache, must-revalidate" } }
            );
          }
        }
      } catch (e: any) {
        console.warn("[weekly-leaderboard] Config check warning:", e?.message);
      }
    }

    const leaderboard = await getOverallWeeklyLeaderboard();
    return NextResponse.json(
      { leaderboard },
      {
        status: 200,
        headers: {
          "Cache-Control": "no-store, no-cache, must-revalidate",
        },
      }
    );
  } catch (err: any) {
    console.error("[weekly-leaderboard] GET error:", err?.message);
    return NextResponse.json(
      { leaderboard: [] },
      {
        status: 200,
        headers: {
          "Cache-Control": "no-store, no-cache, must-revalidate",
        },
      }
    );
  }
}
