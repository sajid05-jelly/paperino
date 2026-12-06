export const SYNC_PLAN_SESSION_TTL_MS = 30 * 60 * 1000; // 30 minutes per browser session

export function shouldRunClientPlanSync(
  lastSyncedAtMs: number | string | null | undefined,
  nowMs: number = Date.now(),
  ttlMs: number = SYNC_PLAN_SESSION_TTL_MS
): boolean {
  const parsed = typeof lastSyncedAtMs === "string" ? parseInt(lastSyncedAtMs, 10) : Number(lastSyncedAtMs);
  if (!Number.isFinite(parsed) || parsed <= 0) return true;
  return nowMs - parsed >= ttlMs;
}

/**
 * Compares existing Firestore user profile fields against incoming sync-plan values
 * so no-op page loads do NOT burn unnecessary Firestore writes.
 */
export function hasSyncProfileChanges(
  existingDoc: Record<string, any> | null | undefined,
  nextPayload: Record<string, any>
): boolean {
  if (!existingDoc) return true;

  const keysToCompare = [
    "email",
    "plan",
    "role",
    "isContributorPlus",
    "uploads",
    "approvedUploads",
    "contributionPoints",
    "paperinoAvatar",
    "avatarFrame",
    "avatarCompanion",
    "theme",
  ];

  for (const key of keysToCompare) {
    if (!(key in nextPayload)) continue;
    const prevVal = existingDoc[key] ?? null;
    const nextVal = nextPayload[key] ?? null;
    if (prevVal !== nextVal) {
      return true;
    }
  }

  return false;
}
