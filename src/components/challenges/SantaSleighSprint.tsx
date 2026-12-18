"use client";

import React, { useCallback, useEffect, useRef, useState } from "react";
import { AnimatePresence, motion } from "framer-motion";
import {
  AlertTriangle,
  ArrowDown,
  ArrowLeft,
  ArrowRight,
  ArrowUp,
  Award,
  Clock,
  Compass,
  Eye,
  Lightbulb,
  Lock,
  Play,
  RotateCcw,
  Scale,
  Scissors,
  Trophy,
  Volume2,
  VolumeX,
} from "lucide-react";
import {
  calculateSantaSprintScore,
  formatSprintClock,
} from "@/lib/challengeUtils";
import {
  BulbColorId,
  CHIMNEY_BULBS,
  DirectionId,
  Gate1Flaw,
  Gate1Theme,
  generateGate2Sequence,
  generateSantaSprintRun,
  SantaSprintRun,
  WireColorId,
} from "@/lib/santaSprintEngine";
import { playSprintSound } from "@/lib/sprintAudio";

interface SantaSleighSprintProps {
  onStartOfficialSession?: () => Promise<{
    sessionId: string;
    isOfficial: boolean;
  } | null>;
  onSubmitOfficialScore?: (payload: {
    sessionId: string | null;
    timeMs: number;
    wrongTaps: number;
    score: number;
    isPractice: boolean;
  }) => Promise<{
    saved: boolean;
    rank: number | null;
    isOfficial: boolean;
    leaderboard?: any[];
  }>;
  onOpenLeaderboard?: () => void;
  hasCompletedOfficialToday?: boolean;
}

type SprintPhase = "idle" | "playing" | "completed";
type GateNumber = 1 | 2 | 3 | 4 | 5;

const GATE_SPECS: {
  num: GateNumber;
  code: string;
  name: string;
  cue: string;
  badge: string;
}[] = [
  { num: 1, code: "01", name: "Odd Elf Out", cue: "4x4 visual scan", badge: "SPEED" },
  { num: 2, code: "02", name: "Chimney Lights", cue: "4-bulb memory", badge: "MEMORY" },
  { num: 3, code: "03", name: "Sleigh Balance", cue: "Quick weight math", badge: "LOGIC" },
  { num: 4, code: "04", name: "Foggy Path", cue: "3x Stroop reflex", badge: "REFLEX" },
  { num: 5, code: "05", name: "Gift Defuse", cue: "2-clue wire logic", badge: "DEFUSE" },
];

function GateSpecIcon({ gate }: { gate: GateNumber }) {
  switch (gate) {
    case 1:
      return <Eye className="w-3.5 h-3.5" />;
    case 2:
      return <Lightbulb className="w-3.5 h-3.5" />;
    case 3:
      return <Scale className="w-3.5 h-3.5" />;
    case 4:
      return <Compass className="w-3.5 h-3.5" />;
    case 5:
      return <Scissors className="w-3.5 h-3.5" />;
  }
}

const SPRING_TACTILE = { type: "spring" as const, stiffness: 440, damping: 28 };
const SPRING_SMOOTH = { type: "spring" as const, stiffness: 280, damping: 25 };

/** Tactile arcade keycap styling (Day & Night adaptive via .challenges-keycap) */
const KEYCAP_SURFACE =
  "challenges-keycap bg-[#FFFFFF] border border-[#E5E7EB] border-b-[3px] shadow-xs hover:border-[#1E3A2F] hover:bg-[#F8FAF8] active:border-b active:translate-y-[2px]";

/** Custom crisp Santa's Sleigh SVG for the flight telemetry rail */
function SleighSvg({ className = "w-7 h-5" }: { className?: string }) {
  return (
    <svg viewBox="0 0 40 28" fill="none" className={className} aria-hidden="true">
      <path
        d="M4 22H33C36 22 38 19.5 38 17"
        stroke="#B8890D"
        strokeWidth="2.4"
        strokeLinecap="round"
      />
      <path d="M11 18V22M26 18V22" stroke="#B8890D" strokeWidth="2" strokeLinecap="round" />
      <path
        d="M5 10C5 10 8 18 14 18H28C31 18 33 14.5 33 11H24L21 7H9L5 10Z"
        fill="#dc2626"
        stroke="#991b1b"
        strokeWidth="1.2"
        strokeLinejoin="round"
      />
      <rect x="13" y="3" width="6" height="5" rx="1" fill="#1E3A2F" />
      <rect x="20" y="5" width="5" height="5" rx="1" fill="#D4AF37" />
    </svg>
  );
}

/** Custom SVG festive icons for Gate 1 */
function Gate1IconSvg({
  theme,
  flaw,
  isOdd,
}: {
  theme: Gate1Theme;
  flaw: Gate1Flaw;
  isOdd: boolean;
}) {
  const flippedAngle = isOdd && flaw === "flipped-angle";
  const missingPom = isOdd && flaw === "missing-pompom";
  const invertedStripe = isOdd && flaw === "inverted-stripe";

  if (theme === "santa-hat") {
    return (
      <svg
        viewBox="0 0 48 48"
        fill="none"
        className={`w-9 h-9 sm:w-10 sm:h-10 transition-transform ${
          flippedAngle ? "-scale-x-100 -rotate-12" : "rotate-6"
        }`}
        aria-hidden="true"
      >
        <path
          d="M10 32C11 20 18 11 27 9C31 8 36 12 37 18L35 32H10Z"
          fill="#dc2626"
          stroke="#991b1b"
          strokeWidth="1.4"
          strokeLinejoin="round"
        />
        <rect x="8" y="30" width="29" height="7" rx="3.5" fill="#FFFFFF" stroke="#94A3B8" strokeWidth="1.3" />
        {!missingPom && <circle cx="37.5" cy="18.5" r="4.2" fill="#FFFFFF" stroke="#94A3B8" strokeWidth="1.3" />}
      </svg>
    );
  }

  return (
    <svg
      viewBox="0 0 48 48"
      fill="none"
      className={`w-9 h-9 sm:w-10 sm:h-10 transition-transform ${
        flippedAngle ? "-scale-x-100 -rotate-12" : "rotate-12"
      }`}
      aria-hidden="true"
    >
      <path
        d="M18 40V18C18 12.5 22.5 8 28 8C32.4 8 36 11.6 36 16"
        stroke="#94A3B8"
        strokeWidth="8.5"
        strokeLinecap="round"
      />
      <path
        d="M18 40V18C18 12.5 22.5 8 28 8C32.4 8 36 11.6 36 16"
        stroke="#FFFFFF"
        strokeWidth="6.2"
        strokeLinecap="round"
      />
      <path
        d={
          invertedStripe
            ? "M15 24L21 20M15 31L21 27M15 38L21 34M22 10L26 15M32 11L35 16"
            : "M15 20L21 24M15 27L21 31M15 34L21 38M22 15L26 10M31 15L36 11"
        }
        stroke="#dc2626"
        strokeWidth="2.8"
        strokeLinecap="round"
      />
    </svg>
  );
}

export default function SantaSleighSprint({
  onStartOfficialSession,
  onSubmitOfficialScore,
  onOpenLeaderboard,
  hasCompletedOfficialToday = false,
}: SantaSleighSprintProps) {
  const [phase, setPhase] = useState<SprintPhase>("idle");
  const [isPracticeMode, setIsPracticeMode] = useState<boolean>(hasCompletedOfficialToday);
  const [currentGate, setCurrentGate] = useState<GateNumber>(1);
  const [runData, setRunData] = useState<SantaSprintRun>(() => generateSantaSprintRun());
  const [soundEnabled, setSoundEnabled] = useState<boolean>(true);

  // High-precision timer state
  const [elapsedMs, setElapsedMs] = useState<number>(0);
  const startPerfRef = useRef<number | null>(null);
  const rafRef = useRef<number | null>(null);

  // Penalties & visual feedback
  const [wrongTaps, setWrongTaps] = useState<number>(0);
  const [shakeCount, setShakeCount] = useState<number>(0);
  const [isShaking, setIsShaking] = useState<boolean>(false);

  // Gate 2 state
  const [activeBulb, setActiveBulb] = useState<BulbColorId | null>(null);
  const [isShowingSequence, setIsShowingSequence] = useState<boolean>(false);
  const [bulbInputIdx, setBulbInputIdx] = useState<number>(0);
  const flashTimersRef = useRef<number[]>([]);

  // Gate 4 state
  const [gate4RoundIdx, setGate4RoundIdx] = useState<number>(0);

  // Session & submission state
  const [sessionId, setSessionId] = useState<string | null>(null);
  const [isStarting, setIsStarting] = useState<boolean>(false);
  const [submitting, setSubmitting] = useState<boolean>(false);
  const [submittedResult, setSubmittedResult] = useState<{
    saved: boolean;
    rank: number | null;
    isOfficial: boolean;
  } | null>(null);

  const playSfx = useCallback(
    (kind: "start" | "bulb" | "gateClear" | "error" | "victory", bulbId?: string) => {
      if (soundEnabled) playSprintSound(kind, bulbId);
    },
    [soundEnabled]
  );

  const clearFlashTimers = useCallback(() => {
    flashTimersRef.current.forEach((id) => window.clearTimeout(id));
    flashTimersRef.current = [];
  }, []);

  const stopClock = useCallback(() => {
    if (rafRef.current !== null) {
      cancelAnimationFrame(rafRef.current);
      rafRef.current = null;
    }
    if (startPerfRef.current !== null) {
      const exact = performance.now() - startPerfRef.current;
      setElapsedMs(exact);
      return exact;
    }
    return elapsedMs;
  }, [elapsedMs]);

  useEffect(() => {
    return () => {
      clearFlashTimers();
      if (rafRef.current !== null) cancelAnimationFrame(rafRef.current);
    };
  }, [clearFlashTimers]);

  // High-precision 60fps HUD clock tick
  useEffect(() => {
    if (phase !== "playing" || startPerfRef.current === null) return;
    const tick = () => {
      if (startPerfRef.current !== null) {
        setElapsedMs(performance.now() - startPerfRef.current);
      }
      rafRef.current = requestAnimationFrame(tick);
    };
    rafRef.current = requestAnimationFrame(tick);
    return () => {
      if (rafRef.current !== null) {
        cancelAnimationFrame(rafRef.current);
        rafRef.current = null;
      }
    };
  }, [phase]);

  // Trigger Gate 2 flash sequence automatically whenever entering Gate 2 or sequence resets
  const playGate2Sequence = useCallback(
    (seq: BulbColorId[]) => {
      clearFlashTimers();
      setIsShowingSequence(true);
      setBulbInputIdx(0);
      setActiveBulb(null);

      const stepMs = 490; // 350ms ON + 140ms crisp OFF gap
      seq.forEach((bulbId, idx) => {
        const startAt = 260 + idx * stepMs;
        const onId = window.setTimeout(() => {
          setActiveBulb(bulbId);
          playSfx("bulb", bulbId);
        }, startAt);
        const offId = window.setTimeout(() => {
          setActiveBulb(null);
        }, startAt + 350);
        flashTimersRef.current.push(onId, offId);
      });

      const doneAt = 260 + seq.length * stepMs;
      const doneId = window.setTimeout(() => {
        setActiveBulb(null);
        setIsShowingSequence(false);
      }, doneAt);
      flashTimersRef.current.push(doneId);
    },
    [clearFlashTimers, playSfx]
  );

  useEffect(() => {
    if (phase === "playing" && currentGate === 2) {
      playGate2Sequence(runData.gate2.sequence);
    } else {
      clearFlashTimers();
      setActiveBulb(null);
      setIsShowingSequence(false);
    }
  }, [phase, currentGate, runData.gate2.sequence, playGate2Sequence, clearFlashTimers]);

  const triggerPenalty = useCallback(() => {
    playSfx("error");
    setWrongTaps((prev) => prev + 1);
    setShakeCount((prev) => prev + 1);
    setIsShaking(true);
    window.setTimeout(() => setIsShaking(false), 380);
  }, [playSfx]);

  const handleStartSprint = useCallback(
    async (practice: boolean = false) => {
      if (isStarting) return;
      setIsStarting(true);
      clearFlashTimers();

      try {
        let resolvedSessionId: string | null = null;
        let resolvedPractice = practice || hasCompletedOfficialToday;

        if (!resolvedPractice && onStartOfficialSession) {
          const sessionRes = await Promise.race([
            onStartOfficialSession().catch(() => null),
            new Promise<null>((resolve) => window.setTimeout(() => resolve(null), 3200)),
          ]);
          if (sessionRes) {
            resolvedSessionId = sessionRes.sessionId;
            resolvedPractice = !sessionRes.isOfficial;
          } else {
            resolvedPractice = true;
          }
        }

        const freshRun = generateSantaSprintRun();
        setRunData(freshRun);
        setSessionId(resolvedSessionId);
        setIsPracticeMode(resolvedPractice);
        setCurrentGate(1);
        setWrongTaps(0);
        setShakeCount(0);
        setBulbInputIdx(0);
        setGate4RoundIdx(0);
        setSubmittedResult(null);
        setElapsedMs(0);

        startPerfRef.current = performance.now();
        setPhase("playing");
        playSfx("start");
      } finally {
        setIsStarting(false);
      }
    },
    [isStarting, clearFlashTimers, hasCompletedOfficialToday, onStartOfficialSession, playSfx]
  );

  const completeSprint = useCallback(
    async (finalMistakes: number) => {
      const exactMs = Math.max(100, Math.round(stopClock()));
      const finalScore = calculateSantaSprintScore(exactMs / 1000, finalMistakes);
      playSfx("victory");
      setPhase("completed");

      if (onSubmitOfficialScore) {
        setSubmitting(true);
        try {
          const res = await onSubmitOfficialScore({
            sessionId,
            timeMs: exactMs,
            wrongTaps: finalMistakes,
            score: finalScore,
            isPractice: isPracticeMode,
          });
          setSubmittedResult({
            saved: res.saved,
            rank: res.rank,
            isOfficial: res.isOfficial,
          });
        } finally {
          setSubmitting(false);
        }
      }
    },
    [stopClock, playSfx, onSubmitOfficialScore, sessionId, isPracticeMode]
  );

  // Gate 1 tap handler
  const handleGate1Tap = useCallback(
    (idx: number) => {
      if (phase !== "playing" || currentGate !== 1) return;
      if (idx === runData.gate1.oddIndex) {
        playSfx("gateClear");
        setCurrentGate(2);
      } else {
        triggerPenalty();
      }
    },
    [phase, currentGate, runData.gate1.oddIndex, playSfx, triggerPenalty]
  );

  // Gate 2 tap handler
  const handleGate2Tap = useCallback(
    (bulbId: BulbColorId) => {
      if (phase !== "playing" || currentGate !== 2 || isShowingSequence) return;

      playSfx("bulb", bulbId);
      setActiveBulb(bulbId);
      window.setTimeout(() => {
        setActiveBulb((curr) => (curr === bulbId ? null : curr));
      }, 180);

      const expected = runData.gate2.sequence[bulbInputIdx];
      if (bulbId === expected) {
        const nextIdx = bulbInputIdx + 1;
        if (nextIdx >= runData.gate2.sequence.length) {
          clearFlashTimers();
          playSfx("gateClear");
          setCurrentGate(3);
        } else {
          setBulbInputIdx(nextIdx);
        }
      } else {
        triggerPenalty();
        const nextSeq = generateGate2Sequence();
        setRunData((prev) => ({ ...prev, gate2: nextSeq }));
      }
    },
    [
      phase,
      currentGate,
      isShowingSequence,
      playSfx,
      runData.gate2.sequence,
      bulbInputIdx,
      clearFlashTimers,
      triggerPenalty,
    ]
  );

  // Gate 3 tap handler
  const handleGate3Tap = useCallback(
    (weight: number) => {
      if (phase !== "playing" || currentGate !== 3) return;
      if (weight === runData.gate3.answerWeight) {
        playSfx("gateClear");
        setGate4RoundIdx(0);
        setCurrentGate(4);
      } else {
        triggerPenalty();
      }
    },
    [phase, currentGate, runData.gate3.answerWeight, playSfx, triggerPenalty]
  );

  // Gate 4 tap handler
  const handleGate4Tap = useCallback(
    (dir: DirectionId) => {
      if (phase !== "playing" || currentGate !== 4) return;
      const round = runData.gate4.rounds[gate4RoundIdx];
      if (!round) return;
      if (dir === round.expectedDir) {
        const nextRound = gate4RoundIdx + 1;
        if (nextRound >= runData.gate4.rounds.length) {
          playSfx("gateClear");
          setCurrentGate(5);
        } else {
          setGate4RoundIdx(nextRound);
        }
      } else {
        triggerPenalty();
      }
    },
    [phase, currentGate, runData.gate4.rounds, gate4RoundIdx, playSfx, triggerPenalty]
  );

  // Gate 5 tap handler
  const handleGate5Tap = useCallback(
    (wireId: WireColorId) => {
      if (phase !== "playing" || currentGate !== 5) return;
      if (wireId === runData.gate5.safeWire) {
        void completeSprint(wrongTaps);
      } else {
        triggerPenalty();
      }
    },
    [phase, currentGate, runData.gate5.safeWire, completeSprint, wrongTaps, triggerPenalty]
  );

  // Desktop keyboard ergonomics (Arrows / WASD on Gate 4, 1-4 on Gates 3 & 5, 1-5 on Gate 2)
  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (phase !== "playing") return;
      const key = e.key.toLowerCase();

      if (currentGate === 4) {
        const map: Record<string, DirectionId> = {
          arrowup: "up",
          w: "up",
          arrowdown: "down",
          s: "down",
          arrowleft: "left",
          a: "left",
          arrowright: "right",
          d: "right",
        };
        if (map[key]) {
          e.preventDefault();
          handleGate4Tap(map[key]);
        }
      } else if (currentGate === 2 && ["1", "2", "3", "4", "5"].includes(key)) {
        const bulb = CHIMNEY_BULBS[Number(key) - 1];
        if (bulb) {
          e.preventDefault();
          handleGate2Tap(bulb.id);
        }
      } else if (currentGate === 3 && ["1", "2", "3", "4"].includes(key)) {
        const opt = runData.gate3.options[Number(key) - 1];
        if (opt !== undefined) {
          e.preventDefault();
          handleGate3Tap(opt);
        }
      } else if (currentGate === 5 && ["1", "2", "3", "4"].includes(key)) {
        const wire = runData.gate5.wires[Number(key) - 1];
        if (wire) {
          e.preventDefault();
          handleGate5Tap(wire.id);
        }
      }
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [
    phase,
    currentGate,
    handleGate2Tap,
    handleGate3Tap,
    handleGate4Tap,
    handleGate5Tap,
    runData.gate3.options,
    runData.gate5.wires,
  ]);

  const progressRatio =
    phase === "completed" ? 1 : phase === "idle" ? 0 : (currentGate - 1) / 4;
  const elapsedSeconds = elapsedMs / 1000;
  const timePenaltyPts = Math.round(elapsedSeconds * 20);
  const mistakePenaltyPts = wrongTaps * 40;
  const finalScore = calculateSantaSprintScore(elapsedSeconds, wrongTaps);
  const sprintRankBadge =
    finalScore >= 950
      ? { grade: "S-RANK", label: "Grandmaster Pilot" }
      : finalScore >= 800
      ? { grade: "A-RANK", label: "Express Flyer" }
      : finalScore >= 600
      ? { grade: "B-RANK", label: "Steady Navigator" }
      : { grade: "CLEAR", label: "Mission Complete" };
  const currentGate4Round = runData.gate4.rounds[gate4RoundIdx] || runData.gate4.rounds[0];

  return (
    <motion.div
      initial={{ opacity: 0, y: 14 }}
      animate={{ opacity: 1, y: 0 }}
      transition={SPRING_SMOOTH}
      className="w-full max-w-3xl mx-auto select-none"
    >
      {/* Unified Paperino Gamified Command Stage */}
      <motion.div
        animate={isShaking ? { x: [0, -10, 10, -7, 7, -3, 3, 0] } : { x: 0 }}
        transition={{ duration: 0.36, ease: "easeInOut" }}
        data-shake-tick={shakeCount}
        className={`relative rounded-2xl bg-[#FFFFFF] border shadow-md overflow-hidden transition-colors ${
          isShaking ? "border-red-500" : "border-[#E5E7EB]"
        }`}
      >
        {/* Adaptive Top Hairline Brand Highlight */}
        <div className="challenges-accent-bar h-[3px] w-full bg-gradient-to-r from-[#1E3A2F] via-[#D4AF37] to-[#1E3A2F]" />

        {/* Integrated Arcade Telemetry HUD Bar */}
        <div className="px-4 sm:px-6 pt-4 pb-3.5 border-b border-[#E5E7EB] bg-[#FAFAFA]">
          <div className="flex flex-wrap items-center justify-between gap-2.5 mb-3.5">
            {/* Jitter-Free Tabular Monospace Clock */}
            <div
              className={`inline-flex items-center gap-2.5 px-3.5 py-2 rounded-xl border transition-all ${
                phase === "playing"
                  ? "bg-[#F0F4F2] border-[#1E3A2F]/40 shadow-xs"
                  : "bg-[#FFFFFF] border-[#E5E7EB]"
              }`}
            >
              {phase === "playing" ? (
                <span className="w-2 h-2 rounded-full bg-emerald-500 animate-pulse shrink-0" aria-hidden="true" />
              ) : (
                <Clock className="w-4 h-4 text-[#52525B]" />
              )}
              <span className="font-mono tabular-nums text-lg sm:text-xl font-bold tracking-tight text-[#111827]">
                {formatSprintClock(elapsedMs)}
              </span>
              {phase === "playing" && (
                <span className="hidden sm:inline-block text-[10px] font-mono font-bold uppercase tracking-wider px-1.5 py-0.5 rounded bg-[#FFFFFF] border border-[#E5E7EB] text-[#B8890D] tabular-nums">
                  {finalScore} PTS
                </span>
              )}
            </div>

            {/* Active Telemetry Gate Pill */}
            <div className="inline-flex items-center gap-2 text-xs sm:text-sm font-semibold text-[#111827] bg-[#FFFFFF] border border-[#E5E7EB] px-3.5 py-1.5 rounded-xl shadow-xs">
              <span
                className={`w-2 h-2 rounded-full ${
                  phase === "completed"
                    ? "bg-[#D4AF37]"
                    : phase === "playing"
                    ? "bg-[#1E3A2F] animate-pulse"
                    : "bg-[#D4AF37]"
                }`}
              />
              <span>
                {phase === "completed"
                  ? "Run Complete • 5 / 5 Gates"
                  : phase === "playing"
                  ? `Stage ${GATE_SPECS[currentGate - 1].code} / 05 • ${GATE_SPECS[currentGate - 1].name}`
                  : isPracticeMode
                  ? "Arcade Deck • Practice"
                  : "Arcade Deck • Official"}
              </span>
            </div>

            {/* Right Group: Mistakes + Sound Mute Toggle */}
            <div className="flex items-center gap-2">
              <div
                className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl border text-xs sm:text-sm font-bold tabular-nums transition-colors ${
                  isShaking
                    ? "bg-red-100 border-red-400 text-red-800"
                    : wrongTaps > 0
                    ? "bg-red-50 border-red-300 text-red-700"
                    : "bg-[#FFFFFF] border-[#E5E7EB] text-[#52525B]"
                }`}
              >
                <AlertTriangle className="w-3.5 h-3.5 text-red-600" />
                <span>
                  {wrongTaps} {wrongTaps === 1 ? "Mistake" : "Mistakes"}
                </span>
                {wrongTaps > 0 && (
                  <span className="text-red-600 font-mono">(-{mistakePenaltyPts})</span>
                )}
              </div>

              <button
                type="button"
                onClick={() => setSoundEnabled((s) => !s)}
                aria-label={soundEnabled ? "Mute sound effects" : "Enable sound effects"}
                title={soundEnabled ? "Sound On" : "Sound Off"}
                className="p-2 rounded-xl bg-[#FFFFFF] border border-[#E5E7EB] hover:border-[#1E3A2F] text-[#52525B] hover:text-[#1E3A2F] transition-colors cursor-pointer"
              >
                {soundEnabled ? (
                  <Volume2 className="w-4 h-4 text-[#1E3A2F]" />
                ) : (
                  <VolumeX className="w-4 h-4" />
                )}
              </button>
            </div>
          </div>

          {/* Horizontal Flight Track + Spring-Gliding Sleigh */}
          <div className="relative pt-4 pb-1 px-2">
            <div className="h-2 w-full rounded-full bg-[#E5E7EB] overflow-hidden">
              <motion.div
                className="challenges-track-fill h-full rounded-full bg-gradient-to-r from-[#1E3A2F] via-[#2C5343] to-[#D4AF37]"
                initial={false}
                animate={{ width: `${Math.max(5, progressRatio * 100)}%` }}
                transition={SPRING_SMOOTH}
              />
            </div>

            <motion.div
              className="absolute top-0 -ml-3.5 pointer-events-none"
              initial={false}
              animate={{ left: `${4 + progressRatio * 92}%` }}
              transition={SPRING_SMOOTH}
            >
              <SleighSvg className="w-7 h-5" />
            </motion.div>

            <div className="flex justify-between mt-2.5">
              {GATE_SPECS.map((spec) => {
                const cleared =
                  phase === "completed" || (phase === "playing" && currentGate > spec.num);
                const active = phase === "playing" && currentGate === spec.num;
                return (
                  <div key={spec.num} className="flex flex-col items-center gap-1">
                    <span
                      className={`w-6 h-6 rounded-full text-[10px] font-mono font-bold flex items-center justify-center border transition-all ${
                        cleared
                          ? "challenges-node-cleared bg-[#1E3A2F] border-[#1E3A2F] text-white"
                          : active
                          ? "challenges-node-active bg-[#FFFBEB] border-[#D4AF37] text-[#B8890D] ring-2 ring-[#D4AF37]/25"
                          : "bg-[#FFFFFF] border-[#E5E7EB] text-[#52525B]"
                      }`}
                    >
                      {spec.code}
                    </span>
                  </div>
                );
              })}
            </div>
          </div>
        </div>

        {/* Main Interactive Stage Body */}
        <div className="p-5 sm:p-7">
          {/* Penalty Feedback Toast */}
          <AnimatePresence>
            {isShaking && (
              <motion.div
                initial={{ opacity: 0, y: -6 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0 }}
                className="mb-4 px-3.5 py-2 rounded-xl bg-red-50 border border-red-300 text-red-700 text-xs sm:text-sm font-bold text-center"
              >
                Snowstorm Freeze - Penalty (-40 PTS)
              </motion.div>
            )}
          </AnimatePresence>

          <AnimatePresence mode="wait">
            {/* PHASE 1: GAMIFIED MISSION STAGE BRIEFING */}
            {phase === "idle" && (
              <motion.div
                key="phase-idle"
                initial={{ opacity: 0, y: 8 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, y: -8 }}
                transition={SPRING_SMOOTH}
              >
                {/* 5 Interactive Mission Cards (`01` to `05`) */}
                <div className="grid grid-cols-1 sm:grid-cols-5 gap-2.5 mb-5">
                  {GATE_SPECS.map((spec, idx) => {
                    const isArmed = spec.num === 1;
                    return (
                      <motion.div
                        key={spec.code}
                        initial={{ opacity: 0, y: 10 }}
                        animate={{ opacity: 1, y: 0 }}
                        transition={{ ...SPRING_SMOOTH, delay: idx * 0.045 }}
                        className={`rounded-xl border p-3.5 flex sm:flex-col items-center sm:items-start justify-between sm:justify-between gap-2.5 transition-all ${
                          isArmed
                            ? "bg-[#F0F4F2] border-[#1E3A2F]/40 shadow-xs"
                            : "bg-[#FAFAFA] border-[#E5E7EB] text-[#52525B]"
                        }`}
                      >
                        <div className="flex items-center justify-between w-auto sm:w-full gap-2">
                          <span
                            className={`inline-flex items-center gap-1 text-[10px] font-mono font-bold tracking-wider ${
                              isArmed ? "text-[#1E3A2F]" : "text-[#52525B]"
                            }`}
                          >
                            <GateSpecIcon gate={spec.num} />
                            <span>{spec.code}</span>
                          </span>
                          {!isArmed ? (
                            <span className="inline-flex items-center gap-1 text-[9px] font-mono font-bold uppercase px-1.5 py-0.5 rounded bg-[#FFFFFF] border border-[#E5E7EB] text-[#52525B]">
                              <Lock className="w-2.5 h-2.5 shrink-0" />
                              <span className="hidden sm:inline">{spec.badge}</span>
                            </span>
                          ) : (
                            <span className="inline-flex items-center gap-1 text-[9px] font-mono font-bold uppercase px-1.5 py-0.5 rounded bg-[#FFFBEB] border border-[#D4AF37]/45 text-[#B8890D]">
                              <span className="w-1.5 h-1.5 rounded-full bg-[#D4AF37] animate-pulse" />
                              READY
                            </span>
                          )}
                        </div>
                        <div className="text-right sm:text-left">
                          <div className="text-xs sm:text-sm font-bold text-[#111827] tracking-tight leading-tight">
                            {spec.name}
                          </div>
                          <div className="text-[11px] text-[#52525B] mt-0.5">{spec.cue}</div>
                        </div>
                      </motion.div>
                    );
                  })}
                </div>

                {/* Speedrun Scoring Formula Pill */}
                <div className="flex flex-wrap items-center justify-center gap-2 sm:gap-4 mb-6 px-4 py-2.5 rounded-xl bg-[#FAFAFA] border border-[#E5E7EB] text-[11px] font-mono text-[#52525B]">
                  <span className="font-bold text-[#111827]">SCORING RULES:</span>
                  <span>Start 1200 PTS</span>
                  <span>•</span>
                  <span>-20 PTS / sec</span>
                  <span>•</span>
                  <span className="text-red-600 font-semibold">-40 PTS / mistake</span>
                </div>

                {/* Tactile Arcade Start CTA + Clean Outline Leaderboard */}
                <div className="flex flex-col sm:flex-row items-center justify-center gap-3">
                  <motion.button
                    type="button"
                    disabled={isStarting}
                    whileHover={{ scale: 1.02 }}
                    whileTap={{ scale: 0.97 }}
                    transition={SPRING_TACTILE}
                    onClick={() => handleStartSprint(hasCompletedOfficialToday)}
                    className="challenges-cta w-full sm:w-auto min-h-[50px] px-8 py-3 rounded-xl bg-[#1E3A2F] hover:bg-[#142921] text-white font-semibold text-sm sm:text-base tracking-tight shadow-sm transition-colors inline-flex items-center justify-center gap-2 cursor-pointer disabled:opacity-60 touch-manipulation"
                  >
                    <Play className="w-4 h-4 fill-current text-[#E5C76B]" />
                    <span>
                      {isStarting
                        ? "Launching Sprint..."
                        : hasCompletedOfficialToday
                        ? "Start Practice Sprint"
                        : "Start Official Sprint"}
                    </span>
                  </motion.button>

                  {onOpenLeaderboard && (
                    <motion.button
                      type="button"
                      whileHover={{ scale: 1.02 }}
                      whileTap={{ scale: 0.97 }}
                      transition={SPRING_TACTILE}
                      onClick={onOpenLeaderboard}
                      className="w-full sm:w-auto min-h-[50px] px-6 py-3 rounded-xl bg-[#FFFFFF] hover:bg-[#FAFAFA] border border-[#E5E7EB] hover:border-[#1E3A2F] text-[#111827] font-semibold text-sm transition-colors inline-flex items-center justify-center gap-2 cursor-pointer touch-manipulation"
                    >
                      <Trophy className="w-4 h-4 text-[#D4AF37]" />
                      <span>Leaderboard</span>
                    </motion.button>
                  )}
                </div>
              </motion.div>
            )}

            {/* PHASE 2: ACTIVE 5-GATE SPRINT */}
            {phase === "playing" && (
              <motion.div
                key={`gate-${currentGate}`}
                initial={{ opacity: 0, x: 18 }}
                animate={{ opacity: 1, x: 0 }}
                exit={{ opacity: 0, x: -18 }}
                transition={SPRING_SMOOTH}
              >
                {/* GATE 1: ODD ELF OUT */}
                {currentGate === 1 && (
                  <div>
                    <div className="text-center mb-4">
                      <h2 className="font-serif text-xl sm:text-2xl text-[#111827] tracking-tight">
                        Gate 01 - Odd Elf Out
                      </h2>
                      <p className="text-xs sm:text-sm text-[#52525B]">
                        Spot and tap the single flawed icon in the 4x4 grid.
                      </p>
                    </div>

                    <div className="grid grid-cols-4 gap-2.5 sm:gap-3 max-w-md mx-auto">
                      {Array.from({ length: runData.gate1.totalCells }).map((_, idx) => {
                        const isOdd = idx === runData.gate1.oddIndex;
                        return (
                          <motion.button
                            key={idx}
                            type="button"
                            initial={{ opacity: 0, scale: 0.9 }}
                            animate={{ opacity: 1, scale: 1 }}
                            transition={{ ...SPRING_TACTILE, delay: idx * 0.012 }}
                            whileHover={{ scale: 1.04, borderColor: "#1E3A2F" }}
                            whileTap={{ scale: 0.93 }}
                            onClick={() => handleGate1Tap(idx)}
                            aria-label={`Elf icon ${idx + 1}`}
                            className={`aspect-square min-h-[56px] rounded-xl ${KEYCAP_SURFACE} flex items-center justify-center transition-colors cursor-pointer touch-manipulation`}
                          >
                            <Gate1IconSvg
                              theme={runData.gate1.theme}
                              flaw={runData.gate1.flaw}
                              isOdd={isOdd}
                            />
                          </motion.button>
                        );
                      })}
                    </div>
                  </div>
                )}

                {/* GATE 2: CHIMNEY LIGHT SEQUENCE */}
                {currentGate === 2 && (
                  <div className="text-center">
                    <h2 className="font-serif text-xl sm:text-2xl text-[#111827] tracking-tight mb-1">
                      Gate 02 - Chimney Light Sequence
                    </h2>
                    <p
                      className={`text-sm font-semibold mb-5 ${
                        isShowingSequence ? "text-[#B8890D]" : "text-[#1E3A2F]"
                      }`}
                    >
                      {isShowingSequence
                        ? "Watch closely - Flashing pattern..."
                        : `Repeat the Sequence (${bulbInputIdx} / 4)`}
                    </p>

                    <div className="flex justify-center gap-2 mb-6">
                      {[0, 1, 2, 3].map((step) => (
                        <motion.div
                          key={step}
                          animate={{
                            scale: step < bulbInputIdx ? 1.08 : 1,
                          }}
                          className={`h-2.5 w-9 rounded-full transition-colors ${
                            step < bulbInputIdx
                              ? "challenges-node-cleared bg-[#1E3A2F]"
                              : "bg-[#E5E7EB]"
                          }`}
                        />
                      ))}
                    </div>

                    <div className="grid grid-cols-5 gap-2 sm:gap-3 max-w-lg mx-auto">
                      {CHIMNEY_BULBS.map((bulb, idx) => {
                        const lit = activeBulb === bulb.id;
                        return (
                          <motion.button
                            key={bulb.id}
                            type="button"
                            disabled={isShowingSequence}
                            initial={{ opacity: 0, y: 10 }}
                            animate={{ opacity: 1, y: 0 }}
                            transition={{ ...SPRING_TACTILE, delay: idx * 0.04 }}
                            whileHover={!isShowingSequence ? { scale: 1.04 } : undefined}
                            whileTap={!isShowingSequence ? { scale: 0.94 } : undefined}
                            onClick={() => handleGate2Tap(bulb.id)}
                            className={`relative flex flex-col items-center justify-center gap-2 p-2.5 sm:p-3 min-h-[100px] rounded-xl ${KEYCAP_SURFACE} ${
                              lit ? "bg-[#F0F4F2]" : ""
                            } transition-colors cursor-pointer disabled:cursor-not-allowed touch-manipulation`}
                            style={
                              lit
                                ? {
                                    borderColor: bulb.color,
                                    boxShadow: `0 4px 16px ${bulb.glow}`,
                                  }
                                : undefined
                            }
                          >
                            <span className="hidden sm:inline-block absolute top-2 right-2 text-[9px] font-mono text-[#52525B]">
                              {idx + 1}
                            </span>
                            <span className="w-5 h-2 rounded-t bg-zinc-500 block -mb-2" />
                            <motion.span
                              animate={{
                                scale: lit ? 1.18 : 1,
                                opacity: lit ? 1 : 0.45,
                              }}
                              transition={SPRING_TACTILE}
                              className="w-9 h-9 sm:w-11 sm:h-11 rounded-full block border border-black/15"
                              style={{
                                backgroundColor: bulb.color,
                                boxShadow: lit ? `0 0 18px ${bulb.color}` : "none",
                              }}
                            />
                            <span className="text-[11px] font-bold text-[#111827]">
                              {bulb.label}
                            </span>
                          </motion.button>
                        );
                      })}
                    </div>
                  </div>
                )}

                {/* GATE 3: SLEIGH WEIGHT BALANCE */}
                {currentGate === 3 && (
                  <div className="text-center">
                    <h2 className="font-serif text-xl sm:text-2xl text-[#111827] tracking-tight mb-1">
                      Gate 03 - Sleigh Weight Balance
                    </h2>
                    <p className="text-xs sm:text-sm text-[#52525B] mb-5">
                      Tap the gift crate weight needed to balance the scale.
                    </p>

                    <div className="rounded-2xl bg-[#FAFAFA] border border-[#E5E7EB] p-4 sm:p-5 mb-5 max-w-xl mx-auto">
                      {/* Crisp Balance Beam Illustration */}
                      <div className="relative flex items-center justify-center mb-3">
                        <div className="w-3/4 h-1 rounded-full bg-gradient-to-r from-[#1E3A2F]/40 via-[#D4AF37] to-[#1E3A2F]/40" />
                      </div>
                      <div className="grid grid-cols-[1fr_auto_1fr] items-center gap-3">
                        <div className="rounded-xl bg-[#F0F4F2] border border-[#1E3A2F]/20 p-3">
                          <div className="text-[10px] font-mono font-bold uppercase tracking-wider text-[#1E3A2F] mb-1.5">
                            Left Pan
                          </div>
                          <div className="text-xs sm:text-sm font-bold text-[#111827] tabular-nums">
                            {runData.gate3.leftItems[0].name} ({runData.gate3.leftItems[0].weight}kg)
                          </div>
                          <div className="text-xs text-[#52525B] my-0.5">+</div>
                          <div className="text-xs sm:text-sm font-bold text-[#111827] tabular-nums">
                            {runData.gate3.leftItems[1].name} ({runData.gate3.leftItems[1].weight}kg)
                          </div>
                        </div>

                        <div className="flex flex-col items-center">
                          <span className="text-lg font-extrabold text-[#B8890D]">=</span>
                          <div className="w-0 h-0 border-l-[10px] border-r-[10px] border-b-[14px] border-l-transparent border-r-transparent border-b-[#D4AF37] mt-1" />
                        </div>

                        <div className="rounded-xl bg-[#FFFBEB] border border-[#D4AF37]/40 p-3">
                          <div className="text-[10px] font-mono font-bold uppercase tracking-wider text-[#B8890D] mb-1.5">
                            Right Pan
                          </div>
                          <div className="text-xs sm:text-sm font-bold text-[#111827] tabular-nums">
                            {runData.gate3.rightKnown.name} ({runData.gate3.rightKnown.weight}kg)
                          </div>
                          <div className="text-xs text-[#52525B] my-0.5">+</div>
                          <div className="inline-block px-3 py-1 rounded-lg bg-[#1E3A2F] text-white font-mono font-bold text-sm">
                            ? kg
                          </div>
                        </div>
                      </div>
                    </div>

                    <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 max-w-lg mx-auto">
                      {runData.gate3.options.map((wt, idx) => (
                        <motion.button
                          key={wt}
                          type="button"
                          initial={{ opacity: 0, y: 10 }}
                          animate={{ opacity: 1, y: 0 }}
                          transition={{ ...SPRING_TACTILE, delay: idx * 0.04 }}
                          whileHover={{ scale: 1.03, y: -2, borderColor: "#D4AF37" }}
                          whileTap={{ scale: 0.95 }}
                          onClick={() => handleGate3Tap(wt)}
                          className={`relative min-h-[66px] rounded-xl ${KEYCAP_SURFACE} p-3 flex flex-col items-center justify-center gap-1 transition-colors cursor-pointer touch-manipulation`}
                        >
                          <span className="hidden sm:inline-block absolute top-2 right-2.5 text-[9px] font-mono text-[#52525B]">
                            {idx + 1}
                          </span>
                          <span className="text-[10px] font-mono font-bold uppercase tracking-wider text-[#B8890D]">
                            Gift Crate
                          </span>
                          <span className="text-lg font-mono tabular-nums font-extrabold text-[#111827]">
                            {wt} kg
                          </span>
                        </motion.button>
                      ))}
                    </div>
                  </div>
                )}

                {/* GATE 4: FOGGY RUDOLPH PATH */}
                {currentGate === 4 && currentGate4Round && (
                  <div className="text-center">
                    <h2 className="font-serif text-xl sm:text-2xl text-[#111827] tracking-tight mb-2">
                      Gate 04 - Foggy Rudolph Path ({gate4RoundIdx + 1} / 3)
                    </h2>

                    <div className="inline-block rounded-xl bg-[#FAFAFA] border border-[#E5E7EB] px-3.5 py-2 text-xs sm:text-sm font-bold text-[#111827] mb-5">
                      <span className="stroop-green text-emerald-700">GREEN</span> = Tap SAME direction
                      <span className="mx-2 text-[#E5E7EB]">|</span>
                      <span className="text-red-600">RED</span> = Tap OPPOSITE direction
                    </div>

                    <div className="flex flex-col items-center justify-center mb-6">
                      <motion.div
                        key={`arrow-${gate4RoundIdx}-${currentGate4Round.arrowDir}-${currentGate4Round.color}`}
                        initial={{ scale: 0.84, opacity: 0 }}
                        animate={{ scale: 1, opacity: 1 }}
                        transition={SPRING_TACTILE}
                        className={`w-28 h-28 sm:w-32 sm:h-32 rounded-2xl flex items-center justify-center border-2 ${
                          currentGate4Round.color === "green"
                            ? "stroop-green-box bg-emerald-50 border-emerald-600 text-emerald-700 shadow-xs"
                            : "bg-red-50 border-red-500 text-red-600 shadow-xs"
                        }`}
                      >
                        {currentGate4Round.arrowDir === "up" && (
                          <ArrowUp className="w-16 h-16 stroke-[3]" />
                        )}
                        {currentGate4Round.arrowDir === "down" && (
                          <ArrowDown className="w-16 h-16 stroke-[3]" />
                        )}
                        {currentGate4Round.arrowDir === "left" && (
                          <ArrowLeft className="w-16 h-16 stroke-[3]" />
                        )}
                        {currentGate4Round.arrowDir === "right" && (
                          <ArrowRight className="w-16 h-16 stroke-[3]" />
                        )}
                      </motion.div>
                    </div>

                    <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 max-w-md mx-auto">
                      {(
                        [
                          { id: "left", label: "Left", Icon: ArrowLeft },
                          { id: "up", label: "Up", Icon: ArrowUp },
                          { id: "down", label: "Down", Icon: ArrowDown },
                          { id: "right", label: "Right", Icon: ArrowRight },
                        ] as const
                      ).map(({ id, label, Icon }) => (
                        <motion.button
                          key={id}
                          type="button"
                          whileHover={{ scale: 1.03, borderColor: "#1E3A2F" }}
                          whileTap={{ scale: 0.94 }}
                          transition={SPRING_TACTILE}
                          onClick={() => handleGate4Tap(id)}
                          className={`min-h-[58px] rounded-xl ${KEYCAP_SURFACE} text-[#111827] font-bold text-sm flex items-center justify-center gap-2 transition-colors cursor-pointer touch-manipulation`}
                        >
                          <Icon className="w-5 h-5 text-[#1E3A2F]" />
                          <span>{label}</span>
                        </motion.button>
                      ))}
                    </div>
                  </div>
                )}

                {/* GATE 5: NORTH POLE GIFT DEFUSE */}
                {currentGate === 5 && (
                  <div>
                    <div className="text-center mb-5">
                      <h2 className="font-serif text-xl sm:text-2xl text-[#111827] tracking-tight mb-1">
                        Gate 05 - North Pole Gift Defuse
                      </h2>
                      <p className="text-xs sm:text-sm text-[#52525B]">
                        Deduce and tap the one safe wire to stop the clock.
                      </p>
                    </div>

                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 mb-6 max-w-xl mx-auto">
                      {runData.gate5.clues.map((clue, i) => (
                        <motion.div
                          key={i}
                          initial={{ opacity: 0, y: 8 }}
                          animate={{ opacity: 1, y: 0 }}
                          transition={{ ...SPRING_SMOOTH, delay: i * 0.06 }}
                          className="rounded-xl bg-[#F0F4F2] border border-[#1E3A2F]/20 p-3.5 text-left"
                        >
                          <div className="text-[10px] font-mono font-bold uppercase tracking-wider text-[#B8890D] mb-1">
                            Clue 0{i + 1}
                          </div>
                          <p className="text-sm font-semibold text-[#111827] leading-snug">{clue}</p>
                        </motion.div>
                      ))}
                    </div>

                    <div className="grid grid-cols-4 gap-2.5 sm:gap-4 max-w-xl mx-auto">
                      {runData.gate5.wires.map((wire, idx) => (
                        <motion.button
                          key={wire.id}
                          type="button"
                          initial={{ opacity: 0, y: 12 }}
                          animate={{ opacity: 1, y: 0 }}
                          transition={{ ...SPRING_TACTILE, delay: idx * 0.045 }}
                          whileHover={{ scale: 1.03, y: -2, borderColor: "#1E3A2F" }}
                          whileTap={{ scale: 0.94 }}
                          onClick={() => handleGate5Tap(wire.id)}
                          className={`relative min-h-[126px] rounded-xl ${KEYCAP_SURFACE} p-3 flex flex-col items-center justify-between transition-colors cursor-pointer touch-manipulation`}
                        >
                          <span className="text-[10px] font-mono text-[#52525B]">
                            SLOT {idx + 1}
                          </span>

                          {/* Copper Terminal Cap */}
                          <span className="w-6 h-1.5 rounded-sm bg-[#B8890D] block mt-1" />

                          <div
                            className="w-4 flex-1 my-0.5 rounded-sm relative overflow-hidden border border-[#CBD5E1]"
                            style={{ backgroundColor: wire.hex }}
                          >
                            <div className="w-full h-1 bg-black/25 absolute top-1/2 -translate-y-1/2" />
                          </div>

                          {/* Copper Bottom Clamp */}
                          <span className="w-6 h-1.5 rounded-sm bg-[#B8890D] block mb-1" />

                          <span className="text-xs sm:text-sm font-bold text-[#111827]">
                            {wire.label}
                          </span>
                        </motion.button>
                      ))}
                    </div>
                  </div>
                )}
              </motion.div>
            )}

            {/* PHASE 3: COMPLETION SUMMARY CARD */}
            {phase === "completed" && (
              <motion.div
                key="phase-completed"
                initial={{ opacity: 0, scale: 0.97 }}
                animate={{ opacity: 1, scale: 1 }}
                transition={SPRING_SMOOTH}
                className="text-center py-2 sm:py-4"
              >
                <div className="flex flex-wrap items-center justify-center gap-2 mb-3">
                  <span className="inline-flex items-center px-3 py-1 rounded-full bg-[#F0F4F2] border border-[#1E3A2F]/25 text-[#1E3A2F] text-xs font-mono font-bold uppercase tracking-wider">
                    5 / 5 Gates Cleared
                  </span>
                  <span className="inline-flex items-center gap-1 px-3 py-1 rounded-full bg-[#FFFBEB] border border-[#D4AF37]/50 text-[#B8890D] text-xs font-mono font-extrabold uppercase tracking-wider">
                    <Award className="w-3.5 h-3.5" />
                    <span>{sprintRankBadge.grade} · {sprintRankBadge.label}</span>
                  </span>
                </div>

                <h2 className="font-display font-extrabold text-3xl text-[#111827] tracking-[-0.03em] mb-1.5">
                  Sprint Complete
                </h2>
                <p className="text-xs sm:text-sm text-[#52525B] mb-6">
                  {submitting
                    ? "Recording score to leaderboard..."
                    : submittedResult?.isOfficial
                    ? submittedResult.rank
                      ? `Official score saved - Rank #${submittedResult.rank}`
                      : "Official score saved to leaderboard."
                    : isPracticeMode
                    ? "Practice sprint completed."
                    : "Run recorded."}
                </p>

                <div className="grid grid-cols-3 gap-3 max-w-lg mx-auto mb-4">
                  <motion.div
                    initial={{ opacity: 0, y: 10 }}
                    animate={{ opacity: 1, y: 0 }}
                    transition={{ ...SPRING_SMOOTH, delay: 0.05 }}
                    className="rounded-xl bg-[#FAFAFA] border border-[#E5E7EB] p-3.5"
                  >
                    <div className="text-[11px] font-mono font-bold uppercase tracking-wider text-[#1E3A2F] mb-1">
                      Total Time
                    </div>
                    <div className="text-lg sm:text-2xl font-mono font-extrabold text-[#111827] tabular-nums">
                      {elapsedSeconds.toFixed(2)}s
                    </div>
                  </motion.div>

                  <motion.div
                    initial={{ opacity: 0, y: 10 }}
                    animate={{ opacity: 1, y: 0 }}
                    transition={{ ...SPRING_SMOOTH, delay: 0.1 }}
                    className="rounded-xl bg-red-50/70 border border-red-200 p-3.5"
                  >
                    <div className="text-[11px] font-mono font-bold uppercase tracking-wider text-red-700 mb-1">
                      Mistakes
                    </div>
                    <div className="text-lg sm:text-2xl font-mono font-extrabold text-[#111827] tabular-nums">
                      {wrongTaps}
                    </div>
                  </motion.div>

                  <motion.div
                    initial={{ opacity: 0, y: 10 }}
                    animate={{ opacity: 1, y: 0 }}
                    transition={{ ...SPRING_SMOOTH, delay: 0.15 }}
                    className="rounded-xl bg-[#FFFBEB] border border-[#D4AF37]/50 p-3.5"
                  >
                    <div className="text-[11px] font-mono font-bold uppercase tracking-wider text-[#B8890D] mb-1">
                      Final Score
                    </div>
                    <div className="text-lg sm:text-2xl font-mono font-extrabold text-[#B8890D] tabular-nums">
                      {finalScore} PTS
                    </div>
                  </motion.div>
                </div>

                {/* Transparent Telemetry Breakdown */}
                <div className="max-w-lg mx-auto mb-7 rounded-xl bg-[#FAFAFA] border border-[#E5E7EB] px-4 py-2.5 flex items-center justify-between text-[11px] font-mono text-[#52525B] tabular-nums">
                  <span>Base 1200</span>
                  <span>Time -{timePenaltyPts}</span>
                  <span>Mistakes -{mistakePenaltyPts}</span>
                  <span className="text-[#1E3A2F] font-bold">Total {finalScore}</span>
                </div>

                <div className="flex flex-col sm:flex-row items-center justify-center gap-3">
                  <motion.button
                    type="button"
                    whileHover={{ scale: 1.02 }}
                    whileTap={{ scale: 0.97 }}
                    transition={SPRING_TACTILE}
                    onClick={() => handleStartSprint(true)}
                    className="challenges-cta w-full sm:w-auto min-h-[48px] px-6 py-3 rounded-xl bg-[#1E3A2F] hover:bg-[#142921] text-white font-semibold text-sm shadow-xs inline-flex items-center justify-center gap-2 cursor-pointer touch-manipulation"
                  >
                    <RotateCcw className="w-4 h-4 text-[#E5C76B]" />
                    <span>Play Again (Practice)</span>
                  </motion.button>

                  {onOpenLeaderboard && (
                    <motion.button
                      type="button"
                      whileHover={{ scale: 1.02 }}
                      whileTap={{ scale: 0.97 }}
                      transition={SPRING_TACTILE}
                      onClick={onOpenLeaderboard}
                      className="w-full sm:w-auto min-h-[48px] px-6 py-3 rounded-xl bg-[#FFFFFF] hover:bg-[#FAFAFA] border border-[#E5E7EB] hover:border-[#1E3A2F] text-[#111827] font-semibold text-sm transition-colors inline-flex items-center justify-center gap-2 cursor-pointer touch-manipulation"
                    >
                      <Trophy className="w-4 h-4 text-[#D4AF37]" />
                      <span>View Leaderboard</span>
                    </motion.button>
                  )}
                </div>
              </motion.div>
            )}
          </AnimatePresence>
        </div>
      </motion.div>
    </motion.div>
  );
}
