import test from "node:test";
import assert from "node:assert/strict";
import {
  formatContributorDisplayName,
  resolveContributorCreditName,
} from "../src/lib/contributorAttribution.ts";

test("Contributor Attribution & Card Credit Display", async (t) => {
  await t.test("shows formatted contributor name for approved non-admin uploads", () => {
    assert.equal(
      resolveContributorCreditName({
        status: "approved",
        uploadedBy: "contributor",
        uploaderName: "rahul sharma",
      }),
      "Rahul Sharma"
    );

    assert.equal(
      resolveContributorCreditName({
        status: "approved",
        uploadedBy: "contributor",
        creatorName: "priya.nair@srmist.edu.in",
      }),
      "Priya Nair"
    );
  });

  await t.test("never shows contributor credit for pending or rejected materials", () => {
    assert.equal(
      resolveContributorCreditName({
        status: "pending",
        uploadedBy: "contributor",
        uploaderName: "Rahul Sharma",
      }),
      null
    );
    assert.equal(
      resolveContributorCreditName({
        status: "rejected",
        uploadedBy: "contributor",
        uploaderName: "Rahul Sharma",
      }),
      null
    );
  });

  await t.test("excludes admin uploads, admin emails, and generic/system placeholder names", () => {
    assert.equal(
      resolveContributorCreditName({
        status: "approved",
        uploadedBy: "admin",
        uploaderName: "Mohamed Sajid",
      }),
      null
    );

    assert.equal(
      resolveContributorCreditName({
        status: "approved",
        uploaderEmail: "mohamedsajid.sa@gmail.com",
        uploaderName: "Mohamed Sajid",
      }),
      null
    );

    for (const placeholder of [
      "Paperino Admin",
      "Admin",
      "System",
      "Paperino Verified Contributor",
      "Contributor",
      "Student",
    ]) {
      assert.equal(
        resolveContributorCreditName({
          status: "approved",
          uploaderName: placeholder,
        }),
        null
      );
    }
  });

  await t.test("formats display names cleanly from raw handles", () => {
    assert.equal(formatContributorDisplayName("aakash_verma-01@gmail.com"), "Aakash Verma 01");
    assert.equal(formatContributorDisplayName("  SNEHA REDDY "), "Sneha Reddy");
  });
});
