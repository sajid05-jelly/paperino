import { test, describe } from "node:test";
import assert from "node:assert/strict";
import crypto from "node:crypto";
import { PDFDocument, StandardFonts } from "pdf-lib";
import { formatProfileName, resolveUserDownloaderName } from "../src/lib/watermark.ts";
import {
  formatISTTimestamp,
  formatDocumentDisplayTitle,
  renderCreditsCoverPageJpeg,
  buildProtectedPdfFromPdfBuffer,
  buildProtectedPdfFromImageBuffer,
  BRAND_DIAGONAL_WATERMARK_TEXT,
  COVER_PAGE_WIDTH_PT,
  COVER_PAGE_HEIGHT_PT,
} from "../src/lib/securePdfEngine.ts";

describe("Paperino — Download Watermark Personalization", () => {

  describe("1. formatProfileName helper", () => {
    test("converts lowercase names to proper case", () => {
      assert.equal(formatProfileName("sajid"), "Sajid");
      assert.equal(formatProfileName("mohamed sajid"), "Mohamed Sajid");
    });

    test("converts uppercase names to proper case", () => {
      assert.equal(formatProfileName("SAJID"), "Sajid");
      assert.equal(formatProfileName("MOHAMED SAJID"), "Mohamed Sajid");
    });

    test("handles names with numbers and symbols gracefully", () => {
      assert.equal(formatProfileName("sajid05"), "Sajid05");
      assert.equal(formatProfileName("sajid_ahmed"), "Sajid_ahmed");
    });

    test("handles empty, null, or undefined inputs", () => {
      assert.equal(formatProfileName(""), "");
      assert.equal(formatProfileName(null), "");
      assert.equal(formatProfileName(undefined), "");
      assert.equal(formatProfileName("   "), "");
    });
  });

  describe("2. resolveUserDownloaderName resolution priority", () => {
    test("fetches displayName directly from user's Firestore profile (e.g. Sajid)", async () => {
      const mockUsers = new Map([
        ["user_sajid_123", { displayName: "Sajid", email: "sajid@srmist.edu.in", role: "student" }]
      ]);

      const mockAdminDb = {
        collection: (col) => ({
          doc: (id) => ({
            get: async () => ({
              exists: mockUsers.has(id),
              data: () => mockUsers.get(id)
            })
          })
        })
      };

      const resolved = await resolveUserDownloaderName({
        uid: "user_sajid_123",
        email: "sajid@srmist.edu.in",
        adminDb: mockAdminDb
      });

      assert.equal(resolved, "Sajid");
    });

    test("fetches username if displayName is missing in Firestore profile", async () => {
      const mockUsers = new Map([
        ["user_sajid_456", { username: "sajid_dev", email: "sajid456@gmail.com", role: "student" }]
      ]);

      const mockAdminDb = {
        collection: (col) => ({
          doc: (id) => ({
            get: async () => ({
              exists: mockUsers.has(id),
              data: () => mockUsers.get(id)
            })
          })
        })
      };

      const resolved = await resolveUserDownloaderName({
        uid: "user_sajid_456",
        email: "sajid456@gmail.com",
        adminDb: mockAdminDb
      });

      assert.equal(resolved, "Sajid_dev");
    });

    test("skips generic placeholders ('Student', 'Paperino User') and falls back to username or email", async () => {
      const mockUsers = new Map([
        ["user_placeholder", { displayName: "Student", username: "sajid_king", email: "sajid@srmist.edu.in" }]
      ]);

      const mockAdminDb = {
        collection: (col) => ({
          doc: (id) => ({
            get: async () => ({
              exists: mockUsers.has(id),
              data: () => mockUsers.get(id)
            })
          })
        })
      };

      const resolved = await resolveUserDownloaderName({
        uid: "user_placeholder",
        email: "sajid@srmist.edu.in",
        adminDb: mockAdminDb
      });

      assert.equal(resolved, "Sajid_king");
    });

    test("uses client-provided active session name when Firestore profile query is absent", async () => {
      const mockAdminDb = {
        collection: () => ({
          doc: () => ({
            get: async () => ({ exists: false, data: () => null })
          })
        })
      };

      const resolved = await resolveUserDownloaderName({
        uid: "user_offline",
        providedName: "Mohamed Sajid",
        email: "sajid@gmail.com",
        adminDb: mockAdminDb
      });

      assert.equal(resolved, "Mohamed Sajid");
    });

    test("uses decoded token name claim when Firestore profile has no name", async () => {
      const mockAdminDb = {
        collection: () => ({
          doc: () => ({
            get: async () => ({ exists: false, data: () => null })
          })
        })
      };

      const resolved = await resolveUserDownloaderName({
        uid: "user_token",
        tokenName: "Sajid",
        email: "sajid@gmail.com",
        adminDb: mockAdminDb
      });

      assert.equal(resolved, "Sajid");
    });

    test("falls back to formatted email username prefix when profile name is not set", async () => {
      const mockAdminDb = {
        collection: () => ({
          doc: () => ({
            get: async () => ({ exists: false, data: () => null })
          })
        })
      };

      const resolved = await resolveUserDownloaderName({
        uid: "user_no_name",
        email: "sajid.ahmed@example.com",
        adminDb: mockAdminDb
      });

      assert.equal(resolved, "Sajid Ahmed");
    });

    test("uses sensible fallback 'Paperino User' only when completely anonymous/empty", async () => {
      const mockAdminDb = {
        collection: () => ({
          doc: () => ({
            get: async () => ({ exists: false, data: () => null })
          })
        })
      };

      const resolved = await resolveUserDownloaderName({
        uid: "GUEST",
        email: "student@paperino.app",
        adminDb: mockAdminDb
      });

      assert.equal(resolved, "Paperino User");
    });
  });

  describe("3. Downloader vs Uploader isolation", () => {
    test("ensures watermark reflects the downloading user's profile and never the material uploader", async () => {
      const mockUsers = new Map([
        ["uploader_prof_john", { displayName: "Prof. John Doe", email: "john@srmist.edu.in" }],
        ["downloader_sajid", { displayName: "Sajid", email: "sajid@srmist.edu.in" }]
      ]);

      const mockAdminDb = {
        collection: (col) => ({
          doc: (id) => ({
            get: async () => ({
              exists: mockUsers.has(id),
              data: () => mockUsers.get(id)
            })
          })
        })
      };

      // Material uploaded by Prof. John Doe
      const material = {
        id: "mat_maths_pyq",
        title: "Calculus Final PYQ 2025",
        uploaderId: "uploader_prof_john",
        uploaderName: "Prof. John Doe"
      };

      // Material downloaded by Sajid
      const downloaderUid = "downloader_sajid";
      const resolvedDownloader = await resolveUserDownloaderName({
        uid: downloaderUid,
        email: "sajid@srmist.edu.in",
        adminDb: mockAdminDb
      });

      // Verify downloader name is Sajid, NOT Prof. John Doe
      assert.equal(resolvedDownloader, "Sajid");
      assert.notEqual(resolvedDownloader, material.uploaderName);

      // Verify watermark text format
      const watermarkLine = `Downloaded by: ${resolvedDownloader}`;
      assert.equal(watermarkLine, "Downloaded by: Sajid");
    });
  });

  describe("4. Secure PDF Engine — Cover Page, Brand Watermark & Flattening", () => {
    test("formats timestamp explicitly in IST as DD MMM YYYY, HH:mm IST", () => {
      // 2026-12-02T10:31:00.000Z === 02 Dec 2026, 16:01 IST (UTC+05:30)
      const sampleDate = new Date("2026-12-02T10:31:00.000Z");
      assert.equal(formatISTTimestamp(sampleDate), "02 Dec 2026, 16:01 IST");
    });

    test("cleans document display title from raw filename", () => {
      assert.equal(
        formatDocumentDisplayTitle("21CSC302J_Computer_Networks_Nov2025_PYQ.pdf"),
        "21CSC302J Computer Networks Nov2025 PYQ"
      );
    });

    test("defines brand-only diagonal watermark without user PII", () => {
      assert.equal(BRAND_DIAGONAL_WATERMARK_TEXT, "PAPERINO  •  paperino.site");
      assert.ok(!BRAND_DIAGONAL_WATERMARK_TEXT.includes("Downloaded by"));
      assert.ok(!BRAND_DIAGONAL_WATERMARK_TEXT.includes("User ID"));
    });

    test("renders Page 1 White & Black Credits Cover Page JPEG cleanly", async () => {
      const jpg = await renderCreditsCoverPageJpeg({
        documentTitle: "21CSC302J Computer Networks — End Semester Question Paper",
        userName: "Mohamed Sajid",
        userId: "USR-OF8X7K29",
        downloadId: "DL-98765432",
        downloadedAt: new Date("2026-12-02T10:31:00.000Z"),
      });

      assert.ok(Buffer.isBuffer(jpg));
      assert.ok(jpg.length > 20000, "Cover JPEG should contain rendered graphics");
      assert.equal(jpg[0], 0xff);
      assert.equal(jpg[1], 0xd8);
    });

    test("prepends Cover Page (Page 1), flattens content pages (Page 2+), and locks PDF metadata", async () => {
      const srcDoc = await PDFDocument.create();
      const font = await srcDoc.embedFont(StandardFonts.HelveticaBold);
      for (let i = 1; i <= 2; i++) {
        const p = srcDoc.addPage([595.28, 841.89]);
        p.drawText(`Sample Study Material Content Page ${i}`, { x: 72, y: 720, size: 18, font });
      }
      const srcBytes = Buffer.from(await srcDoc.save());

      const protectedBytes = await buildProtectedPdfFromPdfBuffer(srcBytes, {
        documentTitle: "Data Structures & Algorithms Notes",
        userName: "Sajid",
        userId: "USR-A1B2C3D4",
        downloadId: "DL-1234ABCD",
        downloadedAt: new Date("2026-12-02T10:31:00.000Z"),
      });

      assert.equal(protectedBytes.subarray(0, 4).toString("ascii"), "%PDF");

      const outDoc = await PDFDocument.load(protectedBytes, { updateMetadata: false });
      assert.equal(outDoc.getPageCount(), 3, "Should prepend Page 1 Cover + 2 content pages = 3 pages");

      const coverSize = outDoc.getPage(0).getSize();
      assert.ok(Math.abs(coverSize.width - COVER_PAGE_WIDTH_PT) < 0.1);
      assert.ok(Math.abs(coverSize.height - COVER_PAGE_HEIGHT_PT) < 0.1);

      // Verify locked metadata
      assert.equal(outDoc.getTitle(), "Data Structures & Algorithms Notes");
      assert.equal(outDoc.getAuthor(), "PAPERINO (paperino.site)");
      assert.equal(outDoc.getCreator(), "PAPERINO Secure PDF Engine");
      assert.equal(outDoc.getProducer(), "PAPERINO");
      assert.ok((outDoc.getKeywords() || "").includes("paperino.site"));

      // Verify Page 2 raw content stream has NO selectable user watermark text
      const rawPdfAscii = protectedBytes.toString("latin1");
      assert.ok(!rawPdfAscii.includes("Downloaded by:"), "Must NOT expose selectable/text user watermarks");
      assert.ok(!rawPdfAscii.includes("Sample Study Material Content Page 1"), "Content must be rasterized (no text layer)");
    });

    test("wraps image downloads into 2-page flattened protected PDF", async () => {
      const { createCanvas } = await import("@napi-rs/canvas");
      const c = createCanvas(800, 1000);
      const ctx = c.getContext("2d");
      ctx.fillStyle = "#FFFFFF";
      ctx.fillRect(0, 0, 800, 1000);
      ctx.fillStyle = "#111111";
      ctx.font = "bold 28px sans-serif";
      ctx.fillText("Handwritten Notes Diagram", 60, 120);
      const imgBuf = c.toBuffer("image/png");

      const outPdf = await buildProtectedPdfFromImageBuffer(imgBuf, {
        documentTitle: "Unit 3 Diagram",
        userName: "Sajid",
        userId: "USR-11223344",
        downloadId: "DL-55667788",
      });

      const doc = await PDFDocument.load(outPdf, { updateMetadata: false });
      assert.equal(doc.getPageCount(), 2);
      assert.equal(doc.getAuthor(), "PAPERINO (paperino.site)");
    });
  });

  describe("5. Cryptographically Signed Download Tokens (Zero Firestore round-trip)", () => {
    // Model of createSignedDownloadToken and verifySignedDownloadToken
    const secret = "test-secret-key-123";

    function createToken(payload, expiresInMs = 15 * 60 * 1000) {
      const data = { ...payload, exp: Date.now() + expiresInMs };
      const base64Data = Buffer.from(JSON.stringify(data), "utf8").toString("base64url");
      const signature = crypto
        .createHmac("sha256", secret)
        .update(base64Data)
        .digest("base64url");
      return `${base64Data}.${signature}`;
    }

    function verifyToken(tokenStr) {
      if (!tokenStr || !tokenStr.includes(".")) return null;
      const [base64Data, signature] = tokenStr.split(".");
      const expected = crypto
        .createHmac("sha256", secret)
        .update(base64Data)
        .digest("base64url");
      if (signature !== expected) return null;
      try {
        const payload = JSON.parse(Buffer.from(base64Data, "base64url").toString("utf8"));
        if (!payload.exp || Date.now() > payload.exp) return null;
        if (!payload.uid || payload.uid === "GUEST") return null;
        return payload;
      } catch {
        return null;
      }
    }

    test("embeds user UID, Google Gmail displayName and email directly in token", () => {
      const token = createToken({
        uid: "oF8x7K29aBcD",
        name: "Mohamed Sajid",
        email: "mohamedsajid.sa@gmail.com",
        isAdmin: true
      });

      const decoded = verifyToken(token);
      assert.ok(decoded);
      assert.equal(decoded.uid, "oF8x7K29aBcD");
      assert.equal(decoded.name, "Mohamed Sajid");
      assert.equal(decoded.email, "mohamedsajid.sa@gmail.com");
      assert.equal(decoded.isAdmin, true);

      // Verify shortUid construction is NOT USR-GUEST
      const shortUid = `USR-${decoded.uid.substring(0, 8).toUpperCase()}`;
      assert.equal(shortUid, "USR-OF8X7K29");
      assert.notEqual(shortUid, "USR-GUEST");

      // Verify watermark lines use user's Gmail name
      const watermarkLine = `Downloaded by: ${decoded.name}`;
      assert.equal(watermarkLine, "Downloaded by: Mohamed Sajid");
      assert.notEqual(watermarkLine, "Downloaded by: Paperino User");
    });

    test("rejects tampered download tokens", () => {
      const token = createToken({
        uid: "user_valid",
        name: "Valid User",
        email: "user@gmail.com",
        isAdmin: false
      });

      // Tamper with the payload
      const [data, sig] = token.split(".");
      const tamperedData = Buffer.from(JSON.stringify({ uid: "admin_hacker", name: "Hacker", exp: Date.now() + 100000 })).toString("base64url");
      const tamperedToken = `${tamperedData}.${sig}`;

      assert.equal(verifyToken(tamperedToken), null);
    });

    test("rejects expired download tokens", () => {
      // Create a token expired 1 second ago
      const expiredToken = createToken({
        uid: "user_expired",
        name: "Expired User",
        email: "expired@gmail.com",
        isAdmin: false
      }, -1000);

      assert.equal(verifyToken(expiredToken), null);
    });
  });
});
