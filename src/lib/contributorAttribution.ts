const ADMIN_EMAILS_SET = new Set([
  "mohamedsajid.sa@gmail.com",
  "sudharajsekar2005@gmail.com",
  "admin.paperinoirfan27@gmail.com",
  "admin.paperinosam14@gmail.com",
  "gameplayitlifeitis@gmail.com",
  "gameplayitlifeis@gmail.com",
  "gameplayitlife@gmail.com",
  "dejasvini28@gmail.com",
  "kaushika13official@gmail.com",
]);

const HIDDEN_SYSTEM_NAMES = new Set([
  "admin",
  "paperino admin",
  "system",
  "paperino verified contributor",
  "contributor",
  "student",
  "anonymous",
  "paperino user",
  "user",
]);

export function formatContributorDisplayName(raw?: string | null): string {
  if (!raw || typeof raw !== "string") return "";
  let cleaned = raw.trim();
  if (!cleaned) return "";

  if (cleaned.includes("@")) {
    cleaned = cleaned.split("@")[0].replace(/[._-]+/g, " ").trim();
  }

  return cleaned
    .split(/\s+/)
    .map((word) => {
      if (!word) return "";
      return word.charAt(0).toUpperCase() + word.slice(1).toLowerCase();
    })
    .join(" ")
    .trim();
}

/**
 * Resolves the public contributor credit name to display under an approved study material card.
 * Returns null for admin uploads, rejected/unapproved items, and system/generic placeholders.
 */
export function resolveContributorCreditName(material: {
  status?: string | null;
  uploadedBy?: string | null;
  uploaderName?: string | null;
  creatorName?: string | null;
  uploaderEmail?: string | null;
} | null | undefined): string | null {
  if (!material) return null;

  // Only show public credits after admin approval
  if (material.status && material.status !== "approved") {
    return null;
  }

  // Never show contributor credit on admin uploads
  const uploadedBy = String(material.uploadedBy || "").toLowerCase().trim();
  if (uploadedBy === "admin" || uploadedBy === "system") {
    return null;
  }

  const email = String(material.uploaderEmail || "").toLowerCase().trim();
  if (email && ADMIN_EMAILS_SET.has(email)) {
    return null;
  }

  const rawCandidate = (material.uploaderName || material.creatorName || "").trim();
  if (!rawCandidate) return null;

  if (ADMIN_EMAILS_SET.has(rawCandidate.toLowerCase())) {
    return null;
  }

  if (HIDDEN_SYSTEM_NAMES.has(rawCandidate.toLowerCase())) {
    return null;
  }

  const formatted = formatContributorDisplayName(rawCandidate);
  if (!formatted || HIDDEN_SYSTEM_NAMES.has(formatted.toLowerCase())) {
    return null;
  }

  return formatted;
}
