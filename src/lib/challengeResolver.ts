// src/lib/challengeResolver.ts
import { adminDb } from '@/lib/firebase-admin';

let cachedConfigData: Record<string, any> | null = null;
let cachedConfigTimestamp = 0;
const CONFIG_CACHE_TTL_MS = 60 * 1000;

export async function getWeeklyChallengesConfigFast(timeoutMs = 1800): Promise<Record<string, any> | null> {
  const now = Date.now();
  if (cachedConfigData && now - cachedConfigTimestamp < CONFIG_CACHE_TTL_MS) {
    return cachedConfigData;
  }
  if (!adminDb) return cachedConfigData;

  try {
    const snap = await Promise.race([
      adminDb.collection('settings').doc('weeklyChallenges').get(),
      new Promise<null>((resolve) => setTimeout(() => resolve(null), timeoutMs)),
    ]);
    if (snap && snap.exists) {
      cachedConfigData = snap.data() ?? {};
      cachedConfigTimestamp = Date.now();
      return cachedConfigData;
    }
  } catch (error) {
    console.warn("challengeResolver: Failed to read settings, using fallback", error);
  }
  return cachedConfigData;
}

/**
 * Returns the canonical challenge identifier for a given game based on the
 * current admin configuration. This identifier is used for all challengeId
 * fields and deterministic result document IDs.
 */
export async function getCanonicalChallengeId(
  gameId: string,
  _authUser?: any,
  prefetchedConfig?: Record<string, any> | null
): Promise<string> {
  const now = new Date();
  const challengeDate = now.toISOString().split('T')[0];
  let challengeId = `${gameId}-${challengeDate}`; // Default fallback

  const cfg = prefetchedConfig !== undefined ? prefetchedConfig : await getWeeklyChallengesConfigFast();
  if (cfg?.currentWeek) {
    challengeId = `${gameId}-${cfg.currentWeek}`;
  }

  return challengeId;
}
