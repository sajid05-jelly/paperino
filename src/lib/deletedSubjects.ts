export interface DeletedSubjectsState {
  deletedIds: string[];
  deletedKeys: string[];
}

export const LEGACY_GLOBAL_DELETED_IDS = [
  "microbio3",
  "software-defined-networks",
  "smart-sensor-systems",
];

/**
 * Pure helper to determine whether a subject has been deleted by an admin.
 * Checks exact composite keys (`${deptId}_${semId}_${id}`) as well as legacy global IDs.
 */
export function isSubjectDeleted(
  subject: { id: string; departmentId?: string; semesterId?: string | number },
  deletedIds: Iterable<string> = [],
  deletedKeys: Iterable<string> = []
): boolean {
  const cleanId = String(subject.id || "").toLowerCase().trim();
  if (!cleanId) return false;

  const deptId = String(subject.departmentId || "btech").toLowerCase().trim();
  const semId = String(subject.semesterId || "1").trim();
  const compositeKey = `${deptId}_${semId}_${cleanId}`;

  const keySet = new Set(Array.from(deletedKeys, (k) => String(k).toLowerCase().trim()));
  if (keySet.has(compositeKey)) {
    return true;
  }

  const idSet = new Set(Array.from(deletedIds, (id) => String(id).toLowerCase().trim()));
  if (idSet.has(cleanId)) {
    return true;
  }

  return false;
}
