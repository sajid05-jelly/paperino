"use client";

import React from "react";
import { motion } from "framer-motion";
import { X, Trophy, Clock, Medal } from "lucide-react";
import { formatDuration } from "@/lib/challengeUtils";

export interface LeaderboardEntry {
  userId: string;
  displayName: string;
  paperinoAvatar: string;
  score: number;
  durationMs: number;
  rank: number;
}

interface GameLeaderboardProps {
  entries: LeaderboardEntry[];
  currentUserId: string;
  currentUserRank: number | null;
  gameId: string;
  gameName: string;
  weekId: string;
  onClose: () => void;
}

export default function GameLeaderboard({
  entries,
  currentUserId,
  currentUserRank,
  gameId,
  gameName,
  weekId,
  onClose,
}: GameLeaderboardProps) {
  const topThree = entries.filter((e) => e.rank <= 3).sort((a, b) => a.rank - b.rank);
  const remaining = entries.filter((e) => e.rank > 3).sort((a, b) => a.rank - b.rank);

  const isCurrentUserInTop10 = entries.some(e => e.userId === currentUserId && e.rank <= 10);

  const getPodiumStyle = (rank: number) => {
    switch (rank) {
      case 1:
        return "border-[#D4AF37] bg-[#FFFBEB] shadow-xs";
      case 2:
        return "border-[#E5E7EB] bg-[#F8FAFC] shadow-xs";
      case 3:
        return "border-[#1E3A2F]/25 bg-[#F0F4F2] shadow-xs";
      default:
        return "border-[#E5E7EB] bg-[#FAFAFA]";
    }
  };

  const getPodiumColor = (rank: number) => {
    switch (rank) {
      case 1: return "text-[#B8890D]";
      case 2: return "text-[#52525B]";
      case 3: return "text-[#1E3A2F]";
      default: return "text-[#52525B]";
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-[#0F0F0F]/45 backdrop-blur-xs">
      <motion.div
        initial={{ opacity: 0, scale: 0.96 }}
        animate={{ opacity: 1, scale: 1 }}
        exit={{ opacity: 0, scale: 0.96 }}
        className="w-full max-w-2xl max-h-[90vh] flex flex-col rounded-2xl bg-[#FFFFFF] border border-[#E5E7EB] border-t-4 border-t-[#1E3A2F] overflow-hidden shadow-xl relative"
      >
        {/* Header */}
        <div className="p-6 border-b border-[#E5E7EB] flex items-center justify-between bg-[#FAFAFA]">
          <div>
            <div className="flex items-center gap-2.5 mb-1.5">
              <Trophy className="w-5 h-5 text-[#D4AF37]" />
              <h2 className="font-serif text-2xl text-[#111827]">{gameName} Leaderboard</h2>
            </div>
            <span className="text-xs font-mono font-semibold px-2.5 py-0.5 rounded-full bg-[#F0F4F2] text-[#1E3A2F] border border-[#1E3A2F]/20">
              {weekId}
            </span>
          </div>

          <button
            onClick={onClose}
            className="p-2 rounded-lg hover:bg-[#E5E7EB]/50 text-[#52525B] hover:text-[#111827] transition-colors cursor-pointer"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Scrollable Content */}
        <div className="flex-1 overflow-y-auto p-6 bg-[#FFFFFF]">
          {/* Top 3 Podium */}
          {topThree.length > 0 && (
            <div className="flex items-end justify-center gap-4 mb-10 pt-4">
              {/* Rank 2 */}
              {topThree[1] && (
                <motion.div
                  initial={{ opacity: 0, y: 20 }}
                  animate={{ opacity: 1, y: 0 }}
                  transition={{ delay: 0.2 }}
                  className={`flex flex-col items-center p-4 rounded-2xl border ${getPodiumStyle(2)} w-1/3 max-w-[145px]`}
                >
                  <Medal className={`w-6 h-6 mb-2 ${getPodiumColor(2)}`} />
                  <div className="w-11 h-11 rounded-full bg-[#E2E8F0] flex items-center justify-center text-base font-bold text-[#111827] mb-2">
                    {topThree[1].displayName.charAt(0).toUpperCase()}
                  </div>
                  <span className="text-sm font-semibold text-[#111827] truncate w-full text-center">{topThree[1].displayName}</span>
                  <span className="text-lg font-extrabold text-[#52525B] mt-1">{topThree[1].score}</span>
                  <span className="text-xs text-[#52525B] mt-1 flex items-center gap-1"><Clock className="w-3 h-3" /> {formatDuration(topThree[1].durationMs)}</span>
                </motion.div>
              )}

              {/* Rank 1 */}
              {topThree[0] && (
                <motion.div
                  initial={{ opacity: 0, y: 20 }}
                  animate={{ opacity: 1, y: 0 }}
                  transition={{ delay: 0.1 }}
                  className={`flex flex-col items-center p-5 rounded-2xl border ${getPodiumStyle(1)} w-1/3 max-w-[165px] z-10 -translate-y-4`}
                >
                  <Trophy className={`w-7 h-7 mb-2 ${getPodiumColor(1)}`} />
                  <div className="w-14 h-14 rounded-full bg-[#1E3A2F] flex items-center justify-center text-xl font-bold text-white mb-2 border-2 border-[#D4AF37]">
                    {topThree[0].displayName.charAt(0).toUpperCase()}
                  </div>
                  <span className="text-sm font-bold text-[#111827] truncate w-full text-center">{topThree[0].displayName}</span>
                  <span className="text-2xl font-black text-[#B8890D] mt-1">{topThree[0].score}</span>
                  <span className="text-xs text-[#52525B] mt-1 flex items-center gap-1"><Clock className="w-3 h-3" /> {formatDuration(topThree[0].durationMs)}</span>
                </motion.div>
              )}

              {/* Rank 3 */}
              {topThree[2] && (
                <motion.div
                  initial={{ opacity: 0, y: 20 }}
                  animate={{ opacity: 1, y: 0 }}
                  transition={{ delay: 0.3 }}
                  className={`flex flex-col items-center p-4 rounded-2xl border ${getPodiumStyle(3)} w-1/3 max-w-[145px]`}
                >
                  <Medal className={`w-6 h-6 mb-2 ${getPodiumColor(3)}`} />
                  <div className="w-10 h-10 rounded-full bg-[#1E3A2F]/15 flex items-center justify-center text-base font-bold text-[#1E3A2F] mb-2">
                    {topThree[2].displayName.charAt(0).toUpperCase()}
                  </div>
                  <span className="text-sm font-semibold text-[#111827] truncate w-full text-center">{topThree[2].displayName}</span>
                  <span className="text-lg font-extrabold text-[#1E3A2F] mt-1">{topThree[2].score}</span>
                  <span className="text-xs text-[#52525B] mt-1 flex items-center gap-1"><Clock className="w-3 h-3" /> {formatDuration(topThree[2].durationMs)}</span>
                </motion.div>
              )}
            </div>
          )}

          {/* List Entries */}
          <div className="flex flex-col gap-2">
            {remaining.map((entry, idx) => (
              <motion.div
                key={entry.userId}
                initial={{ opacity: 0, x: -16 }}
                animate={{ opacity: 1, x: 0 }}
                transition={{ delay: 0.3 + idx * 0.04 }}
                className={`flex items-center gap-4 p-3.5 rounded-xl border transition-colors ${entry.userId === currentUserId ? "bg-[#F0F4F2] border-[#1E3A2F]/40" : "bg-[#FAFAFA] border-[#E5E7EB] hover:bg-[#F4F4F5]"}`}
              >
                <div className="w-8 text-center font-mono font-bold text-[#52525B]">
                  #{entry.rank}
                </div>

                <div className="w-8 h-8 rounded-full bg-[#1E3A2F] flex items-center justify-center text-sm font-bold text-white shrink-0">
                  {entry.displayName?.charAt(0)?.toUpperCase() || "?"}
                </div>

                <div className="flex-1 min-w-0">
                  <div className="text-sm font-semibold text-[#111827] truncate">
                    {entry.displayName} {entry.userId === currentUserId && <span className="text-[#1E3A2F] text-xs font-bold ml-1.5">(You)</span>}
                  </div>
                </div>

                <div className="text-right">
                  <div className="font-bold text-[#1E3A2F]">{entry.score}</div>
                  <div className="text-xs text-[#52525B] font-mono">{formatDuration(entry.durationMs)}</div>
                </div>
              </motion.div>
            ))}

            {entries.length === 0 && (
              <div className="text-center py-10 text-[#52525B]">
                <Trophy className="w-10 h-10 mx-auto mb-3 text-[#D4AF37]" />
                <p className="text-sm font-medium">No entries yet. Be the first!</p>
              </div>
            )}
          </div>
        </div>

        {/* Sticky bottom bar for current user if not in top list shown */}
        {!isCurrentUserInTop10 && currentUserRank && (
          <div className="p-4 border-t border-[#E5E7EB] bg-[#FAFAFA]">
            <div className="flex items-center justify-between px-4 py-3 rounded-xl bg-[#F0F4F2] border border-[#1E3A2F]/25">
              <span className="text-sm font-medium text-[#111827]">Your Rank</span>
              <span className="text-lg font-bold text-[#1E3A2F]">#{currentUserRank}</span>
            </div>
          </div>
        )}
      </motion.div>
    </div>
  );
}