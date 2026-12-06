import { NextRequest, NextResponse } from "next/server";
import { verifyServerAuth } from "@/lib/auth-verify";
import { adminAuth, adminDb } from "@/lib/firebase-admin";
import { getMongoDb } from "@/lib/mongodb";
import { hasSyncProfileChanges } from "@/lib/syncPlanUtils";
import Razorpay from "razorpay";
import fs from "fs";
import path from "path";

export const dynamic = "force-dynamic";

interface RestoredProfileData {
  paperinoAvatar?: string | null;
  avatarFrame?: string | null;
  avatarCompanion?: string | null;
  theme?: string | null;
  points?: number;
  contributionPoints?: number;
  uploads?: number;
  approvedUploads?: number;
  plan?: string;
  isContributorPlus?: boolean;
}

/** Helper to extract static backup uploads from configured_sections.json */
function getBackupSectionsForEmail(email: string): number {
  try {
    const filePath = path.join(process.cwd(), "src", "data", "configured_sections.json");
    if (!fs.existsSync(filePath)) return 0;
    const content = fs.readFileSync(filePath, "utf-8");
    const sections = JSON.parse(content);
    if (!Array.isArray(sections)) return 0;
    const cleanEmail = email.toLowerCase().trim();
    return sections.filter((s: any) => (s.creatorEmail || "").toLowerCase().trim() === cleanEmail).length;
  } catch {
    return 0;
  }
}

export async function POST(req: NextRequest) {
  try {
    const authHeader = req.headers.get("Authorization");
    const verifiedUser = await verifyServerAuth(authHeader);

    if (!verifiedUser || !verifiedUser.uid) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }

    const { uid, email } = verifiedUser;
    const cleanEmail = (email || "").toLowerCase().trim();

    let recoveredData: RestoredProfileData = {};
    let totalApprovedUploads = 0;
    let totalMaterialsCount = 0;

    // ──────────────────────────────────────────────────────────────────────────
    // 1. Check MongoDB First for Approved Uploads (0 Firestore reads), then
    //    check user doc BEFORE scanning Firestore materials so healthy cached users
    //    do not trigger hundreds of redundant Firestore document reads.
    // ──────────────────────────────────────────────────────────────────────────
    let existingUserData: Record<string, any> | null = null;
    if (adminDb) {
      try {
        const userDocRef = adminDb.collection("users").doc(uid);
        const currentDocSnap = await userDocRef.get();
        if (currentDocSnap.exists) {
          existingUserData = currentDocSnap.data() || {};
          const d = existingUserData;
          recoveredData.paperinoAvatar = d.paperinoAvatar || null;
          recoveredData.avatarFrame = d.avatarFrame || null;
          recoveredData.avatarCompanion = d.avatarCompanion || null;
          recoveredData.theme = d.theme || null;
          recoveredData.points = d.points || 0;
          recoveredData.contributionPoints = d.contributionPoints || 0;
          recoveredData.uploads = d.uploads || 0;
          recoveredData.approvedUploads = d.approvedUploads || 0;
          if (d.plan && d.plan !== "free") {
            recoveredData.plan = d.plan;
          }
        }
      } catch (userErr: any) {
        console.warn("[Sync-Plan] User profile doc read notice:", userErr?.message);
      }
    }

    // Priority 1: MongoDB materials count (zero Firestore reads)
    let countedFromMongo = false;
    try {
      const mongoDb = await getMongoDb("paperino");
      if (mongoDb) {
        const mongoFilter: Record<string, any> = {
          $or: [
            { uploaderId: uid },
            ...(cleanEmail ? [{ uploaderEmail: cleanEmail }] : []),
          ],
          status: { $ne: "rejected" },
        };
        const approvedCount = await mongoDb.collection("materials").countDocuments({
          ...mongoFilter,
          $or: [{ status: "approved" }, { status: { $exists: false } }, { status: null }],
        });
        totalApprovedUploads = approvedCount;
        totalMaterialsCount = approvedCount;
        countedFromMongo = true;
      }
    } catch (mongoErr: any) {
      console.warn("[Sync-Plan] MongoDB count fallback notice:", mongoErr?.message);
    }

    // Priority 2: Only scan Firestore materials when MongoDB was unavailable or returned 0
    // AND the user doc doesn't already record uploads (avoids 200-500 reads per sync call).
    const existingUploadsOnDoc = Math.max(recoveredData.uploads || 0, recoveredData.approvedUploads || 0);
    if (adminDb && (!countedFromMongo || (totalApprovedUploads === 0 && existingUploadsOnDoc === 0))) {
      try {
        const materialBatches: Promise<any>[] = [
          adminDb.collection("materials").where("uploaderId", "==", uid).select("status").limit(200).get(),
        ];
        if (cleanEmail) {
          materialBatches.push(
            adminDb.collection("materials").where("uploaderEmail", "==", cleanEmail).select("status").limit(200).get()
          );
        }

        const [uidSnap, emailSnap] = await Promise.allSettled(materialBatches);
        const seenMaterialIds = new Set<string>();

        const processMaterialDoc = (docSnap: any) => {
          if (seenMaterialIds.has(docSnap.id)) return;
          seenMaterialIds.add(docSnap.id);
          totalMaterialsCount++;
          const data = docSnap.data();
          if (data.status === "approved" || !data.status) {
            totalApprovedUploads++;
          }
        };

        if (uidSnap.status === "fulfilled" && uidSnap.value) {
          uidSnap.value.docs.forEach(processMaterialDoc);
        }
        if (emailSnap && emailSnap.status === "fulfilled" && emailSnap.value) {
          emailSnap.value.docs.forEach(processMaterialDoc);
        }
      } catch (matErr: any) {
        console.warn("[Sync-Plan] Materials scan notice:", matErr?.message);
      }
    }

    // Supplement with configured_sections backup if database query hit quota or was empty
    const backupSectionCount = cleanEmail ? getBackupSectionsForEmail(cleanEmail) : 0;
    if (backupSectionCount > totalApprovedUploads) {
      totalApprovedUploads = backupSectionCount;
      totalMaterialsCount = Math.max(totalMaterialsCount, backupSectionCount);
    }

    // ──────────────────────────────────────────────────────────────────────────
    // 2. Scan Older Users Collection Record Only When Missing Avatar or Uploads
    // ──────────────────────────────────────────────────────────────────────────
    if (adminDb && cleanEmail && (!recoveredData.paperinoAvatar || (recoveredData.uploads || 0) === 0)) {
      try {
        const oldUserQuery = await adminDb.collection("users").where("email", "==", cleanEmail).limit(5).get();
        oldUserQuery.docs.forEach((doc) => {
          const od = doc.data();
          if (!recoveredData.paperinoAvatar && od.paperinoAvatar) {
            recoveredData.paperinoAvatar = od.paperinoAvatar;
          }
          if (!recoveredData.avatarFrame && od.avatarFrame) {
            recoveredData.avatarFrame = od.avatarFrame;
          }
          if (!recoveredData.avatarCompanion && od.avatarCompanion) {
            recoveredData.avatarCompanion = od.avatarCompanion;
          }
          if (!recoveredData.theme && od.theme) {
            recoveredData.theme = od.theme;
          }
          if (typeof od.points === "number" && od.points > (recoveredData.points || 0)) {
            recoveredData.points = od.points;
          }
          if (typeof od.contributionPoints === "number" && od.contributionPoints > (recoveredData.contributionPoints || 0)) {
            recoveredData.contributionPoints = od.contributionPoints;
          }
          if (typeof od.uploads === "number" && od.uploads > (recoveredData.uploads || 0)) {
            recoveredData.uploads = od.uploads;
          }
          if (typeof od.approvedUploads === "number" && od.approvedUploads > (recoveredData.approvedUploads || 0)) {
            recoveredData.approvedUploads = od.approvedUploads;
          }
          if (!recoveredData.plan && od.plan && od.plan !== "free") {
            recoveredData.plan = od.plan;
          }
        });
      } catch (userErr: any) {
        console.warn("[Sync-Plan] Legacy email profile scan notice:", userErr?.message);
      }
    }

    recoveredData.uploads = Math.max(recoveredData.uploads || 0, totalApprovedUploads);
    recoveredData.approvedUploads = Math.max(recoveredData.approvedUploads || 0, totalApprovedUploads);

    // Update calculated upload counts
    recoveredData.uploads = Math.max(recoveredData.uploads || 0, totalApprovedUploads);
    recoveredData.approvedUploads = Math.max(recoveredData.approvedUploads || 0, totalApprovedUploads);
    if (!recoveredData.contributionPoints && recoveredData.approvedUploads > 0) {
      recoveredData.contributionPoints = recoveredData.approvedUploads * 10;
    }

    // ──────────────────────────────────────────────────────────────────────────
    // 3. Contributor Free Plus Milestone (10+ Approved Materials = Free Plus)
    // ──────────────────────────────────────────────────────────────────────────
    const allowedAdmins = [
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
    const isAdminUser = verifiedUser.role === "admin" || (cleanEmail && allowedAdmins.includes(cleanEmail));

    const isFreePlusEligible = !isAdminUser && (recoveredData.approvedUploads || 0) >= 10;
    if (isAdminUser) {
      recoveredData.isContributorPlus = false;
      recoveredData.plan = "admin";
    } else if (isFreePlusEligible) {
      recoveredData.isContributorPlus = true;
      if (!recoveredData.plan || recoveredData.plan === "free") {
        recoveredData.plan = "plus";
      }
    }

    // ──────────────────────────────────────────────────────────────────────────
    // 4. Check Razorpay for Paid Subscriptions (Takes precedence if Pro/Premium)
    // ──────────────────────────────────────────────────────────────────────────
    const key_id = process.env.RAZORPAY_KEY_ID;
    const key_secret = process.env.RAZORPAY_KEY_SECRET;

    if (key_id && key_secret && cleanEmail) {
      try {
        const rzp = new Razorpay({ key_id, key_secret });
        const payments = await rzp.payments.all({ count: 25 });
        const userPayments = (payments.items || []).filter(
          (p: any) => (p.email || "").toLowerCase() === cleanEmail && p.status === "captured"
        );

        if (userPayments.length > 0) {
          userPayments.sort((a: any, b: any) => b.created_at - a.created_at);
          const latestPayment = userPayments[0];

          let detectedPlan = "premium";
          const desc = (latestPayment.description || "").toLowerCase();
          const amount = latestPayment.amount; // in paise

          if (latestPayment.notes?.plan) {
            detectedPlan = latestPayment.notes.plan.toLowerCase();
          } else if (desc.includes("plus") || amount === 4900) {
            detectedPlan = "plus";
          } else if (desc.includes("pro") || amount === 7900) {
            detectedPlan = "pro";
          }

          recoveredData.plan = detectedPlan;
        }
      } catch (rzpErr: any) {
        console.warn("[Sync-Plan] Razorpay lookup warning:", rzpErr?.message);
      }
    }

    // ──────────────────────────────────────────────────────────────────────────
    // 5. Apply Restored Claims & Synchronize User Document ONLY When Changed
    // ──────────────────────────────────────────────────────────────────────────
    const activePlan = isAdminUser ? "admin" : (recoveredData.plan || (isFreePlusEligible ? "plus" : "free"));
    let claimsUpdated = false;
    let profileUpdated = false;

    if (adminAuth) {
      try {
        const userRecord = await adminAuth.getUser(uid);
        const currentClaims = userRecord.customClaims || {};
        const desiredRole = isAdminUser ? "admin" : currentClaims.role;
        const nextUploads = recoveredData.approvedUploads || 0;
        const nextContribPlus = Boolean(recoveredData.isContributorPlus);

        const claimsDiffer =
          currentClaims.plan !== activePlan ||
          currentClaims.isContributorPlus !== nextContribPlus ||
          currentClaims.uploads !== nextUploads ||
          (isAdminUser && currentClaims.role !== "admin");

        if (claimsDiffer) {
          await adminAuth.setCustomUserClaims(uid, {
            ...currentClaims,
            ...(desiredRole ? { role: desiredRole } : {}),
            plan: activePlan,
            isContributorPlus: nextContribPlus,
            uploads: nextUploads,
            autoHealedAt: Date.now(),
          });
          claimsUpdated = true;
        }
      } catch (authErr: any) {
        console.warn("[Sync-Plan] AdminAuth custom claims update skipped:", authErr?.message);
      }
    }

    const syncPayload: Record<string, any> = {
      email: cleanEmail,
      plan: activePlan,
      ...(isAdminUser ? { role: "admin" } : {}),
      isContributorPlus: Boolean(recoveredData.isContributorPlus),
      uploads: recoveredData.uploads || 0,
      approvedUploads: recoveredData.approvedUploads || 0,
      contributionPoints: recoveredData.contributionPoints || 0,
    };

    if (recoveredData.paperinoAvatar) syncPayload.paperinoAvatar = recoveredData.paperinoAvatar;
    if (recoveredData.avatarFrame) syncPayload.avatarFrame = recoveredData.avatarFrame;
    if (recoveredData.avatarCompanion) syncPayload.avatarCompanion = recoveredData.avatarCompanion;
    if (recoveredData.theme) syncPayload.theme = recoveredData.theme;

    if (adminDb && hasSyncProfileChanges(existingUserData, syncPayload)) {
      try {
        await adminDb.collection("users").doc(uid).set(
          {
            ...syncPayload,
            updatedAt: Date.now(),
          },
          { merge: true }
        );
        profileUpdated = true;
      } catch (dbErr: any) {
        console.warn("[Sync-Plan] Firestore profile consolidation notice:", dbErr?.message);
      }
    }

    return NextResponse.json({
      success: true,
      status: (claimsUpdated || profileUpdated) ? "auto_healed" : "up_to_date",
      claimsUpdated,
      profileUpdated,
      plan: activePlan,
      isContributorPlus: Boolean(recoveredData.isContributorPlus),
      uploads: recoveredData.uploads || 0,
      approvedUploads: recoveredData.approvedUploads || 0,
      contributionPoints: recoveredData.contributionPoints || 0,
      paperinoAvatar: recoveredData.paperinoAvatar || null,
      avatarFrame: recoveredData.avatarFrame || null,
      avatarCompanion: recoveredData.avatarCompanion || null,
      theme: recoveredData.theme || null,
    });
  } catch (error: any) {
    console.error("Plan sync and recovery error:", error);
    return NextResponse.json({ error: error.message || "Failed to sync plan" }, { status: 500 });
  }
}
