import { NextRequest, NextResponse } from "next/server";
import { adminDb, adminAuth } from "@/lib/firebase-admin";
import { verifyServerAuth } from "@/lib/auth-verify";
import {
  getStartOfTodayIST,
  isRegisteredAuthUser,
  isAuthUserActiveSince,
  aggregateDailyActiveUserCount,
} from "@/lib/analyticsUtils";

export const dynamic = "force-dynamic";

let cachedAnalyticsPayload: { payload: any; timestamp: number; istDay: string } | null = null;
const ANALYTICS_CACHE_TTL_MS = 30 * 1000; // 30s cache avoids burst reads on dashboard reloads

const ALLOWED_ADMINS = [
  "mohamedsajid.sa@gmail.com",
  "mohamedsajid.sa@gmail.com",
  "sudharajsekar2005@gmail.com",
  "admin.paperinoirfan27@gmail.com",
  "admin.paperinosam14@gmail.com",
  "gameplayitlifeitis@gmail.com",
  "gameplayitlifeis@gmail.com",
  "gameplayitlife@gmail.com",
  "dejasvini28@gmail.com",
  "kaushika13official@gmail.com"
];

export async function GET(req: NextRequest) {
  try {
    const authHeader = req.headers.get("authorization");
    const verifiedUser = await verifyServerAuth(authHeader);

    if (!verifiedUser) {
      return NextResponse.json(
        { error: "Unauthorized: Authentication required." },
        { status: 401 }
      );
    }

    const isAdminUser =
      verifiedUser.role === "admin" ||
      (verifiedUser.email && ALLOWED_ADMINS.includes(verifiedUser.email.toLowerCase()));

    if (!isAdminUser) {
      return NextResponse.json(
        { error: "Forbidden: Admin access required." },
        { status: 403 }
      );
    }

    if (!adminDb) {
      return NextResponse.json(
        { error: "Database not initialized" },
        { status: 500 }
      );
    }

    // Strict IST calendar day boundary: 12:00:00 AM IST to 11:59:59 PM IST (resets at 12:00 AM IST)
    const now = new Date();
    const startOfTodayIST = getStartOfTodayIST(now);
    const istDayKey = startOfTodayIST.toISOString();
    const forceRefresh = new URL(req.url).searchParams.get("refresh") === "true";

    if (
      !forceRefresh &&
      cachedAnalyticsPayload &&
      cachedAnalyticsPayload.istDay === istDayKey &&
      Date.now() - cachedAnalyticsPayload.timestamp < ANALYTICS_CACHE_TTL_MS
    ) {
      return NextResponse.json(cachedAnalyticsPayload.payload, {
        headers: { "Cache-Control": "no-store, no-cache, must-revalidate" },
      });
    }

    const fifteenMinutesAgo = new Date(now.getTime() - 15 * 60 * 1000);

    // Fetch authoritative registered accounts and today's Auth activity (sign-in + token refresh + new signups)
    const fetchAuthSummary = async () => {
      if (!adminAuth) {
        return {
          registeredCount: 0,
          newUsersToday: 0,
          authTodayUids: [] as string[],
          authLiveUids: [] as string[],
        };
      }
      let registeredCount = 0;
      let newUsersToday = 0;
      const authTodayUids: string[] = [];
      const authLiveUids: string[] = [];
      let nextPageToken: string | undefined;
      do {
        const res = await adminAuth.listUsers(1000, nextPageToken);
        for (const u of res.users) {
          if (isRegisteredAuthUser(u)) {
            registeredCount++;
            if (u.metadata?.creationTime) {
              const createdAt = new Date(u.metadata.creationTime);
              if (!isNaN(createdAt.getTime()) && createdAt >= startOfTodayIST) {
                newUsersToday++;
              }
            }
            if (isAuthUserActiveSince(u.metadata, startOfTodayIST)) {
              authTodayUids.push(u.uid);
            }
            if (isAuthUserActiveSince(u.metadata, fifteenMinutesAgo)) {
              authLiveUids.push(u.uid);
            }
          }
        }
        nextPageToken = res.pageToken;
      } while (nextPageToken);
      return { registeredCount, newUsersToday, authTodayUids, authLiveUids };
    };

    const [
      materialsCountSnap,
      usersCountSnap,
      dailyUsersSnapToday,
      recentDownloadsSnap,
      recentChallengesSnap,
      authSummaryRes,
      pyqsSnap,
      notesSnap,
      questionsSnap,
      globalStatsSnap,
      topSubjectSnap,
      topDownloadSnap,
      deptsSnap,
      pendingDeptsSnap,
      approvedDeptsSnap,
      subjectsSnap
    ] = await Promise.allSettled([
      adminDb.collection("materials").count().get(),
      adminDb.collection("users").count().get(),
      adminDb.collection("users").where("lastLogin", ">=", startOfTodayIST).select("lastLogin").get(),
      adminDb.collection("download_logs").where("downloadTime", ">=", startOfTodayIST).select("userId").get(),
      adminDb.collection("challenge_sessions").where("startedAt", ">=", startOfTodayIST).select("userId").get(),
      fetchAuthSummary(),
      adminDb.collection("materials").where("category", "==", "pyq").count().get(),
      adminDb.collection("materials").where("category", "==", "notes").count().get(),
      adminDb.collection("materials").where("category", "==", "questions").count().get(),
      adminDb.collection("platform_stats").doc("global").get(),
      adminDb.collection("platform_stats").doc("subjects").collection("visits").orderBy("visits", "desc").limit(1).get(),
      adminDb.collection("platform_stats").doc("materials").collection("downloads").orderBy("downloads", "desc").limit(1).get(),
      adminDb.collection("departments").count().get(),
      adminDb.collection("departments").where("status", "==", "pending").count().get(),
      adminDb.collection("departments").where("status", "==", "approved").count().get(),
      adminDb.collection("dynamic_subjects").where("status", "==", "approved").count().get()
    ]);

    const getCount = (res: any, fallback = 0) => {
      if (res.status === "fulfilled" && res.value?.data) {
        return res.value.data().count ?? fallback;
      }
      return fallback;
    };

    const totalMaterials = getCount(materialsCountSnap, 0);
    const firestoreUsersCount = getCount(usersCountSnap, 0);
    const authSummary =
      authSummaryRes.status === "fulfilled"
        ? authSummaryRes.value
        : {
            registeredCount: 0,
            newUsersToday: 0,
            authTodayUids: [] as string[],
            authLiveUids: [] as string[],
          };
    const totalUsers = Math.max(authSummary.registeredCount, firestoreUsersCount);

    // Aggregate true unique Daily Active Users strictly since 12:00 AM IST today (plus Live Now in last 15 mins)
    const loginUids: string[] = [];
    const liveLoginUids: string[] = [];
    if (dailyUsersSnapToday.status === "fulfilled" && dailyUsersSnapToday.value?.docs) {
      dailyUsersSnapToday.value.docs.forEach((d: any) => {
        if (d.id) {
          loginUids.push(d.id);
          const ll = d.data()?.lastLogin;
          const llDate = ll?.toDate ? ll.toDate() : ll ? new Date(ll) : null;
          if (llDate && !isNaN(llDate.getTime()) && llDate >= fifteenMinutesAgo) {
            liveLoginUids.push(d.id);
          }
        }
      });
    }

    const downloadUids: string[] = [];
    if (recentDownloadsSnap.status === "fulfilled" && recentDownloadsSnap.value?.docs) {
      recentDownloadsSnap.value.docs.forEach((d: any) => {
        const uid = d.data()?.userId;
        if (uid) downloadUids.push(uid);
      });
    }

    const challengeUids: string[] = [];
    if (recentChallengesSnap.status === "fulfilled" && recentChallengesSnap.value?.docs) {
      recentChallengesSnap.value.docs.forEach((d: any) => {
        const uid = d.data()?.userId;
        if (uid) challengeUids.push(uid);
      });
    }

    const dailyActive = Math.max(
      aggregateDailyActiveUserCount({
        requestingAdminUid: verifiedUser.uid,
        loginUids,
        downloadUids,
        challengeUids,
        authTodayUids: authSummary.authTodayUids,
      }),
      1
    );
    const liveActiveNow = Math.max(
      aggregateDailyActiveUserCount({
        requestingAdminUid: verifiedUser.uid,
        loginUids: liveLoginUids,
        authTodayUids: authSummary.authLiveUids,
      }),
      1
    );
    const pyqs = getCount(pyqsSnap, 0);
    const notes = getCount(notesSnap, 0);
    const questions = getCount(questionsSnap, 0);
    const other = Math.max(0, totalMaterials - (pyqs + notes + questions));

    const totalDepts = getCount(deptsSnap, 1);
    const pendingDepts = getCount(pendingDeptsSnap, 0);
    const approvedDepts = getCount(approvedDeptsSnap, totalDepts);
    const totalSubjects = getCount(subjectsSnap, 75);

    let globalData: any = {};
    if (globalStatsSnap.status === "fulfilled" && globalStatsSnap.value?.exists) {
      globalData = globalStatsSnap.value.data() || {};
    }

    let mostVisited = "N/A";
    if (topSubjectSnap.status === "fulfilled" && !topSubjectSnap.value?.empty && topSubjectSnap.value?.docs?.length > 0) {
      const doc = topSubjectSnap.value.docs[0];
      mostVisited = doc.data().name || doc.id;
    }

    let highestDownloadedFile = "N/A";
    if (topDownloadSnap.status === "fulfilled" && !topDownloadSnap.value?.empty && topDownloadSnap.value?.docs?.length > 0) {
      const doc = topDownloadSnap.value.docs[0];
      highestDownloadedFile = doc.data().name || doc.id;
    }

    const responsePayload = {
      success: true,
      stats: {
        totalUsers,
        dailyActive,
        liveActiveNow,
        newUsersToday: authSummary.newUsersToday,
        totalMaterials,
        atsUsage: globalData.atsUsage || 0,
        aiUsage: globalData.aiUsage || 0,
        mostVisited,
        topDepartment: "B.Tech",
        highestDownloadedFile,
        totalDepts,
        pendingDepts,
        approvedDepts,
        totalSubjects
      },
      materialCounts: {
        pyqs,
        notes,
        manuals: 0,
        syllabus: 0,
        questions,
        other
      }
    };

    cachedAnalyticsPayload = {
      payload: responsePayload,
      timestamp: Date.now(),
      istDay: istDayKey,
    };

    return NextResponse.json(
      responsePayload,
      {
        headers: {
          "Cache-Control": "no-store, no-cache, must-revalidate",
        },
      }
    );
  } catch (error: any) {
    console.error("[Admin Analytics API Error]:", error);
    return NextResponse.json(
      { error: error?.message || "Failed to load platform analytics" },
      { status: 500 }
    );
  }
}
