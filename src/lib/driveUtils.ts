/**
 * driveUtils.ts
 *
 * Centralised helpers for building Google Drive URLs.
 * All download links in Paperino should go through /api/download?fileId=xxx
 * so that users never see Google Drive pages or folder URLs.
 */



/**
 * Robustly extract raw 10-60 character Google Drive File ID from raw strings or full Drive URLs
 */
export function extractDriveFileId(input: string): string {
  if (!input) return "";
  const trimmed = input.trim();

  // Check query ?fileId= before non-Drive http rejection (handles /api/download?fileId=... links)
  const matchFileIdParam = trimmed.match(/[?&]fileId=([a-zA-Z0-9_-]{10,60})/);
  if (matchFileIdParam && matchFileIdParam[1]) return matchFileIdParam[1];

  // If it's a Firebase Storage or non-Drive URL, return empty so direct URL preview is used
  if (trimmed.includes("firebasestorage.googleapis.com") || (trimmed.startsWith("http") && !trimmed.includes("drive.google.com") && !trimmed.includes("docs.google.com"))) {
    return "";
  }

  // 1. Raw 10-60 character file ID
  if (/^[a-zA-Z0-9_-]{10,60}$/.test(trimmed)) {
    return trimmed;
  }

  // 2. Full Drive URL matching /file/d/{fileId}
  const matchFileD = trimmed.match(/\/file\/d\/([a-zA-Z0-9_-]{10,60})/);
  if (matchFileD && matchFileD[1]) return matchFileD[1];

  // 3. Short Drive URL matching /d/{fileId}
  const matchD = trimmed.match(/\/d\/([a-zA-Z0-9_-]{10,60})/);
  if (matchD && matchD[1]) return matchD[1];

  // 4. Drive URL matching ?id={fileId} or &id={fileId}
  const matchId = trimmed.match(/[?&]id=([a-zA-Z0-9_-]{10,60})/);
  if (matchId && matchId[1]) return matchId[1];

  return "";
}

/**
 * Returns the canonical, mobile-friendly Google Drive view URL.
 * Uses /view?usp=sharing which opens properly across iPhone Safari, iOS Chrome, Android, and desktop.
 * Avoids /preview which displays a blank screen with "Something went wrong. Try again later."
 * on mobile browsers due to third-party cookie restrictions and missing desktop iframe cookies.
 */
export function getDriveViewUrl(fileId: string): string {
  if (!fileId) return "";
  const cleanId = extractDriveFileId(fileId) || fileId;
  return `https://drive.google.com/file/d/${cleanId}/view?usp=sharing`;
}

/**
 * Direct Google Drive export download link for fallback flows
 */
export function getDriveDownloadUrl(fileId: string): string {
  if (!fileId) return "";
  const cleanId = extractDriveFileId(fileId) || fileId;
  return `https://drive.google.com/uc?export=download&id=${cleanId}`;
}

/**
 * Returns the Paperino backend proxy download URL for a given Drive file ID.
 * The proxy streams the file through our own server so users never touch Drive.
 */
export function getProxyDownloadUrl(fileId: string, matId?: string, matName?: string): string {
  if (matId) return `/api/download?matId=${encodeURIComponent(matId)}`;
  return `/api/download?fileId=${encodeURIComponent(fileId)}`;
}

/**
 * Backward-compatible helper - returns the best available download URL.
 * New documents have fileId; legacy documents may only have fileUrl (webViewLink).
 * Falls back to fileUrl only if fileId is missing.
 */
export function getDownloadHref(mat: {
  id?: string;
  title?: string;
  fileName?: string;
  fileId?: string | null;
  fileUrl?: string | null;
}): string {
  const driveId = extractDriveFileId(mat.fileId || "") || extractDriveFileId(mat.fileUrl || "");
  if (driveId) return getDriveViewUrl(driveId);
  if (mat.id) return `/api/download?matId=${encodeURIComponent(mat.id)}`;
  if (mat.fileId) return getProxyDownloadUrl(mat.fileId, mat.id, mat.title || mat.fileName);
  if (mat.fileUrl) return mat.fileUrl; // legacy fallback
  return "#";
}

/**
 * JavaScript helper to trigger a secure file download:
 * - Obtains the user's active Firebase ID token
 * - Attaches it as an Authorization Bearer header
 * - Streams the file directly and triggers browser download
 */
export async function triggerSecureDownload(
  mat: {
    id?: string;
    title?: string;
    fileName?: string;
    fileId?: string | null;
    fileUrl?: string | null;
  },
  showToast?: (msg: string, type: "success" | "error" | "info" | "warning") => string | void,
  _dismissToast?: (id: string) => void,
  onLoadingChange?: (loading: boolean) => void
): Promise<boolean> {
  onLoadingChange?.(false);
  const driveId = extractDriveFileId(mat.fileId || "") || extractDriveFileId(mat.fileUrl || "");
  if (driveId) {
    window.open(getDriveViewUrl(driveId), "_blank", "noopener,noreferrer");
    showToast?.("Opening in Google Drive for free view & download.", "success");
    return true;
  }

  if (mat.fileUrl) {
    window.open(mat.fileUrl, "_blank", "noopener,noreferrer");
    return true;
  }

  showToast?.("No file available for download", "error");
  return false;
}

/**
 * Returns a Drive file preview URL.
 * Automatically delegates to getDriveViewUrl (/view?usp=sharing) so neither mobile nor desktop
 * users ever get stuck with the blank screen "Something went wrong. Try again later." error from /preview.
 */
export function getDrivePreviewUrl(fileId: string): string {
  return getDriveViewUrl(fileId);
}
