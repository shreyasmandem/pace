import { TRACK_META, getA2ZSteps, getAllProblems, getTrack } from '../data';
import type { Problem, ReviewState, TrackId } from '../types';
import type { PlanItem } from '../state/store';
import { addDaysToKey, formatDateKey } from './date';
import { daysBetweenKeys, getDueReviewIds } from './spacedRepetition';
import { weightOf } from './progress';

/**
 * The only thing Pace stores about a plan. Everything else (the order of topics, what
 * lands on which day, the finish date) is worked out from this plus current progress,
 * so a missed day never leaves a stale schedule behind.
 */
export interface StudyGoal {
  /** Interview date as YYYY-MM-DD, or null when there isn't one yet. */
  targetDate: string | null;
  minutesPerDay: number;
  /** Weekdays to study on, 0 = Sunday. */
  studyDays: number[];
  trackIds: TrackId[];
  scope: 'all' | 'core';
  /** Topic keys the student moved to the front, in order. */
  first: string[];
  /** Topic keys and problem ids the student took out of the plan. */
  skipped: string[];
  /** The stages Pacer designed, in order. Empty for a plan made by hand. */
  phases: PlanPhase[];
  startedOn: string;
  /** The day whose list was last filled in, so removed items don't come back. */
  filledOn: string | null;
  updatedAt: number;
}

export interface PlanPhase {
  name: string;
  why: string;
  /** Topic keys, in order. */
  topics: string[];
}

export interface PlanUnit {
  problem: Problem;
  trackId: TrackId;
  topicKey: string;
  topicTitle: string;
  minutes: number;
}

export interface PlanTopic {
  key: string;
  trackId: TrackId;
  title: string;
  total: number;
  done: number;
  /** The same two, with each problem counted by its difficulty. */
  weight: number;
  weightDone: number;
  problemIds: string[];
}

export interface PlanPath {
  /** What is left, in the order it will be studied. */
  units: PlanUnit[];
  topics: Map<string, PlanTopic>;
  total: number;
  done: number;
  minutesLeft: number;
}

export interface ScheduledDay {
  date: string;
  units: PlanUnit[];
  /** Things the student put on this day by hand. */
  own: PlanItem[];
  minutes: number;
}

export interface Schedule {
  days: ScheduledDay[];
  /** Last day with new work. Null when nothing is left, or it would take years. */
  finishDate: string | null;
}

export const REVIEW_MINUTES = 6;
/**
 * Most of a day that reviews may take while there is new work left. The roadmap always sets this
 * much aside and the daily list never uses more, so a student who keeps up finishes no later than
 * the roadmap says.
 */
export const REVIEW_SHARE = 0.3;
const MAX_DAYS = 365 * 3;
const OVERRUN_MINUTES = 10;

const DSA_TRACKS = ['a2z', 'nc150', 'nc250', 'blind75'];
/** "Core" keeps the problems a sheet shares with this shorter list. */
const CORE_LIST: Record<string, TrackId> = { a2z: 'nc150', nc250: 'nc150', nc150: 'blind75' };

export const isCodingTrack = (id: TrackId) => DSA_TRACKS.includes(id) || id.startsWith('oa_');

function leetcodeSlug(problem: Problem): string | null {
  return problem.links?.leetcode?.match(/leetcode\.com\/problems\/([^/?#]+)/)?.[1] ?? null;
}

const slugSets = new Map<TrackId, Set<string>>();
function slugsOf(trackId: TrackId): Set<string> {
  let set = slugSets.get(trackId);
  if (!set) {
    set = new Set(getAllProblems(trackId).flatMap((p) => leetcodeSlug(p) ?? []));
    slugSets.set(trackId, set);
  }
  return set;
}

export function topicKeyOf(trackId: string, groupId: string): string {
  return `${trackId}::${groupId}`;
}

/** Rough time for one item. Shown as "about" everywhere; these are estimates. */
export function estimateMinutes(problem: Problem, trackId: TrackId, groupId: string): number {
  if (problem.id.includes('-mock-')) return 50;
  if (groupId.startsWith('a2z-1-')) return 12;
  if (isCodingTrack(trackId)) {
    return { Easy: 20, Medium: 35, Hard: 50 }[problem.difficulty] ?? 25;
  }
  return { Easy: 20, Medium: 30, Hard: 40 }[problem.difficulty] ?? 40;
}

function isCore(problem: Problem, trackId: TrackId): boolean {
  const list = CORE_LIST[trackId];
  if (list) {
    const slug = leetcodeSlug(problem);
    return slug !== null && slugsOf(list).has(slug);
  }
  return isCodingTrack(trackId) || problem.difficulty !== 'Hard';
}

const a2zStepTitle = new Map<string, string>();
export function topicTitle(trackId: TrackId, groupId: string, title: string): string {
  if (trackId === 'a2z') {
    if (a2zStepTitle.size === 0) {
      for (const step of getA2ZSteps()) for (const sub of step.subSteps) a2zStepTitle.set(sub.id, step.title);
    }
    // "Solve Problems on Arrays [Easy -> Medium -> Hard]" + "Medium" reads better as "Arrays: Medium".
    const step = (a2zStepTitle.get(groupId) ?? '')
      .replace(/\s*\[.*$/, '')
      .replace(/^(Solve Problems on|Learn Important|Learn the|Learn)\s+/i, '')
      .trim();
    const sub = title.split(' · ').pop() ?? title;
    return step ? `${step[0].toUpperCase()}${step.slice(1)}: ${sub}` : sub;
  }
  return title.replace(/^\d+\s*·\s*/, '').replace(/`/g, '').trim();
}

export function buildPath(
  goal: Pick<StudyGoal, 'trackIds' | 'scope' | 'first' | 'skipped'> & { phases?: PlanPhase[] },
  progress: Record<string, boolean>
): PlanPath {
  const skipped = new Set(goal.skipped);
  const topics = new Map<string, PlanTopic>();

  // The same LeetCode problem appears in several sheets under different ids. It only needs doing once.
  const solvedSlugs = new Set<string>();
  for (const trackId of new Set<TrackId>([...(DSA_TRACKS as TrackId[]), ...goal.trackIds])) {
    if (!isCodingTrack(trackId)) continue;
    for (const p of getAllProblems(trackId)) {
      const slug = progress[p.id] ? leetcodeSlug(p) : null;
      if (slug) solvedSlugs.add(slug);
    }
  }

  const seenSlugs = new Set<string>();
  const queues: PlanUnit[][] = [];
  let total = 0;
  let done = 0;

  for (const trackId of goal.trackIds) {
    if (!TRACK_META[trackId]) continue;
    const queue: PlanUnit[] = [];
    for (const group of getTrack(trackId).groups) {
      const key = topicKeyOf(trackId, group.id);
      if (skipped.has(key)) continue;
      const topic: PlanTopic = { key, trackId, title: topicTitle(trackId, group.id, group.title), total: 0, done: 0, weight: 0, weightDone: 0, problemIds: [] };
      for (const problem of group.problems) {
        if (skipped.has(problem.id)) continue;
        if (goal.scope === 'core' && !isCore(problem, trackId)) continue;
        const slug = leetcodeSlug(problem);
        if (slug && seenSlugs.has(slug)) continue;
        if (slug) seenSlugs.add(slug);
        topic.total += 1;
        topic.problemIds.push(problem.id);
        topic.weight += weightOf(problem.difficulty);
        if (progress[problem.id] || (slug && solvedSlugs.has(slug))) {
          topic.done += 1;
          topic.weightDone += weightOf(problem.difficulty);
          continue;
        }
        queue.push({
          problem,
          trackId,
          topicKey: key,
          topicTitle: topic.title,
          minutes: estimateMinutes(problem, trackId, group.id),
        });
      }
      if (topic.total === 0) continue;
      topics.set(key, topic);
      total += topic.total;
      done += topic.done;
    }
    if (queue.length > 0) queues.push(queue);
  }

  const units = moveToFront(byPhase(queues, goal.phases ?? []), goal.first);
  return { units, topics, total, done, minutesLeft: units.reduce((n, u) => n + u.minutes, 0) };
}

/** Advances every course at the same relative speed, so they all finish together. */
function interleave(queues: PlanUnit[][]): PlanUnit[] {
  if (queues.length <= 1) return queues[0] ?? [];
  const state = queues.map((q) => ({ q, i: 0, spent: 0, total: q.reduce((n, u) => n + u.minutes, 0) }));
  const out: PlanUnit[] = [];
  while (true) {
    let next: (typeof state)[number] | null = null;
    for (const s of state) {
      if (s.i < s.q.length && (!next || s.spent / s.total < next.spent / next.total)) next = s;
    }
    if (!next) return out;
    const unit = next.q[next.i++];
    next.spent += unit.minutes;
    out.push(unit);
  }
}

/** Phase by phase, with the courses mixed inside each one. Topics in no phase come last. */
function byPhase(queues: PlanUnit[][], phases: PlanPhase[]): PlanUnit[] {
  if (phases.length === 0) return interleave(queues);
  const placed = new Set(phases.flatMap((p) => p.topics));
  const staged = phases.flatMap(({ topics }) => {
    const rank = new Map(topics.map((key, i) => [key, i]));
    return interleave(
      queues
        .map((q) => q.filter((u) => rank.has(u.topicKey)).sort((a, b) => rank.get(a.topicKey)! - rank.get(b.topicKey)!))
        .filter((q) => q.length > 0)
    );
  });
  return [...staged, ...interleave(queues.map((q) => q.filter((u) => !placed.has(u.topicKey))).filter((q) => q.length > 0))];
}

function moveToFront(units: PlanUnit[], first: string[]): PlanUnit[] {
  if (first.length === 0) return units;
  const rank = new Map(first.map((key, i) => [key, i]));
  const front = units.filter((u) => rank.has(u.topicKey));
  front.sort((a, b) => rank.get(a.topicKey)! - rank.get(b.topicKey)!);
  return [...front, ...units.filter((u) => !rank.has(u.topicKey))];
}

export function weekdayOf(dateKey: string): number {
  const [y, m, d] = dateKey.split('-').map(Number);
  return new Date(y, m - 1, d).getDay();
}

const ownMinutes = (items: PlanItem[]) => items.reduce((n, it) => n + (it.minutes ?? 25), 0);

/** How many items from `from` on fit in the time. An item that only just runs over still counts. */
function countThatFit(queue: PlanUnit[], from: number, minutes: number): number {
  let count = 0;
  for (let used = 0; from + count < queue.length; count++) {
    used += queue[from + count].minutes;
    if (used > minutes + OVERRUN_MINUTES) break;
  }
  return count;
}

export function isFutureDate(date: string | null, today: string): date is string {
  return date !== null && date > today;
}

/** Days kept free of new work at the end, for review and mocks. */
export function revisionDays(goal: Pick<StudyGoal, 'targetDate'>, today: string): number {
  if (!isFutureDate(goal.targetDate, today)) return 0;
  const left = daysBetweenKeys(today, goal.targetDate);
  if (left < 5) return 0;
  return Math.min(7, Math.max(1, Math.round(left * 0.1)));
}

/** The last day new topics should land on to leave time for revision. */
export function lastNewDay(goal: Pick<StudyGoal, 'targetDate'>, today: string): string | null {
  if (!isFutureDate(goal.targetDate, today)) return null;
  return addDaysToKey(goal.targetDate, -1 - revisionDays(goal, today));
}

/** Spreads the path over the coming study days. Today's own list is stored, so this starts tomorrow. */
export function buildSchedule(
  goal: Pick<StudyGoal, 'minutesPerDay' | 'studyDays'>,
  path: PlanPath,
  planner: Record<string, PlanItem[]>,
  today: string,
  opts: { includeToday?: boolean } = {}
): Schedule {
  // Problems already sitting on today's list or on a future day aren't planned twice.
  const placed = new Set<string>();
  const ownDays: string[] = [];
  for (const [day, items] of Object.entries(planner)) {
    if (day < today || (opts.includeToday && day === today)) continue;
    if (day > today) ownDays.push(day);
    for (const it of items) if (it.problemId) placed.add(it.problemId);
  }
  const queue = path.units.filter((u) => !placed.has(u.problem.id));
  const lastOwnDay = ownDays.sort().pop() ?? today;

  const days: ScheduledDay[] = [];
  let finishDate: string | null = null;
  let index = 0;
  const daily = goal.minutesPerDay * (1 - REVIEW_SHARE);

  for (let offset = opts.includeToday ? 0 : 1; offset <= MAX_DAYS; offset++) {
    const date = addDaysToKey(today, offset);
    if (index >= queue.length && date > lastOwnDay) break;

    const own = offset === 0 ? [] : planner[date] ?? [];
    let units: PlanUnit[] = [];
    if (goal.studyDays.includes(weekdayOf(date)) && index < queue.length) {
      const count = Math.max(countThatFit(queue, index, daily - ownMinutes(own)), own.length === 0 ? 1 : 0);
      units = queue.slice(index, index + count);
      index += count;
    }
    if (units.length === 0 && own.length === 0) continue;
    if (units.length > 0) finishDate = date;
    days.push({ date, units, own, minutes: ownMinutes(own) + units.reduce((n, u) => n + u.minutes, 0) });
  }

  return { days, finishDate: index >= queue.length ? finishDate : null };
}

export interface PlanFit {
  status: 'done' | 'open' | 'fits' | 'late';
  finishDate: string | null;
  /** Days between finishing new work and the interview. */
  spareDays: number;
  /** Minutes a day that would make it fit, or null if that isn't realistic. */
  minutesNeeded: number | null;
}

const MAX_REALISTIC_MINUTES = 300;

export function checkFit(
  goal: StudyGoal,
  path: PlanPath,
  schedule: Schedule,
  planner: Record<string, PlanItem[]>,
  today: string
): PlanFit {
  const finishDate = schedule.finishDate;
  const base = { finishDate, spareDays: 0, minutesNeeded: null };
  if (path.units.length === 0) return { ...base, status: 'done' };
  const deadline = lastNewDay(goal, today);
  if (!deadline || !goal.targetDate) return { ...base, status: 'open' };
  // Nothing after today means today's list already holds the rest.
  const finish = finishDate ?? (schedule.days.length === 0 ? today : null);
  if (finish && finish <= deadline) {
    return { ...base, status: 'fits', finishDate: finish, spareDays: daysBetweenKeys(finish, goal.targetDate) };
  }

  let minutesNeeded: number | null = null;
  for (let minutes = Math.floor(goal.minutesPerDay / 15) * 15 + 15; minutes <= MAX_REALISTIC_MINUTES; minutes += 15) {
    const end = buildSchedule({ ...goal, minutesPerDay: minutes }, path, planner, today, { includeToday: true }).finishDate;
    if (end && end <= deadline) {
      minutesNeeded = minutes;
      break;
    }
  }
  return { status: 'late', finishDate: finish, spareDays: 0, minutesNeeded };
}

/** How many reviews belong in today's list; the rest wait so new work still happens. */
export function reviewSlots(goal: StudyGoal, newWorkLeft: boolean): number {
  const share = newWorkLeft ? REVIEW_SHARE : 1;
  return Math.max(2, Math.floor((goal.minutesPerDay * share) / REVIEW_MINUTES));
}

export function toPlanItem(unit: PlanUnit, date: string): Omit<PlanItem, 'id'> {
  return {
    date,
    title: unit.problem.title,
    type: 'problem',
    trackId: unit.trackId,
    topicTitle: unit.topicTitle,
    problemId: unit.problem.id,
    difficulty: unit.problem.difficulty,
    links: unit.problem.links,
    completed: false,
    auto: true,
    minutes: unit.minutes,
  };
}

/** Chooses the new work for today, around due reviews and anything already on the list. */
export function pickToday(
  goal: StudyGoal,
  path: PlanPath,
  planner: Record<string, PlanItem[]>,
  reviews: Record<string, ReviewState>,
  progress: Record<string, boolean>,
  today: string
): { items: Omit<PlanItem, 'id'>[]; carriedIds: string[] } {
  const isDone = (it: PlanItem) => (it.problemId ? Boolean(progress[it.problemId]) : Boolean(it.completed));
  const kept = (planner[today] ?? []).filter((it) => !it.auto || it.completed || isDone(it));
  const placed = new Set<string>(kept.flatMap((it) => it.problemId ?? []));
  for (const [day, items] of Object.entries(planner)) {
    if (day > today) for (const it of items) if (it.problemId) placed.add(it.problemId);
  }

  // Unfinished tasks the student wrote themselves move to today. Course problems don't need
  // to: they are still first in the path.
  const carried: Omit<PlanItem, 'id'>[] = [];
  const carriedIds: string[] = [];
  const queue = path.units.filter((u) => !placed.has(u.problem.id));
  const inPath = new Set(path.units.map((u) => u.problem.id));
  for (const [day, items] of Object.entries(planner)) {
    if (day >= today || day < goal.startedOn) continue;
    for (const it of items) {
      if (it.auto || isDone(it) || (it.problemId && (inPath.has(it.problemId) || placed.has(it.problemId)))) continue;
      const { id, ...rest } = it;
      carried.push({ ...rest, date: today });
      carriedIds.push(id);
    }
  }

  if (!goal.studyDays.includes(weekdayOf(today))) return { items: carried, carriedIds };

  const due = getDueReviewIds(reviews, today).length;
  const reviewTime = Math.min(due, reviewSlots(goal, queue.length > 0)) * REVIEW_MINUTES;
  const budget = goal.minutesPerDay - reviewTime - ownMinutes([...kept, ...(carried as PlanItem[])]);
  let count = countThatFit(queue, 0, budget);
  // A long item still gets its turn on a short day.
  if (kept.length === 0 && carried.length === 0) count = Math.max(count, 1);
  return { items: [...carried, ...queue.slice(0, count).map((u) => toPlanItem(u, today))], carriedIds };
}

export interface PlanWeek {
  start: string;
  minutes: number;
  count: number;
  topics: { key: string; title: string; trackId: TrackId; units: PlanUnit[]; minutes: number; finishes: boolean }[];
  own: PlanItem[];
}

export function mondayOf(dateKey: string): string {
  return addDaysToKey(dateKey, -((weekdayOf(dateKey) + 6) % 7));
}

export function groupByWeek(schedule: Schedule): PlanWeek[] {
  const weeks = new Map<string, PlanWeek>();
  const left = new Map<string, number>();
  for (const day of schedule.days) {
    for (const u of day.units) left.set(u.topicKey, (left.get(u.topicKey) ?? 0) + 1);
  }

  for (const day of schedule.days) {
    const start = mondayOf(day.date);
    let week = weeks.get(start);
    if (!week) weeks.set(start, (week = { start, minutes: 0, count: 0, topics: [], own: [] }));
    week.minutes += day.minutes;
    week.count += day.units.length + day.own.length;
    week.own.push(...day.own);
    for (const unit of day.units) {
      let topic = week.topics.find((t) => t.key === unit.topicKey);
      if (!topic) {
        topic = { key: unit.topicKey, title: unit.topicTitle, trackId: unit.trackId, units: [], minutes: 0, finishes: false };
        week.topics.push(topic);
      }
      topic.units.push(unit);
      topic.minutes += unit.minutes;
      const remaining = (left.get(unit.topicKey) ?? 1) - 1;
      left.set(unit.topicKey, remaining);
      if (remaining === 0) topic.finishes = true;
    }
  }
  return [...weeks.values()];
}

/** The first and last day of each phase, for those with work left. */
export function phaseDates(phases: PlanPhase[], schedule: Schedule): ({ from: string; to: string } | null)[] {
  return phases.map(({ topics }) => {
    const days = schedule.days.filter((d) => d.units.some((u) => topics.includes(u.topicKey)));
    return days.length > 0 ? { from: days[0].date, to: days[days.length - 1].date } : null;
  });
}

/** Finish date if the last two weeks repeat. Null until there are a few days to judge from. */
export function finishAtRealPace(
  goal: StudyGoal,
  path: PlanPath,
  solveLog: Record<string, number>,
  today: string
): string | null {
  const days = Math.min(14, daysBetweenKeys(goal.startedOn, today));
  if (days < 5 || path.units.length === 0) return null;
  let solved = 0;
  for (let i = 1; i <= days; i++) solved += solveLog[addDaysToKey(today, -i)] ?? 0;
  if (solved === 0) return null;
  const daysLeft = Math.ceil(path.units.length / (solved / days));
  return daysLeft > MAX_DAYS ? null : addDaysToKey(today, daysLeft);
}

/* ---------- wording ---------- */

/** Titles are written in Markdown; lists show them as plain text. */
export const plainTitle = (title: string) => title.replace(/`/g, '');

export function formatMinutes(minutes: number): string {
  const rounded = Math.max(5, Math.round(minutes / 5) * 5);
  if (rounded < 60) return `${rounded} min`;
  const h = Math.floor(rounded / 60);
  const m = rounded % 60;
  return m === 0 ? `${h} h` : `${h} h ${m} min`;
}

export function formatDay(dateKey: string, opts: { weekday?: boolean } = {}): string {
  const [y, m, d] = dateKey.split('-').map(Number);
  const date = new Date(y, m - 1, d);
  return date.toLocaleDateString('en-GB', {
    day: 'numeric',
    month: 'short',
    ...(opts.weekday ? { weekday: 'short' } : {}),
    ...(y !== new Date().getFullYear() ? { year: 'numeric' } : {}),
  });
}

export function plural(n: number, word: string): string {
  return `${n} ${word}${n === 1 ? '' : 's'}`;
}

/** "3 days", "2 weeks", "4 months": precise when close, rounded when far. */
export function formatSpan(days: number): string {
  if (days < 14) return plural(days, 'day');
  if (days < 70) return plural(Math.round(days / 7), 'week');
  return plural(Math.round(days / 30), 'month');
}

export function monthsFromToday(today: string, months: number): string {
  const [y, m, d] = today.split('-').map(Number);
  return formatDateKey(new Date(y, m - 1 + months, d));
}

/** Accepts only a complete, sane goal; used for anything read from disk or the cloud. */
export function cleanGoal(raw: unknown): StudyGoal | null {
  if (!raw || typeof raw !== 'object') return null;
  const g = raw as Partial<StudyGoal>;
  const isKey = (v: unknown): v is string => typeof v === 'string' && /^\d{4}-\d{2}-\d{2}$/.test(v);
  const strings = (v: unknown) => (Array.isArray(v) ? v.filter((x): x is string => typeof x === 'string') : []);
  const studyDays = Array.isArray(g.studyDays) ? g.studyDays.filter((d) => Number.isInteger(d) && d >= 0 && d <= 6) : [];
  if (!isKey(g.startedOn) || typeof g.minutesPerDay !== 'number' || !(g.minutesPerDay > 0) || studyDays.length === 0) return null;
  return {
    targetDate: isKey(g.targetDate) ? g.targetDate : null,
    minutesPerDay: g.minutesPerDay,
    studyDays,
    trackIds: strings(g.trackIds) as TrackId[],
    scope: g.scope === 'core' ? 'core' : 'all',
    first: strings(g.first),
    skipped: strings(g.skipped),
    phases: (Array.isArray(g.phases) ? g.phases : []).flatMap((p) =>
      p && typeof p.name === 'string' ? [{ name: p.name, why: typeof p.why === 'string' ? p.why : '', topics: strings(p.topics) }] : []
    ),
    startedOn: g.startedOn,
    filledOn: isKey(g.filledOn) ? g.filledOn : null,
    updatedAt: typeof g.updatedAt === 'number' ? g.updatedAt : 0,
  };
}
