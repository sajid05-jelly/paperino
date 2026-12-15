/**
 * /api/download/route.ts
 *
 * Lightweight redirect endpoint for legacy /api/download links.
 * All materials now open directly in Google Drive (zero Vercel bandwidth & CPU).
 */

import { NextRequest, NextResponse } from "next/server";
import { adminDb } from "@/lib/firebase-admin";
import { getMongoDb } from "@/lib/mongodb";
import verifiedMaterialsData from "@/data/verified_materials.json";

export const dynamic = "force-dynamic";

function extractDriveFileId(input: string): string {
  if (!input) return "";
  const trimmed = input.trim();
  if (/^[a-zA-Z0-9_-]{10,60}$/.test(trimmed)) return trimmed;
  const matchD = trimmed.match(/\/file\/d\/([a-zA-Z0-9_-]{10,60})/);
  if (matchD?.[1]) return matchD[1];
  const matchId = trimmed.match(/[?&]id=([a-zA-Z0-9_-]{10,60})/);
  if (matchId?.[1]) return matchId[1];
  return "";
}

export async function GET(req: NextRequest) {
  const matId = req.nextUrl.searchParams.get("matId");
  const fileIdParam = req.nextUrl.searchParams.get("fileId");

  let rawTarget = fileIdParam || "";
  let fallbackHttpUrl = "";

  if (!extractDriveFileId(rawTarget) && matId && matId !== "null" && matId !== "undefined") {
    const verifiedHit = (verifiedMaterialsData as any[]).find(
      (m) => m.id === matId || m.fileId === matId || (fileIdParam && m.fileId === fileIdParam)
    );
    if (verifiedHit) {
      rawTarget = verifiedHit.fileId || verifiedHit.fileUrl || rawTarget;
      if (verifiedHit.fileUrl?.startsWith("http")) fallbackHttpUrl = verifiedHit.fileUrl;
    } else {
      try {
        const mongoDb = await getMongoDb("paperino", 2500);
        if (mongoDb) {
          const doc = await mongoDb.collection("materials").findOne({ id: matId });
          if (doc) {
            rawTarget = doc.fileId || doc.fileUrl || rawTarget;
            if (typeof doc.fileUrl === "string" && doc.fileUrl.startsWith("http")) {
              fallbackHttpUrl = doc.fileUrl;
            }
          }
        }
      } catch {}

      if (!extractDriveFileId(rawTarget) && !fallbackHttpUrl && adminDb) {
        try {
          const snap: any = await Promise.race([
            adminDb.collection("materials").doc(matId).get(),
            new Promise((resolve) => setTimeout(() => resolve(null), 2000)),
          ]);
          if (snap?.exists) {
            const d = snap.data() || {};
            rawTarget = d.fileId || d.fileUrl || rawTarget;
            if (typeof d.fileUrl === "string" && d.fileUrl.startsWith("http")) {
              fallbackHttpUrl = d.fileUrl;
            }
          }
        } catch {}
      }
    }
  }

  const finalDriveId = extractDriveFileId(rawTarget);
  if (finalDriveId) {
    return NextResponse.redirect(`https://drive.google.com/file/d/${finalDriveId}/view?usp=sharing`);
  }

  if (fallbackHttpUrl) {
    return NextResponse.redirect(fallbackHttpUrl);
  }

  return NextResponse.json(
    { error: "Invalid or missing file association" },
    { status: 400 }
  );
}
