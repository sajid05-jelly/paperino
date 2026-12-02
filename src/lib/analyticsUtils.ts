/**
 * Shared IST (Asia/Kolkata, UTC+05:30) day-boundary and analytics aggregation helpers.
 * Ensures Daily Active Users strictly reflect the current calendar day (12:00 AM to 11:59:59 PM IST)
 * and reset cleanly at 12:00 AM IST regardless of server or browser timezone.
 */

const IST_OFFSET_MS = 5.5 * 60 * 60 * 1000;

/**
 * Returns the UTC Date corresponding to 12:00:00.000 AM IST for the calendar day of `now`.
 */
export function getStartOfTodayIST(now: Date = new Date()): Date {
  const istShifted = new Date(now.getTime() + IST_OFFSET_MS);
  istShifted.setUTCHours(0, 0, 0, 0);
  return new Date(istShifted.getTime() - IST_OFFSET_MS);
}

/**
 * Returns the YYYY-MM-DD calendar date key in IST for the given Date.
 */
export function getISTDateKey(date: Date = new Date()): string {
  const istShifted = new Date(date.getTime() + IST_OFFSET_MS);
  return istShifted.toISOString().split("T")[0];
}

/**
 * Returns true if a Firebase Auth user is a real registered account (has email or linked auth provider).
 * Excludes anonymous / internal probe sessions.
 */
export function isRegisteredAuthUser(user: {
  email?: string | null;
  providerData?: Array<unknown> | null;
}): boolean {
  if (!user) return false;
  return Boolean(
    (typeof user.email === "string" && user.email.trim().length > 0) ||
      (Array.isArray(user.providerData) && user.providerData.length > 0)
  );
}

/**
 * Checks whether a Firebase Auth record shows activity (initial sign-in, token refresh, or account creation)
 * on or after `sinceDate`. Checking `lastRefreshTime` captures returning users who already had an active session.
 */
export function isAuthUserActiveSince(
  metadata: {
    lastSignInTime?: string | null;
    lastRefreshTime?: string | null;
    creationTime?: string | null;
  } | null | undefined,
  sinceDate: Date
): boolean {
  if (!metadata) return false;
  const timestamps = [metadata.lastSignInTime, metadata.lastRefreshTime, metadata.creationTime];
  return timestamps.some((raw) => {
    if (!raw) return false;
    const d = new Date(raw);
    return !isNaN(d.getTime()) && d >= sinceDate;
  });
}

/**
 * Computes deduplicated Daily Active Users count from multi-source UID sets strictly within today's IST day.
 */
export function aggregateDailyActiveUserCount(sources: {
  requestingAdminUid?: string | null;
  loginUids?: string[];
  downloadUids?: string[];
  challengeUids?: string[];
  authTodayUids?: string[];
}): number {
  const activeSet = new Set<string>();
  const addValidUid = (uid?: string | null) => {
    if (!uid || typeof uid !== "string") return;
    const clean = uid.trim();
    if (!clean || clean.toUpperCase() === "GUEST") return;
    activeSet.add(clean);
  };

  addValidUid(sources.requestingAdminUid);
  sources.loginUids?.forEach(addValidUid);
  sources.downloadUids?.forEach(addValidUid);
  sources.challengeUids?.forEach(addValidUid);
  sources.authTodayUids?.forEach(addValidUid);

  return activeSet.size;
}
