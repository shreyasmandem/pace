import type { LeaderboardEntry } from './leaderboard';

export type RaceMetric = 'streak' | 'weeklyCount' | 'solvedCount';

export interface Racer {
  id: string;
  name: string;
  score: number;
  rank: number;
  side: 'me' | 'ahead' | 'level' | 'behind';
  /** How far up they are, 0 to 1. */
  at: number;
}

export interface Race {
  /** You and up to four people near you, leader first. */
  racers: Racer[];
  rank: number;
  total: number;
  behind: number;
  /** The closest person in front. */
  next?: LeaderboardEntry;
  /** The closest person behind. */
  chaser?: LeaderboardEntry;
  /** Others on exactly your score: one more point passes all of them. */
  level: number;
  passed: LeaderboardEntry[];
  passedBy: LeaderboardEntry[];
}

export const ME = 'me';

export const firstName = (name: string) => name.trim().split(/\s+/)[0] || 'Pacer';

/** Who was in front of and behind you when you last looked, so overtakes can be announced. */
export interface LastLook {
  ahead: string[];
  behind: string[];
}

/** Spreads the field out: part by score, part by order, so a narrow lead still shows. */
function spread(scores: number[]): (score: number) => number {
  const steps = [...new Set(scores)].sort((a, b) => a - b);
  const low = steps[0];
  const high = steps[steps.length - 1];
  const start = low === 0 ? 0 : 0.16;
  if (steps.length === 1) return () => (low === 0 ? 0 : 0.5);
  return (score) => {
    const byOrder = steps.indexOf(score) / (steps.length - 1);
    const byScore = (score - low) / (high - low);
    return start + (1 - start) * (0.6 * byOrder + 0.4 * byScore);
  };
}

export function buildRace(others: LeaderboardEntry[], metric: RaceMetric, mine: number, last?: LastLook): Race {
  const ahead = others.filter((e) => e[metric] > mine).sort((a, b) => a[metric] - b[metric]);
  const behind = others.filter((e) => e[metric] < mine).sort((a, b) => b[metric] - a[metric]);
  const level = others.filter((e) => e[metric] === mine);
  const passed = last ? behind.filter((e) => last.ahead.includes(e.uid)) : [];
  const passedBy = last ? ahead.filter((e) => last.behind.includes(e.uid)) : [];

  // Anyone you just overtook gets a place first: that is the good part.
  const beaten = [...passed, ...behind.filter((e) => !passed.includes(e))];
  const behindCount = Math.min(beaten.length, 4 - Math.min(2, ahead.length));
  const aheadCount = Math.min(ahead.length, 4 - behindCount);
  const field = [
    ...ahead.slice(0, aheadCount),
    ...beaten.slice(0, behindCount),
    ...level.slice(0, 4 - aheadCount - behindCount),
  ];

  const place = spread([mine, ...field.map((e) => e[metric])]);
  const rankOf = (score: number) => 1 + others.filter((e) => e[metric] > score).length + (mine > score ? 1 : 0);
  const racers: Racer[] = field.map((e) => ({
    id: e.uid,
    name: firstName(e.displayName),
    score: e[metric],
    rank: rankOf(e[metric]),
    side: e[metric] > mine ? 'ahead' : e[metric] < mine ? 'behind' : 'level',
    at: place(e[metric]),
  }));
  racers.push({ id: ME, name: 'You', score: mine, rank: ahead.length + 1, side: 'me', at: place(mine) });
  racers.sort((a, b) => b.score - a.score || (a.side === 'me' ? -1 : b.side === 'me' ? 1 : 0));

  return {
    racers,
    rank: ahead.length + 1,
    total: others.length + 1,
    behind: behind.length,
    next: ahead[0],
    chaser: behind[0],
    level: level.length,
    passed,
    passedBy,
  };
}

const KEY = 'pacer_race_last_look';

export function readLastLook(who: string, metric: RaceMetric): LastLook | undefined {
  try {
    const saved = JSON.parse(localStorage.getItem(KEY) ?? 'null');
    return saved?.who === who ? saved[metric] : undefined;
  } catch {
    return undefined;
  }
}

export function saveLastLook(who: string, metric: RaceMetric, others: LeaderboardEntry[], mine: number): void {
  try {
    const saved = JSON.parse(localStorage.getItem(KEY) ?? 'null');
    const look: LastLook = {
      ahead: others.filter((e) => e[metric] > mine).map((e) => e.uid),
      behind: others.filter((e) => e[metric] < mine).map((e) => e.uid),
    };
    localStorage.setItem(KEY, JSON.stringify({ ...(saved?.who === who ? saved : {}), who, [metric]: look }));
  } catch {
    // Storage full or blocked: overtakes just aren't announced next time.
  }
}

export function ordinal(n: number): string {
  const tens = n % 100;
  if (tens >= 11 && tens <= 13) return `${n}th`;
  return `${n}${['th', 'st', 'nd', 'rd'][n % 10] ?? 'th'}`;
}

const count = (n: number, one: string, many = `${one}s`) => `${n} ${n === 1 ? one : many}`;
export const points = (metric: RaceMetric, n: number) => count(n, metric === 'streak' ? 'day' : 'solve');

/** The headline and the line under it. */
export function describe(race: Race, metric: RaceMetric, mine: number): { title: string; detail: string } {
  const { rank, total, behind, next, chaser, level } = race;
  const oneMore = metric === 'streak' && mine > 0 ? 'One more day' : 'One solve today';
  const gap = next ? next[metric] - mine : 0;

  if (total === 1) return { title: 'You have the mountain to yourself', detail: 'Nobody else is climbing yet.' };

  if (mine === 0) {
    if (!next) return { title: 'Nobody has left base camp', detail: 'One solve today and the summit is yours.' };
    return {
      title: "You're at base camp",
      detail:
        level > 0
          ? `One solve today and you climb past ${level === 1 ? 'the other person' : `all ${level} people`} down here with you.`
          : `${firstName(next.displayName)} is the closest, ${points(metric, gap)} ahead.`,
    };
  }

  if (rank === 1) {
    if (level > 0) return { title: "You're level at the top", detail: `${oneMore} breaks the tie.` };
    const lead = chaser ? ` ${firstName(chaser.displayName)} is closest, ${points(metric, mine - chaser[metric])} below.` : '';
    return { title: "You're on the summit", detail: `${behind === 1 ? 'One person is' : `All ${behind} others are`} below you.${lead}` };
  }

  const beaten = behind > 0 ? `${count(behind, 'person is', 'people are')} below you. ` : '';
  const chase =
    metric === 'streak'
      ? `${firstName(next!.displayName)} is ${points(metric, gap)} ahead.`
      : `${count(gap + 1, 'more solve', 'more solves')} and you pass ${firstName(next!.displayName)}.`;
  return { title: `You're ${ordinal(rank)} of ${total}`, detail: beaten + chase };
}
