import { test, describe } from "node:test";
import assert from "node:assert/strict";
import {
  getStartOfTodayIST,
  getISTDateKey,
  isRegisteredAuthUser,
  isAuthUserActiveSince,
  aggregateDailyActiveUserCount,
} from "../src/lib/analyticsUtils.ts";

describe("Paperino Analytics — IST 12 AM Reset & Registered User Counting", () => {
  describe("1. IST Day Boundary & 12:00 AM Reset (getStartOfTodayIST / getISTDateKey)", () => {
    test("uses Nov 30 IST boundary just before 12:00 AM IST (23:59:59 IST)", () => {
      const justBeforeMidnightIST = new Date("2026-11-30T18:29:59.000Z");
      assert.equal(getISTDateKey(justBeforeMidnightIST), "2026-11-30");
      assert.equal(
        getStartOfTodayIST(justBeforeMidnightIST).toISOString(),
        "2026-11-29T18:30:00.000Z"
      );
    });

    test("resets cleanly at exact 12:00:00 AM IST to the new calendar day", () => {
      const exactMidnightIST = new Date("2026-11-30T18:30:00.000Z");
      assert.equal(getISTDateKey(exactMidnightIST), "2026-12-01");
      assert.equal(
        getStartOfTodayIST(exactMidnightIST).toISOString(),
        "2026-11-30T18:30:00.000Z"
      );
    });

    test("early morning IST (06:56 AM IST) still anchors to 12:00 AM IST today, not rolling 24h", () => {
      const morningIST = new Date("2026-12-01T01:26:30.000Z");
      assert.equal(getISTDateKey(morningIST), "2026-12-01");
      assert.equal(
        getStartOfTodayIST(morningIST).toISOString(),
        "2026-11-30T18:30:00.000Z"
      );
    });
  });

  describe("2. Registered User Filtering (isRegisteredAuthUser)", () => {
    test("includes users with email or OAuth provider", () => {
      assert.equal(isRegisteredAuthUser({ email: "student@srmist.edu.in" }), true);
      assert.equal(isRegisteredAuthUser({ email: null, providerData: [{ providerId: "google.com" }] }), true);
    });

    test("excludes anonymous / test probe accounts without email or providerData", () => {
      assert.equal(isRegisteredAuthUser({ email: null, providerData: [] }), false);
      assert.equal(isRegisteredAuthUser({ email: "", providerData: [] }), false);
    });
  });

  describe("3. Multi-Source DAU Deduplication (aggregateDailyActiveUserCount)", () => {
    test("deduplicates overlapping UIDs and ignores GUEST / blank entries", () => {
      const count = aggregateDailyActiveUserCount({
        requestingAdminUid: "admin_1",
        loginUids: ["admin_1", "u1", "u2"],
        downloadUids: ["u2", "u3", "GUEST", ""],
        challengeUids: ["u3", "u4"],
        authTodayUids: ["u1", "u5"],
      });
      assert.equal(count, 6); // admin_1, u1, u2, u3, u4, u5
    });
  });

  describe("4. Auth Activity Detection (isAuthUserActiveSince)", () => {
    const startOfTodayIST = new Date("2026-12-01T18:30:00.000Z");

    test("counts returning users whose token refreshed today even when lastSignInTime was earlier", () => {
      assert.equal(
        isAuthUserActiveSince(
          {
            lastSignInTime: "2026-11-28T10:00:00.000Z",
            lastRefreshTime: "2026-12-02T15:30:00.000Z",
            creationTime: "2026-10-01T10:00:00.000Z",
          },
          startOfTodayIST
        ),
        true
      );
    });

    test("excludes users active only before today's 12:00 AM IST reset", () => {
      assert.equal(
        isAuthUserActiveSince(
          {
            lastSignInTime: "2026-12-01T18:20:00.000Z",
            lastRefreshTime: "2026-12-01T18:29:59.000Z",
            creationTime: "2026-11-15T10:00:00.000Z",
          },
          startOfTodayIST
        ),
        false
      );
    });
  });
});
