import { NextResponse } from "next/server";
import { verifyServerAuth } from "@/lib/auth-verify";
import { adminDb } from "@/lib/firebase-admin";
import * as admin from "firebase-admin";
import {
  calculateSantaSprintScore,
  getCurrentChallengeWeek,
  SANTA_SPRINT_GAME_ID,
} from "@/lib/challengeUtils";
import { getCanonicalChallengeId } from "@/lib/challengeResolver";
import {
  getLeaderboard as buildLeaderboard,
  invalidateLeaderboardCache,
  invalidateWeeklyLeaderboardCache,
  recordLiveOfficialAttempt,
} from "@/lib/challengeLeaderboard";

export async function POST(request: Request) {
  try {
    const authHeader = request.headers.get("authorization");
    if (!authHeader) {
      return NextResponse.json({ error: "Unauthorized: Auth token required" }, { status: 401 });
    }

    const authUser = await verifyServerAuth(authHeader).catch(() => null);
    if (!authUser || !authUser.uid) {
      return NextResponse.json({ error: "Unauthorized: User authentication failed" }, { status: 401 });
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

    let body: any;
    try {
      body = await request.json();
    } catch {
      return NextResponse.json({ error: "Invalid JSON request payload" }, { status: 400 });
    }

    const { sessionId, gameData } = body || {};
    if (!sessionId || !gameData) {
      return NextResponse.json({ error: "Missing required parameters: sessionId or gameData" }, { status: 400 });
    }

    if (!adminDb) {
      return NextResponse.json({ error: "Server database connection failed" }, { status: 500 });
    }

    try {
      const configSnap = await adminDb.collection("settings").doc("weeklyChallenges").get();
      if (configSnap.exists) {
        const cfg = configSnap.data() || {};
        if (cfg.enabled === false) {
          return NextResponse.json({ error: "Weekly challenges are currently disabled" }, { status: 403 });
        }
        if (cfg.maintenanceMode === true) {
          return NextResponse.json({ error: "Weekly challenges are currently under maintenance" }, { status: 403 });
        }
      }
    } catch (cfgErr) {
      console.warn("[challenge-submit] config check warning:", cfgErr);
    }

    const sessionDocRef = adminDb.collection("challenge_sessions").doc(sessionId);
    const sessionSnap = await sessionDocRef.get().catch(() => null);

    let gameId: string = gameData.gameId || SANTA_SPRINT_GAME_ID;
    let challengeDate = new Date().toISOString().split("T")[0];
    let weekId = getCurrentChallengeWeek();
    let challengeId = await getCanonicalChallengeId(gameId, authUser);
    let isOfficial = true;

    if (sessionSnap && sessionSnap.exists) {
      const session = sessionSnap.data() || {};
      if (session.userId !== uid) {
        return NextResponse.json({ error: "Unauthorized session access" }, { status: 403 });
      }
      if (session.completed) {
        return NextResponse.json({ error: "Session already submitted" }, { status: 400 });
      }
      gameId = session.gameId || gameId;
      challengeDate = session.challengeDate || challengeDate;
      weekId = session.weekId || weekId;
      challengeId = session.challengeId || challengeId;
      isOfficial = session.isOfficial ?? true;
    }

    if (gameId !== SANTA_SPRINT_GAME_ID) {
      return NextResponse.json({ error: "Unsupported challenge gameId" }, { status: 400 });
    }

    const timeMs = Math.max(500, Math.min(3600000, Math.round(Number(gameData.timeMs) || 0)));
    const wrongTaps = Math.max(0, Math.min(500, Math.floor(Number(gameData.wrongTaps) || 0)));
    const gatesCleared = Math.min(5, Math.max(0, Math.floor(Number(gameData.gatesCleared) ?? 5)));

    // Server-authoritative score calculation
    const finalScore = calculateSantaSprintScore(timeMs / 1000, wrongTaps);

    const userDocSnap = await adminDb.collection("users").doc(uid).get().catch(() => null);
    const userData = userDocSnap && userDocSnap.exists ? userDocSnap.data() || {} : {};
    const displayName = userData.displayName || authUser.email?.split("@")[0] || "Admin";
    const paperinoAvatar = userData.paperinoAvatar || "";

    if (isOfficial) {
      const resultDocId = `${uid}_${challengeId}`;
      const existingSnap = await adminDb.collection("challenge_results").doc(resultDocId).get().catch(() => null);
      if (existingSnap && existingSnap.exists) {
        isOfficial = false;
      } else {
        await adminDb.collection("challenge_results").doc(resultDocId).set({
          userId: uid,
          displayName,
          email: authUser.email || "",
          paperinoAvatar,
          gameId,
          challengeId,
          challengeDate,
          weekId,
          score: finalScore,
          durationMs: timeMs,
          wrongTaps,
          gatesCleared,
          isOfficial: true,
          completedAt: admin.firestore.FieldValue.serverTimestamp(),
        });

        recordLiveOfficialAttempt(
          uid,
          displayName,
          paperinoAvatar,
          gameId,
          finalScore,
          timeMs,
          Date.now()
        );
        invalidateLeaderboardCache(challengeId);
        invalidateWeeklyLeaderboardCache();
      }
    }

    if (sessionSnap && sessionSnap.exists) {
      await sessionDocRef
        .update({
          completed: true,
          submittedScore: finalScore,
          submittedDurationMs: timeMs,
          wrongTaps,
          completedAt: admin.firestore.FieldValue.serverTimestamp(),
        })
        .catch(() => null);
    }

    const { leaderboard, userRank } = await buildLeaderboard(challengeId, uid);

    return NextResponse.json({
      success: true,
      score: finalScore,
      durationMs: timeMs,
      wrongTaps,
      isOfficial,
      leaderboard,
      userRank,
    });
  } catch (error: any) {
    console.error("[challenge-submit] Error:", error);
    return NextResponse.json({ error: error?.message || "Internal Server Error" }, { status: 500 });
  }
}
