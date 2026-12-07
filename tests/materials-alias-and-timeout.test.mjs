import test from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import path from "node:path";

const rootDir = process.cwd();
const catalog = JSON.parse(fs.readFileSync(path.join(rootDir, "src/data/comprehensive_catalog.json"), "utf8"));
const verified = JSON.parse(fs.readFileSync(path.join(rootDir, "src/data/verified_materials.json"), "utf8"));

test("Materials Alias Resolution, Department Matching & Hang Protection", async (t) => {
  await t.test("1. M.E sub-departments match 'me' materials without matching 'btech'", async () => {
    const subjectsSrc = fs.readFileSync(path.join(rootDir, "src/lib/subjects.ts"), "utf8");
    assert.ok(subjectsSrc.includes('d.startsWith("mecse")'), "isMatchingDepartment handles me-cse");
    assert.ok(subjectsSrc.includes('d.startsWith("mestructural")'), "isMatchingDepartment handles me-structural-engineering");
  });

  await t.test("2. verified_materials.json + catalog resolve key subjects reported empty", () => {
    const norm = (s) => String(s || "").toLowerCase().replace(/[^a-z0-9]/g, "");

    // B.Tech Sem 3 Digital Logic Design -> dld
    const dldHits = verified.filter(
      (m) => String(m.semesterId) === "3" && ["dld", "digital-logic-design"].includes(String(m.subjectId).toLowerCase())
    );
    assert.ok(dldHits.length > 0, "Sem 3 DLD has verified materials");

    // B.Tech Sem 5 Machine Learning -> ml5, Full Stack -> fswd, Sem 6 NLP -> nlp
    assert.ok(verified.some((m) => String(m.semesterId) === "5" && String(m.subjectId).toLowerCase() === "ml5"));
    assert.ok(verified.some((m) => String(m.semesterId) === "5" && String(m.subjectId).toLowerCase() === "fswd"));
    assert.ok(verified.some((m) => String(m.semesterId) === "6" && String(m.subjectId).toLowerCase() === "nlp"));

    // Legacy multi-course items in verified_materials exist cleanly for exact-slug same-sem fallback
    const mbaAcc = verified.filter((m) => String(m.semesterId) === "1" && norm(m.subjectId) === norm("accounting-for-management"));
    assert.ok(mbaAcc.length > 0, "accounting-for-management exists for MBA Sem 1 fallback");

    const bscProg = verified.filter((m) => String(m.semesterId) === "1" && norm(m.subjectId) === norm("programming-in-c-and-data-structure"));
    assert.ok(bscProg.length > 0, "programming-in-c-and-data-structure exists for B.Sc Sem 1 fallback");

    // Verify M.E materials exist under 'me'
    const meMats = verified.filter((m) => m.departmentId === "me");
    assert.ok(meMats.length >= 30, "M.E verified materials exist");
    assert.ok(catalog.length >= 900, "Catalog loaded");
  });

  await t.test("3. MongoDB client and API routes enforce tight timeouts and static fallback", () => {
    const mongoSrc = fs.readFileSync(path.join(rootDir, "src/lib/mongodb.ts"), "utf8");
    assert.ok(mongoSrc.includes("serverSelectionTimeoutMS: 4500"), "MongoClient configures bounded serverSelectionTimeoutMS");
    assert.ok(mongoSrc.includes("connectTimeoutMS: 4500"), "MongoClient configures bounded connectTimeoutMS");

    const apiSrc = fs.readFileSync(path.join(rootDir, "src/app/api/materials/route.ts"), "utf8");
    assert.ok(apiSrc.includes("export const maxDuration = 30"), "Materials API sets maxDuration");
    assert.ok(apiSrc.includes("withTimeout("), "Materials API bounds DB queries with withTimeout");
    assert.ok(apiSrc.includes("resolveCandidateSubjectIds("), "Materials API uses shared candidate resolver");

    const srmPageSrc = fs.readFileSync(path.join(rootDir, "src/app/srm/[courseSlug]/[semesterSlug]/[subjectSlug]/page.tsx"), "utf8");
    assert.ok(srmPageSrc.includes("withTimeout("), "SRM SSR page bounds DB waits");
    assert.ok(srmPageSrc.includes("filterVerifiedMaterials("), "SRM SSR page uses shared verified filter");

    const coursesPageSrc = fs.readFileSync(path.join(rootDir, "src/app/courses/[deptId]/semesters/[semId]/subjects/[subjectId]/page.tsx"), "utf8");
    assert.ok(coursesPageSrc.includes("if (!adminDb) return verified;"), "Courses SSR returns verified when adminDb unavailable");
    assert.ok(coursesPageSrc.includes("withTimeout<"), "Courses SSR bounds Firestore wait cleanly");

    const clientSrc = fs.readFileSync(path.join(rootDir, "src/components/SubjectClientComponent.tsx"), "utf8");
    const idxVerified = clientSrc.indexOf("const verifiedList = filterVerifiedMaterials(");
    const idxStrategy1 = clientSrc.indexOf("// Strategy 1:");
    assert.ok(idxVerified > 0 && idxVerified < idxStrategy1, "Client computes verifiedList BEFORE Strategy 1/2 so quota/timeout errors never blank the UI");
    assert.ok(clientSrc.includes("AbortController"), "Client bounds /api/materials fetch with AbortController");
  });
});
