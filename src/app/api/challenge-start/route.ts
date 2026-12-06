import { NextResponse } from "next/server";
import { verifyServerAuth } from "@/lib/auth-verify";
import { adminDb } from "@/lib/firebase-admin";
import * as admin from "firebase-admin";
import { getCanonicalChallengeId } from "@/lib/challengeResolver";
import { getCurrentChallengeWeek, isChallengeScheduleActive, SANTA_SPRINT_GAME_ID } from "@/lib/challengeUtils";
import { getLeaderboard as buildLeaderboard } from "@/lib/challengeLeaderboard";

const VALID_GAMES = [SANTA_SPRINT_GAME_ID];

function getTodayDateString(date: Date = new Date()): string {
  return date.toISOString().split("T")[0];
}

export async function POST(request: Request) {
  try {
    const authHeader = request.headers.get("authorization");
    if (!authHeader) {
      return NextResponse.json({ error: "Unauthorized: Auth header missing" }, { status: 401 });
    }

    let body: any;
    try {
      body = await request.json();
    } catch {
      return NextResponse.json({ error: "Invalid JSON request payload" }, { status: 400 });
    }

    const { gameId, checkOnly } = body || {};
    if (!gameId || !VALID_GAMES.includes(gameId)) {
      return NextResponse.json({ error: "Invalid gameId parameter" }, { status: 400 });
    }

    const now = new Date();
    const challengeDate = getTodayDateString(now);
    const weekId = getCurrentChallengeWeek();

    const [authUser, configSnap] = await Promise.all([
      verifyServerAuth(authHeader).catch(() => null),
      adminDb
        ? adminDb.collection("settings").doc("weeklyChallenges").get().catch(() => null)
        : Promise.resolve(null),
    ]);

    if (!authUser || !authUser.uid) {
      return NextResponse.json({ error: "Unauthorized: User authentication required" }, { status: 401 });
    }

    // Admin-only enforcement for Weekly Challenges
    const isAdminUser = authUser.role === "admin" || authUser.role === "lead_admin";
    if (!isAdminUser) {
      return NextResponse.json(
        { error: "Forbidden: Weekly Challenges is enabled for administrators only." },
        { status: 403 }
      );
    }

    const { uid } = authUser;
    const challengeId = await getCanonicalChallengeId(gameId, authUser);
    const cfg = configSnap && configSnap.exists ? configSnap.data() || {} : {};

    if (configSnap && configSnap.exists) {
      if (cfg.enabled === false) {
        return NextResponse.json({ error: "Weekly challenges are currently disabled" }, { status: 403 });
      }
      if (cfg.maintenanceMode === true) {
        return NextResponse.json({ error: "Weekly challenges are currently under maintenance" }, { status: 403 });
      }
      if (cfg.availableDays && !isChallengeScheduleActive(cfg.availableDays, cfg.openTime, cfg.closeTime, now)) {
        return NextResponse.json({ error: "Weekly challenges are not available at this time" }, { status: 403 });
      }
    }

    const resultDocId = `${uid}_${challengeId}`;
    let hasAttempted = false;
    let existingResultData: any = null;

    if (adminDb) {
      try {
        const resSnap = await adminDb.collection("challenge_results").doc(resultDocId).get();
        if (resSnap.exists) {
          hasAttempted = true;
          existingResultData = resSnap.data();
        }
      } catch (err) {
        console.warn("[challenge-start] Attempt check warning:", err);
      }
    }

    if (checkOnly) {
      if (hasAttempted && existingResultData) {
        const lbData = await buildLeaderboard(challengeId, uid);
        return NextResponse.json({
          alreadyPlayed: true,
          isOfficial: false,
          existingResult: existingResultData,
          leaderboard: lbData.leaderboard,
          userRank: lbData.userRank,
        });
      }
      return NextResponse.json({ alreadyPlayed: false, isOfficial: true });
    }

    const isOfficial = !hasAttempted;
    const sessionId = adminDb
      ? adminDb.collection("challenge_sessions").doc().id
      : `local-${Date.now()}-${Math.random().toString(36).slice(2, 8)}`;

    if (adminDb) {
      try {
        await adminDb.collection("challenge_sessions").doc(sessionId).set({
          userId: uid,
          gameId,
          challengeDate,
          challengeId,
          weekId,
          startedAt: admin.firestore.FieldValue.serverTimestamp(),
          isOfficial,
          completed: false,
          seed: Math.floor(Math.random() * 1e9),
        });
      } catch (dbErr: any) {
        console.warn("[challenge-start] session write warning:", dbErr?.message);
      }
    }

    return NextResponse.json({
      success: true,
      sessionId,
      challengeId,
      weekId,
      isOfficial,
    });
  } catch (error: any) {
    console.error("[challenge-start] uncaught error:", error);
    return NextResponse.json({ error: error?.message || "Internal Server Error" }, { status: 500 });
  }
}
