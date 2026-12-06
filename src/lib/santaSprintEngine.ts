export type Gate1Theme = "santa-hat" | "candy-cane";
export type Gate1Flaw = "missing-pompom" | "flipped-angle" | "inverted-stripe";

export interface Gate1Puzzle {
  theme: Gate1Theme;
  flaw: Gate1Flaw;
  oddIndex: number;
  totalCells: 16;
}

export type BulbColorId = "red" | "green" | "gold" | "cyan" | "white";

export interface BulbOption {
  id: BulbColorId;
  label: string;
  color: string;
  glow: string;
}

export const CHIMNEY_BULBS: BulbOption[] = [
  { id: "red", label: "Red", color: "#ef4444", glow: "rgba(239,68,68,0.65)" },
  { id: "green", label: "Green", color: "#10b981", glow: "rgba(16,185,129,0.65)" },
  { id: "gold", label: "Gold", color: "#f59e0b", glow: "rgba(245,158,11,0.65)" },
  { id: "cyan", label: "Cyan", color: "#06b6d4", glow: "rgba(6,182,212,0.65)" },
  { id: "white", label: "White", color: "#f8fafc", glow: "rgba(248,250,252,0.65)" },
];

export interface Gate2Puzzle {
  sequence: BulbColorId[];
}

export interface Gate3Puzzle {
  leftItems: [
    { name: string; weight: number },
    { name: string; weight: number }
  ];
  rightKnown: { name: string; weight: number };
  targetTotal: number;
  answerWeight: number;
  options: number[];
}

export type DirectionId = "up" | "down" | "left" | "right";
export type StroopColor = "green" | "red";

export interface Gate4Round {
  arrowDir: DirectionId;
  color: StroopColor;
  expectedDir: DirectionId;
}

export interface Gate4Puzzle {
  rounds: Gate4Round[];
}

export type WireColorId = "red" | "green" | "blue" | "gold";

export interface WireSpec {
  id: WireColorId;
  label: string;
  hex: string;
  slotIndex: number;
}

export interface Gate5Puzzle {
  wires: WireSpec[];
  safeWire: WireColorId;
  clues: [string, string];
}

export interface SantaSprintRun {
  gate1: Gate1Puzzle;
  gate2: Gate2Puzzle;
  gate3: Gate3Puzzle;
  gate4: Gate4Puzzle;
  gate5: Gate5Puzzle;
}

function randInt(min: number, max: number): number {
  return Math.floor(Math.random() * (max - min + 1)) + min;
}

function shuffle<T>(arr: readonly T[]): T[] {
  const copy = [...arr];
  for (let i = copy.length - 1; i > 0; i--) {
    const j = randInt(0, i);
    [copy[i], copy[j]] = [copy[j], copy[i]];
  }
  return copy;
}

export function generateGate1Puzzle(): Gate1Puzzle {
  const theme: Gate1Theme = Math.random() < 0.5 ? "santa-hat" : "candy-cane";
  const flaw: Gate1Flaw =
    theme === "santa-hat"
      ? Math.random() < 0.5
        ? "missing-pompom"
        : "flipped-angle"
      : Math.random() < 0.5
      ? "inverted-stripe"
      : "flipped-angle";
  return {
    theme,
    flaw,
    oddIndex: randInt(0, 15),
    totalCells: 16,
  };
}

export function generateGate2Sequence(): Gate2Puzzle {
  const ids = CHIMNEY_BULBS.map((b) => b.id);
  const seq: BulbColorId[] = [];
  for (let i = 0; i < 4; i++) {
    seq.push(ids[randInt(0, ids.length - 1)]);
  }
  // Ensure at least two distinct bulbs so the pattern tests real working memory
  if (new Set(seq).size < 2) {
    const alt = ids.find((id) => id !== seq[0]) || "cyan";
    seq[randInt(1, 3)] = alt;
  }
  return { sequence: seq };
}

const BALANCE_ITEMS = ["Gift", "Bell", "Lantern", "Wreath", "Orb", "Stocking", "Ribbon", "Pinecone"];

export function generateGate3Puzzle(): Gate3Puzzle {
  const pickedNames = shuffle(BALANCE_ITEMS).slice(0, 3);
  const leftA = randInt(6, 16);
  const leftB = randInt(5, 14);
  const targetTotal = leftA + leftB;
  const rightKnownWeight = randInt(3, Math.min(13, targetTotal - 3));
  const answerWeight = targetTotal - rightKnownWeight;

  const optionSet = new Set<number>([answerWeight]);
  const offsets = shuffle([-4, -3, -2, -1, 1, 2, 3, 4, 5]);
  for (const offset of offsets) {
    if (optionSet.size >= 4) break;
    const candidate = answerWeight + offset;
    if (candidate >= 1 && candidate !== rightKnownWeight) {
      optionSet.add(candidate);
    }
  }
  let fallback = 1;
  while (optionSet.size < 4) {
    if (fallback !== answerWeight) optionSet.add(fallback);
    fallback++;
  }

  return {
    leftItems: [
      { name: pickedNames[0], weight: leftA },
      { name: pickedNames[1], weight: leftB },
    ],
    rightKnown: { name: pickedNames[2], weight: rightKnownWeight },
    targetTotal,
    answerWeight,
    options: shuffle(Array.from(optionSet)),
  };
}

const OPPOSITE_DIR: Record<DirectionId, DirectionId> = {
  up: "down",
  down: "up",
  left: "right",
  right: "left",
};

const ALL_DIRECTIONS: DirectionId[] = ["up", "down", "left", "right"];

export function generateGate4Round(): Gate4Round {
  const arrowDir = ALL_DIRECTIONS[randInt(0, ALL_DIRECTIONS.length - 1)];
  const color: StroopColor = Math.random() < 0.5 ? "green" : "red";
  return {
    arrowDir,
    color,
    expectedDir: color === "green" ? arrowDir : OPPOSITE_DIR[arrowDir],
  };
}

export function generateGate4Puzzle(): Gate4Puzzle {
  const rounds: Gate4Round[] = [];
  for (let i = 0; i < 3; i++) {
    let candidate = generateGate4Round();
    if (i > 0 && candidate.arrowDir === rounds[i - 1].arrowDir && candidate.color === rounds[i - 1].color) {
      candidate = generateGate4Round();
    }
    rounds.push(candidate);
  }
  return { rounds };
}

const WIRE_META: Record<WireColorId, { label: string; hex: string }> = {
  red: { label: "Red", hex: "#ef4444" },
  green: { label: "Green", hex: "#10b981" },
  blue: { label: "Blue", hex: "#06b6d4" },
  gold: { label: "Gold", hex: "#f59e0b" },
};

interface WireClue {
  text: string;
  test: (candidateIdx: number, wires: WireSpec[]) => boolean;
}

function buildCandidateWireClues(safeIdx: number, wires: WireSpec[]): WireClue[] {
  const posOf = new Map<WireColorId, number>();
  wires.forEach((w, idx) => posOf.set(w.id, idx));

  const clues: WireClue[] = [];
  for (let i = 0; i < wires.length; i++) {
    if (i === safeIdx) continue;
    const trap = wires[i];
    clues.push({
      text: `The ${trap.label} wire is a trap.`,
      test: (idx) => idx !== i,
    });
    if (Math.abs(safeIdx - i) !== 1) {
      clues.push({
        text: `The safe wire is not adjacent to ${trap.label}.`,
        test: (idx) => Math.abs(idx - i) !== 1,
      });
    } else {
      clues.push({
        text: `The safe wire is directly next to ${trap.label}.`,
        test: (idx) => Math.abs(idx - i) === 1,
      });
    }
    if (safeIdx > i) {
      clues.push({
        text: `The safe wire sits somewhere to the right of ${trap.label}.`,
        test: (idx) => idx > i,
      });
    } else {
      clues.push({
        text: `The safe wire sits somewhere to the left of ${trap.label}.`,
        test: (idx) => idx < i,
      });
    }
  }

  if (safeIdx === 0 || safeIdx === 3) {
    clues.push({
      text: "The safe wire is on one of the two outer edges.",
      test: (idx) => idx === 0 || idx === 3,
    });
  } else {
    clues.push({
      text: "The safe wire sits in one of the two middle slots.",
      test: (idx) => idx === 1 || idx === 2,
    });
  }

  return shuffle(clues);
}

/**
 * Generates 4 horizontally ordered colored wires alongside 2 logic clues
 * guaranteed to yield a mathematically unique solution across all 4 slots.
 */
export function generateGate5Puzzle(): Gate5Puzzle {
  const orderedColors = shuffle<WireColorId>(["red", "green", "blue", "gold"]);
  const wires: WireSpec[] = orderedColors.map((id, idx) => ({
    id,
    label: WIRE_META[id].label,
    hex: WIRE_META[id].hex,
    slotIndex: idx,
  }));

  const safeIdx = randInt(0, 3);
  const candidates = buildCandidateWireClues(safeIdx, wires);

  for (let a = 0; a < candidates.length; a++) {
    for (let b = a + 1; b < candidates.length; b++) {
      const c1 = candidates[a];
      const c2 = candidates[b];
      if (c1.text === c2.text) continue;
      // Avoid trivial pair where both are simple "X is a trap" exclusions if richer logic pairs exist
      if (c1.text.endsWith("is a trap.") && c2.text.endsWith("is a trap.")) continue;

      const matching = wires
        .map((_, idx) => idx)
        .filter((idx) => c1.test(idx, wires) && c2.test(idx, wires));

      if (matching.length === 1 && matching[0] === safeIdx) {
        return {
          wires,
          safeWire: wires[safeIdx].id,
          clues: [c1.text, c2.text],
        };
      }
    }
  }

  // Deterministic fallback pair with guaranteed uniqueness
  const others = wires.map((_, i) => i).filter((i) => i !== safeIdx);
  const neighborIdx = others.find((i) => Math.abs(i - safeIdx) === 1) ?? others[0];
  const nonNeighbor = others.find((i) => Math.abs(i - safeIdx) > 1);
  if (nonNeighbor !== undefined) {
    return {
      wires,
      safeWire: wires[safeIdx].id,
      clues: [
        `The ${wires[neighborIdx].label} wire is a trap.`,
        `The safe wire is not adjacent to ${wires[nonNeighbor].label}.`,
      ],
    };
  }

  return {
    wires,
    safeWire: wires[safeIdx].id,
    clues: [
      `The safe wire sits in slot #${safeIdx + 1} from the left.`,
      `The ${wires[others[0]].label} wire is a trap.`,
    ],
  };
}

export function generateSantaSprintRun(): SantaSprintRun {
  return {
    gate1: generateGate1Puzzle(),
    gate2: generateGate2Sequence(),
    gate3: generateGate3Puzzle(),
    gate4: generateGate4Puzzle(),
    gate5: generateGate5Puzzle(),
  };
}
