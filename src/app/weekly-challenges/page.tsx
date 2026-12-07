"use client";

import { useCallback, useEffect, useState } from "react";
import Link from "next/link";
import { useAuth } from "@/context/AuthContext";
import { ArrowLeft, Crown, Lock, ShieldCheck, Trophy } from "lucide-react";
import PartnerSlot from "@/components/ads/PartnerSlot";
import SantaSleighSprint from "@/components/challenges/SantaSleighSprint";
import GameLeaderboard, { LeaderboardEntry } from "@/components/challenges/GameLeaderboard";
import { getCurrentChallengeWeek, SANTA_SPRINT_GAME_ID } from "@/lib/challengeUtils";

export default function WeeklyChallengesPage() {
  const { user, isAdmin, loading: authLoading } = useAuth();
  const [hasCompletedOfficial, setHasCompletedOfficial] = useState(false);
  const [leaderboard, setLeaderboard] = useState<LeaderboardEntry[]>([]);
  const [showLeaderboard, setShowLeaderboard] = useState(false);
  const [userRank, setUserRank] = useState<number | null>(null);
  const weekId = getCurrentChallengeWeek();

  const loadLeaderboardAndStatus = useCallback(async () => {
    if (!user || !isAdmin) return;
    try {
      const token = await user.getIdToken();
      const [lbRes, sessRes] = await Promise.all([
        fetch("/api/weekly-leaderboard", {
          headers: { Authorization: `Bearer ${token}` },
          cache: "no-store",
        }),
        fetch("/api/challenges/user-sessions", {
          headers: { Authorization: `Bearer ${token}` },
          cache: "no-store",
        }),
      ]);

      if (lbRes.ok) {
        const lbData = await lbRes.json();
        if (Array.isArray(lbData.leaderboard)) {
          const formatted: LeaderboardEntry[] = lbData.leaderboard.map((e: any, idx: number) => ({
            userId: e.userId || "",
            displayName: e.displayName || "Admin",
            paperinoAvatar: e.paperinoAvatar || "",
            score: Number(e.score) || 0,
            durationMs: Number(e.durationMs) || 0,
            rank: e.rank || idx + 1,
          }));
          setLeaderboard(formatted);
          const myRow = formatted.find((r) => r.userId === user.uid);
          setUserRank(myRow ? myRow.rank : null);
        }
      }

      if (sessRes.ok) {
        const sessData = await sessRes.json();
        const results = Array.isArray(sessData.results) ? sessData.results : [];
        const completedThisWeek = results.some(
          (r: any) =>
            r.gameId === SANTA_SPRINT_GAME_ID &&
            (r.weekId === weekId || String(r.challengeId || "").includes(weekId))
        );
        setHasCompletedOfficial(completedThisWeek);
      }
    } catch (err) {
      console.warn("[WeeklyChallenges] Status load notice:", err);
    }
  }, [user, isAdmin, weekId]);

  useEffect(() => {
    if (!authLoading && isAdmin && user) {
      void loadLeaderboardAndStatus();
    }
  }, [authLoading, isAdmin, user, loadLeaderboardAndStatus]);

  const handleStartOfficialSession = async () => {
    if (!user || !isAdmin) return null;
    const controller = new AbortController();
    const timer = window.setTimeout(() => controller.abort(), 3000);
    try {
      const token = await user.getIdToken();
      const res = await fetch("/api/challenge-start", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify({ gameId: SANTA_SPRINT_GAME_ID }),
        signal: controller.signal,
      });
      if (!res.ok) return null;
      const data = await res.json();
      return {
        sessionId: data.sessionId || `local-${Date.now()}`,
        isOfficial: Boolean(data.isOfficial),
      };
    } catch {
      return null;
    } finally {
      window.clearTimeout(timer);
    }
  };

  const handleSubmitOfficialScore = async (payload: {
    sessionId: string | null;
    timeMs: number;
    wrongTaps: number;
    score: number;
    isPractice: boolean;
  }) => {
    if (!user || !isAdmin || payload.isPractice || !payload.sessionId) {
      return { saved: false, rank: null, isOfficial: false };
    }

    try {
      const token = await user.getIdToken();
      const res = await fetch("/api/challenge-submit", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify({
          sessionId: payload.sessionId,
          gameData: {
            gameId: SANTA_SPRINT_GAME_ID,
            timeMs: payload.timeMs,
            wrongTaps: payload.wrongTaps,
            score: payload.score,
            gatesCleared: 5,
          },
        }),
      });

      if (!res.ok) {
        return { saved: false, rank: null, isOfficial: false };
      }

      const data = await res.json();
      if (data.isOfficial) {
        setHasCompletedOfficial(true);
      }
      if (Array.isArray(data.leaderboard)) {
        setLeaderboard(data.leaderboard);
      } else {
        void loadLeaderboardAndStatus();
      }
      if (data.userRank) setUserRank(data.userRank);

      return {
        saved: Boolean(data.success),
        rank: data.userRank ?? null,
        isOfficial: Boolean(data.isOfficial),
        leaderboard: data.leaderboard,
      };
    } catch {
      return { saved: false, rank: null, isOfficial: false };
    }
  };

  if (authLoading) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-[var(--background)] px-4">
        <div className="h-10 w-10 animate-spin rounded-full border-2 border-violet-500 border-t-transparent" />
      </div>
    );
  }

  // Strictly Admin-Only Access Gate
  if (!user || !isAdmin) {
    return (
      <div className="min-h-screen w-full flex flex-col items-center justify-center px-4 py-16 bg-[var(--background)]">
        <div className="max-w-md w-full rounded-3xl bg-[#10101a]/90 backdrop-blur-xl border border-white/10 p-7 text-center shadow-2xl">
          <div className="w-14 h-14 mx-auto mb-4 rounded-2xl bg-violet-500/15 border border-violet-500/30 flex items-center justify-center">
            <Lock className="w-7 h-7 text-violet-400" />
          </div>
          <h1 className="text-xl font-bold text-white mb-2">
            Weekly Challenges Restricted
          </h1>
          <p className="text-sm text-gray-400 mb-6">
            This challenge arena is currently enabled for administrators only while seasonal events are being calibrated.
          </p>
          <Link
            href="/"
            className="inline-flex items-center justify-center gap-2 min-h-[48px] px-6 py-3 rounded-xl bg-gradient-to-r from-violet-600 to-cyan-500 text-white font-bold text-sm hover:opacity-95 transition-opacity"
          >
            <ArrowLeft className="w-4 h-4" />
            <span>Back to Home</span>
          </Link>
        </div>
      </div>
    );
  }

  return (
    <main
      className="relative min-h-screen w-full overflow-hidden pt-24 pb-16 px-4 sm:px-6 bg-[#07070B]"
      style={{
        backgroundImage:
          "radial-gradient(rgba(255,255,255,0.06) 1px, transparent 1px)",
        backgroundSize: "24px 24px",
      }}
    >
      {/* Ambient Violet / Cyan Radial Stage Spotlight */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute top-28 left-1/2 -translate-x-1/2 w-[780px] h-[440px] rounded-full opacity-60 blur-[110px]"
        style={{
          background:
            "radial-gradient(circle at 40% 45%, rgba(139,92,246,0.22), rgba(6,182,212,0.14) 52%, transparent 75%)",
        }}
      />

      <div className="relative z-10 max-w-3xl mx-auto">
        {/* Compact Navigation & Telemetry Badges */}
        <div className="flex flex-wrap items-center justify-between gap-3 mb-5">
          <Link
            href="/"
            className="inline-flex items-center gap-2 text-xs sm:text-sm font-semibold text-gray-400 hover:text-white transition-colors min-h-[40px]"
          >
            <ArrowLeft className="w-4 h-4" />
            <span>Back to Paperino</span>
          </Link>

          <div className="flex items-center gap-2">
            <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-amber-500/12 border border-amber-400/30 border-t-white/15 text-amber-300 text-xs font-bold">
              <ShieldCheck className="w-3.5 h-3.5" />
              <span>Admin Access</span>
            </span>
            <span className="inline-flex items-center px-3 py-1 rounded-full bg-violet-500/12 border border-violet-400/30 border-t-white/15 text-violet-200 text-xs font-mono font-bold tabular-nums">
              {weekId}
            </span>
          </div>
        </div>

        {/* Featured Ad Placement */}
        <div className="mb-5">
          <PartnerSlot placement="weekly_challenges" />
        </div>

        {/* Single Strong Display Headline & 1-Line Subtitle (Zero Duplication) */}
        <header className="text-center mb-6">
          <h1 className="text-2xl sm:text-4xl font-extrabold text-white tracking-tight">
            Santa&apos;s Sleigh Flight:{" "}
            <span className="bg-gradient-to-r from-violet-400 via-cyan-300 to-amber-300 bg-clip-text text-transparent">
              5-Gate Sprint
            </span>
          </h1>
          <p className="text-xs sm:text-sm text-gray-400 mt-2 max-w-xl mx-auto">
            Single-tap visual speed, memory, balance, Stroop reflex, and wire deduction on one clock.
          </p>
        </header>

        {/* Central Command Stage */}
        <SantaSleighSprint
          onStartOfficialSession={handleStartOfficialSession}
          onSubmitOfficialScore={handleSubmitOfficialScore}
          onOpenLeaderboard={() => {
            void loadLeaderboardAndStatus();
            setShowLeaderboard(true);
          }}
          hasCompletedOfficialToday={hasCompletedOfficial}
        />

        {/* Compact Top-5 Leaderboard Preview */}
        {leaderboard.length > 0 && (
          <div className="mt-5 rounded-2xl bg-[#0C0C15]/85 backdrop-blur-xl border border-white/[0.08] border-t-white/15 p-4 sm:p-5">
            <div className="flex items-center justify-between mb-3">
              <div className="flex items-center gap-2">
                <Trophy className="w-4 h-4 text-amber-400" />
                <h2 className="text-sm font-bold text-white">Sprint Leaderboard</h2>
              </div>
              <button
                type="button"
                onClick={() => setShowLeaderboard(true)}
                className="text-xs font-semibold text-cyan-400 hover:text-cyan-300 cursor-pointer"
              >
                Expand Board
              </button>
            </div>
            <div className="space-y-2">
              {leaderboard.slice(0, 5).map((entry) => (
                <div
                  key={entry.userId}
                  className="flex items-center justify-between px-3 py-2 rounded-xl bg-white/[0.03] border border-white/5 text-xs sm:text-sm"
                >
                  <div className="flex items-center gap-2.5 min-w-0">
                    <span className="font-mono font-bold text-amber-400 w-5">
                      #{entry.rank}
                    </span>
                    {entry.rank === 1 && <Crown className="w-3.5 h-3.5 text-amber-400 shrink-0" />}
                    <span className="font-semibold text-white truncate">{entry.displayName}</span>
                  </div>
                  <div className="flex items-center gap-3 font-mono shrink-0">
                    <span className="text-gray-400">{(entry.durationMs / 1000).toFixed(2)}s</span>
                    <span className="font-bold text-cyan-300">{entry.score} PTS</span>
                  </div>
                </div>
              ))}
            </div>
          </div>
        )}
      </div>

      {showLeaderboard && (
        <GameLeaderboard
          entries={leaderboard}
          currentUserId={user.uid}
          currentUserRank={userRank}
          gameId={SANTA_SPRINT_GAME_ID}
          gameName="Santa's Sleigh Flight"
          weekId={weekId}
          onClose={() => setShowLeaderboard(false)}
        />
      )}
    </main>
  );
}
