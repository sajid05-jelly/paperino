import { test, describe } from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import path from "node:path";
import {
  ARENA_GAME_IDS,
  GAME_INFO,
  SANTA_SPRINT_GAME_ID,
  calculateSantaSprintScore,
  formatSprintClock,
} from "../src/lib/challengeUtils.ts";
import {
  CHIMNEY_BULBS,
  generateGate1Puzzle,
  generateGate2Sequence,
  generateGate3Puzzle,
  generateGate4Puzzle,
  generateGate5Puzzle,
  generateSantaSprintRun,
} from "../src/lib/santaSprintEngine.ts";

describe("Santa's Sleigh Flight: The 5-Gate Brain Sprint Verification", () => {
  test("1. Replaces legacy games cleanly and exports single sprint metadata", () => {
    assert.equal(SANTA_SPRINT_GAME_ID, "santas-sleigh-flight");
    assert.deepEqual(ARENA_GAME_IDS, ["santas-sleigh-flight"]);
    const info = GAME_INFO[SANTA_SPRINT_GAME_ID];
    assert.ok(info.name.includes("Santa's Sleigh Flight"));

    const rootDir = process.cwd();
    const legacyDirExists = fs.existsSync(path.join(rootDir, "src/app/weekly-challenges/bug-hunter"));
    const legacyArenaExists = fs.existsSync(path.join(rootDir, "src/lib/arenaPuzzles.ts"));
    assert.equal(legacyDirExists, false, "Legacy 14 game routes must be removed");
    assert.equal(legacyArenaExists, false, "Legacy arenaPuzzles.ts must be removed");
  });

  test("2. Gate 1 (Odd Elf Out) randomizes index 0..15 across 16 cells", () => {
    const seen = new Set();
    for (let i = 0; i < 40; i++) {
      const g1 = generateGate1Puzzle();
      assert.equal(g1.totalCells, 16);
      assert.ok(g1.oddIndex >= 0 && g1.oddIndex < 16);
      seen.add(g1.oddIndex);
    }
    assert.ok(seen.size >= 4, "Odd cell index randomizes cleanly across plays");
  });

  test("3. Gate 2 (Chimney Light Sequence) produces valid 4-step sequences from 5 bulbs", () => {
    assert.equal(CHIMNEY_BULBS.length, 5);
    const validIds = new Set(CHIMNEY_BULBS.map((b) => b.id));
    for (let i = 0; i < 50; i++) {
      const g2 = generateGate2Sequence();
      assert.equal(g2.sequence.length, 4);
      g2.sequence.forEach((b) => assert.ok(validIds.has(b)));
      assert.ok(new Set(g2.sequence).size >= 2);
    }
  });

  test("4. Gate 3 (Sleigh Weight Balance) generates mathematically exact solvable crate options", () => {
    for (let i = 0; i < 100; i++) {
      const g3 = generateGate3Puzzle();
      assert.equal(g3.leftItems[0].weight + g3.leftItems[1].weight, g3.targetTotal);
      assert.equal(g3.rightKnown.weight + g3.answerWeight, g3.targetTotal);
      assert.ok(g3.answerWeight >= 1);
      assert.equal(g3.options.length, 4);
      assert.equal(new Set(g3.options).size, 4, "All 4 options must be distinct");
      assert.ok(g3.options.includes(g3.answerWeight), "Exact balance weight must be included");
    }
  });

  test("5. Gate 4 (Foggy Rudolph Path) enforces Stroop same/opposite direction over 3 rounds", () => {
    const opp = { up: "down", down: "up", left: "right", right: "left" };
    for (let i = 0; i < 50; i++) {
      const g4 = generateGate4Puzzle();
      assert.equal(g4.rounds.length, 3);
      for (const r of g4.rounds) {
        if (r.color === "green") {
          assert.equal(r.expectedDir, r.arrowDir);
        } else {
          assert.equal(r.expectedDir, opp[r.arrowDir]);
        }
      }
    }
  });

  test("6. Gate 5 (North Pole Gift Defuse) places all 4 colors with 2 unambiguous clues", () => {
    for (let i = 0; i < 100; i++) {
      const g5 = generateGate5Puzzle();
      assert.equal(g5.wires.length, 4);
      assert.deepEqual(
        g5.wires.map((w) => w.id).sort(),
        ["blue", "gold", "green", "red"]
      );
      assert.ok(g5.wires.some((w) => w.id === g5.safeWire));
      assert.equal(g5.clues.length, 2);
      assert.ok(g5.clues[0].length > 5 && g5.clues[1].length > 5);
    }
  });

  test("7. Time-based scoring formula and centisecond HUD formatter match spec", () => {
    // 1200 - (15.5 * 20) - (1 * 40) = 1200 - 310 - 40 = 850
    assert.equal(calculateSantaSprintScore(15.5, 1), 850);
    // Floor at 150
    assert.equal(calculateSantaSprintScore(90, 5), 150);
    assert.equal(formatSprintClock(0), "00:00.00");
    assert.equal(formatSprintClock(65430), "01:05.43");
  });

  test("8. Challenge routes & Navbar enforce admin-only visibility and access control", () => {
    const rootDir = process.cwd();
    const navSrc = fs.readFileSync(path.join(rootDir, "src/components/Navbar.tsx"), "utf8");
    assert.ok(navSrc.includes("{isAdmin && (() =>"), "Navbar gates Challenges link behind isAdmin");

    const pageSrc = fs.readFileSync(path.join(rootDir, "src/app/weekly-challenges/page.tsx"), "utf8");
    assert.ok(pageSrc.includes("if (!user || !isAdmin)"), "Weekly Challenges page blocks non-admin access");

    const startSrc = fs.readFileSync(path.join(rootDir, "src/app/api/challenge-start/route.ts"), "utf8");
    assert.ok(startSrc.includes("if (!isAdminUser)"), "challenge-start rejects non-admins");

    const submitSrc = fs.readFileSync(path.join(rootDir, "src/app/api/challenge-submit/route.ts"), "utf8");
    assert.ok(submitSrc.includes("if (!isAdminUser)"), "challenge-submit rejects non-admins");

    const sprintSrc = fs.readFileSync(path.join(rootDir, "src/components/challenges/SantaSleighSprint.tsx"), "utf8");
    assert.ok(sprintSrc.includes('from "framer-motion"'), "Uses framer-motion spring physics");
    assert.ok(sprintSrc.includes("whileHover") && sprintSrc.includes("whileTap"), "Includes tactile hover/tap interactions");
    assert.ok(sprintSrc.includes("tabular-nums"), "Uses tabular-nums monospace timer");
    assert.equal(sprintSrc.includes("<Zap"), false, "No generic decorative Zap icon");
    assert.equal(sprintSrc.includes("<Sparkles"), false, "No generic decorative Sparkles icon");
    assert.equal(sprintSrc.includes("Santa&apos;s Sleigh Flight"), false, "Removes duplicate card title");
    assert.ok(pageSrc.includes("#07070B"), "Uses deep obsidian background surface");

    const run = generateSantaSprintRun();
    assert.ok(run.gate1 && run.gate2 && run.gate3 && run.gate4 && run.gate5);
  });
});
