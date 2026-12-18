"use client";

import { useCallback, useEffect, useState } from "react";
import Link from "next/link";
import { useAuth } from "@/context/AuthContext";
import { ArrowLeft, Medal, Lock, ShieldCheck, Trophy, Flame, Gauge, Zap } from "lucide-react";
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
      <div className="min-h-screen flex items-center justify-center bg-transparent px-4">
        <div className="h-10 w-10 animate-spin rounded-full border-2 border-[#1A3A2A] border-t-transparent" />
      </div>
    );
  }

  // Strictly Admin-Only Access Gate
  if (!user || !isAdmin) {
    return (
      <div className="min-h-screen w-full flex flex-col items-center justify-center px-4 py-16 bg-transparent">
        <div className="max-w-md w-full rounded-2xl bg-[#FFFFFF] border border-[#E5E7EB] border-t-4 border-t-[#1E3A2F] p-8 text-center shadow-sm">
          <div className="w-14 h-14 mx-auto mb-5 rounded-xl bg-[#F0F4F2] border border-[#D4AF37]/40 flex items-center justify-center">
            <Lock className="w-6 h-6 text-[#1E3A2F]" />
          </div>
          <h1 className="font-serif text-2xl text-[#111827] mb-2">
            Weekly Challenges Restricted
          </h1>
          <p className="text-sm text-[#52525B] mb-6 leading-relaxed">
            This challenge arena is currently enabled for administrators only while seasonal events are being calibrated.
          </p>
          <Link
            href="/"
            className="inline-flex items-center justify-center gap-2 min-h-[46px] px-6 py-2.5 rounded-xl challenges-cta bg-[#1E3A2F] hover:bg-[#142921] text-white font-semibold text-sm transition-colors shadow-xs"
          >
            <ArrowLeft className="w-4 h-4" />
            <span>Back to Home</span>
          </Link>
        </div>
      </div>
    );
  }

  return (
    <main className="relative min-h-screen w-full overflow-hidden pt-12 sm:pt-16 pb-16 px-4 sm:px-6 bg-transparent text-[#111827]">
      <div className="relative z-10 max-w-3xl mx-auto">
        {/* Compact Navigation & Telemetry Badges */}
        <div className="flex flex-wrap items-center justify-between gap-3 mb-5">
          <Link
            href="/"
            className="inline-flex items-center gap-2 text-xs sm:text-sm font-medium text-[#52525B] hover:text-[#1E3A2F] transition-colors min-h-[40px]"
          >
            <ArrowLeft className="w-4 h-4" />
            <span>Back to Paperino</span>
          </Link>

          <div className="flex items-center gap-2">
            <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-[#FFFFFF] border border-[#E5E7EB] text-[#B8890D] text-xs font-semibold shadow-xs">
              <ShieldCheck className="w-3.5 h-3.5 text-[#1E3A2F]" />
              <span>Admin Access</span>
            </span>
            <span className="inline-flex items-center px-3 py-1 rounded-full bg-[#F0F4F2] border border-[#1E3A2F]/20 text-[#1E3A2F] text-xs font-mono font-bold tabular-nums">
              {weekId}
            </span>
          </div>
        </div>

        {/* Featured Ad Placement */}
        <div className="mb-6">
          <PartnerSlot placement="weekly_challenges" />
        </div>

        {/* Gamified Arena Header */}
        <header className="text-center mb-7">
          <p className="text-[11px] font-semibold uppercase tracking-[0.16em] bg-[linear-gradient(110deg,#9E7600_0%,#D4AF37_50%,#A67C00_100%)] bg-clip-text text-transparent mb-3">
            Weekly Challenge Arena
          </p>
          <h1 className="font-display text-3xl sm:text-5xl text-[#111827] tracking-[-0.03em] leading-tight">
            Santa&apos;s Sleigh Flight:{" "}
            <span className="italic inline-block pr-1.5 bg-[linear-gradient(120deg,#A67C00_0%,#E3B92B_32%,#F7D959_50%,#C89A0E_68%,#E8C33C_86%,#997000_100%)] bg-clip-text text-transparent">
              5-Gate Sprint
            </span>
          </h1>
          <p className="text-xs sm:text-sm text-[#52525B] mt-2.5 max-w-xl mx-auto">
            Race through 5 rapid-fire mini-games on one clock — visual scan, memory, weight balance, Stroop reflex, and wire logic.
          </p>

          {/* Compact Player Arena HUD Strip */}
          <div className="grid grid-cols-3 gap-2.5 sm:gap-3 mt-6 max-w-2xl mx-auto text-left">
            <div className="rounded-xl bg-[#FFFFFF] border border-[#E5E7EB] px-3.5 py-2.5 shadow-xs flex items-center gap-2.5">
              <div className="w-8 h-8 rounded-lg bg-[#F0F4F2] border border-[#1E3A2F]/15 flex items-center justify-center shrink-0">
                <Trophy className="w-4 h-4 text-[#1E3A2F]" />
              </div>
              <div className="min-w-0">
                <div className="text-[10px] font-mono font-bold uppercase tracking-wider text-[#52525B]">Arena Mode</div>
                <div className="text-xs sm:text-sm font-bold text-[#111827] truncate">
                  {hasCompletedOfficial ? "Practice Unlocked" : "Official Run"}
                </div>
              </div>
            </div>

            <div className="rounded-xl bg-[#FFFFFF] border border-[#E5E7EB] px-3.5 py-2.5 shadow-xs flex items-center gap-2.5">
              <div className="w-8 h-8 rounded-lg bg-[#FFFBEB] border border-[#D4AF37]/40 flex items-center justify-center shrink-0">
                <Trophy className="w-4 h-4 text-[#B8890D]" />
              </div>
              <div className="min-w-0">
                <div className="text-[10px] font-mono font-bold uppercase tracking-wider text-[#52525B]">Your Rank</div>
                <div className="text-xs sm:text-sm font-bold text-[#111827] tabular-nums truncate">
                  {userRank ? `#${userRank} Global` : "Unranked"}
                </div>
              </div>
            </div>

            <div className="rounded-xl bg-[#FFFFFF] border border-[#E5E7EB] px-3.5 py-2.5 shadow-xs flex items-center gap-2.5">
              <div className="w-8 h-8 rounded-lg bg-[#F0F4F2] border border-[#1E3A2F]/15 flex items-center justify-center shrink-0">
                <Gauge className="w-4 h-4 text-[#1E3A2F]" />
              </div>
              <div className="min-w-0">
                <div className="text-[10px] font-mono font-bold uppercase tracking-wider text-[#52525B]">Max Cap</div>
                <div className="text-xs sm:text-sm font-bold text-[#111827] tabular-nums truncate">1,200 PTS</div>
              </div>
            </div>
          </div>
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
          <div className="mt-6 rounded-2xl bg-[#FFFFFF] border border-[#E5E7EB] shadow-xs p-5">
            <div className="flex items-center justify-between mb-3.5">
              <div className="flex items-center gap-2">
                <Trophy className="w-4 h-4 text-[#D4AF37]" />
                <h2 className="font-display font-bold text-xl text-[#111827]">Sprint Leaderboard</h2>
              </div>
              <button
                type="button"
                onClick={() => setShowLeaderboard(true)}
                className="text-xs font-semibold text-[#1E3A2F] hover:text-[#B8890D] cursor-pointer transition-colors"
              >
                Expand Board →
              </button>
            </div>
            <div className="space-y-2">
              {leaderboard.slice(0, 5).map((entry) => (
                <div
                  key={entry.userId}
                  className={`flex items-center justify-between px-3.5 py-2.5 rounded-xl border text-xs sm:text-sm transition-colors ${
                    entry.userId === user.uid
                      ? "bg-[#F0F4F2] border-[#1E3A2F]/35"
                      : "bg-[#FAFAFA] border-[#E5E7EB]"
                  }`}
                >
                  <div className="flex items-center gap-2.5 min-w-0">
                    <span className="font-mono font-bold text-[#B8890D] w-6 tabular-nums">
                      #{entry.rank}
                    </span>
                    {entry.rank <= 3 && (
                      <Medal
                        className={`w-4 h-4 shrink-0 ${
                          entry.rank === 1
                            ? "text-[#D4AF37]"
                            : entry.rank === 2
                            ? "text-[#94A3B8]"
                            : "text-[#B8890D]"
                        }`}
                      />
                    )}
                    <span className="font-semibold text-[#111827] truncate">{entry.displayName}</span>
                    {entry.userId === user.uid && (
                      <span className="text-[10px] font-mono font-bold uppercase px-1.5 py-0.5 rounded bg-[#1E3A2F] text-white shrink-0">
                        YOU
                      </span>
                    )}
                  </div>
                  <div className="flex items-center gap-3 font-mono shrink-0 tabular-nums">
                    <span className="text-[#52525B]">{(entry.durationMs / 1000).toFixed(2)}s</span>
                    <span className="font-bold text-[#1E3A2F]">{entry.score} PTS</span>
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