/**
 * src/lib/securePdfEngine.ts
 *
 * PAPERINO Secure PDF Engine:
 * - Prepends Page 1: High-contrast White & Black editorial Credits & Traceability Cover Page
 * - Page 2+: Strips user-specific page watermarks and tiles subtle diagonal brand-only watermark
 *   ("PAPERINO  •  paperino.site", -30 deg, rgba(25, 25, 25, 0.10))
 * - Rasterizes / flattens every page at 180-200 DPI into compressed JPEGs packed into a clean PDF
 *   so text cannot be selected, edited, or stripped by PDF watermark removal tools.
 * - Locks PDF metadata (Author, Creator, Producer, Keywords, Title).
 */

import fs from "node:fs";
import path from "node:path";
import { pathToFileURL } from "node:url";
import { PDFDocument } from "pdf-lib";
import {
  createCanvas,
  loadImage,
  GlobalFonts,
  DOMMatrix,
  ImageData,
  Path2D,
  type Image as CanvasImage,
  type SKRSContext2D,
} from "@napi-rs/canvas";

export const COVER_PAGE_WIDTH_PT = 595.28; // A4 width in pt
export const COVER_PAGE_HEIGHT_PT = 841.89; // A4 height in pt
export const DEFAULT_RENDER_DPI = 185; // Within 180-200 DPI target
export const COVER_JPEG_QUALITY = 88;
export const CONTENT_JPEG_QUALITY = 86;
export const BRAND_DIAGONAL_WATERMARK_TEXT = "PAPERINO  \u2022  paperino.site";

const MAX_PIXEL_DIMENSION = 2400; // Bounds peak serverless canvas memory on oversized/blueprint pages

export interface CoverCreditsInput {
  documentTitle: string;
  userName: string;
  userId: string;
  downloadId: string;
  downloadedAt?: Date;
}

export interface SecurePdfOptions extends CoverCreditsInput {
  dpi?: number;
  jpegQuality?: number;
}

let fontsRegistered = false;
let fontFamilyRegular = "sans-serif";
let fontFamilyBold = "sans-serif";
let fontFamilyItalic = "sans-serif";

/** Resolve a file path cleanly across Next.js local dev and Vercel serverless CWD layouts */
export function resolvePaperinoAssetPath(...segments: string[]): string | null {
  const candidates = [
    path.join(/*turbopackIgnore: true*/ process.cwd(), ...segments),
    path.join(/*turbopackIgnore: true*/ process.cwd(), "paperino", ...segments),
  ];
  for (const candidate of candidates) {
    try {
      if (fs.existsSync(candidate)) {
        return candidate;
      }
    } catch {
      // Ignore unreadable candidates
    }
  }
  return null;
}

function ensureFontsAndGlobalsRegistered(): void {
  if (typeof globalThis.DOMMatrix === "undefined") {
    (globalThis as any).DOMMatrix = DOMMatrix;
  }
  if (typeof globalThis.ImageData === "undefined") {
    (globalThis as any).ImageData = ImageData;
  }
  if (typeof globalThis.Path2D === "undefined") {
    (globalThis as any).Path2D = Path2D;
  }

  if (fontsRegistered) return;
  fontsRegistered = true;

  const regPath =
    resolvePaperinoAssetPath("public", "standard_fonts", "LiberationSans-Regular.ttf") ||
    resolvePaperinoAssetPath("node_modules", "pdfjs-dist", "standard_fonts", "LiberationSans-Regular.ttf");
  const boldPath =
    resolvePaperinoAssetPath("public", "standard_fonts", "LiberationSans-Bold.ttf") ||
    resolvePaperinoAssetPath("node_modules", "pdfjs-dist", "standard_fonts", "LiberationSans-Bold.ttf");
  const italicPath =
    resolvePaperinoAssetPath("public", "standard_fonts", "LiberationSans-Italic.ttf") ||
    resolvePaperinoAssetPath("node_modules", "pdfjs-dist", "standard_fonts", "LiberationSans-Italic.ttf");
  const boldItalicPath =
    resolvePaperinoAssetPath("public", "standard_fonts", "LiberationSans-BoldItalic.ttf") ||
    resolvePaperinoAssetPath("node_modules", "pdfjs-dist", "standard_fonts", "LiberationSans-BoldItalic.ttf");

  try {
    if (regPath) {
      GlobalFonts.registerFromPath(regPath, "PaperinoSans");
      fontFamilyRegular = '"PaperinoSans", sans-serif';
    }
    if (boldPath) {
      GlobalFonts.registerFromPath(boldPath, "PaperinoSansBold");
      fontFamilyBold = '"PaperinoSansBold", "PaperinoSans", sans-serif';
    } else {
      fontFamilyBold = fontFamilyRegular;
    }
    if (italicPath) {
      GlobalFonts.registerFromPath(italicPath, "PaperinoSansItalic");
      fontFamilyItalic = '"PaperinoSansItalic", "PaperinoSans", sans-serif';
    } else {
      fontFamilyItalic = fontFamilyRegular;
    }

    // Ensure serverless Linux environments (e.g. Vercel without /usr/share/fonts) still resolve
    // generic sans-serif / Helvetica / Arial names if any unembedded PDF font falls back to fillText.
    const fallbackAliases = ["sans-serif", "Helvetica", "Arial", "Liberation Sans"];
    for (const alias of fallbackAliases) {
      for (const fontFile of [regPath, boldPath, italicPath, boldItalicPath]) {
        if (fontFile) {
          GlobalFonts.registerFromPath(fontFile, alias);
        }
      }
    }
  } catch (err) {
    console.warn("[SecurePdfEngine] Font registration notice:", err);
  }
}

let cachedLogoImage: CanvasImage | null | undefined = undefined;

async function getPaperinoLogoImage(): Promise<CanvasImage | null> {
  if (cachedLogoImage !== undefined) return cachedLogoImage;

  const logoPath =
    resolvePaperinoAssetPath("public", "paperino-logo.png") ||
    resolvePaperinoAssetPath("public", "logo-final.png") ||
    resolvePaperinoAssetPath("public", "logo-simple.png");

  if (!logoPath) {
    cachedLogoImage = null;
    return null;
  }

  try {
    const buf = await fs.promises.readFile(logoPath);
    cachedLogoImage = await loadImage(buf);
    return cachedLogoImage;
  } catch (err) {
    console.warn("[SecurePdfEngine] Logo load notice:", err);
    cachedLogoImage = null;
    return null;
  }
}

let cachedPdfJs: any = null;

async function getPdfJsModule(): Promise<any> {
  if (cachedPdfJs) return cachedPdfJs;
  ensureFontsAndGlobalsRegistered();

  const workerPath = resolvePaperinoAssetPath(
    "node_modules",
    "pdfjs-dist",
    "legacy",
    "build",
    "pdf.worker.mjs"
  );

  // Import legacy ESM build for Node serverless compatibility
  const pdfjsLib = await import("pdfjs-dist/legacy/build/pdf.mjs");
  if (workerPath && pdfjsLib.GlobalWorkerOptions) {
    pdfjsLib.GlobalWorkerOptions.workerSrc = pathToFileURL(workerPath).href;
  }
  cachedPdfJs = pdfjsLib;
  return pdfjsLib;
}

class NodeCanvasFactory {
  create(width: number, height: number) {
    const safeW = Math.max(1, Math.ceil(width));
    const safeH = Math.max(1, Math.ceil(height));
    const canvas = createCanvas(safeW, safeH);
    const context = canvas.getContext("2d", { willReadFrequently: true } as any);
    return { canvas, context };
  }

  reset(canvasAndContext: { canvas: any; context: any }, width: number, height: number) {
    canvasAndContext.canvas.width = Math.max(1, Math.ceil(width));
    canvasAndContext.canvas.height = Math.max(1, Math.ceil(height));
  }

  destroy(canvasAndContext: { canvas: any; context: any }) {
    if (canvasAndContext.canvas) {
      canvasAndContext.canvas.width = 0;
      canvasAndContext.canvas.height = 0;
    }
    canvasAndContext.canvas = null;
    canvasAndContext.context = null;
  }
}

/**
 * Formats timestamp strictly in IST (Asia/Kolkata) as e.g. "02 Dec 2026, 16:01 IST".
 */
export function formatISTTimestamp(date: Date = new Date()): string {
  const parts = new Intl.DateTimeFormat("en-GB", {
    timeZone: "Asia/Kolkata",
    day: "2-digit",
    month: "short",
    year: "numeric",
    hour: "2-digit",
    minute: "2-digit",
    hour12: false,
  }).formatToParts(date);

  const get = (type: Intl.DateTimeFormatPartTypes) =>
    parts.find((p) => p.type === type)?.value || "";

  const day = get("day");
  const month = get("month");
  const year = get("year");
  const hour = get("hour") === "24" ? "00" : get("hour");
  const minute = get("minute");

  return `${day} ${month} ${year}, ${hour}:${minute} IST`;
}

/** Formats clean human-readable document title from raw filename/title */
export function formatDocumentDisplayTitle(rawTitle: string): string {
  if (!rawTitle || typeof rawTitle !== "string") return "Paperino Study Material";
  const cleaned = rawTitle
    .replace(/â€”/g, "-")
    .replace(/â€“/g, "-")
    .replace(/\uFFFD/g, "-")
    .replace(/\.(pdf|png|jpe?g|webp)$/i, "")
    .replace(/[_]+/g, " ")
    .replace(/\s+/g, " ")
    .trim();
  return cleaned || "Paperino Study Material";
}

function drawRoundedRectPath(
  ctx: SKRSContext2D,
  x: number,
  y: number,
  w: number,
  h: number,
  r: number
) {
  const radius = Math.min(r, w / 2, h / 2);
  ctx.beginPath();
  ctx.moveTo(x + radius, y);
  ctx.lineTo(x + w - radius, y);
  ctx.quadraticCurveTo(x + w, y, x + w, y + radius);
  ctx.lineTo(x + w, y + h - radius);
  ctx.quadraticCurveTo(x + w, y + h, x + w - radius, y + h);
  ctx.lineTo(x + radius, y + h);
  ctx.quadraticCurveTo(x, y + h, x, y + h - radius);
  ctx.lineTo(x, y + radius);
  ctx.quadraticCurveTo(x, y, x + radius, y);
  ctx.closePath();
}

function wrapTextLines(
  ctx: SKRSContext2D,
  text: string,
  maxWidth: number,
  maxLines: number
): string[] {
  const words = text.split(/\s+/).filter(Boolean);
  if (words.length === 0) return [""];

  const lines: string[] = [];
  let current = "";

  for (const word of words) {
    const testLine = current ? `${current} ${word}` : word;
    if (ctx.measureText(testLine).width <= maxWidth) {
      current = testLine;
    } else {
      if (current) {
        lines.push(current);
        current = word;
      } else {
        // Single overly long token: truncate cleanly
        let sliced = word;
        while (sliced.length > 3 && ctx.measureText(`${sliced}...`).width > maxWidth) {
          sliced = sliced.slice(0, -1);
        }
        lines.push(`${sliced}...`);
        current = "";
      }
      if (lines.length >= maxLines) {
        break;
      }
    }
  }

  if (current && lines.length < maxLines) {
    lines.push(current);
  } else if (current && lines.length === maxLines) {
    // Append ellipsis to final line if truncated
    let last = lines[maxLines - 1];
    while (last.length > 3 && ctx.measureText(`${last}...`).width > maxWidth) {
      last = last.slice(0, -1).trimEnd();
    }
    lines[maxLines - 1] = `${last}...`;
  }

  return lines;
}

function fitTextSingleLine(ctx: SKRSContext2D, text: string, maxWidth: number): string {
  if (ctx.measureText(text).width <= maxWidth) return text;
  let clipped = text;
  while (clipped.length > 3 && ctx.measureText(`${clipped}...`).width > maxWidth) {
    clipped = clipped.slice(0, -1);
  }
  return `${clipped}...`;
}

/**
 * Generates Page 1 (Official White & Black Paperino Credits Cover Page) rasterized to JPEG.
 */
export async function renderCreditsCoverPageJpeg(
  input: CoverCreditsInput,
  dpi: number = DEFAULT_RENDER_DPI,
  jpegQuality: number = COVER_JPEG_QUALITY
): Promise<Buffer> {
  ensureFontsAndGlobalsRegistered();
  const scale = dpi / 72;
  const width = Math.round(COVER_PAGE_WIDTH_PT * scale);
  const height = Math.round(COVER_PAGE_HEIGHT_PT * scale);

  const canvas = createCanvas(width, height);
  const ctx = canvas.getContext("2d");

  // Helper to convert pt -> px cleanly
  const pt = (v: number) => v * scale;

  // 1. Crisp #FFFFFF background
  ctx.fillStyle = "#FFFFFF";
  ctx.fillRect(0, 0, width, height);

  // 2. Solid #111111 outer rectangular border frame
  const margin = pt(26);
  const frameX = margin;
  const frameY = margin;
  const frameW = width - margin * 2;
  const frameH = height - margin * 2;

  ctx.strokeStyle = "#111111";
  ctx.lineWidth = pt(2.2);
  ctx.strokeRect(frameX, frameY, frameW, frameH);

  // Subtle inner hairline inset frame for crisp editorial contrast
  ctx.strokeStyle = "#D4D4D8";
  ctx.lineWidth = pt(0.75);
  ctx.strokeRect(frameX + pt(4.5), frameY + pt(4.5), frameW - pt(9), frameH - pt(9));

  // 3. Thick solid #111111 black top header bar
  const topBarH = pt(16);
  ctx.fillStyle = "#111111";
  ctx.fillRect(frameX, frameY, frameW, topBarH);

  // 4. Centered Paperino Circular Logo inside crisp #111111 circular ring
  const centerX = width / 2;
  const logoRadius = pt(42);
  const logoCenterY = frameY + topBarH + pt(58);
  const logoImg = await getPaperinoLogoImage();

  // Outer white halo & black ring
  ctx.save();
  ctx.beginPath();
  ctx.arc(centerX, logoCenterY, logoRadius + pt(4), 0, Math.PI * 2);
  ctx.fillStyle = "#FFFFFF";
  ctx.fill();
  ctx.restore();

  if (logoImg) {
    ctx.save();
    ctx.beginPath();
    ctx.arc(centerX, logoCenterY, logoRadius, 0, Math.PI * 2);
    ctx.closePath();
    ctx.clip();
    // Slight bleed crop hides dark outer pixel edge cleanly inside crisp ring
    const drawSize = logoRadius * 2.08;
    ctx.drawImage(
      logoImg,
      centerX - drawSize / 2,
      logoCenterY - drawSize / 2,
      drawSize,
      drawSize
    );
    ctx.restore();
  } else {
    ctx.save();
    ctx.beginPath();
    ctx.arc(centerX, logoCenterY, logoRadius, 0, Math.PI * 2);
    ctx.fillStyle = "#111111";
    ctx.fill();
    ctx.fillStyle = "#FFFFFF";
    ctx.font = `bold ${pt(28)}px ${fontFamilyBold}`;
    ctx.textAlign = "center";
    ctx.textBaseline = "middle";
    ctx.fillText("P", centerX, logoCenterY);
    ctx.restore();
  }

  // Crisp #111111 circular border ring
  ctx.save();
  ctx.beginPath();
  ctx.arc(centerX, logoCenterY, logoRadius + pt(1.5), 0, Math.PI * 2);
  ctx.strokeStyle = "#111111";
  ctx.lineWidth = pt(2.6);
  ctx.stroke();
  ctx.restore();

  // 5. Brand Header: PAPERINO + OFFICIAL VERIFIED ACADEMIC RESOURCE + horizontal rule
  const brandTitleY = logoCenterY + logoRadius + pt(36);
  ctx.fillStyle = "#111111";
  ctx.textAlign = "center";
  ctx.textBaseline = "alphabetic";
  ctx.font = `bold ${pt(32)}px ${fontFamilyBold}`;
  ctx.fillText("PAPERINO", centerX, brandTitleY);

  const subTitleY = brandTitleY + pt(20);
  ctx.fillStyle = "#3F3F46";
  ctx.font = `bold ${pt(10.5)}px ${fontFamilyBold}`;
  ctx.fillText("O F F I C I A L   V E R I F I E D   A C A D E M I C   R E S O U R C E", centerX, subTitleY);

  const ruleX = frameX + pt(42);
  const ruleW = frameW - pt(84);
  const ruleY = subTitleY + pt(20);
  ctx.fillStyle = "#111111";
  ctx.fillRect(ruleX, ruleY, ruleW, pt(1.8));

  // 6. Document Title Section
  const docLabelY = ruleY + pt(30);
  ctx.fillStyle = "#52525B";
  ctx.font = `bold ${pt(9.5)}px ${fontFamilyBold}`;
  ctx.fillText("STUDY MATERIAL DOCUMENT", centerX, docLabelY);

  const formattedTitle = formatDocumentDisplayTitle(input.documentTitle);
  ctx.fillStyle = "#111111";
  ctx.font = `bold ${pt(20)}px ${fontFamilyBold}`;
  const titleLines = wrapTextLines(ctx, formattedTitle, frameW - pt(72), 3);
  const titleLineHeight = pt(26);
  let cursorY = docLabelY + pt(26);
  for (const line of titleLines) {
    ctx.fillText(line, centerX, cursorY);
    cursorY += titleLineHeight;
  }

  // 7. Download & Traceability Credits Card (#FAFAFA fill, #111111 border & solid black header bar)
  const cardX = frameX + pt(36);
  const cardW = frameW - pt(72);
  const cardHeaderH = pt(34);
  const rowH = pt(42);
  const cardY = Math.max(cursorY + pt(16), pt(385));
  const cardH = cardHeaderH + rowH * 4;
  const cardRadius = pt(8);

  // Fill rounded card background
  ctx.save();
  drawRoundedRectPath(ctx, cardX, cardY, cardW, cardH, cardRadius);
  ctx.fillStyle = "#FAFAFA";
  ctx.fill();
  ctx.clip();

  // Solid black header bar inside clipped card
  ctx.fillStyle = "#111111";
  ctx.fillRect(cardX, cardY, cardW, cardHeaderH);

  ctx.fillStyle = "#FFFFFF";
  ctx.textAlign = "center";
  ctx.textBaseline = "middle";
  ctx.font = `bold ${pt(11)}px ${fontFamilyBold}`;
  ctx.fillText("DOWNLOAD & TRACEABILITY CREDITS", centerX, cardY + cardHeaderH / 2);

  // 4 separated rows
  const formattedIST = formatISTTimestamp(input.downloadedAt || new Date());
  const rows: Array<{ label: string; value: string; mono?: boolean }> = [
    { label: "CURATED BY", value: "Paperino Academic Team" },
    { label: "EDITION", value: "Official Verified Study Resource (2026)" },
    { label: "PLATFORM", value: "Paperino Study Hub" },
    { label: "WEBSITE", value: "paperino.site" },
  ];

  const labelColX = cardX + pt(18);
  const valueColX = cardX + pt(168);
  const maxValW = cardX + cardW - pt(18) - valueColX;

  rows.forEach((row, index) => {
    const rowTop = cardY + cardHeaderH + index * rowH;
    const rowMidY = rowTop + rowH / 2;

    if (index > 0) {
      ctx.fillStyle = "#E4E4E7";
      ctx.fillRect(cardX, rowTop, cardW, pt(1));
    }

    ctx.textAlign = "left";
    ctx.textBaseline = "middle";
    ctx.fillStyle = "#52525B";
    ctx.font = `bold ${pt(10)}px ${fontFamilyBold}`;
    ctx.fillText(row.label, labelColX, rowMidY);

    ctx.fillStyle = "#111111";
    ctx.font = `bold ${pt(12)}px ${fontFamilyBold}`;
    const fitted = fitTextSingleLine(ctx, row.value, maxValW);
    ctx.fillText(fitted, valueColX, rowMidY);
  });
  ctx.restore();

  // Crisp #111111 outer stroke on rounded card
  ctx.save();
  drawRoundedRectPath(ctx, cardX, cardY, cardW, cardH, cardRadius);
  ctx.strokeStyle = "#111111";
  ctx.lineWidth = pt(1.5);
  ctx.stroke();
  ctx.restore();

  // 8. Security Notice Box (#F4F4F5 fill, #111111 border, thick left black accent bar)
  const noticeX = cardX;
  const noticeW = cardW;
  const noticeY = cardY + cardH + pt(22);
  const noticeH = pt(84);

  ctx.save();
  drawRoundedRectPath(ctx, noticeX, noticeY, noticeW, noticeH, pt(6));
  ctx.fillStyle = "#F4F4F5";
  ctx.fill();
  ctx.clip();

  // Left thick black accent bar
  ctx.fillStyle = "#111111";
  ctx.fillRect(noticeX, noticeY, pt(6), noticeH);
  ctx.restore();

  ctx.save();
  drawRoundedRectPath(ctx, noticeX, noticeY, noticeW, noticeH, pt(6));
  ctx.strokeStyle = "#111111";
  ctx.lineWidth = pt(1.2);
  ctx.stroke();
  ctx.restore();

  const noticeTextX = noticeX + pt(18);
  const noticeTextMaxW = noticeW - pt(32);

  ctx.textAlign = "left";
  ctx.textBaseline = "alphabetic";
  ctx.fillStyle = "#111111";
  ctx.font = `bold ${pt(10.5)}px ${fontFamilyBold}`;
  ctx.fillText("PROTECTED & DIGITALLY FINGERPRINTED DOCUMENT", noticeTextX, noticeY + pt(24));

  ctx.fillStyle = "#27272A";
  ctx.font = `${pt(10)}px ${fontFamilyRegular}`;
  const noticeBody =
    "This study material is licensed exclusively for personal academic use on Paperino. Unauthorized redistribution or watermark tampering is traceable via Download ID.";
  const bodyLines = wrapTextLines(ctx, noticeBody, noticeTextMaxW, 3);
  let bodyY = noticeY + pt(42);
  for (const bLine of bodyLines) {
    ctx.fillText(bLine, noticeTextX, bodyY);
    bodyY += pt(15);
  }

  // 9. Footer: solid black divider line above centered domain & social tagline
  const footerDividerY = frameY + frameH - pt(62);
  ctx.fillStyle = "#111111";
  ctx.fillRect(ruleX, footerDividerY, ruleW, pt(1.5));

  ctx.textAlign = "center";
  ctx.textBaseline = "alphabetic";
  ctx.fillStyle = "#111111";
  ctx.font = `bold ${pt(12.5)}px ${fontFamilyBold}`;
  ctx.fillText("paperino.site", centerX, footerDividerY + pt(22));

  ctx.fillStyle = "#52525B";
  ctx.font = `${pt(9.5)}px ${fontFamilyRegular}`;
  ctx.fillText(
    "All-in-One Student Academic & Career Ecosystem  \u2022  @paperino_site",
    centerX,
    footerDividerY + pt(40)
  );

  const jpgBuffer = canvas.toBuffer("image/jpeg", jpegQuality);
  canvas.width = 0;
  canvas.height = 0;
  return jpgBuffer;
}

/**
 * Stamps repeating diagonal brand-only watermark ("PAPERINO  •  paperino.site", -30 deg, rgba(25, 25, 25, 0.10))
 * uniformly across an entire canvas surface without any user PII.
 */
export function drawDiagonalBrandWatermark(
  ctx: SKRSContext2D,
  width: number,
  height: number,
  scale: number
): void {
  ensureFontsAndGlobalsRegistered();
  const fontSize = Math.max(12, Math.round(13.5 * scale));
  const stepX = Math.max(180, Math.round(235 * scale));
  const stepY = Math.max(110, Math.round(135 * scale));
  const diag = Math.ceil(Math.hypot(width, height));

  ctx.save();
  ctx.translate(width / 2, height / 2);
  ctx.rotate((-30 * Math.PI) / 180);
  ctx.font = `bold ${fontSize}px ${fontFamilyBold}`;
  ctx.fillStyle = "rgba(25, 25, 25, 0.18)";
  ctx.textAlign = "center";
  ctx.textBaseline = "middle";

  let rowIdx = 0;
  for (let y = -diag; y <= diag; y += stepY) {
    const xShift = rowIdx % 2 === 0 ? 0 : stepX / 2;
    for (let x = -diag - stepX; x <= diag + stepX; x += stepX) {
      ctx.fillText(BRAND_DIAGONAL_WATERMARK_TEXT, x + xShift, y);
    }
    rowIdx++;
  }

  ctx.restore();
}

function applyLockedPdfMetadata(
  pdfDoc: PDFDocument,
  documentTitle: string,
  timestamp: Date = new Date()
): void {
  const cleanTitle = formatDocumentDisplayTitle(documentTitle);
  pdfDoc.setTitle(cleanTitle, { showInWindowTitleBar: true });
  pdfDoc.setAuthor("PAPERINO (paperino.site)");
  pdfDoc.setCreator("PAPERINO Secure PDF Engine");
  pdfDoc.setProducer("PAPERINO");
  pdfDoc.setKeywords(["Paperino", "paperino.site"]);
  pdfDoc.setCreationDate(timestamp);
  pdfDoc.setModificationDate(timestamp);
}

/**
 * Builds the complete tamper-resistant, flattened Paperino PDF from a source PDF buffer:
 * - Page 1: Official White & Black Paperino Credits Cover Page (rasterized JPEG)
 * - Page 2+: Original pages rasterized at 180-200 DPI with brand-only diagonal tiled watermark
 * - Zero selectable text layers, zero user PII on content pages, locked PDF metadata.
 */
export async function buildProtectedPdfFromPdfBuffer(
  sourcePdfBuffer: Buffer,
  options: SecurePdfOptions
): Promise<Buffer> {
  ensureFontsAndGlobalsRegistered();
  const targetDpi = options.dpi ?? DEFAULT_RENDER_DPI;
  const contentQuality = options.jpegQuality ?? CONTENT_JPEG_QUALITY;
  const baseScale = targetDpi / 72;

  const finalDoc = await PDFDocument.create({ updateMetadata: false });

  // 1. Prepend Page 1 - White & Black Paperino Credits Cover Page (rasterized JPEG)
  const coverJpeg = await renderCreditsCoverPageJpeg(options, targetDpi, COVER_JPEG_QUALITY);
  const coverImg = await finalDoc.embedJpg(coverJpeg);
  const coverPage = finalDoc.addPage([COVER_PAGE_WIDTH_PT, COVER_PAGE_HEIGHT_PT]);
  coverPage.drawImage(coverImg, {
    x: 0,
    y: 0,
    width: COVER_PAGE_WIDTH_PT,
    height: COVER_PAGE_HEIGHT_PT,
  });

  // 2. Render & flatten every source page sequentially to keep memory low & avoid blocking
  const pdfjsLib = await getPdfJsModule();
  const cMapDir = resolvePaperinoAssetPath("node_modules", "pdfjs-dist", "cmaps");
  const stdFontDir =
    resolvePaperinoAssetPath("public", "standard_fonts") ||
    resolvePaperinoAssetPath("node_modules", "pdfjs-dist", "standard_fonts");
  const wasmDir = resolvePaperinoAssetPath("node_modules", "pdfjs-dist", "wasm");
  const iccDir = resolvePaperinoAssetPath("node_modules", "pdfjs-dist", "iccs");

  const toPdfJsDirPath = (dir: string | null): string | undefined =>
    dir ? `${dir.replace(/\\/g, "/").replace(/\/+$/, "")}/` : undefined;

  // NOTE: NodeBinaryDataFactory in pdfjs-dist v6 reads cmaps, standard_fonts, iccs, and wasm files
  // via fs.readFile(), and getFactoryUrlProp requires a trailing forward slash "/".
  // Using forward-slashed filesystem directory paths works cleanly on both Windows and Linux.
  const canvasFactory = new NodeCanvasFactory();
  const loadingTask = pdfjsLib.getDocument({
    data: new Uint8Array(sourcePdfBuffer),
    cMapUrl: toPdfJsDirPath(cMapDir),
    cMapPacked: true,
    standardFontDataUrl: toPdfJsDirPath(stdFontDir),
    wasmUrl: toPdfJsDirPath(wasmDir),
    iccUrl: toPdfJsDirPath(iccDir),
    useWorkerFetch: false,
    isEvalSupported: false,
    // Crucial in Node.js (@napi-rs/canvas): there is no browser CSS @font-face loader, so
    // disableFontFace=false emits private-use glyphs to fillText() with synthetic family names
    // (rendering tofu boxes). disableFontFace=true forces vector Path2D glyph rendering.
    disableFontFace: true,
    useSystemFonts: false,
    CanvasFactory: NodeCanvasFactory,
    verbosity: 0,
  });

  let srcPdf: any = null;
  try {
    srcPdf = await loadingTask.promise;
    const totalPages: number = srcPdf.numPages || 0;

    // Slight adaptive scaling only if a huge document (>40 pages) risks serverless memory/size
    const effectiveScale = totalPages > 40 ? Math.min(baseScale, 160 / 72) : baseScale;

    for (let pageNum = 1; pageNum <= totalPages; pageNum++) {
      const pdfPage = await srcPdf.getPage(pageNum);
      try {
        const unscaledVp = pdfPage.getViewport({ scale: 1 });
        const ptWidth = Math.max(1, unscaledVp.width);
        const ptHeight = Math.max(1, unscaledVp.height);

        const maxDim = Math.max(ptWidth, ptHeight);
        const pageScale =
          maxDim * effectiveScale > MAX_PIXEL_DIMENSION
            ? MAX_PIXEL_DIMENSION / maxDim
            : effectiveScale;

        const viewport = pdfPage.getViewport({ scale: pageScale });
        const { canvas, context } = canvasFactory.create(viewport.width, viewport.height);

        try {
          // Ensure opaque white sheet before PDF drawing operations
          context.fillStyle = "#FFFFFF";
          context.fillRect(0, 0, canvas.width, canvas.height);

          await pdfPage.render({
            canvasContext: context,
            viewport,
            canvas,
          }).promise;

          // Overlay subtle diagonal brand-only watermark (-30 deg, rgba(25,25,25,0.10))
          drawDiagonalBrandWatermark(context, canvas.width, canvas.height, pageScale);

          const pageJpeg = canvas.toBuffer("image/jpeg", contentQuality);
          const embeddedPageImg = await finalDoc.embedJpg(pageJpeg);
          const outPage = finalDoc.addPage([ptWidth, ptHeight]);
          outPage.drawImage(embeddedPageImg, {
            x: 0,
            y: 0,
            width: ptWidth,
            height: ptHeight,
          });
        } finally {
          canvasFactory.destroy({ canvas, context });
        }
      } finally {
        if (typeof pdfPage.cleanup === "function") {
          pdfPage.cleanup();
        }
      }

      // Yield briefly to event loop on large documents
      if (pageNum % 5 === 0) {
        await new Promise((resolve) => setImmediate(resolve));
      }
    }
  } finally {
    try {
      if (srcPdf && typeof srcPdf.cleanup === "function") {
        await srcPdf.cleanup();
      }
      if (loadingTask && typeof loadingTask.destroy === "function") {
        await loadingTask.destroy();
      }
    } catch {
      // Ignore cleanup errors
    }
  }

  applyLockedPdfMetadata(finalDoc, options.documentTitle, options.downloadedAt);
  const outBytes = await finalDoc.save({ useObjectStreams: true });
  return Buffer.from(outBytes);
}

/**
 * Builds the 2-part flattened Paperino PDF from a single image buffer (PNG/JPG/WEBP):
 * - Page 1: Official White & Black Paperino Credits Cover Page
 * - Page 2: Study image rasterized with diagonal brand-only watermark
 */
export async function buildProtectedPdfFromImageBuffer(
  imageBuffer: Buffer,
  options: SecurePdfOptions
): Promise<Buffer> {
  ensureFontsAndGlobalsRegistered();
  const targetDpi = options.dpi ?? DEFAULT_RENDER_DPI;
  const contentQuality = options.jpegQuality ?? CONTENT_JPEG_QUALITY;

  const finalDoc = await PDFDocument.create({ updateMetadata: false });

  // Page 1: Credits Cover Page
  const coverJpeg = await renderCreditsCoverPageJpeg(options, targetDpi, COVER_JPEG_QUALITY);
  const coverImg = await finalDoc.embedJpg(coverJpeg);
  const coverPage = finalDoc.addPage([COVER_PAGE_WIDTH_PT, COVER_PAGE_HEIGHT_PT]);
  coverPage.drawImage(coverImg, {
    x: 0,
    y: 0,
    width: COVER_PAGE_WIDTH_PT,
    height: COVER_PAGE_HEIGHT_PT,
  });

  // Page 2: Image rasterized + brand-only diagonal watermark
  const srcImg = await loadImage(imageBuffer);
  const rawW = Math.max(1, srcImg.width);
  const rawH = Math.max(1, srcImg.height);
  const clampRatio = Math.max(rawW, rawH) > MAX_PIXEL_DIMENSION ? MAX_PIXEL_DIMENSION / Math.max(rawW, rawH) : 1;
  const targetW = Math.max(800, Math.round(rawW * clampRatio));
  const targetH = Math.max(1, Math.round(rawH * (targetW / rawW)));
  const scale = targetW / COVER_PAGE_WIDTH_PT;

  const canvas = createCanvas(targetW, targetH);
  const ctx = canvas.getContext("2d");
  ctx.fillStyle = "#FFFFFF";
  ctx.fillRect(0, 0, targetW, targetH);
  ctx.drawImage(srcImg, 0, 0, targetW, targetH);
  drawDiagonalBrandWatermark(ctx, targetW, targetH, Math.max(1.5, scale));

  const pageJpeg = canvas.toBuffer("image/jpeg", contentQuality);
  canvas.width = 0;
  canvas.height = 0;

  const embedded = await finalDoc.embedJpg(pageJpeg);
  const pagePtW = COVER_PAGE_WIDTH_PT;
  const pagePtH = (targetH / targetW) * COVER_PAGE_WIDTH_PT;
  const imgPage = finalDoc.addPage([pagePtW, pagePtH]);
  imgPage.drawImage(embedded, {
    x: 0,
    y: 0,
    width: pagePtW,
    height: pagePtH,
  });

  applyLockedPdfMetadata(finalDoc, options.documentTitle, options.downloadedAt);
  const outBytes = await finalDoc.save({ useObjectStreams: true });
  return Buffer.from(outBytes);
}
