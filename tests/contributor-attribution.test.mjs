import test from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import path from "node:path";
import {
  formatContributorDisplayName,
  resolveContributorCreditName,
  sanitizePublicMaterialAttribution,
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

  await t.test("never shows admin email handles/prefixes even if uploadedBy or uploaderEmail is omitted", () => {
    for (const handle of [
      "mohamedsajid.sa",
      "Mohamedsajid Sa",
      "Mohamedsajid S",
      "Mohamed Sajid",
      "sudharajsekar2005",
      "Sudha Rajsekar",
      "admin.paperinoirfan27",
      "gameplayitlife",
    ]) {
      assert.equal(
        resolveContributorCreditName({
          status: "approved",
          creatorName: handle,
        }),
        null,
        `Expected null for admin handle: ${handle}`
      );
    }

    const sanitizedAdmin = sanitizePublicMaterialAttribution({
      id: "m_admin",
      status: "approved",
      uploaderEmail: "mohamedsajid.sa@gmail.com",
      uploaderName: "Mohamedsajid S",
      creatorName: "Mohamedsajid S",
    });
    assert.equal(sanitizedAdmin.uploadedBy, "admin");
    assert.equal(sanitizedAdmin.uploaderName, null);
    assert.equal(sanitizedAdmin.creatorName, "Paperino Admin");
    assert.equal("uploaderEmail" in sanitizedAdmin, false);
    assert.equal(resolveContributorCreditName(sanitizedAdmin), null);

    const sanitizedUser = sanitizePublicMaterialAttribution({
      id: "m_user",
      status: "approved",
      uploadedBy: "contributor",
      uploaderEmail: "student123@srmist.edu.in",
      uploaderName: "Ananya Krishnan",
      creatorName: "Ananya Krishnan",
    });
    assert.equal(resolveContributorCreditName(sanitizedUser), "Ananya Krishnan");
    assert.equal("uploaderEmail" in sanitizedUser, false);
  });

  await t.test("verified_materials.json contains zero personal admin creator names", () => {
    const verified = JSON.parse(
      fs.readFileSync(path.join(process.cwd(), "src/data/verified_materials.json"), "utf8")
    );
    const leaked = verified.filter((m) => resolveContributorCreditName({ status: "approved", ...m }) !== null);
    assert.equal(leaked.length, 0, "Expected 0 verified_materials items to resolve an admin name");
  });
});
