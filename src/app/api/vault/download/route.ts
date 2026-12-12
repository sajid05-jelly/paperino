import fs from "node:fs";
import path from "node:path";
import { randomUUID } from "node:crypto";
import nodeCrypto from "crypto";
import { NextRequest, NextResponse } from "next/server";
import { PDFDocument, StandardFonts, rgb } from "pdf-lib";
import { verifyServerAuth } from "@/lib/auth-verify";
import { getMongoDb } from "@/lib/mongodb";
import { adminDb } from "@/lib/firebase-admin";
import { REPEATED_VAULT_SUBJECTS } from "@/data/repeatedVaultCatalog";

export const dynamic = "force-dynamic";

type Tier = "free" | "plus" | "pro" | "premium";

interface VaultDownloadRecord {
  id: string;
  user_id: string;
  subject_code: string;
  download_date: string;
  payment_type: "premium_free_quota" | "paid_20";
  created_at: string;
}

// Local in-memory fallback if MongoDB is temporarily offline in dev
const localVaultDownloads: VaultDownloadRecord[] = [];

function getTodayIST(): string {
  const now = new Date();
  const ist = new Date(now.getTime() + 5.5 * 60 * 60 * 1000);
  return ist.toISOString().slice(0, 10);
}

function normalizeTier(raw?: string | null): Tier {
  const t = String(raw || "free").toLowerCase().trim();
  if (t === "premium" || t === "ultra") return "premium";
  if (t === "pro") return "pro";
  if (t === "plus") return "plus";
  return "free";
}

async function resolveUserContext(req: NextRequest) {
  const authHeader = req.headers.get("authorization");
  const verified = await verifyServerAuth(authHeader);

  if (!verified?.uid) {
    return null;
  }

  let tier: Tier = "free";
  if (adminDb) {
    try {
      const snap = await adminDb.collection("users").doc(verified.uid).get();
      if (snap.exists) {
        tier = normalizeTier(snap.data()?.plan);
      }
    } catch {}
  }

  return {
    userId: verified.uid,
    userEmail: verified.email || "",
    tier,
    isDev: process.env.NODE_ENV === "development",
  };
}

async function getTodayQuotaCount(userId: string, dateStr: string): Promise<number> {
  try {
    const mdb = await getMongoDb("paperino", 3500);
    if (mdb) {
      return await mdb.collection("vault_downloads").countDocuments({
        user_id: userId,
        download_date: dateStr,
        payment_type: "premium_free_quota",
      });
    }
  } catch {}
  return localVaultDownloads.filter(
    (d) => d.user_id === userId && d.download_date === dateStr && d.payment_type === "premium_free_quota"
  ).length;
}

async function logVaultDownload(record: VaultDownloadRecord): Promise<void> {
  localVaultDownloads.push(record);
  try {
    const mdb = await getMongoDb("paperino", 3500);
    if (mdb) {
      await mdb.collection("vault_downloads").insertOne(record);
    }
  } catch (err) {
    console.warn("[Vault] MongoDB log warning:", err);
  }
}

async function resetTodayQuota(userId: string, dateStr: string): Promise<void> {
  for (let i = localVaultDownloads.length - 1; i >= 0; i--) {
    if (
      localVaultDownloads[i].user_id === userId &&
      localVaultDownloads[i].download_date === dateStr &&
      localVaultDownloads[i].payment_type === "premium_free_quota"
    ) {
      localVaultDownloads.splice(i, 1);
    }
  }
  try {
    const mdb = await getMongoDb("paperino", 3500);
    if (mdb) {
      await mdb.collection("vault_downloads").deleteMany({
        user_id: userId,
        download_date: dateStr,
        payment_type: "premium_free_quota",
      });
    }
  } catch {}
}

async function stampUserWatermark(pdfBytes: Buffer, userEmail: string, userId: string): Promise<Uint8Array> {
  const pdfDoc = await PDFDocument.load(pdfBytes);
  const font = await pdfDoc.embedFont(StandardFonts.Helvetica);
  const pages = pdfDoc.getPages();
  const stamp = `Licensed to: ${userEmail || userId} • ${userId.slice(0, 12)}`;

  pages.forEach((p, idx) => {
    const { width } = p.getSize();
    p.drawText(stamp, {
      x: Math.max(40, width - font.widthOfTextAtSize(stamp, 7.5) - 40),
      y: idx === 0 ? 34 : 24,
      size: 7.5,
      font,
      color: rgb(0.45, 0.45, 0.55),
    });
  });

  return pdfDoc.save();
}

export async function GET(req: NextRequest) {
  const ctx = await resolveUserContext(req);
  if (!ctx) {
    return NextResponse.json({ error: "Please sign in to access the Repeated Q&A Vault." }, { status: 401 });
  }

  const today = getTodayIST();
  const usedToday = await getTodayQuotaCount(ctx.userId, today);
  const dailyLimit = ctx.tier === "premium" ? 2 : 0;

  return NextResponse.json({
    success: true,
    tier: ctx.tier,
    usedToday,
    dailyLimit,
    remainingFree: Math.max(0, dailyLimit - usedToday),
    pricePerDownload: 20,
    date: today,
  });
}

export async function POST(req: NextRequest) {
  const body = await req.json().catch(() => ({}));
  const ctx = await resolveUserContext(req);
  if (!ctx) {
    return NextResponse.json({ error: "Please sign in to download." }, { status: 401 });
  }

  const today = getTodayIST();

  const subjectCode = String(body?.subjectCode || "").toUpperCase().trim();
  const subject = REPEATED_VAULT_SUBJECTS.find((s) => s.code === subjectCode);
  if (!subject) {
    return NextResponse.json({ error: "Invalid subject code." }, { status: 404 });
  }
  if (subject.totalQuestions === 0) {
    return NextResponse.json({ error: "This subject is coming soon and not yet available for download." }, { status: 400 });
  }

  const usedToday = await getTodayQuotaCount(ctx.userId, today);
  const canUseFreeQuota = ctx.tier === "premium" && usedToday < 2;
  const paymentAction = String(body?.paymentAction || "");
  let razorpayVerified = false;
  if (
    paymentAction === "razorpay_paid" &&
    body?.razorpayOrderId &&
    body?.razorpayPaymentId &&
    body?.razorpaySignature &&
    process.env.RAZORPAY_KEY_SECRET
  ) {
    const expectedSig = nodeCrypto
      .createHmac("sha256", process.env.RAZORPAY_KEY_SECRET)
      .update(`${body.razorpayOrderId}|${body.razorpayPaymentId}`)
      .digest("hex");
    razorpayVerified = expectedSig === String(body.razorpaySignature);
  }
  const paidAllowed =
    (ctx.isDev && paymentAction === "simulate_paid_20") || razorpayVerified;

  if (!canUseFreeQuota && !paidAllowed) {
    return NextResponse.json(
      {
        requiresPayment: true,
        amountInr: 20,
        tier: ctx.tier,
        usedToday,
        reason:
          ctx.tier === "premium"
            ? "Daily 2 free downloads limit reached. Pay ₹20 for this subject PDF."
            : "Every subject PDF costs ₹20 for Free, Plus, and Pro tiers.",
      },
      { status: 402 }
    );
  }

  const pdfPath = path.resolve(process.cwd(), "repeated_qa_2026", subject.fileName);
  if (!fs.existsSync(pdfPath)) {
    return NextResponse.json({ error: "Subject PDF not found on disk." }, { status: 404 });
  }

  const paymentType: "premium_free_quota" | "paid_20" = canUseFreeQuota ? "premium_free_quota" : "paid_20";
  await logVaultDownload({
    id: randomUUID(),
    user_id: ctx.userId,
    subject_code: subject.code,
    download_date: today,
    payment_type: paymentType,
    created_at: new Date().toISOString(),
  });

  const rawBytes = fs.readFileSync(pdfPath);
  const watermarked = await stampUserWatermark(rawBytes, ctx.userEmail, ctx.userId);

  return new NextResponse(Buffer.from(watermarked), {
    status: 200,
    headers: {
      "Content-Type": "application/pdf",
      "Content-Disposition": `attachment; filename="${subject.code}_${subject.name.replace(/[^A-Z0-9]+/gi, "_")}_2026.pdf"`,
      "Cache-Control": "no-store",
    },
  });
}
