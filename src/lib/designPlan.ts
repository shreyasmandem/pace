import { TRACK_META } from '../data';
import type { PlanItem } from '../state/store';
import type { ReviewState, TrackId } from '../types';
import { addDaysToKey } from './date';
import { postToPacer } from './groq';
import {
  REVIEW_SHARE,
  buildPath,
  buildSchedule,
  checkFit,
  formatDay,
  formatMinutes,
  isCodingTrack,
  lastNewDay,
  plural,
  weekdayOf,
  type PlanFit,
  type PlanPath,
  type Schedule,
  type StudyGoal,
} from './studyPlan';

export interface LeftOut {
  titles: string[];
  why: string;
}

export interface PlanDraft {
  goal: StudyGoal;
  reply: string;
  leftOut: LeftOut[];
  path: PlanPath;
  schedule: Schedule;
  fit: PlanFit;
  /** Pacer's own answer, sent back when something has to change. */
  raw: string;
}

export interface Student {
  goal: StudyGoal;
  courses: TrackId[];
  progress: Record<string, boolean>;
  planner: Record<string, PlanItem[]>;
  reviews: Record<string, ReviewState>;
  today: string;
}

interface Topic {
  id: number;
  key: string;
  trackId: TrackId;
  title: string;
  min: number;
  core: number;
  done: number;
  shaky: number;
}

const REVISIONS = 2;
const TIMEOUT_MS = 58_000;
const FAILED = 'Pacer couldn’t design a plan just now. Try again, or choose the courses yourself.';

export class PlanError extends Error {}

/** Everything still open, with the real time each topic takes. Each course counts alone, since sheets overlap. */
function listTopics({ courses, progress, reviews }: Student): Topic[] {
  const out: Topic[] = [];
  for (const trackId of courses) {
    const all = buildPath({ trackIds: [trackId], scope: 'all', first: [], skipped: [] }, progress);
    const core = buildPath({ trackIds: [trackId], scope: 'core', first: [], skipped: [] }, progress);
    const minutes = (path: PlanPath) => {
      const sums = new Map<string, number>();
      for (const u of path.units) sums.set(u.topicKey, (sums.get(u.topicKey) ?? 0) + u.minutes);
      return sums;
    };
    const left = minutes(all);
    const leftCore = minutes(core);
    for (const topic of all.topics.values()) {
      const min = left.get(topic.key);
      if (!min) continue;
      const shaky = topic.problemIds.filter((id) => reviews[id]?.rating === 'again' || reviews[id]?.rating === 'hard').length;
      out.push({ id: out.length + 1, key: topic.key, trackId, title: topic.title, min, core: leftCore.get(topic.key) ?? 0, done: topic.done, shaky });
    }
  }
  return out;
}

/** Minutes for new topics before the interview, worked out the way the schedule does it. */
function budget(goal: StudyGoal, today: string): number | null {
  const end = lastNewDay(goal, today);
  if (!end) return null;
  let days = 0;
  for (let d = today; d <= end; d = addDaysToKey(d, 1)) if (goal.studyDays.includes(weekdayOf(d))) days++;
  // A little short of the real total, since a topic can't be split across two days.
  return Math.round(days * goal.minutesPerDay * (1 - REVIEW_SHARE) * 0.92);
}

const text = (v: unknown, max: number) => (typeof v === 'string' ? v.replace(/\s+/g, ' ').replace(/\s*—\s*/g, ', ').trim().slice(0, max) : '');
const list = (v: unknown): unknown[] => (Array.isArray(v) ? v : []);

/** Turns Pacer's answer into a goal, trusting nothing: unknown ids, repeats and odd values are dropped. */
export function readDraft(raw: string, student: Student, topics: Topic[]): PlanDraft {
  let data: Record<string, unknown>;
  try {
    data = JSON.parse(raw.slice(raw.indexOf('{'), raw.lastIndexOf('}') + 1));
  } catch {
    throw new PlanError(FAILED);
  }
  const { goal: now, today, progress, planner } = student;
  const byId = new Map(topics.map((t) => [t.id, t]));
  const scope = data.scope === 'core' ? 'core' : 'all';
  const used = new Set<number>();
  // One coding sheet at most: the first one Pacer picked from.
  let sheet: TrackId | null = null;

  const phases = list(data.phases)
    .slice(0, 5)
    .flatMap((p) => {
      const phase = (p ?? {}) as Record<string, unknown>;
      const keys = list(phase.topics).flatMap((v) => {
        const topic = byId.get(Number(v));
        if (!topic || used.has(topic.id)) return [];
        if (isCodingTrack(topic.trackId)) {
          sheet ??= topic.trackId;
          if (topic.trackId !== sheet) return [];
        }
        if (scope === 'core' && topic.core === 0) return [];
        used.add(topic.id);
        return [topic.key];
      });
      const name = text(phase.name, 60);
      return name && keys.length > 0 ? [{ name, why: text(phase.why, 260), topics: keys }] : [];
    });
  if (phases.length === 0) throw new PlanError(FAILED);

  const chosen = new Set(topics.filter((t) => used.has(t.id)).map((t) => t.trackId));
  const trackIds = student.courses.filter((id) => chosen.has(id));
  const out = topics.filter((t) => chosen.has(t.trackId) && !used.has(t.id));

  const minutes = Number(data.minutesPerDay);
  const days = [...new Set(list(data.studyDays).map(Number))].filter((d) => Number.isInteger(d) && d >= 0 && d <= 6);
  const date = text(data.targetDate, 10);
  const goal: StudyGoal = {
    ...now,
    trackIds,
    scope,
    minutesPerDay: data.minutesPerDay && minutes >= 15 && minutes <= 600 ? Math.round(minutes / 15) * 15 : now.minutesPerDay,
    studyDays: days.length > 0 ? days : now.studyDays,
    targetDate: /^\d{4}-\d{2}-\d{2}$/.test(date) && !Number.isNaN(Date.parse(date)) && date > today ? date : now.targetDate,
    first: [],
    // Problems taken out one by one stay out. Topics are Pacer's call now.
    skipped: [...now.skipped.filter((k) => !k.includes('::')), ...out.map((t) => t.key)],
    phases,
  };

  const explained = new Set<number>();
  const leftOut: LeftOut[] = list(data.leftOut)
    .slice(0, 5)
    .flatMap((g) => {
      const group = (g ?? {}) as Record<string, unknown>;
      const found = out.filter((t) => !explained.has(t.id) && list(group.topics).map(Number).includes(t.id));
      found.forEach((t) => explained.add(t.id));
      return found.length > 0 ? [{ titles: found.map((t) => t.title), why: text(group.why, 260) }] : [];
    });
  const rest = out.filter((t) => !explained.has(t.id));
  if (rest.length > 0) leftOut.push({ titles: rest.map((t) => t.title), why: '' });

  const path = buildPath(goal, progress);
  const schedule = buildSchedule(goal, path, planner, today, { includeToday: true });
  // Pacer sometimes quotes its own bookkeeping. Say it plainly from the plan instead.
  let reply = text(data.reply, 500);
  if (!reply || /\d\s*(min|minutes)\b|budget|\bscope\b|\bcore\b/i.test(reply)) {
    reply = `I started with ${phases[0].name.toLowerCase()}${phases.length > 1 ? ` and finish with ${phases[phases.length - 1].name.toLowerCase()}` : ''}.${out.length > 0 ? ` ${plural(out.length, 'topic')} didn’t fit, listed below.` : ''}`;
  }
  return { goal, reply, leftOut, path, schedule, fit: checkFit(goal, path, schedule, planner, today), raw };
}

async function ask(body: Record<string, unknown>, signal: AbortSignal): Promise<string> {
  let response: Response;
  try {
    response = await postToPacer({ kind: 'study-plan', ...body }, AbortSignal.any([signal, AbortSignal.timeout(TIMEOUT_MS)]));
  } catch (err) {
    if (signal.aborted) throw err;
    throw new PlanError('Couldn’t reach Pacer. Check your connection and try again.');
  }
  const data = await response.json().catch(() => null);
  if (!response.ok || typeof data?.content !== 'string') throw new PlanError(typeof data?.error === 'string' ? data.error : FAILED);
  return data.content;
}

/**
 * Pacer drafts a plan, Pace lays it out on the real calendar, and if it runs past the interview
 * Pacer hears by how much and cuts it. `onStep` says which of those is happening.
 */
export async function designPlan(
  student: Student,
  note: string,
  opts: { draft?: PlanDraft; change?: string; signal: AbortSignal; onStep: (step: string) => void }
): Promise<PlanDraft> {
  const topics = listTopics(student);
  if (topics.length === 0) throw new PlanError('There’s nothing left to plan. Every course is done.');
  const base = opts.draft?.goal ?? student.goal;
  const request = (goal: StudyGoal, draft?: string, change?: string) => ({
    today: student.today,
    note,
    current: {
      targetDate: goal.targetDate,
      minutesPerDay: goal.minutesPerDay,
      studyDays: goal.studyDays,
      courses: goal.trackIds.map((id) => TRACK_META[id]?.shortLabel ?? id),
    },
    budgetMinutes: budget(goal, student.today),
    draft,
    change,
    topics: topics.map(({ id, trackId, title, min, core, done, shaky }) => ({
      id,
      course: TRACK_META[trackId]?.shortLabel ?? trackId,
      title,
      min,
      core,
      done,
      shaky,
    })),
  });

  opts.onStep(opts.change ? 'Reworking your plan' : `Choosing from ${topics.length} topics`);
  const from = { ...student, goal: base };
  let best = readDraft(await ask(request(base, opts.draft?.raw, opts.change), opts.signal), from, topics);

  for (let i = 0; i < REVISIONS && best.fit.status === 'late'; i++) {
    const room = budget(best.goal, student.today) ?? 0;
    const over = Math.max(30, best.path.minutesLeft - room);
    opts.onStep(`That runs ${formatMinutes(over)} over. Cutting it down`);
    const finish = best.fit.finishDate ? `It would finish on ${formatDay(best.fit.finishDate)}, after the last day for new topics. ` : '';
    const change = `${opts.change ? `The student asked: ${opts.change}. Keep to that. ` : ''}${finish}Your topics add up to ${best.path.minutesLeft} minutes and the budget is ${room}. Remove at least ${over} minutes of the least useful topics, or use scope "core". Keep the rest.`;
    try {
      const next = readDraft(await ask(request(best.goal, best.raw, change), opts.signal), { ...student, goal: best.goal }, topics);
      if (next.fit.status !== 'late' || next.path.minutesLeft < best.path.minutesLeft) best = next;
    } catch (err) {
      if (opts.signal.aborted) throw err;
      break; // The first draft still stands, and the page says it is late.
    }
  }
  return best;
}
