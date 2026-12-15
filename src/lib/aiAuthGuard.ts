import { NextRequest, NextResponse } from "next/server";
import { adminAuth, adminDb } from "./firebase-admin";
import { getEffectivePlan } from "./subscription";

export async function requirePremiumForAi(
  req: NextRequest
): Promise<{ ok: true; uid: string } | { ok: false; response: NextResponse }> {
  const authHeader = req.headers.get("authorization") || "";
  const token = authHeader.startsWith("Bearer ") ? authHeader.slice(7).trim() : "";

  if (!token) {
    return {
      ok: false,
      response: NextResponse.json(
        { error: "Please log in to use AI tools.", loginRequired: true },
        { status: 401 }
      ),
    };
  }

  if (!adminAuth || !adminDb) {
    return {
      ok: false,
      response: NextResponse.json(
        { error: "Server auth is not configured." },
        { status: 500 }
      ),
    };
  }

  try {
    const decoded = await adminAuth.verifyIdToken(token);
    const uid = decoded.uid;
    const userDoc = await adminDb.collection("users").doc(uid).get();
    const userData = userDoc.exists ? userDoc.data() : null;
    const { plan } = getEffectivePlan(userData);

    if (plan !== "premium") {
      return {
        ok: false,
        response: NextResponse.json(
          {
            error: "AI tools are available only for Paperino Premium (₹99/month) members.",
            upgradeRequired: true,
            requiredPlan: "premium",
          },
          { status: 403 }
        ),
      };
    }

    return { ok: true, uid };
  } catch {
    return {
      ok: false,
      response: NextResponse.json(
        { error: "Invalid or expired session. Please log in again.", loginRequired: true },
        { status: 401 }
      ),
    };
  }
}
