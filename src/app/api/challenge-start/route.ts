import { NextResponse } from "next/server";
import { verifyServerAuth } from "@/lib/auth-verify";
import { adminDb } from "@/lib/firebase-admin";
import * as admin from "firebase-admin";
import { getCanonicalChallengeId, getWeeklyChallengesConfigFast } from "@/lib/challengeResolver";
import { getCurrentChallengeWeek, isChallengeScheduleActive, SANTA_SPRINT_GAME_ID } from "@/lib/challengeUtils";
import { getLeaderboard as buildLeaderboard } from "@/lib/challengeLeaderboard";

const VALID_GAMES = [SANTA_SPRINT_GAME_ID];

function withTimeout<T>(promise: Promise<T>, ms: number, fallback: T): Promise<T> {
  return Promise.race([
    promise.catch(() => fallback),
    new Promise<T>((resolve) => setTimeout(() => resolve(fallback), ms)),
  ]);
}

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

    const [authUser, cfg] = await Promise.all([
      verifyServerAuth(authHeader).catch(() => null),
      getWeeklyChallengesConfigFast(1800),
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
    const challengeId = await getCanonicalChallengeId(gameId, authUser, cfg);

    if (cfg) {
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
      const resSnap = await withTimeout(
        adminDb.collection("challenge_results").doc(resultDocId).get(),
        1800,
        null
      );
      if (resSnap && resSnap.exists) {
        hasAttempted = true;
        existingResultData = resSnap.data();
      }
    }

    if (checkOnly) {
      if (hasAttempted && existingResultData) {
        const lbData = await withTimeout(buildLeaderboard(challengeId, uid), 2000, {
          leaderboard: [],
          userRank: null,
        });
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
      await withTimeout(
        adminDb.collection("challenge_sessions").doc(sessionId).set({
          userId: uid,
          gameId,
          challengeDate,
          challengeId,
          weekId,
          startedAt: admin.firestore.FieldValue.serverTimestamp(),
          isOfficial,
          completed: false,
          seed: Math.floor(Math.random() * 1e9),
        }),
        1800,
        null
      );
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
