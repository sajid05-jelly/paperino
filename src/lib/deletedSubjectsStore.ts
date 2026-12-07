import { adminDb } from "@/lib/firebase-admin";
import {
  DeletedSubjectsState,
  LEGACY_GLOBAL_DELETED_IDS,
} from "@/lib/deletedSubjects";

export type { DeletedSubjectsState };

let cachedDeletedState: DeletedSubjectsState | null = null;
let cachedAt = 0;
const DELETED_CACHE_TTL_MS = 5 * 60 * 1000;

export function invalidateDeletedSubjectsCache() {
  cachedDeletedState = null;
  cachedAt = 0;
}

export async function getDeletedSubjectsState(): Promise<DeletedSubjectsState> {
  const now = Date.now();
  if (cachedDeletedState && now - cachedAt < DELETED_CACHE_TTL_MS) {
    return cachedDeletedState;
  }

  if (!adminDb) {
    return { deletedIds: [...LEGACY_GLOBAL_DELETED_IDS], deletedKeys: [] };
  }

  try {
    const snap = await adminDb.collection("platform_settings").doc("deleted_subjects").get();
    const data = snap.exists ? snap.data() || {} : {};
    const deletedIds = Array.isArray(data.deletedIds)
      ? data.deletedIds.map((x: any) => String(x).toLowerCase().trim()).filter(Boolean)
      : [];
    const deletedKeys = Array.isArray(data.deletedKeys)
      ? data.deletedKeys.map((x: any) => String(x).toLowerCase().trim()).filter(Boolean)
      : [];

    const state: DeletedSubjectsState = { deletedIds, deletedKeys };
    cachedDeletedState = state;
    cachedAt = now;
    return state;
  } catch (err) {
    console.warn("[deletedSubjectsStore] Failed to fetch deleted_subjects:", err);
    return (
      cachedDeletedState || {
        deletedIds: [...LEGACY_GLOBAL_DELETED_IDS],
        deletedKeys: [],
      }
    );
  }
}
