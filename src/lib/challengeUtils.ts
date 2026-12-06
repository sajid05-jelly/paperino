export const SANTA_SPRINT_GAME_ID = "santas-sleigh-flight" as const;

export const ARENA_GAME_IDS = [SANTA_SPRINT_GAME_ID] as const;

export const LEGACY_GAME_IDS = [] as const;

export const GAME_IDS = [SANTA_SPRINT_GAME_ID] as const;

export type GameId = (typeof GAME_IDS)[number];

export const GAME_INFO: Record<
  GameId,
  { name: string; description: string; icon: string; color: string; badge?: string }
> = {
  "santas-sleigh-flight": {
    name: "Santa's Sleigh Flight",
    description: "Clear 5 rapid-fire festive IQ gates against the clock: Odd Elf Out, Chimney Lights, Sleigh Balance, Foggy Path, and Gift Defuse.",
    icon: "Zap",
    color: "text-cyan-400",
    badge: "5-Gate Brain Sprint",
  },
};

/**
 * Exact time-and-accuracy scoring formula for Santa's Sleigh Flight:
 * finalScore = Math.max(150, Math.round(1200 - (totalTimeInSeconds * 20) - (wrongTaps * 40)))
 */
export function calculateSantaSprintScore(totalTimeSeconds: number, wrongTaps: number): number {
  const safeSeconds = Math.max(0, Number(totalTimeSeconds) || 0);
  const safeMistakes = Math.max(0, Math.floor(Number(wrongTaps) || 0));
  return Math.max(150, Math.round(1200 - safeSeconds * 20 - safeMistakes * 40));
}

/**
 * Formats millisecond duration into high-precision MM:SS.CC HUD display.
 */
export function formatSprintClock(ms: number): string {
  const safeMs = Math.max(0, Math.floor(ms));
  const minutes = Math.floor(safeMs / 60000);
  const seconds = Math.floor((safeMs % 60000) / 1000);
  const centiseconds = Math.floor((safeMs % 1000) / 10);
  return `${minutes.toString().padStart(2, "0")}:${seconds.toString().padStart(2, "0")}.${centiseconds
    .toString()
    .padStart(2, "0")}`;
}

export const DAY_NAMES = [
  "Sunday",
  "Monday",
  "Tuesday",
  "Wednesday",
  "Thursday",
  "Friday",
  "Saturday",
];

export function getKolkataDateParts(date: Date = new Date()) {
  const formatter = new Intl.DateTimeFormat("en-US", {
    timeZone: "Asia/Kolkata",
    weekday: "short",
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
    hour: "2-digit",
    minute: "2-digit",
    second: "2-digit",
    hour12: false,
  });
  const parts = formatter.formatToParts(date);
  const partMap: Record<string, string> = {};
  for (const p of parts) {
    partMap[p.type] = p.value;
  }
  const dayIndexMap: Record<string, number> = {
    Sun: 0,
    Mon: 1,
    Tue: 2,
    Wed: 3,
    Thu: 4,
    Fri: 5,
    Sat: 6,
  };
  const day = dayIndexMap[partMap.weekday] ?? 0;
  const hour = parseInt(partMap.hour, 10) || 0;
  const minute = parseInt(partMap.minute, 10) || 0;
  const year = partMap.year || "2026";
  const month = partMap.month || "01";
  const dayOfMonth = partMap.day || "01";
  return {
    day,
    hour,
    minute,
    minutesSinceMidnight: hour * 60 + minute,
    dateString: `${year}-${month}-${dayOfMonth}`,
  };
}

export function getCurrentChallengeWeek(): string {
  const date = new Date();
  const d = new Date(Date.UTC(date.getFullYear(), date.getMonth(), date.getDate()));
  const dayNum = d.getUTCDay() || 7;
  d.setUTCDate(d.getUTCDate() + 4 - dayNum);
  const yearStart = new Date(Date.UTC(d.getUTCFullYear(), 0, 1));
  const weekNo = Math.ceil(((d.getTime() - yearStart.getTime()) / 86400000 + 1) / 7);
  return `${d.getUTCFullYear()}-W${weekNo.toString().padStart(2, "0")}`;
}

export function getChallengeDate(date: Date = new Date()): string {
  const { dateString } = getKolkataDateParts(date);
  return dateString;
}

export function isChallengeDay(availableDays: number[], date: Date = new Date()): boolean {
  if (!Array.isArray(availableDays)) return true;
  if (availableDays.length === 0) return false;
  const { day } = getKolkataDateParts(date);
  return availableDays.includes(day);
}

export function isChallengeHour(openTime?: string, closeTime?: string, date: Date = new Date()): boolean {
  if (!openTime || !closeTime) return true;
  const { minutesSinceMidnight } = getKolkataDateParts(date);
  const [oh, om] = openTime.split(":").map(Number);
  const [ch, cm] = closeTime.split(":").map(Number);
  const openMins = (isNaN(oh) ? 0 : oh) * 60 + (isNaN(om) ? 0 : om);
  const closeMins = (isNaN(ch) ? 23 : ch) * 60 + (isNaN(cm) ? 59 : cm);

  if (openMins <= closeMins) {
    return minutesSinceMidnight >= openMins && minutesSinceMidnight <= closeMins;
  }
  return minutesSinceMidnight >= openMins || minutesSinceMidnight <= closeMins;
}

export function isChallengeScheduleActive(
  availableDays: number[],
  openTime?: string,
  closeTime?: string,
  date: Date = new Date()
): boolean {
  if (!Array.isArray(availableDays) || availableDays.length === 0) return false;

  const { day, minutesSinceMidnight } = getKolkataDateParts(date);

  const [oh, om] = (openTime || "00:00").split(":").map(Number);
  const [ch, cm] = (closeTime || "23:59").split(":").map(Number);
  const openMins = (isNaN(oh) ? 0 : oh) * 60 + (isNaN(om) ? 0 : om);
  const closeMins = (isNaN(ch) ? 23 : ch) * 60 + (isNaN(cm) ? 59 : cm);

  if (openMins <= closeMins) {
    const dayMatches = availableDays.includes(day);
    const hourMatches = minutesSinceMidnight >= openMins && minutesSinceMidnight <= closeMins;
    return dayMatches && hourMatches;
  } else {
    const yesterday = (day + 6) % 7;
    const isStartedTonight = availableDays.includes(day) && minutesSinceMidnight >= openMins;
    const isOvernightSpill = availableDays.includes(yesterday) && minutesSinceMidnight <= closeMins;
    return isStartedTonight || isOvernightSpill;
  }
}

export function getNextChallengeDay(availableDays: number[], date: Date = new Date()): Date | null {
  if (!Array.isArray(availableDays) || availableDays.length === 0) return null;
  const { day } = getKolkataDateParts(date);

  let daysToAdd = 1;
  while (daysToAdd <= 7) {
    const nextDay = (day + daysToAdd) % 7;
    if (availableDays.includes(nextDay)) {
      break;
    }
    daysToAdd++;
  }

  const nextDate = new Date(date);
  nextDate.setDate(date.getDate() + daysToAdd);
  return nextDate;
}

export function generateSeed(gameId: string, date: string): number {
  const str = `${gameId}-${date}`;
  let h = 0xdeadbeef;
  for (let i = 0; i < str.length; i++) {
    h = Math.imul(h ^ str.charCodeAt(i), 2654435761);
  }
  return (h ^ (h >>> 16)) >>> 0;
}

export function seededRandom(seed: number): () => number {
  return function () {
    let t = (seed += 0x6d2b79f5);
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

export function formatDuration(ms: number): string {
  const totalSeconds = ms / 1000;
  const minutes = Math.floor(totalSeconds / 60);
  const seconds = (totalSeconds % 60).toFixed(2);

  if (minutes > 0) {
    return `${minutes}m ${seconds}s`;
  }
  return `${seconds}s`;
}
