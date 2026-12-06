const DEFAULT_ADMIN_EMAILS = [
  "mohamedsajid.sa@gmail.com",
  "sudharajsekar2005@gmail.com",
  "admin.paperinoirfan27@gmail.com",
  "admin.paperinosam14@gmail.com",
  "gameplayitlifeitis@gmail.com",
  "gameplayitlifeis@gmail.com",
  "gameplayitlife@gmail.com",
  "dejasvini28@gmail.com",
  "kaushika13official@gmail.com",
];

function getEnvAdminEmails(): string[] {
  const raw =
    (typeof process !== "undefined" &&
      (process.env.NEXT_PUBLIC_ADMIN_EMAILS || process.env.ADMIN_EMAILS)) ||
    "";
  return raw
    .split(",")
    .map((e) => e.trim().toLowerCase())
    .filter(Boolean);
}

const ADMIN_EMAILS_SET = new Set([
  ...DEFAULT_ADMIN_EMAILS,
  ...getEnvAdminEmails(),
]);

const EXTRA_ADMIN_HANDLES = [
  "mohamedsajid.sa",
  "mohamedsajid sa",
  "mohamedsajid s",
  "mohamedsajid",
  "mohamed sajid",
  "sudha rajsekar",
  "sudharajsekar",
];

function normalizeHandleKey(raw?: string | null): string {
  return String(raw || "")
    .toLowerCase()
    .replace(/[._-]+/g, " ")
    .replace(/\s+/g, " ")
    .trim();
}

const ADMIN_HANDLES_SET = new Set<string>([
  ...Array.from(ADMIN_EMAILS_SET).flatMap((email) => {
    const local = email.split("@")[0] || "";
    return [local.toLowerCase().trim(), normalizeHandleKey(local)];
  }),
  ...EXTRA_ADMIN_HANDLES.flatMap((h) => [h.toLowerCase().trim(), normalizeHandleKey(h)]),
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

export function isAdminEmailOrHandle(raw?: string | null): boolean {
  if (!raw || typeof raw !== "string") return false;
  const trimmed = raw.toLowerCase().trim();
  if (!trimmed) return false;
  if (ADMIN_EMAILS_SET.has(trimmed)) return true;

  if (trimmed.includes("@")) {
    const local = trimmed.split("@")[0];
    if (ADMIN_HANDLES_SET.has(local) || ADMIN_HANDLES_SET.has(normalizeHandleKey(local))) {
      return true;
    }
  }

  return ADMIN_HANDLES_SET.has(trimmed) || ADMIN_HANDLES_SET.has(normalizeHandleKey(trimmed));
}

export function isAdminContributor(material: {
  uploadedBy?: string | null;
  uploaderName?: string | null;
  creatorName?: string | null;
  uploaderEmail?: string | null;
  isAdminUpload?: boolean | null;
} | null | undefined): boolean {
  if (!material) return false;
  if (material.isAdminUpload) return true;

  const uploadedBy = String(material.uploadedBy || "").toLowerCase().trim();
  if (uploadedBy === "admin" || uploadedBy === "system") {
    return true;
  }

  if (isAdminEmailOrHandle(material.uploaderEmail)) {
    return true;
  }

  if (isAdminEmailOrHandle(material.uploaderName) || isAdminEmailOrHandle(material.creatorName)) {
    return true;
  }

  return false;
}

/**
 * Strips private fields (uploaderEmail) and suppresses personal admin identity
 * before returning material objects in public API or SSR payloads.
 */
export function sanitizePublicMaterialAttribution<T extends Record<string, any>>(material: T): T {
  if (!material || typeof material !== "object") return material;
  const { uploaderEmail: _omitEmail, ...rest } = material;

  if (isAdminContributor(material)) {
    return {
      ...rest,
      uploadedBy: "admin",
      uploaderName: null,
      creatorName: "Paperino Admin",
    } as unknown as T;
  }

  return rest as unknown as T;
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
  isAdminUpload?: boolean | null;
} | null | undefined): string | null {
  if (!material) return null;

  // Only show public credits after admin approval
  if (material.status && material.status !== "approved") {
    return null;
  }

  // Never show contributor credit on admin uploads
  if (isAdminContributor(material)) {
    return null;
  }

  const rawCandidate = (material.uploaderName || material.creatorName || "").trim();
  if (!rawCandidate) return null;

  if (HIDDEN_SYSTEM_NAMES.has(rawCandidate.toLowerCase())) {
    return null;
  }

  const formatted = formatContributorDisplayName(rawCandidate);
  if (
    !formatted ||
    HIDDEN_SYSTEM_NAMES.has(formatted.toLowerCase()) ||
    isAdminEmailOrHandle(formatted)
  ) {
    return null;
  }

  return formatted;
}
