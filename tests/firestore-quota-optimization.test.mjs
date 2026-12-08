import test from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import path from "node:path";
import {
  SYNC_PLAN_SESSION_TTL_MS,
  shouldRunClientPlanSync,
  hasSyncProfileChanges,
} from "../src/lib/syncPlanUtils.ts";

test("Firestore Quota Optimization Guardrails", async (t) => {
  await t.test("1. Client sync-plan is throttled for 30 minutes per session", () => {
    const now = 1_700_000_000_000;
    assert.equal(shouldRunClientPlanSync(null, now), true);
    assert.equal(shouldRunClientPlanSync(undefined, now), true);
    assert.equal(shouldRunClientPlanSync("0", now), true);
    assert.equal(shouldRunClientPlanSync(String(now - 5 * 60 * 1000), now), false);
    assert.equal(shouldRunClientPlanSync(String(now - SYNC_PLAN_SESSION_TTL_MS + 1000), now), false);
    assert.equal(shouldRunClientPlanSync(String(now - SYNC_PLAN_SESSION_TTL_MS), now), true);
  });

  await t.test("2. Server sync-plan skips no-op Firestore writes when profile is unchanged", () => {
    const existing = {
      email: "student@srmist.edu.in",
      plan: "plus",
      role: "student",
      isContributorPlus: true,
      uploads: 12,
      approvedUploads: 12,
      contributionPoints: 120,
      paperinoAvatar: "cyber-cat",
      avatarFrame: "neon-ring",
      theme: "cosmic-violet",
    };

    assert.equal(
      hasSyncProfileChanges(existing, {
        email: "student@srmist.edu.in",
        plan: "plus",
        isContributorPlus: true,
        uploads: 12,
        approvedUploads: 12,
        contributionPoints: 120,
        paperinoAvatar: "cyber-cat",
        avatarFrame: "neon-ring",
        theme: "cosmic-violet",
      }),
      false
    );

    assert.equal(
      hasSyncProfileChanges(existing, {
        ...existing,
        plan: "pro",
      }),
      true
    );

    assert.equal(
      hasSyncProfileChanges(existing, {
        ...existing,
        uploads: 13,
      }),
      true
    );

    assert.equal(hasSyncProfileChanges(null, existing), true);
  });

  await t.test("3. High-traffic routes use cached / MongoDB paths before Firestore", () => {
    const coursesPage = fs.readFileSync(
      path.resolve(process.cwd(), "src/app/courses/page.tsx"),
      "utf8"
    );
    const materialsList = fs.readFileSync(
      path.resolve(process.cwd(), "src/components/MaterialsList.tsx"),
      "utf8"
    );
    const authCtx = fs.readFileSync(
      path.resolve(process.cwd(), "src/context/AuthContext.tsx"),
      "utf8"
    );
    const syncPlanRoute = fs.readFileSync(
      path.resolve(process.cwd(), "src/app/api/user/sync-plan/route.ts"),
      "utf8"
    );

    assert.ok(coursesPage.includes("refreshSubjects(false)"));
    assert.ok(materialsList.includes("/api/materials?"));
    assert.ok(authCtx.includes("shouldRunClientPlanSync"));
    assert.ok(syncPlanRoute.includes("countDocuments"));
    assert.ok(syncPlanRoute.includes("hasSyncProfileChanges"));
  });

  await t.test("4. Dynamic subject/department stores try MongoDB before Firestore fallback", () => {
    const dynStore = fs.readFileSync(
      path.resolve(process.cwd(), "src/lib/dynamicSubjectsStore.ts"),
      "utf8"
    );
    const unifiedData = fs.readFileSync(
      path.resolve(process.cwd(), "src/lib/unifiedSubjectData.ts"),
      "utf8"
    );
    const materialCounts = fs.readFileSync(
      path.resolve(process.cwd(), "src/app/api/stats/material-counts/route.ts"),
      "utf8"
    );
    const materialsRoute = fs.readFileSync(
      path.resolve(process.cwd(), "src/app/api/materials/route.ts"),
      "utf8"
    );

    assert.ok(dynStore.includes("if (!loadedFromMongo && adminDb)"));
    assert.ok(unifiedData.includes("if (!loadedFromMongo && adminDb)"));
    assert.ok(materialCounts.includes("CACHE_TTL_MS"));
    assert.ok(materialCounts.includes("Vercel-CDN-Cache-Control"));
    assert.ok(materialsRoute.includes('? "mongodb"'));
  });
});
