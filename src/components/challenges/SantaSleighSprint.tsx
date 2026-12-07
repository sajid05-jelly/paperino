"use client";

import React, { useCallback, useEffect, useRef, useState } from "react";
import { AnimatePresence, motion } from "framer-motion";
import {
  AlertTriangle,
  ArrowDown,
  ArrowLeft,
  ArrowRight,
  ArrowUp,
  Clock,
  Lock,
  Play,
  RotateCcw,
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

const GATE_SPECS: { num: GateNumber; code: string; name: string; cue: string }[] = [
  { num: 1, code: "01", name: "Odd Elf Out", cue: "4x4 visual scan" },
  { num: 2, code: "02", name: "Chimney Lights", cue: "4-bulb memory" },
  { num: 3, code: "03", name: "Sleigh Balance", cue: "Quick weight math" },
  { num: 4, code: "04", name: "Foggy Path", cue: "3x Stroop reflex" },
  { num: 5, code: "05", name: "Gift Defuse", cue: "2-clue wire logic" },
];

const SPRING_TACTILE = { type: "spring" as const, stiffness: 440, damping: 28 };
const SPRING_SMOOTH = { type: "spring" as const, stiffness: 280, damping: 25 };

/** Raycast-inspired tactile surface styling */
const KEYCAP_SURFACE =
  "bg-gradient-to-b from-[#17181e] to-[#0e0f13] border border-[#262830] border-t-white/15 shadow-[inset_0_1px_0_rgba(255,255,255,0.06),0_4px_12px_rgba(0,0,0,0.45)]";

/** Custom crisp Santa's Sleigh SVG for the flight telemetry rail */
function SleighSvg({ className = "w-7 h-5" }: { className?: string }) {
  return (
    <svg viewBox="0 0 40 28" fill="none" className={className} aria-hidden="true">
      <path
        d="M4 22H33C36 22 38 19.5 38 17"
        stroke="#f59e0b"
        strokeWidth="2.4"
        strokeLinecap="round"
      />
      <path d="M11 18V22M26 18V22" stroke="#f59e0b" strokeWidth="2" strokeLinecap="round" />
      <path
        d="M5 10C5 10 8 18 14 18H28C31 18 33 14.5 33 11H24L21 7H9L5 10Z"
        fill="#dc2626"
        stroke="#fca5a5"
        strokeWidth="1.2"
        strokeLinejoin="round"
      />
      <rect x="13" y="3" width="6" height="5" rx="1" fill="#06b6d4" />
      <rect x="20" y="5" width="5" height="5" rx="1" fill="#8b5cf6" />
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
          stroke="#fca5a5"
          strokeWidth="1.5"
          strokeLinejoin="round"
        />
        <rect x="8" y="30" width="29" height="7" rx="3.5" fill="#f8fafc" />
        {!missingPom && <circle cx="37.5" cy="18.5" r="4.2" fill="#f8fafc" />}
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
        stroke="#f8fafc"
        strokeWidth="7"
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
  const currentGate4Round = runData.gate4.rounds[gate4RoundIdx] || runData.gate4.rounds[0];

  return (
    <motion.div
      initial={{ opacity: 0, y: 14 }}
      animate={{ opacity: 1, y: 0 }}
      transition={SPRING_SMOOTH}
      className="w-full max-w-3xl mx-auto select-none"
    >
      {/* Unified Obsidian Command Stage */}
      <motion.div
        animate={isShaking ? { x: [0, -10, 10, -7, 7, -3, 3, 0] } : { x: 0 }}
        transition={{ duration: 0.36, ease: "easeInOut" }}
        data-shake-tick={shakeCount}
        className={`relative rounded-3xl bg-[#0F1014]/92 backdrop-blur-2xl border border-t-white/15 shadow-[0_0_0_1px_rgba(255,255,255,0.06),0_28px_80px_-12px_rgba(0,0,0,0.88)] overflow-hidden transition-colors ${
          isShaking ? "border-red-500/65" : "border-[#23252C]"
        }`}
      >
        {/* Crisp Top Hairline Brand Highlight */}
        <div className="h-[2px] w-full bg-gradient-to-r from-violet-500 via-cyan-400 to-amber-400 opacity-90" />

        {/* Integrated Telemetry HUD Bar */}
        <div className="px-4 sm:px-6 pt-4 pb-3.5 border-b border-white/[0.07] bg-[#0B0C10]/70">
          <div className="flex flex-wrap items-center justify-between gap-2.5 mb-3.5">
            {/* Jitter-Free Tabular Monospace Clock (cyan glow ONLY while running) */}
            <div
              className={`inline-flex items-center gap-2.5 px-3.5 py-2 rounded-xl border transition-all ${
                phase === "playing"
                  ? "bg-cyan-950/35 border-cyan-400/60 shadow-[0_0_22px_rgba(6,182,212,0.24)]"
                  : "bg-[#13141a] border-[#24262f]"
              }`}
            >
              <Clock
                className={`w-4 h-4 ${
                  phase === "playing" ? "text-cyan-400" : "text-gray-400"
                }`}
              />
              <span className="font-mono tabular-nums text-lg sm:text-xl font-bold tracking-tight text-[#f7f8f8]">
                {formatSprintClock(elapsedMs)}
              </span>
            </div>

            {/* Active Telemetry Gate Pill */}
            <div className="text-xs sm:text-sm font-semibold text-[#d0d6e0] bg-[#14151b] border border-[#252730] border-t-white/15 px-3.5 py-1.5 rounded-xl">
              {phase === "completed"
                ? "Run Complete • 5 / 5 Gates"
                : phase === "playing"
                ? `Gate ${GATE_SPECS[currentGate - 1].code} / 05 • ${GATE_SPECS[currentGate - 1].name}`
                : isPracticeMode
                ? "Command Deck • Practice"
                : "Command Deck • Official"}
            </div>

            {/* Right Group: Mistakes + Sound Mute Toggle */}
            <div className="flex items-center gap-2">
              <div
                className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl border text-xs sm:text-sm font-bold tabular-nums transition-colors ${
                  isShaking
                    ? "bg-red-500/25 border-red-400 text-red-100"
                    : wrongTaps > 0
                    ? "bg-red-950/40 border-red-500/35 text-red-300"
                    : "bg-[#13141a] border-[#24262f] text-gray-300"
                }`}
              >
                <AlertTriangle className="w-3.5 h-3.5 text-red-400" />
                <span>
                  {wrongTaps} {wrongTaps === 1 ? "Mistake" : "Mistakes"}
                </span>
                {wrongTaps > 0 && (
                  <span className="text-red-400 font-mono">(-{mistakePenaltyPts})</span>
                )}
              </div>

              <button
                type="button"
                onClick={() => setSoundEnabled((s) => !s)}
                aria-label={soundEnabled ? "Mute sound effects" : "Enable sound effects"}
                title={soundEnabled ? "Sound On" : "Sound Off"}
                className="p-2 rounded-xl bg-[#13141a] border border-[#24262f] hover:border-white/25 text-gray-400 hover:text-white transition-colors cursor-pointer"
              >
                {soundEnabled ? (
                  <Volume2 className="w-4 h-4 text-cyan-400" />
                ) : (
                  <VolumeX className="w-4 h-4" />
                )}
              </button>
            </div>
          </div>

          {/* Horizontal Flight Track + Spring-Gliding Sleigh */}
          <div className="relative pt-4 pb-1 px-2">
            <div className="h-1.5 w-full rounded-full bg-white/[0.07] overflow-hidden">
              <motion.div
                className="h-full rounded-full bg-gradient-to-r from-violet-500 via-cyan-400 to-amber-400"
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
              <SleighSvg className="w-7 h-5 drop-shadow-[0_2px_10px_rgba(245,158,11,0.6)]" />
            </motion.div>

            <div className="flex justify-between mt-2.5">
              {GATE_SPECS.map((spec) => {
                const cleared =
                  phase === "completed" || (phase === "playing" && currentGate > spec.num);
                const active = phase === "playing" && currentGate === spec.num;
                return (
                  <div key={spec.num} className="flex flex-col items-center">
                    <span
                      className={`w-6 h-6 rounded-full text-[10px] font-mono font-bold flex items-center justify-center border transition-all ${
                        cleared
                          ? "bg-emerald-500/20 border-emerald-400/70 text-emerald-300"
                          : active
                          ? "bg-cyan-500/25 border-cyan-400 text-cyan-100 ring-2 ring-cyan-400/30"
                          : "bg-[#121318] border-[#262830] text-gray-500"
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
                className="mb-4 px-3.5 py-2 rounded-xl bg-red-500/15 border border-red-500/40 text-red-200 text-xs sm:text-sm font-bold text-center"
              >
                Snowstorm Freeze — Penalty (-40 PTS)
              </motion.div>
            )}
          </AnimatePresence>

          <AnimatePresence mode="wait">
            {/* PHASE 1: COHESIVE MISSION BRIEFING (ZERO DUPLICATE HEADLINE) */}
            {phase === "idle" && (
              <motion.div
                key="phase-idle"
                initial={{ opacity: 0, y: 8 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, y: -8 }}
                transition={SPRING_SMOOTH}
              >
                {/* 5 Recessed Linear/Raycast Gate Cards (`01` to `05`) */}
                <div className="grid grid-cols-1 sm:grid-cols-5 gap-2.5 mb-6">
                  {GATE_SPECS.map((spec, idx) => {
                    const isArmed = spec.num === 1;
                    return (
                      <motion.div
                        key={spec.code}
                        initial={{ opacity: 0, y: 10 }}
                        animate={{ opacity: 1, y: 0 }}
                        transition={{ ...SPRING_SMOOTH, delay: idx * 0.045 }}
                        className={`rounded-2xl border border-t-white/15 p-3.5 flex sm:flex-col items-center sm:items-start justify-between sm:justify-start gap-2 transition-colors ${
                          isArmed
                            ? "bg-gradient-to-b from-violet-500/18 to-cyan-500/[0.06] border-cyan-400/40 shadow-[inset_0_1px_0_rgba(255,255,255,0.16)]"
                            : "bg-[#14151a] border-[#252730] text-gray-400"
                        }`}
                      >
                        <div className="flex items-center justify-between w-auto sm:w-full gap-2">
                          <span
                            className={`text-[11px] font-mono font-bold tracking-wider ${
                              isArmed ? "text-cyan-300" : "text-gray-500"
                            }`}
                          >
                            GATE {spec.code}
                          </span>
                          {!isArmed ? (
                            <Lock className="w-3 h-3 text-gray-500 shrink-0" />
                          ) : (
                            <span className="w-2 h-2 rounded-full bg-cyan-400 shadow-[0_0_8px_rgba(6,182,212,0.9)]" />
                          )}
                        </div>
                        <div className="text-right sm:text-left">
                          <div className="text-xs sm:text-sm font-bold text-[#f7f8f8] tracking-tight leading-tight">
                            {spec.name}
                          </div>
                          <div className="text-[11px] text-[#8a8f98] mt-0.5">{spec.cue}</div>
                        </div>
                      </motion.div>
                    );
                  })}
                </div>

                {/* High-Contrast Violet-to-Cyan Primary CTA + Clean Outline Leaderboard */}
                <div className="flex flex-col sm:flex-row items-center justify-center gap-3">
                  <motion.button
                    type="button"
                    disabled={isStarting}
                    whileHover={{ scale: 1.02 }}
                    whileTap={{ scale: 0.97 }}
                    transition={SPRING_TACTILE}
                    onClick={() => handleStartSprint(hasCompletedOfficialToday)}
                    className="w-full sm:w-auto min-h-[50px] px-8 py-3 rounded-xl bg-gradient-to-r from-violet-600 to-cyan-500 border border-white/15 border-t-white/30 text-white font-bold text-sm sm:text-base tracking-tight shadow-[0_0_28px_rgba(139,92,246,0.38)] hover:shadow-[0_0_36px_rgba(6,182,212,0.48)] transition-shadow inline-flex items-center justify-center gap-2 cursor-pointer disabled:opacity-60 touch-manipulation"
                  >
                    <Play className="w-4 h-4 fill-current" />
                    <span>
                      {isStarting
                        ? "Launching Sprint..."
                        : hasCompletedOfficialToday
                        ? "Start Practice Sprint"
                        : "Start Sprint"}
                    </span>
                  </motion.button>

                  {onOpenLeaderboard && (
                    <motion.button
                      type="button"
                      whileHover={{ scale: 1.02 }}
                      whileTap={{ scale: 0.97 }}
                      transition={SPRING_TACTILE}
                      onClick={onOpenLeaderboard}
                      className="w-full sm:w-auto min-h-[50px] px-6 py-3 rounded-xl bg-transparent hover:bg-white/[0.06] border border-[#2a2c36] border-t-white/20 text-[#d0d6e0] font-semibold text-sm transition-colors inline-flex items-center justify-center gap-2 cursor-pointer touch-manipulation"
                    >
                      <Trophy className="w-4 h-4 text-amber-400" />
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
                      <h2 className="text-lg sm:text-xl font-bold text-[#f7f8f8] tracking-tight">
                        Gate 01 — Odd Elf Out
                      </h2>
                      <p className="text-xs sm:text-sm text-[#8a8f98]">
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
                            whileHover={{ scale: 1.04, borderColor: "rgba(34,211,238,0.55)" }}
                            whileTap={{ scale: 0.93 }}
                            onClick={() => handleGate1Tap(idx)}
                            aria-label={`Elf icon ${idx + 1}`}
                            className={`aspect-square min-h-[56px] rounded-2xl ${KEYCAP_SURFACE} flex items-center justify-center transition-colors cursor-pointer touch-manipulation`}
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
                    <h2 className="text-lg sm:text-xl font-bold text-[#f7f8f8] tracking-tight mb-1">
                      Gate 02 — Chimney Light Sequence
                    </h2>
                    <p
                      className={`text-sm font-semibold mb-5 ${
                        isShowingSequence ? "text-amber-300" : "text-emerald-300"
                      }`}
                    >
                      {isShowingSequence
                        ? "Watch closely — Flashing pattern..."
                        : `Repeat the Sequence (${bulbInputIdx} / 4)`}
                    </p>

                    <div className="flex justify-center gap-2 mb-6">
                      {[0, 1, 2, 3].map((step) => (
                        <motion.div
                          key={step}
                          animate={{
                            scale: step < bulbInputIdx ? 1.08 : 1,
                            backgroundColor:
                              step < bulbInputIdx ? "#10b981" : "rgba(255,255,255,0.12)",
                          }}
                          className="h-2.5 w-9 rounded-full"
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
                            className={`relative flex flex-col items-center justify-center gap-2 p-2.5 sm:p-3 min-h-[100px] rounded-2xl ${KEYCAP_SURFACE} transition-colors cursor-pointer disabled:cursor-not-allowed touch-manipulation`}
                            style={
                              lit
                                ? {
                                    background: "rgba(255,255,255,0.12)",
                                    borderColor: bulb.color,
                                    boxShadow: `0 0 28px ${bulb.glow}`,
                                  }
                                : undefined
                            }
                          >
                            <span className="hidden sm:inline-block absolute top-2 right-2 text-[9px] font-mono text-gray-500">
                              {idx + 1}
                            </span>
                            <span className="w-5 h-2 rounded-t bg-zinc-400 block -mb-2" />
                            <motion.span
                              animate={{
                                scale: lit ? 1.18 : 1,
                                opacity: lit ? 1 : 0.42,
                              }}
                              transition={SPRING_TACTILE}
                              className="w-9 h-9 sm:w-11 sm:h-11 rounded-full block"
                              style={{
                                backgroundColor: bulb.color,
                                boxShadow: lit ? `0 0 22px ${bulb.color}` : "none",
                              }}
                            />
                            <span className="text-[11px] font-bold text-[#e2e8f0]">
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
                    <h2 className="text-lg sm:text-xl font-bold text-[#f7f8f8] tracking-tight mb-1">
                      Gate 03 — Sleigh Weight Balance
                    </h2>
                    <p className="text-xs sm:text-sm text-[#8a8f98] mb-5">
                      Tap the gift crate weight needed to balance the scale.
                    </p>

                    <div className="rounded-2xl bg-[#0B0C10] border border-[#24262f] border-t-white/15 p-4 sm:p-5 mb-5 max-w-xl mx-auto">
                      {/* Crisp Balance Beam Illustration */}
                      <div className="relative flex items-center justify-center mb-3">
                        <div className="w-3/4 h-1 rounded-full bg-gradient-to-r from-violet-400/60 via-amber-400 to-cyan-400/60" />
                      </div>
                      <div className="grid grid-cols-[1fr_auto_1fr] items-center gap-3">
                        <div className="rounded-xl bg-violet-500/10 border border-violet-500/30 p-3">
                          <div className="text-[10px] font-mono font-bold uppercase tracking-wider text-violet-300 mb-1.5">
                            Left Pan
                          </div>
                          <div className="text-xs sm:text-sm font-bold text-white tabular-nums">
                            {runData.gate3.leftItems[0].name} ({runData.gate3.leftItems[0].weight}kg)
                          </div>
                          <div className="text-xs text-gray-500 my-0.5">+</div>
                          <div className="text-xs sm:text-sm font-bold text-white tabular-nums">
                            {runData.gate3.leftItems[1].name} ({runData.gate3.leftItems[1].weight}kg)
                          </div>
                        </div>

                        <div className="flex flex-col items-center">
                          <span className="text-lg font-extrabold text-amber-400">=</span>
                          <div className="w-0 h-0 border-l-[10px] border-r-[10px] border-b-[14px] border-l-transparent border-r-transparent border-b-amber-400/80 mt-1" />
                        </div>

                        <div className="rounded-xl bg-cyan-500/10 border border-cyan-500/30 p-3">
                          <div className="text-[10px] font-mono font-bold uppercase tracking-wider text-cyan-300 mb-1.5">
                            Right Pan
                          </div>
                          <div className="text-xs sm:text-sm font-bold text-white tabular-nums">
                            {runData.gate3.rightKnown.name} ({runData.gate3.rightKnown.weight}kg)
                          </div>
                          <div className="text-xs text-gray-500 my-0.5">+</div>
                          <div className="inline-block px-3 py-1 rounded-lg bg-amber-500/20 border border-amber-400/50 text-amber-300 font-mono font-bold text-sm">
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
                          whileHover={{ scale: 1.03, y: -2, borderColor: "rgba(245,158,11,0.55)" }}
                          whileTap={{ scale: 0.95 }}
                          onClick={() => handleGate3Tap(wt)}
                          className={`relative min-h-[66px] rounded-2xl ${KEYCAP_SURFACE} p-3 flex flex-col items-center justify-center gap-1 transition-colors cursor-pointer touch-manipulation`}
                        >
                          <span className="hidden sm:inline-block absolute top-2 right-2.5 text-[9px] font-mono text-gray-500">
                            {idx + 1}
                          </span>
                          <span className="text-[10px] font-mono font-bold uppercase tracking-wider text-amber-300">
                            Gift Crate
                          </span>
                          <span className="text-lg font-mono tabular-nums font-extrabold text-white">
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
                    <h2 className="text-lg sm:text-xl font-bold text-[#f7f8f8] tracking-tight mb-2">
                      Gate 04 — Foggy Rudolph Path ({gate4RoundIdx + 1} / 3)
                    </h2>

                    <div className="inline-block rounded-xl bg-[#0B0C10] border border-[#24262f] px-3.5 py-2 text-xs sm:text-sm font-bold text-gray-200 mb-5">
                      <span className="text-emerald-400">GREEN</span> = Tap SAME direction
                      <span className="mx-2 text-gray-600">|</span>
                      <span className="text-red-400">RED</span> = Tap OPPOSITE direction
                    </div>

                    <div className="flex flex-col items-center justify-center mb-6">
                      <motion.div
                        key={`arrow-${gate4RoundIdx}-${currentGate4Round.arrowDir}-${currentGate4Round.color}`}
                        initial={{ scale: 0.84, opacity: 0 }}
                        animate={{ scale: 1, opacity: 1 }}
                        transition={SPRING_TACTILE}
                        className={`w-28 h-28 sm:w-32 sm:h-32 rounded-3xl flex items-center justify-center border-2 ${
                          currentGate4Round.color === "green"
                            ? "bg-emerald-500/15 border-emerald-400 text-emerald-400 shadow-[0_0_32px_rgba(16,185,129,0.28)]"
                            : "bg-red-500/15 border-red-400 text-red-400 shadow-[0_0_32px_rgba(239,68,68,0.28)]"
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
                          whileHover={{ scale: 1.03, borderColor: "rgba(139,92,246,0.55)" }}
                          whileTap={{ scale: 0.94 }}
                          transition={SPRING_TACTILE}
                          onClick={() => handleGate4Tap(id)}
                          className={`min-h-[58px] rounded-2xl ${KEYCAP_SURFACE} text-[#f7f8f8] font-bold text-sm flex items-center justify-center gap-2 transition-colors cursor-pointer touch-manipulation`}
                        >
                          <Icon className="w-5 h-5" />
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
                      <h2 className="text-lg sm:text-xl font-bold text-[#f7f8f8] tracking-tight mb-1">
                        Gate 05 — North Pole Gift Defuse
                      </h2>
                      <p className="text-xs sm:text-sm text-[#8a8f98]">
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
                          className="rounded-xl bg-[#13141c] border border-violet-500/30 border-t-white/15 p-3.5 text-left"
                        >
                          <div className="text-[10px] font-mono font-bold uppercase tracking-wider text-violet-300 mb-1">
                            Clue 0{i + 1}
                          </div>
                          <p className="text-sm font-semibold text-[#f7f8f8] leading-snug">{clue}</p>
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
                          whileHover={{ scale: 1.03, y: -2, borderColor: "rgba(255,255,255,0.4)" }}
                          whileTap={{ scale: 0.94 }}
                          onClick={() => handleGate5Tap(wire.id)}
                          className={`relative min-h-[126px] rounded-2xl ${KEYCAP_SURFACE} p-3 flex flex-col items-center justify-between transition-colors cursor-pointer touch-manipulation`}
                        >
                          <span className="text-[10px] font-mono text-[#8a8f98]">
                            SLOT {idx + 1}
                          </span>

                          {/* Copper Terminal Cap */}
                          <span className="w-6 h-1.5 rounded-sm bg-amber-500/80 block mt-1" />

                          <div
                            className="w-4 flex-1 my-0.5 rounded-sm relative overflow-hidden border border-white/25"
                            style={{ backgroundColor: wire.hex }}
                          >
                            <div className="w-full h-1 bg-black/40 absolute top-1/2 -translate-y-1/2" />
                          </div>

                          {/* Copper Bottom Clamp */}
                          <span className="w-6 h-1.5 rounded-sm bg-amber-500/80 block mb-1" />

                          <span className="text-xs sm:text-sm font-bold text-[#f7f8f8]">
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
                <div className="inline-flex items-center px-3 py-1 rounded-full bg-emerald-500/15 border border-emerald-400/35 text-emerald-300 text-xs font-mono font-bold uppercase tracking-wider mb-3">
                  5 / 5 Gates Cleared
                </div>

                <h2 className="text-2xl sm:text-3xl font-extrabold text-[#f7f8f8] tracking-tight mb-1.5">
                  Sprint Complete
                </h2>
                <p className="text-xs sm:text-sm text-[#8a8f98] mb-6">
                  {submitting
                    ? "Recording score to leaderboard..."
                    : submittedResult?.isOfficial
                    ? submittedResult.rank
                      ? `Official score saved — Rank #${submittedResult.rank}`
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
                    className="rounded-2xl bg-[#111218] border border-cyan-500/30 border-t-white/15 p-3.5"
                  >
                    <div className="text-[11px] font-mono font-bold uppercase tracking-wider text-cyan-300 mb-1">
                      Total Time
                    </div>
                    <div className="text-lg sm:text-2xl font-mono font-extrabold text-white tabular-nums">
                      {elapsedSeconds.toFixed(2)}s
                    </div>
                  </motion.div>

                  <motion.div
                    initial={{ opacity: 0, y: 10 }}
                    animate={{ opacity: 1, y: 0 }}
                    transition={{ ...SPRING_SMOOTH, delay: 0.1 }}
                    className="rounded-2xl bg-[#111218] border border-red-500/30 border-t-white/15 p-3.5"
                  >
                    <div className="text-[11px] font-mono font-bold uppercase tracking-wider text-red-300 mb-1">
                      Mistakes
                    </div>
                    <div className="text-lg sm:text-2xl font-mono font-extrabold text-white tabular-nums">
                      {wrongTaps}
                    </div>
                  </motion.div>

                  <motion.div
                    initial={{ opacity: 0, y: 10 }}
                    animate={{ opacity: 1, y: 0 }}
                    transition={{ ...SPRING_SMOOTH, delay: 0.15 }}
                    className="rounded-2xl bg-[#111218] border border-amber-400/45 border-t-white/15 p-3.5"
                  >
                    <div className="text-[11px] font-mono font-bold uppercase tracking-wider text-amber-300 mb-1">
                      Final Score
                    </div>
                    <div className="text-lg sm:text-2xl font-mono font-extrabold text-amber-300 tabular-nums">
                      {finalScore} PTS
                    </div>
                  </motion.div>
                </div>

                {/* Transparent Telemetry Breakdown */}
                <div className="max-w-lg mx-auto mb-7 rounded-xl bg-[#0B0C10] border border-[#23252C] px-4 py-2.5 flex items-center justify-between text-[11px] font-mono text-[#8a8f98] tabular-nums">
                  <span>Base 1200</span>
                  <span>Time -{timePenaltyPts}</span>
                  <span>Mistakes -{mistakePenaltyPts}</span>
                  <span className="text-white font-bold">Total {finalScore}</span>
                </div>

                <div className="flex flex-col sm:flex-row items-center justify-center gap-3">
                  <motion.button
                    type="button"
                    whileHover={{ scale: 1.02 }}
                    whileTap={{ scale: 0.97 }}
                    transition={SPRING_TACTILE}
                    onClick={() => handleStartSprint(true)}
                    className="w-full sm:w-auto min-h-[48px] px-6 py-3 rounded-xl bg-gradient-to-r from-violet-600 to-cyan-500 border border-white/15 border-t-white/25 text-white font-bold text-sm shadow-[0_0_24px_rgba(139,92,246,0.35)] inline-flex items-center justify-center gap-2 cursor-pointer touch-manipulation"
                  >
                    <RotateCcw className="w-4 h-4" />
                    <span>Play Again (Practice)</span>
                  </motion.button>

                  {onOpenLeaderboard && (
                    <motion.button
                      type="button"
                      whileHover={{ scale: 1.02 }}
                      whileTap={{ scale: 0.97 }}
                      transition={SPRING_TACTILE}
                      onClick={onOpenLeaderboard}
                      className="w-full sm:w-auto min-h-[48px] px-6 py-3 rounded-xl bg-transparent hover:bg-white/[0.06] border border-[#2a2c36] text-[#f7f8f8] font-bold text-sm transition-colors inline-flex items-center justify-center gap-2 cursor-pointer touch-manipulation"
                    >
                      <Trophy className="w-4 h-4 text-amber-400" />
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
