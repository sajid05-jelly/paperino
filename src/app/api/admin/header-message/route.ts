import { NextRequest, NextResponse } from "next/server";
import { adminDb } from "@/lib/firebase-admin";
import { verifyServerAuth } from "@/lib/auth-verify";

export const dynamic = "force-dynamic";

let cachedHeaderMessage: { text: string; timestamp: number } | null = null;
const HEADER_CACHE_TTL_MS = 5 * 60 * 1000;

// GET: Fetch current header message (5m memory + CDN cache)
export async function GET(req: NextRequest) {
  try {
    const now = Date.now();
    if (cachedHeaderMessage && now - cachedHeaderMessage.timestamp < HEADER_CACHE_TTL_MS) {
      return NextResponse.json(
        { text: cachedHeaderMessage.text },
        {
          headers: {
            "Cache-Control": "public, max-age=120, s-maxage=300, stale-while-revalidate=600",
            "Vercel-CDN-Cache-Control": "public, s-maxage=600, stale-while-revalidate=1800",
          },
        }
      );
    }

    if (!adminDb) {
      return NextResponse.json({ text: "The Universe of Study Materials" });
    }

    const docRef = adminDb.collection("system_settings").doc("header_message");
    const snap = await docRef.get();

    let resolvedText = "The Universe of Study Materials";
    if (snap.exists && snap.data()?.text) {
      resolvedText = snap.data()?.text || resolvedText;
    } else {
      const clientSnap = await adminDb.collection("settings").doc("headerMessage").get();
      if (clientSnap.exists && clientSnap.data()?.message) {
        resolvedText = clientSnap.data()?.message || resolvedText;
      }
    }

    cachedHeaderMessage = { text: resolvedText, timestamp: now };
    return NextResponse.json(
      { text: resolvedText },
      {
        headers: {
          "Cache-Control": "public, max-age=120, s-maxage=300, stale-while-revalidate=600",
          "Vercel-CDN-Cache-Control": "public, s-maxage=600, stale-while-revalidate=1800",
        },
      }
    );
  } catch (err: any) {
    return NextResponse.json({ text: cachedHeaderMessage?.text || "The Universe of Study Materials" });
  }
}

// POST: Save header message (admin only)
export async function POST(req: NextRequest) {
  try {
    if (!adminDb) {
      return NextResponse.json({ error: "Server not initialized" }, { status: 500 });
    }

    const authHeader = req.headers.get("Authorization");
    const user = await verifyServerAuth(authHeader);
    if (!user || (user.role !== "admin" && user.role !== "lead_admin")) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }

    const body = await req.json();
    const { text } = body;

    if (!text || typeof text !== "string" || !text.trim()) {
      return NextResponse.json({ error: "Text is required" }, { status: 400 });
    }

    const docRef = adminDb.collection("system_settings").doc("header_message");
    await docRef.set({ text: text.trim(), updatedAt: new Date() }, { merge: true });

    // Also update settings/headerMessage for client-side Firestore listener (Navbar)
    const clientDocRef = adminDb.collection("settings").doc("headerMessage");
    await clientDocRef.set({ message: text.trim(), updatedAt: new Date() }, { merge: true });
    cachedHeaderMessage = { text: text.trim(), timestamp: Date.now() };

    return NextResponse.json({ success: true, message: "Header message updated" });
  } catch (err: any) {
    return NextResponse.json({ error: err.message }, { status: 500 });
  }
}
