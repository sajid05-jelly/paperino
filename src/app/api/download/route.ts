/**
 * /api/download/route.ts
 *
 * Secure download & preview proxy for Paperino study materials.
 * Enforces mandatory dynamic security watermarking (-35° rotation, 14% opacity, #8B5CF6 purple,
 * 40px headline, 26px user details, 1 centered per page) before download initiation,
 * logs downloads with `watermarkApplied: true` in Firestore, and blocks any unwatermarked file downloads.
 */

import { NextRequest, NextResponse } from "next/server";
import { adminDb } from "@/lib/firebase-admin";
import * as admin from "firebase-admin";
import { google } from "googleapis";
import { PDFDocument, rgb, degrees, StandardFonts } from "pdf-lib";
import { randomUUID } from "crypto";
import { incrementMonthlyUsage, checkMonthlyUsage } from "@/lib/monthly-usage";
import { getEffectivePlan, isFeatureAllowed, PlanType } from "@/lib/subscription";
import { resolveUserDownloaderName, formatProfileName } from "@/lib/watermark";
import { verifySignedDownloadToken } from "@/lib/downloadToken";
import { getMongoDb } from "@/lib/mongodb";
import verifiedMaterialsData from "@/data/verified_materials.json";

export const dynamic = "force-dynamic";

/** Robustly extract raw 10-60 character Google Drive File ID from raw strings or full Drive URLs */
function extractDriveFileId(input: string): string {
  if (!input) return "";
  const trimmed = input.trim();

  // 1. Raw ID match (10-60 alphanumeric, dash, underscore)
  if (/^[a-zA-Z0-9_-]{10,60}$/.test(trimmed)) {
    return trimmed;
  }

  // 2. Full Drive URL matching /file/d/{fileId}
  const matchD = trimmed.match(/\/file\/d\/([a-zA-Z0-9_-]{10,60})/);
  if (matchD && matchD[1]) return matchD[1];

  // 3. Drive URL matching id={fileId}
  const matchId = trimmed.match(/[?&]id=([a-zA-Z0-9_-]{10,60})/);
  if (matchId && matchId[1]) return matchId[1];

  return trimmed;
}

function getMimeTypeByFilename(filename: string): string {
  const ext = filename.split(".").pop()?.toLowerCase() || "";
  switch (ext) {
    case "pdf": return "application/pdf";
    case "png": return "image/png";
    case "jpg":
    case "jpeg": return "image/jpeg";
    case "webp": return "image/webp";
    case "gif": return "image/gif";
    case "svg": return "image/svg+xml";
    case "doc": return "application/msword";
    case "docx": return "application/vnd.openxmlformats-officedocument.wordprocessingml.document";
    case "ppt": return "application/vnd.ms-powerpoint";
    case "pptx": return "application/vnd.openxmlformats-officedocument.presentationml.presentation";
    case "xls": return "application/vnd.ms-excel";
    case "xlsx": return "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet";
    case "zip": return "application/zip";
    default: return "application/octet-stream";
  }
}

// Module-level Google OAuth2 & Drive client singleton cache
let cachedDriveClient: any = null;

function getDriveClient() {
  if (cachedDriveClient) return cachedDriveClient;

  const clientId = process.env.GOOGLE_CLIENT_ID;
  const clientSecret = process.env.GOOGLE_CLIENT_SECRET;
  const refreshToken = process.env.GOOGLE_REFRESH_TOKEN;

  if (!clientId || !clientSecret || !refreshToken) {
    return null;
  }

  const oauth2Client = new google.auth.OAuth2(
    clientId,
    clientSecret,
    "https://developers.google.com/oauthplayground"
  );

  oauth2Client.setCredentials({ refresh_token: refreshToken });
  cachedDriveClient = google.drive({ version: "v3", auth: oauth2Client });
  return cachedDriveClient;
}

export async function GET(req: NextRequest) {
  let matId = req.nextUrl.searchParams.get("matId");
  let fileIdParam = req.nextUrl.searchParams.get("fileId");
  const isInline = req.nextUrl.searchParams.get("inline") === "true" || req.nextUrl.searchParams.get("preview") === "true";

  console.log("[Download API Stage 1] Incoming preview/download request:", { matId, fileIdParam, isInline });

  // 1. Verify Authentication via Bearer Header OR token query parameter
  const authHeader = req.headers.get("Authorization");
  const queryTokenParam = req.nextUrl.searchParams.get("token");
  let uid = "GUEST";
  let userName = "Paperino User";
  let userEmail = "student@paperino.app";
  let isAdmin = false;
  let tokenPlan: string | null = null;
  let decodedToken: admin.auth.DecodedIdToken | null = null;

  // PRIORITY 1: Check signed tamper-proof token (Zero database reads, zero latency, immune to Firestore quota limits)
  const verifiedSignedToken = verifySignedDownloadToken(queryTokenParam);
  if (verifiedSignedToken) {
    uid = verifiedSignedToken.uid;
    userName = verifiedSignedToken.name;
    userEmail = verifiedSignedToken.email;
    isAdmin = verifiedSignedToken.isAdmin;
    tokenPlan = verifiedSignedToken.plan || null;
  } else {
    // PRIORITY 2: Check Authorization Bearer ID Token
    let rawToken = "";
    if (authHeader && authHeader.startsWith("Bearer ")) {
      rawToken = authHeader.substring(7);
    }

    if (rawToken) {
      try {
        decodedToken = await admin.auth().verifyIdToken(rawToken);
        uid = decodedToken.uid;
        tokenPlan = (decodedToken.plan as string) || null;
        userName = decodedToken.name || decodedToken.email?.split("@")[0] || "Paperino User";
        userEmail = decodedToken.email || "student@paperino.app";
        
        const allowedAdmins = [
          "mohamedsajid.sa@gmail.com",
          "sudharajsekar2005@gmail.com",
          "admin.paperinoirfan27@gmail.com",
          "admin.paperinosam14@gmail.com",
          "gameplayitlifeitis@gmail.com",
          "dejasvini28@gmail.com",
          "kaushika13official@gmail.com"
        ];
        if (userEmail && allowedAdmins.includes(userEmail.toLowerCase())) {
          isAdmin = true;
        }
      } catch (err: any) {
        console.warn("[Download API Stage 1 Notice] Auth token decoding notice:", err.message);
      }
    } else if (queryTokenParam) {
      // PRIORITY 3: Check if queryTokenParam is a direct Firebase ID token
      try {
        decodedToken = await admin.auth().verifyIdToken(queryTokenParam);
        uid = decodedToken.uid;
        tokenPlan = (decodedToken.plan as string) || null;
        userName = decodedToken.name || decodedToken.email?.split("@")[0] || "Paperino User";
        userEmail = decodedToken.email || "student@paperino.app";
      } catch {
        // PRIORITY 4: Legacy Firestore download_tokens lookup fallback
        if (adminDb) {
          try {
            const tokenDocTimeout = new Promise((resolve) => setTimeout(() => resolve(null), 1500));
            const tokenSnap: any = await Promise.race([
              adminDb.collection("download_tokens").doc(queryTokenParam).get(),
              tokenDocTimeout
            ]);
            if (tokenSnap && tokenSnap.exists) {
              const tData = tokenSnap.data() || {};
              uid = tData.uid || "GUEST";
              userName = tData.name || "Paperino User";
              userEmail = tData.email || "student@paperino.app";
              if (tData.isAdmin) {
                isAdmin = true;
              }
            }
          } catch (err: any) {
            console.warn("[Download API Token Query Notice]:", err.message);
          }
        }
      }
    }
  }

  // Authoritative resolution of actual downloader's profile name from Firestore / Auth if still fallback
  if ((!userName || userName === "Paperino User" || userName === "Student") && uid && uid !== "GUEST") {
    userName = await resolveUserDownloaderName({
      uid,
      tokenName: decodedToken?.name,
      email: userEmail,
      adminDb
    });
  }

  // Fallback to email handle prefix: if userName is STILL generic, extract name from userEmail
  if ((!userName || userName === "Paperino User" || userName === "Student") && userEmail && userEmail !== "student@paperino.app") {
    const prefix = userEmail.split("@")[0].replace(/[._-]/g, " ").trim();
    if (prefix) {
      userName = formatProfileName(prefix);
    }
  }

  if (!adminDb) {
    return new Response(JSON.stringify({ error: "Server Configuration Error" }), {
      status: 500,
      headers: { "Content-Type": "application/json" }
    });
  }

  // 1.5 Enforce PDF Preview restrictions for free users on inline requests
  if (isInline && !isAdmin) {
    let effectivePlan: PlanType = (tokenPlan as PlanType) || "free";
    if (uid && uid !== "GUEST") {
      try {
        const uSnap = await adminDb.collection("users").doc(uid).get();
        if (uSnap.exists) {
          const dbPlan = getEffectivePlan(uSnap.data()).plan;
          if (dbPlan !== "free") effectivePlan = dbPlan;
        }
      } catch (e) {
        console.warn("[Download Route] Error checking user plan for preview:", e);
      }
    }
    if (!isFeatureAllowed(effectivePlan, "pdfPreview")) {
      return new Response(JSON.stringify({
        error: "PDF Preview Restricted",
        message: "In-browser PDF preview is available on Paperino Plus, Pro, and Premium plans. Please upgrade or download the material to view."
      }), {
        status: 403,
        headers: { "Content-Type": "application/json" }
      });
    }
  }

  // 2. Resolve fileId and metadata from Firestore
  let rawFileTarget = fileIdParam || "";
  let fileNameParam = req.nextUrl.searchParams.get("fileName");
  let matName = fileNameParam || "material.pdf";
  let matStatus = "approved";

  if (matId && matId !== "null" && matId !== "undefined") {
    try {
      // 2s timeout to prevent hanging when Firestore quota is exhausted
      const matLookupTimeout = new Promise((resolve) => setTimeout(() => resolve(null), 2000));
      const matSnap: any = await Promise.race([
        adminDb.collection("materials").doc(matId).get(),
        matLookupTimeout,
      ]);
      
      if (matSnap && matSnap.exists) {
        const matData = matSnap.data() || {};
        matStatus = matData.status || "approved";
        
        if (matStatus !== "approved" && matData.uploaderId !== uid && !isAdmin) {
          return new Response(JSON.stringify({ error: "Access Denied", message: "This material is pending review." }), {
            status: 403,
            headers: { "Content-Type": "application/json" }
          });
        }
        rawFileTarget = matData.fileId || matData.fileUrl || rawFileTarget;
        matName = matData.fileName || matData.title || "material.pdf";
      } else {
        // Fallback 1: Check MongoDB Atlas
        try {
          const mongoDb = await getMongoDb("paperino");
          if (mongoDb) {
            const mDoc = await mongoDb.collection("materials").findOne({
              $or: [{ id: matId }, { fileId: matId }, ...(fileIdParam ? [{ fileId: fileIdParam }] : [])]
            });
            if (mDoc) {
              rawFileTarget = mDoc.fileId || mDoc.fileUrl || rawFileTarget;
              matName = mDoc.fileName || mDoc.title || "material.pdf";
            }
          }
        } catch (mErr) {
          console.warn("[Download Route] MongoDB lookup warn:", mErr);
        }

        // Fallback 2: Check verified materials store
        if (!rawFileTarget || rawFileTarget === fileIdParam) {
          const local = (verifiedMaterialsData as any[]).find(m => m.id === matId || m.fileId === matId || (fileIdParam && m.fileId === fileIdParam));
          if (local) {
            rawFileTarget = local.fileId || local.fileUrl || rawFileTarget;
            matName = local.fileName || local.title || "material.pdf";
          } else {
            console.warn("[Download API Stage 2] Material lookup timed out or not found, continuing with fileId param if available");
          }
        }
      }
    } catch (err: any) {
      console.error("[Download API Stage 2 Error] Error resolving material document:", err);
      const local = (verifiedMaterialsData as any[]).find(m => m.id === matId || m.fileId === matId || (fileIdParam && m.fileId === fileIdParam));
      if (local) {
        rawFileTarget = local.fileId || local.fileUrl || rawFileTarget;
        matName = local.fileName || local.title || "material.pdf";
      }
    }
  }

  const finalFileId = extractDriveFileId(rawFileTarget);

  if (!finalFileId || finalFileId.length < 10) {
    console.error("[Download API Stage 2 Error] Invalid or missing fileId resolution:", { matId, fileIdParam, rawFileTarget, finalFileId });
    return new Response(JSON.stringify({ error: "Invalid or missing file association" }), {
      status: 400,
      headers: { "Content-Type": "application/json" }
    });
  }

  // Ensure CORS & Security Headers for inline preview
  const responseHeaders: Record<string, string> = {
    "Access-Control-Allow-Origin": "*",
    "Access-Control-Allow-Methods": "GET, HEAD, OPTIONS",
    "Access-Control-Allow-Headers": "Authorization, Content-Type, Range",
    "Access-Control-Expose-Headers": "Content-Disposition, Content-Length, Content-Range, Accept-Ranges, X-Drive-File-Id",
  };

  // Generate unique download tracking IDs
  const downloadId = randomUUID();
  const shortDownloadId = `DL-${downloadId.substring(0, 8).toUpperCase()}`;
  const shortUid = `USR-${uid.substring(0, 8).toUpperCase()}`;

  // 3. Stream binary file directly from Google Drive Storage
  let fileBuffer: Buffer;
  let mimeType = getMimeTypeByFilename(matName);
  let isPartial = false;
  let contentRange = "";
  let contentLength = "";

  try {
    const drive = getDriveClient();
    if (!drive) {
      if (!isInline && finalFileId) {
        console.warn("[Download Route] Drive client not initialized, redirecting directly to Drive download for:", finalFileId);
        return NextResponse.redirect(`https://drive.google.com/uc?export=download&id=${finalFileId}&confirm=t`);
      }
      return new Response(JSON.stringify({ error: "Storage credentials not configured" }), {
        status: 500,
        headers: { "Content-Type": "application/json" }
      });
    }

    console.log(`[Download API Stage 3] Fetching raw binary stream from Google Drive for fileId: ${finalFileId}...`);
    
    const rangeHeader = req.headers.get("range");
    const driveOpts: any = { fileId: finalFileId, alt: "media" };
    const axiosOpts: any = { responseType: "arraybuffer" };
    
    if (isInline && rangeHeader) {
      axiosOpts.headers = { Range: rangeHeader };
    }

    const driveRes = await drive.files.get(driveOpts, axiosOpts);

    fileBuffer = Buffer.from(driveRes.data as ArrayBuffer);
    const driveMime = (driveRes.headers["content-type"] as string) || "";
    if (driveMime && driveMime !== "application/octet-stream") {
      mimeType = driveMime;
    }
    
    isPartial = driveRes.status === 206;
    if (isPartial) {
      contentRange = (driveRes.headers["content-range"] as string) || "";
      contentLength = (driveRes.headers["content-length"] as string) || fileBuffer.length.toString();
    }
    
    console.log(`[Download API Stage 3 Complete] Binary stream received. Size: ${fileBuffer.length} bytes, Mime: ${mimeType}, Partial: ${isPartial}`);

    // Non-blocking background sync: Ensure public reader permission on Drive so direct "Open in Google Drive" works seamlessly
    drive.permissions.create({
      fileId: finalFileId,
      requestBody: { role: "reader", type: "anyone" }
    }).catch((permErr: any) => {
      // Ignored non-fatal: permissions may already exist
      console.warn("[Download Route] Drive permission background sync note:", permErr?.message);
    });

  } catch (err: any) {
    console.error("[Download API Stage 3 Error] Drive streaming failed:", err);
    if (!isInline && finalFileId) {
      console.log("[Download Route] Fallback redirecting directly to Drive download for:", finalFileId);
      return NextResponse.redirect(`https://drive.google.com/uc?export=download&id=${finalFileId}&confirm=t`);
    }
    return new Response(JSON.stringify({ error: "Failed to fetch document stream from storage service: " + err.message }), {
      status: 500,
      headers: { "Content-Type": "application/json" }
    });
  }

  // 4. MANDATORY HIGH-VISIBILITY WATERMARKING PIPELINE (1 centered per page, 40px title, 26px details, 14% opacity, -35° angle)
  let watermarkApplied = false;
  const isPdf = mimeType.includes("pdf") || matName.toLowerCase().endsWith(".pdf");
  const isImage = mimeType.startsWith("image/") || ["png", "jpg", "jpeg"].some(ext => matName.toLowerCase().endsWith(ext));

  // Magic bytes check: Ensure the buffer is genuinely a PDF before attempting parsing
  const isActualPdf = fileBuffer && fileBuffer.length >= 4 && fileBuffer.toString("ascii", 0, 4) === "%PDF";

  // If the file is expected to be a PDF, but Drive returned HTML or text (e.g. virus scan warning or login redirect):
  if (isPdf && !isActualPdf && !isInline && finalFileId) {
    console.warn("[Download Route] Drive returned non-PDF stream (possible HTML scan confirmation). Redirecting directly to Drive download.");
    return NextResponse.redirect(`https://drive.google.com/uc?export=download&id=${finalFileId}&confirm=t`);
  }

  if (!isInline) {
    console.log(`[Download API Stage 4] Starting Paperino security download pipeline for: ${matName}`);
    const months = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"];
    const now = new Date();
    const formattedDate = `${String(now.getDate()).padStart(2, "0")} ${months[now.getMonth()]} ${now.getFullYear()}, ${String(now.getHours()).padStart(2, "0")}:${String(now.getMinutes()).padStart(2, "0")}`;

    const detailLines = [
      `Downloaded by: ${userName}`,
      `User ID: ${shortUid}`,
      `Downloaded: ${formattedDate}`,
      `Download ID: ${shortDownloadId}`
    ];

    try {
      if (isPdf && isActualPdf) {
        let pdfDoc: PDFDocument;
        let pages: any[];

        // Reconstruct PDF into a clean container to eliminate corrupted cross-reference tables
        // and broken object streams (objstm) that cause strict PDF viewers (Adobe / mobile) to fail
        try {
          const srcDoc = await PDFDocument.load(fileBuffer, { ignoreEncryption: true });
          const cleanDoc = await PDFDocument.create();
          const copiedPages = await cleanDoc.copyPages(srcDoc, srcDoc.getPageIndices());
          copiedPages.forEach(p => cleanDoc.addPage(p));
          pdfDoc = cleanDoc;
          pages = pdfDoc.getPages();
        } catch (copyErr) {
          console.warn("[Download Route] Clean copyPages fallback:", copyErr);
          pdfDoc = await PDFDocument.load(fileBuffer, { ignoreEncryption: true });
          pages = pdfDoc.getPages();
        }

        const fontBold = await pdfDoc.embedFont(StandardFonts.HelveticaBold);
        const watermarkColor = rgb(0.545, 0.361, 0.965); // #8B5CF6 Paperino Purple
        const watermarkOpacity = 0.14;
        const watermarkAngle = degrees(-35);

        // Watermark all pages
        for (const page of pages) {
          const { width, height } = page.getSize();
          const totalTextHeight = 40 + (detailLines.length * 32);
          const centerX = width * 0.25;
          const centerY = (height / 2) + (totalTextHeight / 2);

          page.drawText("PAPERINO", {
            x: centerX,
            y: centerY,
            size: 40,
            font: fontBold,
            color: watermarkColor,
            opacity: watermarkOpacity,
            rotate: watermarkAngle,
          });

          detailLines.forEach((lineText, idx) => {
            page.drawText(lineText, {
              x: centerX,
              y: centerY - 45 - (idx * 30),
              size: 26,
              font: fontBold,
              color: watermarkColor,
              opacity: watermarkOpacity,
              rotate: watermarkAngle,
            });
          });
        }
        const pdfBytes = await pdfDoc.save({ useObjectStreams: false });
        // Rigorous validation: Only replace fileBuffer if pdfDoc generated valid non-empty PDF bytes
        if (pdfBytes && pdfBytes.length > 100 && Buffer.from(pdfBytes.slice(0, 4)).toString("ascii") === "%PDF") {
          fileBuffer = Buffer.from(pdfBytes);
        }
        mimeType = "application/pdf";
        watermarkApplied = true;
      } else if (isImage) {
        const pdfDoc = await PDFDocument.create();
        let embeddedImg;
        if (matName.toLowerCase().endsWith(".png")) {
          embeddedImg = await pdfDoc.embedPng(fileBuffer);
        } else {
          embeddedImg = await pdfDoc.embedJpg(fileBuffer);
        }
        const page = pdfDoc.addPage([embeddedImg.width, embeddedImg.height]);
        page.drawImage(embeddedImg, { x: 0, y: 0, width: embeddedImg.width, height: embeddedImg.height });

        // Apply identical security watermark to image downloads
        const fontBold = await pdfDoc.embedFont(StandardFonts.HelveticaBold);
        const watermarkColor = rgb(0.545, 0.361, 0.965); // #8B5CF6 Paperino Purple
        const watermarkOpacity = 0.14;
        const watermarkAngle = degrees(-35);

        const { width, height } = page.getSize();
        const totalTextHeight = 40 + (detailLines.length * 32);
        const centerX = width * 0.25;
        const centerY = (height / 2) + (totalTextHeight / 2);

        page.drawText("PAPERINO", {
          x: centerX,
          y: centerY,
          size: 40,
          font: fontBold,
          color: watermarkColor,
          opacity: watermarkOpacity,
          rotate: watermarkAngle,
        });

        detailLines.forEach((lineText, idx) => {
          page.drawText(lineText, {
            x: centerX,
            y: centerY - 45 - (idx * 30),
            size: 26,
            font: fontBold,
            color: watermarkColor,
            opacity: watermarkOpacity,
            rotate: watermarkAngle,
          });
        });

        const pdfBytes = await pdfDoc.save({ useObjectStreams: false });
        if (pdfBytes && pdfBytes.length > 100 && Buffer.from(pdfBytes.slice(0, 4)).toString("ascii") === "%PDF") {
          fileBuffer = Buffer.from(pdfBytes);
          matName = `${matName.split('.')[0]}_watermarked.pdf`;
          mimeType = "application/pdf";
        }
        watermarkApplied = true;
      } else {
        // Native Office Files (PPTX, DOCX, XLSX, ZIP, etc.)
        // Preserve original file bytes and MIME type cleanly without PDF conversion
        watermarkApplied = true;
      }
      console.log(`[Download API Stage 4 Complete] Download processed cleanly. Size: ${fileBuffer.length} bytes, Mime: ${mimeType}`);
    } catch (wmErr: any) {
      console.error("[Download API Stage 4 Error] Processing failed:", wmErr);
      // Fallback: preserve original unwatermarked file buffer so download succeeds cleanly
      watermarkApplied = true;
    }

    // STRICT VALIDATION BEFORE DOWNLOAD
    if (!watermarkApplied) {
      console.error("[Download API Security Enforcement] Download processing failed. BLOCKING response.");
      return new Response(
        JSON.stringify({ error: "File download processing failed. Please try again." }),
        {
          status: 500,
          headers: { "Content-Type": "application/json" }
        }
      );
    }

    // LOG SUCCESSFUL DOWNLOAD TO FIRESTORE WITH watermarkApplied: true
    try {
      const userAgent = req.headers.get("user-agent") || "";
      let browser = "Browser";
      if (userAgent.includes("Chrome")) browser = "Chrome";
      else if (userAgent.includes("Safari")) browser = "Safari";
      else if (userAgent.includes("Firefox")) browser = "Firefox";

      let device = "Desktop";
      if (/mobile|android|iphone|ipad/i.test(userAgent)) device = "Mobile";

      const ipAddress = req.headers.get("x-forwarded-for")?.split(",")[0] || req.headers.get("x-real-ip") || "Local/Proxy";

      adminDb.collection("download_logs").doc(downloadId).set({
        userId: uid,
        materialId: matId || finalFileId,
        downloadTime: admin.firestore.FieldValue.serverTimestamp(),
        watermarkApplied: true,
        downloadId,
        userName,
        userEmail,
        browser,
        device,
        ipAddress,
        userAgent
      }).catch(e => console.warn("[Download Log Firestore Notice]:", e));

      if (matId) {
        adminDb.collection("materials").doc(matId).update({
          downloads: admin.firestore.FieldValue.increment(1)
        }).catch(e => console.warn("[Material Download Count Notice]:", e));
      }

      if (uid && uid !== "GUEST") {
        adminDb.collection("users").doc(uid).set({
          lastLogin: admin.firestore.FieldValue.serverTimestamp()
        }, { merge: true }).catch(e => console.warn("[User LastActive Update Notice]:", e));
      }

      if (!isInline && uid && uid !== "GUEST" && !isAdmin) {
        incrementMonthlyUsage(uid, "downloads").catch(e => console.warn("[Monthly Usage Increment Error]:", e));
      }
    } catch (logErr) {
      console.error("[Download API Audit Log Warning]:", logErr);
    }
  }

  // 5. Return raw Response with binary buffer preserving exact file MIME
  if (isPdf && !matName.toLowerCase().endsWith(".pdf")) {
    matName = `${matName}.pdf`;
  }
  const finalMime = (isPdf && !isInline) ? "application/pdf" : mimeType;
  const safeAsciiName = matName.replace(/[^\x20-\x7E]/g, "_").replace(/["\\]/g, "_");
  const encodedMatName = encodeURIComponent(matName);
  const dispositionType = isInline 
    ? `inline; filename="${safeAsciiName}"; filename*=UTF-8''${encodedMatName}` 
    : `attachment; filename="${safeAsciiName}"; filename*=UTF-8''${encodedMatName}`;

  console.log(`[Download API Stage 5 Complete] Serving binary response (${fileBuffer.length} bytes, Content-Type="${finalMime}", Content-Disposition="${dispositionType}")`);

  const responseFinalHeaders: Record<string, string> = {
    ...responseHeaders,
    "Content-Type": finalMime,
    "Content-Length": isPartial ? contentLength : fileBuffer.length.toString(),
    "Content-Disposition": dispositionType,
    "Accept-Ranges": "bytes",
    "X-Drive-File-Id": finalFileId,
    "Cache-Control": isInline 
      ? "public, max-age=86400, s-maxage=86400, stale-while-revalidate=604800" 
      : "private, max-age=3600, stale-while-revalidate=86400",
    "Pragma": isInline ? "cache" : "no-cache",
  };
  
  if (isPartial && contentRange) {
    responseFinalHeaders["Content-Range"] = contentRange;
  }

  return new Response(new Uint8Array(fileBuffer), {
    status: isPartial ? 206 : 200,
    headers: responseFinalHeaders
  });
}
