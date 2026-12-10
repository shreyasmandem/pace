import { addDaysToKey, todayDateKey } from './date';

export interface StreakInfo {
  /** Length of the current run of consecutive solve days (0 if broken). */
  streak: number;
  /** Last day (YYYY-MM-DD) of the current run, or '' when streak is 0. */
  endKey: string;
}

/**
 * Current streak as of `today`. A streak stays alive if the last solve was
 * yesterday (today simply hasn't been solved yet).
 */
export function streakInfo(
  solveLog: Record<string, number> = {},
  today: string = todayDateKey()
): StreakInfo {
  let start = today;
  if (!(solveLog[today] > 0)) start = addDaysToKey(today, -1);
  if (!(solveLog[start] > 0)) return { streak: 0, endKey: '' };
  let streak = 0;
  let key = start;
  while (solveLog[key] > 0) {
    streak += 1;
    key = addDaysToKey(key, -1);
  }
  return { streak, endKey: start };
}

/**
 * Re-evaluates a streak that was published earlier: it only counts if its last
 * day is today or yesterday. Prevents leaderboard streaks from going stale.
 */
export function liveStreak(
  streak: number,
  endKey: string | undefined,
  fallbackMs: number | undefined,
  today: string = todayDateKey()
): number {
  if (!(streak > 0)) return 0;
  let end = endKey;
  if (!end) {
    // Legacy entry published before endKey existed: assume it ended on the day it was written.
    if (!fallbackMs) return streak;
    const d = new Date(fallbackMs);
    end = `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
  }
  return end >= addDaysToKey(today, -1) ? streak : 0;
}
