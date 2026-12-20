/**
 * How far along you are. Harder topics move you further, so the figure follows the work done
 * and not just the number of ticks. Counts ("41 of 116") stay plain counts.
 */
const WEIGHTS: Record<string, number> = { Easy: 1, Medium: 2, Hard: 3 };

/** Anything without a difficulty, such as hands-on practice, counts like a medium one. */
export const weightOf = (difficulty: string | undefined): number => WEIGHTS[difficulty ?? ''] ?? 2;

export const WEIGHTS_NOTE = 'Medium ones count double and hard ones triple.';

export interface Weighed {
  solved: number;
  total: number;
  /** The same two, with each topic counted by its difficulty. */
  weightSolved: number;
  weight: number;
  percent: number;
}

const percentOf = (done: number, all: number) => (all > 0 ? (done / all) * 100 : 0);

export function weigh(problems: { id: string; difficulty: string }[], progress: Record<string, unknown>): Weighed {
  const out = { solved: 0, total: problems.length, weightSolved: 0, weight: 0 };
  for (const p of problems) {
    const w = weightOf(p.difficulty);
    out.weight += w;
    if (!progress[p.id]) continue;
    out.solved += 1;
    out.weightSolved += w;
  }
  return { ...out, percent: percentOf(out.weightSolved, out.weight) };
}

export function weighTogether(parts: Omit<Weighed, 'percent'>[]): Weighed {
  const sum = (key: 'solved' | 'total' | 'weightSolved' | 'weight') => parts.reduce((n, p) => n + p[key], 0);
  const out = { solved: sum('solved'), total: sum('total'), weightSolved: sum('weightSolved'), weight: sum('weight') };
  return { ...out, percent: percentOf(out.weightSolved, out.weight) };
}

/** For showing. Never 0 once something is done, and never 100 until everything is. */
export function wholePercent(percent: number): number {
  if (percent > 0 && percent < 1) return 1;
  if (percent > 99 && percent < 100) return 99;
  return Math.round(percent);
}
