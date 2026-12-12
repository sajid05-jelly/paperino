import { NextRequest, NextResponse } from "next/server";
import Razorpay from "razorpay";
import { adminAuth } from "@/lib/firebase-admin";

export async function POST(req: NextRequest) {
  try {
    const authHeader = req.headers.get("authorization") || "";
    const idToken = authHeader.startsWith("Bearer ") ? authHeader.slice(7).trim() : "";
    if (!idToken) {
      return NextResponse.json({ error: "Please sign in first." }, { status: 401 });
    }

    if (!adminAuth) {
      return NextResponse.json({ error: "Auth not initialized" }, { status: 500 });
    }
    const decoded = await adminAuth.verifyIdToken(idToken);
    const body = await req.json().catch(() => ({}));
    const subjectCode = String(body?.subjectCode || "").trim();
    if (!subjectCode) {
      return NextResponse.json({ error: "subjectCode is required" }, { status: 400 });
    }

    const keyId = process.env.RAZORPAY_KEY_ID || process.env.NEXT_PUBLIC_RAZORPAY_KEY_ID;
    const keySecret = process.env.RAZORPAY_KEY_SECRET;
    if (!keyId || !keySecret) {
      return NextResponse.json({ error: "Razorpay keys not configured" }, { status: 500 });
    }

    const razorpay = new Razorpay({ key_id: keyId, key_secret: keySecret });
    const order = await razorpay.orders.create({
      amount: 2000, // ₹20.00 in paise
      currency: "INR",
      receipt: `vault_${subjectCode}_${Date.now()}`.slice(0, 40),
      notes: {
        uid: decoded.uid,
        subjectCode,
        feature: "repeated_vault_pdf",
      },
    });

    return NextResponse.json({
      orderId: order.id,
      amount: order.amount,
      currency: order.currency,
      keyId,
    });
  } catch (err: unknown) {
    const msg = err instanceof Error ? err.message : "Failed to create Razorpay order";
    return NextResponse.json({ error: msg }, { status: 500 });
  }
}
