"use client";

import React, { useCallback, useEffect, useRef, useState } from "react";
import {
  AlertTriangle,
  ArrowDown,
  ArrowLeft,
  ArrowRight,
  ArrowUp,
  Clock,
  Play,
  RotateCcw,
  Trophy,
  Zap,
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

const GATE_LABELS = ["Odd Elf Out", "Chimney Lights", "Sleigh Balance", "Foggy Path", "Gift Defuse"];

/** Custom sleek Santa's Sleigh SVG for the 5-gate progress track */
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

/** Custom SVG festive icons for Gate 1 (Zero generic sparkles/stars) */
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

  // High-precision timer state
  const [elapsedMs, setElapsedMs] = useState<number>(0);
  const startPerfRef = useRef<number | null>(null);
  const rafRef = useRef<number | null>(null);

  // Penalties & visual feedback
  const [wrongTaps, setWrongTaps] = useState<number>(0);
  const [penaltyToast, setPenaltyToast] = useState<number>(0);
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

      // Brief 350ms warm-up before Step 0 flash
      const stepMs = 490; // 350ms ON + 140ms crisp OFF gap
      seq.forEach((bulbId, idx) => {
        const startAt = 260 + idx * stepMs;
        const onId = window.setTimeout(() => {
          setActiveBulb(bulbId);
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
    [clearFlashTimers]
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
    setWrongTaps((prev) => prev + 1);
    setPenaltyToast((prev) => prev + 1);
    setIsShaking(true);
    window.setTimeout(() => setIsShaking(false), 360);
  }, []);

  const handleStartSprint = async (practice: boolean = false) => {
    if (isStarting) return;
    setIsStarting(true);
    clearFlashTimers();

    let resolvedSessionId: string | null = null;
    let resolvedPractice = practice || hasCompletedOfficialToday;

    if (!resolvedPractice && onStartOfficialSession) {
      const sessionRes = await onStartOfficialSession();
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
    setPenaltyToast(0);
    setBulbInputIdx(0);
    setGate4RoundIdx(0);
    setSubmittedResult(null);
    setElapsedMs(0);

    startPerfRef.current = performance.now();
    setPhase("playing");
    setIsStarting(false);
  };

  const completeSprint = useCallback(
    async (finalMistakes: number) => {
      const exactMs = Math.max(100, Math.round(stopClock()));
      const finalScore = calculateSantaSprintScore(exactMs / 1000, finalMistakes);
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
    [stopClock, onSubmitOfficialScore, sessionId, isPracticeMode]
  );

  // Gate 1 tap handler
  const handleGate1Tap = (idx: number) => {
    if (phase !== "playing" || currentGate !== 1) return;
    if (idx === runData.gate1.oddIndex) {
      setCurrentGate(2);
    } else {
      triggerPenalty();
    }
  };

  // Gate 2 tap handler
  const handleGate2Tap = (bulbId: BulbColorId) => {
    if (phase !== "playing" || currentGate !== 2 || isShowingSequence) return;

    // Brief visual tap glow
    setActiveBulb(bulbId);
    window.setTimeout(() => {
      setActiveBulb((curr) => (curr === bulbId ? null : curr));
    }, 180);

    const expected = runData.gate2.sequence[bulbInputIdx];
    if (bulbId === expected) {
      const nextIdx = bulbInputIdx + 1;
      if (nextIdx >= runData.gate2.sequence.length) {
        clearFlashTimers();
        setCurrentGate(3);
      } else {
        setBulbInputIdx(nextIdx);
      }
    } else {
      triggerPenalty();
      const nextSeq = generateGate2Sequence();
      setRunData((prev) => ({ ...prev, gate2: nextSeq }));
    }
  };

  // Gate 3 tap handler
  const handleGate3Tap = (weight: number) => {
    if (phase !== "playing" || currentGate !== 3) return;
    if (weight === runData.gate3.answerWeight) {
      setGate4RoundIdx(0);
      setCurrentGate(4);
    } else {
      triggerPenalty();
    }
  };

  // Gate 4 tap handler
  const handleGate4Tap = (dir: DirectionId) => {
    if (phase !== "playing" || currentGate !== 4) return;
    const round = runData.gate4.rounds[gate4RoundIdx];
    if (!round) return;
    if (dir === round.expectedDir) {
      const nextRound = gate4RoundIdx + 1;
      if (nextRound >= runData.gate4.rounds.length) {
        setCurrentGate(5);
      } else {
        setGate4RoundIdx(nextRound);
      }
    } else {
      triggerPenalty();
    }
  };

  // Gate 5 tap handler
  const handleGate5Tap = (wireId: WireColorId) => {
    if (phase !== "playing" || currentGate !== 5) return;
    if (wireId === runData.gate5.safeWire) {
      void completeSprint(wrongTaps);
    } else {
      triggerPenalty();
    }
  };

  const progressRatio =
    phase === "completed" ? 1 : phase === "idle" ? 0 : (currentGate - 1) / 4;
  const finalScore = calculateSantaSprintScore(elapsedMs / 1000, wrongTaps);
  const currentGate4Round = runData.gate4.rounds[gate4RoundIdx] || runData.gate4.rounds[0];

  return (
    <div className="w-full max-w-3xl mx-auto select-none">
      {/* Top HUD Bar */}
      <div className="mb-4 rounded-2xl bg-[#10101a]/90 backdrop-blur-xl border border-violet-500/25 shadow-[0_8px_32px_rgba(0,0,0,0.45)] p-3.5 sm:p-4">
        <div className="flex flex-wrap items-center justify-between gap-3 mb-3">
          {/* Centisecond Timer */}
          <div className="inline-flex items-center gap-2 px-3 py-1.5 rounded-xl bg-black/50 border border-cyan-500/30">
            <Clock className="w-4 h-4 text-cyan-400" />
            <span className="font-mono text-lg sm:text-xl font-bold tracking-wider text-white tabular-nums">
              {formatSprintClock(elapsedMs)}
            </span>
          </div>

          {/* Gate Indicator Pill */}
          <div className="text-xs sm:text-sm font-semibold text-violet-200 bg-violet-500/15 border border-violet-500/30 px-3 py-1.5 rounded-xl">
            {phase === "completed"
              ? "5 / 5 Gates Cleared"
              : phase === "playing"
              ? `Gate ${currentGate} / 5 • ${GATE_LABELS[currentGate - 1]}`
              : "5-Gate Brain Sprint"}
          </div>

          {/* Mistakes / Penalty Counter */}
          <div
            className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl border text-xs sm:text-sm font-bold transition-transform ${
              isShaking
                ? "bg-red-500/25 border-red-400 text-red-200 scale-105"
                : wrongTaps > 0
                ? "bg-red-950/40 border-red-500/30 text-red-300"
                : "bg-black/40 border-white/10 text-gray-300"
            }`}
          >
            <AlertTriangle className="w-3.5 h-3.5 text-red-400" />
            <span>
              {wrongTaps} {wrongTaps === 1 ? "Mistake" : "Mistakes"}
            </span>
            {wrongTaps > 0 && (
              <span className="text-red-400 font-mono">(-{wrongTaps * 40} pts)</span>
            )}
          </div>
        </div>

        {/* Sleigh Progress Track across 5 Checkpoints */}
        <div className="relative pt-3 pb-1 px-2">
          <div className="h-2 w-full rounded-full bg-white/10 overflow-hidden">
            <div
              className="h-full rounded-full bg-gradient-to-r from-red-500 via-amber-400 to-cyan-400 transition-all duration-300 ease-out"
              style={{ width: `${Math.max(4, progressRatio * 100)}%` }}
            />
          </div>

          {/* Moving Sleigh */}
          <div
            className="absolute -top-1.5 transition-all duration-300 ease-out pointer-events-none"
            style={{
              left: `calc(${progressRatio * 92}% + 0%)`,
            }}
          >
            <SleighSvg className="w-8 h-6 drop-shadow-[0_2px_8px_rgba(245,158,11,0.55)]" />
          </div>

          {/* 5 Checkpoint Markers */}
          <div className="flex justify-between mt-2">
            {[1, 2, 3, 4, 5].map((g) => {
              const cleared = phase === "completed" || (phase === "playing" && currentGate > g);
              const active = phase === "playing" && currentGate === g;
              return (
                <div key={g} className="flex flex-col items-center">
                  <span
                    className={`w-5 h-5 rounded-full text-[10px] font-bold flex items-center justify-center border transition-colors ${
                      cleared
                        ? "bg-emerald-500/25 border-emerald-400 text-emerald-300"
                        : active
                        ? "bg-cyan-500/25 border-cyan-400 text-cyan-200 ring-2 ring-cyan-400/30"
                        : "bg-black/50 border-white/15 text-gray-500"
                    }`}
                  >
                    {g}
                  </span>
                </div>
              );
            })}
          </div>
        </div>
      </div>

      {/* Main Single-Container Arena */}
      <div
        key={`shake-${penaltyToast}`}
        className={`relative rounded-3xl bg-[#10101c]/90 backdrop-blur-xl border border-white/10 shadow-[0_16px_48px_rgba(0,0,0,0.6)] p-5 sm:p-7 overflow-hidden transition-transform ${
          isShaking ? "animate-[shake_0.34s_ease-in-out] border-red-500/60" : ""
        }`}
      >
        <style jsx>{`
          @keyframes shake {
            0%,
            100% {
              transform: translate3d(0, 0, 0);
            }
            20% {
              transform: translate3d(-8px, 0, 0);
            }
            40% {
              transform: translate3d(8px, 0, 0);
            }
            60% {
              transform: translate3d(-5px, 0, 0);
            }
            80% {
              transform: translate3d(5px, 0, 0);
            }
          }
        `}</style>

        {/* Subtle Top Festive Accent Line */}
        <div className="absolute top-0 inset-x-0 h-[2px] bg-gradient-to-r from-red-500 via-amber-400 to-cyan-400 opacity-80" />

        {/* Snowstorm Penalty Flash Banner */}
        {isShaking && (
          <div className="mb-4 px-3 py-2 rounded-xl bg-red-500/15 border border-red-500/40 text-red-200 text-xs sm:text-sm font-bold text-center">
            Snowstorm Freeze — Wrong Tap (-40 PTS)
          </div>
        )}

        {/* PHASE 1: IDLE / BRIEFING SCREEN */}
        {phase === "idle" && (
          <div className="text-center py-4 sm:py-6">
            <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-amber-500/10 border border-amber-400/30 text-amber-300 text-xs font-bold uppercase tracking-wider mb-4">
              <Zap className="w-3.5 h-3.5" />
              <span>5 Sequential IQ Gates</span>
            </div>

            <h2 className="text-2xl sm:text-3xl font-extrabold text-white tracking-tight mb-3">
              Santa&apos;s Sleigh Flight
            </h2>
            <p className="text-sm sm:text-base text-gray-300 max-w-xl mx-auto mb-6">
              Race the clock through 5 single-tap festive brain gates. Zero typing — speed and
              accuracy determine your rank.
            </p>

            <div className="grid grid-cols-1 sm:grid-cols-5 gap-2.5 text-left mb-7">
              {GATE_LABELS.map((label, i) => (
                <div
                  key={label}
                  className="rounded-xl bg-white/[0.03] border border-white/10 p-3"
                >
                  <div className="text-[11px] font-mono font-bold text-cyan-400 mb-0.5">
                    GATE 0{i + 1}
                  </div>
                  <div className="text-xs font-semibold text-white">{label}</div>
                </div>
              ))}
            </div>

            <div className="flex flex-col sm:flex-row items-center justify-center gap-3">
              <button
                type="button"
                disabled={isStarting}
                onClick={() => handleStartSprint(hasCompletedOfficialToday)}
                className="w-full sm:w-auto min-h-[48px] px-7 py-3 rounded-xl bg-gradient-to-r from-violet-600 to-cyan-500 hover:from-violet-500 hover:to-cyan-400 text-white font-bold text-base shadow-[0_0_24px_rgba(139,92,246,0.4)] transition-all active:scale-[0.98] inline-flex items-center justify-center gap-2 cursor-pointer disabled:opacity-60 touch-manipulation"
              >
                <Play className="w-4 h-4 fill-current" />
                <span>
                  {isStarting
                    ? "Starting Sprint..."
                    : hasCompletedOfficialToday
                    ? "Start Practice Sprint"
                    : "Start Sprint"}
                </span>
              </button>

              {onOpenLeaderboard && (
                <button
                  type="button"
                  onClick={onOpenLeaderboard}
                  className="w-full sm:w-auto min-h-[48px] px-5 py-3 rounded-xl bg-white/[0.05] hover:bg-white/[0.1] border border-white/15 text-gray-200 font-semibold text-sm transition-colors inline-flex items-center justify-center gap-2 cursor-pointer touch-manipulation"
                >
                  <Trophy className="w-4 h-4 text-amber-400" />
                  <span>Leaderboard</span>
                </button>
              )}
            </div>
          </div>
        )}

        {/* PHASE 2: ACTIVE 5-GATE SPRINT */}
        {phase === "playing" && (
          <div>
            {/* GATE 1: ODD ELF OUT */}
            {currentGate === 1 && (
              <div>
                <div className="text-center mb-4">
                  <h3 className="text-lg sm:text-xl font-bold text-white">
                    Gate 1: Odd Elf Out
                  </h3>
                  <p className="text-xs sm:text-sm text-gray-400">
                    Tap the 1 icon with a visual flaw to unlock Gate 2.
                  </p>
                </div>

                <div className="grid grid-cols-4 gap-2.5 sm:gap-3 max-w-md mx-auto">
                  {Array.from({ length: runData.gate1.totalCells }).map((_, idx) => {
                    const isOdd = idx === runData.gate1.oddIndex;
                    return (
                      <button
                        key={idx}
                        type="button"
                        onClick={() => handleGate1Tap(idx)}
                        aria-label={`Elf icon ${idx + 1}`}
                        className="aspect-square min-h-[56px] rounded-2xl bg-white/[0.04] hover:bg-violet-500/15 active:scale-95 border border-white/10 hover:border-cyan-400/50 flex items-center justify-center transition-all cursor-pointer touch-manipulation"
                      >
                        <Gate1IconSvg
                          theme={runData.gate1.theme}
                          flaw={runData.gate1.flaw}
                          isOdd={isOdd}
                        />
                      </button>
                    );
                  })}
                </div>
              </div>
            )}

            {/* GATE 2: CHIMNEY LIGHT SEQUENCE */}
            {currentGate === 2 && (
              <div className="text-center">
                <h3 className="text-lg sm:text-xl font-bold text-white mb-1">
                  Gate 2: Chimney Light Sequence
                </h3>
                <p
                  className={`text-sm font-semibold mb-5 ${
                    isShowingSequence ? "text-amber-300" : "text-emerald-300"
                  }`}
                >
                  {isShowingSequence
                    ? "Watch closely — Memorizing sequence..."
                    : `Repeat the Sequence (${bulbInputIdx} / 4)`}
                </p>

                {/* Step progress pills */}
                <div className="flex justify-center gap-2 mb-6">
                  {[0, 1, 2, 3].map((step) => (
                    <div
                      key={step}
                      className={`h-2.5 w-8 rounded-full transition-colors ${
                        step < bulbInputIdx
                          ? "bg-emerald-400"
                          : "bg-white/15"
                      }`}
                    />
                  ))}
                </div>

                {/* 5 Interactive Christmas Bulbs */}
                <div className="grid grid-cols-5 gap-2 sm:gap-3 max-w-lg mx-auto">
                  {CHIMNEY_BULBS.map((bulb) => {
                    const lit = activeBulb === bulb.id;
                    return (
                      <button
                        key={bulb.id}
                        type="button"
                        disabled={isShowingSequence}
                        onClick={() => handleGate2Tap(bulb.id)}
                        className="flex flex-col items-center justify-center gap-2 p-2.5 sm:p-3 min-h-[92px] rounded-2xl bg-white/[0.04] border border-white/10 hover:border-white/30 active:scale-95 transition-all cursor-pointer disabled:cursor-not-allowed touch-manipulation"
                        style={
                          lit
                            ? {
                                backgroundColor: "rgba(255,255,255,0.14)",
                                borderColor: bulb.color,
                                boxShadow: `0 0 26px ${bulb.glow}`,
                              }
                            : undefined
                        }
                      >
                        {/* Bulb Cap */}
                        <span className="w-5 h-2 rounded-t bg-zinc-400 block -mb-2" />
                        {/* Bulb Glass */}
                        <span
                          className="w-9 h-9 sm:w-11 sm:h-11 rounded-full block transition-transform duration-100"
                          style={{
                            backgroundColor: bulb.color,
                            opacity: lit ? 1 : 0.42,
                            transform: lit ? "scale(1.14)" : "scale(1)",
                            boxShadow: lit ? `0 0 20px ${bulb.color}` : "none",
                          }}
                        />
                        <span className="text-[11px] font-bold text-gray-200">
                          {bulb.label}
                        </span>
                      </button>
                    );
                  })}
                </div>
              </div>
            )}

            {/* GATE 3: SLEIGH WEIGHT BALANCE */}
            {currentGate === 3 && (
              <div className="text-center">
                <h3 className="text-lg sm:text-xl font-bold text-white mb-1">
                  Gate 3: Sleigh Weight Balance
                </h3>
                <p className="text-xs sm:text-sm text-gray-400 mb-5">
                  Tap the exact gift crate weight needed to balance both sides.
                </p>

                {/* Visual Scale Card */}
                <div className="rounded-2xl bg-black/45 border border-white/10 p-4 sm:p-5 mb-5 max-w-xl mx-auto">
                  <div className="grid grid-cols-[1fr_auto_1fr] items-center gap-3">
                    {/* Left Side */}
                    <div className="rounded-xl bg-violet-500/10 border border-violet-500/30 p-3">
                      <div className="text-[10px] font-bold uppercase tracking-wider text-violet-300 mb-1.5">
                        Left Pan
                      </div>
                      <div className="text-xs sm:text-sm font-bold text-white">
                        {runData.gate3.leftItems[0].name} ({runData.gate3.leftItems[0].weight}kg)
                      </div>
                      <div className="text-xs text-gray-400 my-0.5">+</div>
                      <div className="text-xs sm:text-sm font-bold text-white">
                        {runData.gate3.leftItems[1].name} ({runData.gate3.leftItems[1].weight}kg)
                      </div>
                    </div>

                    {/* Center Fulcrum */}
                    <div className="flex flex-col items-center">
                      <span className="text-lg font-extrabold text-amber-400">=</span>
                      <div className="w-0 h-0 border-l-[10px] border-r-[10px] border-b-[14px] border-l-transparent border-r-transparent border-b-amber-400/80 mt-1" />
                    </div>

                    {/* Right Side */}
                    <div className="rounded-xl bg-cyan-500/10 border border-cyan-500/30 p-3">
                      <div className="text-[10px] font-bold uppercase tracking-wider text-cyan-300 mb-1.5">
                        Right Pan
                      </div>
                      <div className="text-xs sm:text-sm font-bold text-white">
                        {runData.gate3.rightKnown.name} ({runData.gate3.rightKnown.weight}kg)
                      </div>
                      <div className="text-xs text-gray-400 my-0.5">+</div>
                      <div className="inline-block px-3 py-1 rounded-lg bg-amber-500/20 border border-amber-400/50 text-amber-300 font-mono font-bold text-sm">
                        ? kg
                      </div>
                    </div>
                  </div>
                </div>

                {/* 4 Gift Box Options */}
                <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 max-w-lg mx-auto">
                  {runData.gate3.options.map((wt) => (
                    <button
                      key={wt}
                      type="button"
                      onClick={() => handleGate3Tap(wt)}
                      className="min-h-[64px] rounded-2xl bg-gradient-to-b from-white/[0.08] to-white/[0.02] hover:from-amber-500/20 hover:to-amber-600/10 border border-white/15 hover:border-amber-400/60 p-3 flex flex-col items-center justify-center gap-1 active:scale-95 transition-all cursor-pointer touch-manipulation"
                    >
                      <span className="text-[10px] font-bold uppercase tracking-wider text-amber-300">
                        Gift Crate
                      </span>
                      <span className="text-lg font-mono font-extrabold text-white">
                        {wt} kg
                      </span>
                    </button>
                  ))}
                </div>
              </div>
            )}

            {/* GATE 4: FOGGY RUDOLPH PATH */}
            {currentGate === 4 && currentGate4Round && (
              <div className="text-center">
                <h3 className="text-lg sm:text-xl font-bold text-white mb-2">
                  Gate 4: Foggy Rudolph Path ({gate4RoundIdx + 1} / 3)
                </h3>

                {/* Rule Banner */}
                <div className="inline-block rounded-xl bg-black/50 border border-white/15 px-3.5 py-2 text-xs sm:text-sm font-bold text-gray-200 mb-5">
                  <span className="text-emerald-400">GREEN</span> = Tap SAME direction
                  <span className="mx-2 text-gray-500">|</span>
                  <span className="text-red-400">RED</span> = Tap OPPOSITE direction
                </div>

                {/* Giant Stroop Vector Arrow */}
                <div className="flex flex-col items-center justify-center mb-6">
                  <div
                    className={`w-28 h-28 sm:w-32 sm:h-32 rounded-3xl flex items-center justify-center border-2 transition-colors ${
                      currentGate4Round.color === "green"
                        ? "bg-emerald-500/15 border-emerald-400 text-emerald-400 shadow-[0_0_28px_rgba(16,185,129,0.28)]"
                        : "bg-red-500/15 border-red-400 text-red-400 shadow-[0_0_28px_rgba(239,68,68,0.28)]"
                    }`}
                  >
                    {currentGate4Round.arrowDir === "up" && <ArrowUp className="w-16 h-16 stroke-[3]" />}
                    {currentGate4Round.arrowDir === "down" && <ArrowDown className="w-16 h-16 stroke-[3]" />}
                    {currentGate4Round.arrowDir === "left" && <ArrowLeft className="w-16 h-16 stroke-[3]" />}
                    {currentGate4Round.arrowDir === "right" && <ArrowRight className="w-16 h-16 stroke-[3]" />}
                  </div>
                </div>

                {/* 4 Directional Tap Buttons (>=56px tap target) */}
                <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 max-w-md mx-auto">
                  {(
                    [
                      { id: "left", label: "Left", Icon: ArrowLeft },
                      { id: "up", label: "Up", Icon: ArrowUp },
                      { id: "down", label: "Down", Icon: ArrowDown },
                      { id: "right", label: "Right", Icon: ArrowRight },
                    ] as const
                  ).map(({ id, label, Icon }) => (
                    <button
                      key={id}
                      type="button"
                      onClick={() => handleGate4Tap(id)}
                      className="min-h-[58px] rounded-2xl bg-white/[0.06] hover:bg-violet-500/20 border border-white/15 hover:border-violet-400/50 text-white font-bold text-sm flex items-center justify-center gap-2 active:scale-95 transition-all cursor-pointer touch-manipulation"
                    >
                      <Icon className="w-5 h-5" />
                      <span>{label}</span>
                    </button>
                  ))}
                </div>
              </div>
            )}

            {/* GATE 5: NORTH POLE GIFT DEFUSE */}
            {currentGate === 5 && (
              <div>
                <div className="text-center mb-5">
                  <h3 className="text-lg sm:text-xl font-bold text-white mb-1">
                    Gate 5: North Pole Gift Defuse
                  </h3>
                  <p className="text-xs sm:text-sm text-gray-400">
                    Read both logic clues and cut the one safe wire to finish the sprint.
                  </p>
                </div>

                {/* 2 Logic Clues */}
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 mb-6 max-w-xl mx-auto">
                  {runData.gate5.clues.map((clue, i) => (
                    <div
                      key={i}
                      className="rounded-xl bg-violet-500/10 border border-violet-500/30 p-3.5 text-left"
                    >
                      <div className="text-[10px] font-mono font-bold uppercase tracking-wider text-violet-300 mb-1">
                        Clue {i + 1}
                      </div>
                      <p className="text-sm font-semibold text-white leading-snug">{clue}</p>
                    </div>
                  ))}
                </div>

                {/* 4 Colored Wires in Randomized Horizontal Order */}
                <div className="grid grid-cols-4 gap-2.5 sm:gap-4 max-w-xl mx-auto">
                  {runData.gate5.wires.map((wire, idx) => (
                    <button
                      key={wire.id}
                      type="button"
                      onClick={() => handleGate5Tap(wire.id)}
                      className="min-h-[120px] rounded-2xl bg-black/50 hover:bg-white/[0.07] border border-white/15 hover:border-white/40 p-3 flex flex-col items-center justify-between active:scale-95 transition-all cursor-pointer touch-manipulation"
                    >
                      <span className="text-[10px] font-mono text-gray-400">
                        SLOT {idx + 1}
                      </span>

                      {/* Custom Insulated Vertical Wire Strand */}
                      <div className="w-4 flex-1 my-2 rounded-full relative overflow-hidden border border-white/20" style={{ backgroundColor: wire.hex }}>
                        <div className="w-full h-1 bg-black/35 absolute top-1/2 -translate-y-1/2" />
                      </div>

                      <span className="text-xs sm:text-sm font-bold text-white">
                        {wire.label}
                      </span>
                    </button>
                  ))}
                </div>
              </div>
            )}
          </div>
        )}

        {/* PHASE 3: COMPLETION SUMMARY CARD */}
        {phase === "completed" && (
          <div className="text-center py-3 sm:py-5">
            <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-emerald-500/15 border border-emerald-400/30 text-emerald-300 text-xs font-bold uppercase tracking-wider mb-3">
              <span>All 5 Gates Cleared</span>
            </div>

            <h2 className="text-2xl sm:text-3xl font-extrabold text-white mb-2">
              Sprint Complete
            </h2>
            <p className="text-xs sm:text-sm text-gray-400 mb-6">
              {submitting
                ? "Saving your score to leaderboard..."
                : submittedResult?.isOfficial
                ? submittedResult.rank
                  ? `Official score saved — Current Rank #${submittedResult.rank}`
                  : "Official score saved to the Weekly Challenge leaderboard."
                : isPracticeMode
                ? "Practice run complete."
                : "Score recorded."}
            </p>

            {/* Key Metrics */}
            <div className="grid grid-cols-3 gap-3 max-w-lg mx-auto mb-7">
              <div className="rounded-2xl bg-black/50 border border-cyan-500/30 p-3.5">
                <div className="text-[11px] font-bold uppercase tracking-wider text-cyan-300 mb-1">
                  Total Time
                </div>
                <div className="text-lg sm:text-2xl font-mono font-extrabold text-white tabular-nums">
                  {(elapsedMs / 1000).toFixed(2)}s
                </div>
              </div>

              <div className="rounded-2xl bg-black/50 border border-red-500/30 p-3.5">
                <div className="text-[11px] font-bold uppercase tracking-wider text-red-300 mb-1">
                  Mistakes
                </div>
                <div className="text-lg sm:text-2xl font-mono font-extrabold text-white tabular-nums">
                  {wrongTaps}
                </div>
              </div>

              <div className="rounded-2xl bg-black/50 border border-amber-400/40 p-3.5">
                <div className="text-[11px] font-bold uppercase tracking-wider text-amber-300 mb-1">
                  Final Score
                </div>
                <div className="text-lg sm:text-2xl font-mono font-extrabold text-amber-300 tabular-nums">
                  {finalScore} PTS
                </div>
              </div>
            </div>

            <div className="flex flex-col sm:flex-row items-center justify-center gap-3">
              <button
                type="button"
                onClick={() => handleStartSprint(true)}
                className="w-full sm:w-auto min-h-[48px] px-6 py-3 rounded-xl bg-gradient-to-r from-violet-600 to-cyan-500 hover:from-violet-500 hover:to-cyan-400 text-white font-bold text-sm transition-all active:scale-[0.98] inline-flex items-center justify-center gap-2 cursor-pointer touch-manipulation"
              >
                <RotateCcw className="w-4 h-4" />
                <span>Play Again (Practice)</span>
              </button>

              {onOpenLeaderboard && (
                <button
                  type="button"
                  onClick={onOpenLeaderboard}
                  className="w-full sm:w-auto min-h-[48px] px-6 py-3 rounded-xl bg-white/[0.06] hover:bg-white/[0.12] border border-white/15 text-white font-bold text-sm transition-colors inline-flex items-center justify-center gap-2 cursor-pointer touch-manipulation"
                >
                  <Trophy className="w-4 h-4 text-amber-400" />
                  <span>View Leaderboard</span>
                </button>
              )}
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
