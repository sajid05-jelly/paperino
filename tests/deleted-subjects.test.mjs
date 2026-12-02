import { test, describe } from "node:test";
import assert from "node:assert/strict";
import {
  isSubjectDeleted,
  LEGACY_GLOBAL_DELETED_IDS,
} from "../src/lib/deletedSubjects.ts";

describe("Paperino — Permanent Deleted Subject Filtering", () => {
  test("1. Excludes subject matched by composite key (dept_sem_id)", () => {
    const deletedKeys = ["btech_7_smart-sensor-systems", "me-se_3_advanced-concrete-technology"];

    assert.equal(
      isSubjectDeleted(
        { id: "smart-sensor-systems", departmentId: "btech", semesterId: "7" },
        [],
        deletedKeys
      ),
      true
    );
    assert.equal(
      isSubjectDeleted(
        { id: "advanced-concrete-technology", departmentId: "me-se", semesterId: "3" },
        [],
        deletedKeys
      ),
      true
    );
  });

  test("2. Preserves sibling subject with the same ID in a different semester", () => {
    const deletedKeys = ["me-se_3_advanced-concrete-technology"];
    assert.equal(
      isSubjectDeleted(
        { id: "advanced-concrete-technology", departmentId: "me-se", semesterId: "2" },
        [],
        deletedKeys
      ),
      false
    );
  });

  test("3. Excludes legacy globally deleted subject IDs", () => {
    assert.equal(
      isSubjectDeleted(
        { id: "software-defined-networks", departmentId: "btech", semesterId: "7" },
        LEGACY_GLOBAL_DELETED_IDS,
        []
      ),
      true
    );
    assert.equal(
      isSubjectDeleted(
        { id: "microbio3", departmentId: "btech", semesterId: "3" },
        LEGACY_GLOBAL_DELETED_IDS,
        []
      ),
      true
    );
  });

  test("4. Normalizes uppercase / whitespace inputs cleanly", () => {
    assert.equal(
      isSubjectDeleted(
        { id: " Smart-Sensor-Systems ", departmentId: "BTECH", semesterId: 7 },
        [],
        ["btech_7_smart-sensor-systems"]
      ),
      true
    );
  });

  test("5. Keeps active subjects visible when not in deleted tombstones", () => {
    assert.equal(
      isSubjectDeleted(
        { id: "software-defined-network", departmentId: "btech", semesterId: "7" },
        LEGACY_GLOBAL_DELETED_IDS,
        ["btech_7_smart-sensor-systems"]
      ),
      false
    );
  });
});
