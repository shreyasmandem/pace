import type { Problem } from '../types';

/**
 * A lesson is one item of a course. It has up to three steps, worked out from its links, and is
 * complete only when every step it has is done.
 */
export type LessonStep = 'watch' | 'notes' | 'practice';
export type StepMap = Partial<Record<LessonStep, true>>;

export const STEP_LABEL: Record<LessonStep, string> = { watch: 'Watch', notes: 'Notes', practice: 'Practice' };

export interface Clip {
  videoId: string | null;
  listId: string | null;
  /** Where the link asks to start, in seconds. */
  start: number;
  href: string;
}

export interface LessonLink {
  href: string;
  name: string;
  kind: string;
}

const isYouTube = (href: string) => /^https?:\/\/(www\.|m\.)?(youtube\.com|youtu\.be|youtube-nocookie\.com)\//.test(href);

function toClip(href: string): Clip | null {
  if (!isYouTube(href)) return null;
  const videoId = href.match(/(?:[?&]v=|youtu\.be\/|\/embed\/|\/shorts\/|\/live\/)([\w-]{11})/)?.[1] ?? null;
  const listId = href.match(/[?&]list=([\w-]+)/)?.[1] ?? null;
  if (!videoId && !listId) return null;
  return { videoId, listId, start: Number(href.match(/[?&](?:t|start)=(\d+)/)?.[1] ?? 0), href };
}

const host = (href: string) => {
  try {
    return new URL(href).hostname.replace(/^www\./, '');
  } catch {
    return '';
  }
};

/** Sites where you do something rather than read, wherever the link is filed in the data. */
const PRACTICE_HOSTS = ['leetcode.com', 'deep-ml.com', 'sqlbolt.com', 'brainstellar.com', 'quantguide.io', 'arithmetic.zetamac.com'];

const NAMES: Record<string, string> = {
  'leetcode.com': 'LeetCode',
  'deep-ml.com': 'Deep-ML',
  'sqlbolt.com': 'SQLBolt',
  'brainstellar.com': 'Brainstellar',
  'quantguide.io': 'QuantGuide',
  'arithmetic.zetamac.com': 'Zetamac',
  'neetcode.io': 'NeetCode',
  'takeuforward.org': 'takeUforward',
  'geeksforgeeks.org': 'GeeksforGeeks',
  'practice.geeksforgeeks.org': 'GeeksforGeeks',
  'naukri.com': 'Code360',
  'codingninjas.com': 'Code360',
  'interviewbit.com': 'InterviewBit',
  'spoj.com': 'SPOJ',
  'arxiv.org': 'arXiv',
  'github.com': 'GitHub',
  'hellointerview.com': 'Hello Interview',
  'techinterviewhandbook.org': 'Tech Interview Handbook',
  'pages.cs.wisc.edu': 'OSTEP',
  '15445.courses.cs.cmu.edu': 'CMU 15-445',
  'cs229.stanford.edu': 'Stanford CS229',
  'en.wikipedia.org': 'Wikipedia',
  'huyenchip.com': 'Chip Huyen',
  'lilianweng.github.io': 'Lilian Weng',
  'probabilitybook.net': 'Stat 110 book',
  'postgresql.org': 'PostgreSQL docs',
  'aboutamazon.com': 'Amazon',
  'hpbn.co': 'High Performance Browser Networking',
};

export interface LessonPlan {
  steps: LessonStep[];
  clips: Clip[];
  reading: LessonLink[];
  practice: LessonLink[];
}

const cache = new WeakMap<Problem, LessonPlan>();

export function lessonPlan(problem: Problem): LessonPlan {
  const known = cache.get(problem);
  if (known) return known;

  const links = problem.links ?? {};
  const clips: Clip[] = [];
  const reading: LessonLink[] = [];
  const practice: LessonLink[] = [];
  const seen = new Set<string>();

  const add = (href: string | null | undefined, kind: string, solve: boolean, fallback?: string) => {
    if (!href || seen.has(href)) return;
    seen.add(href);
    const clip = toClip(href);
    if (clip) {
      if (!clips.some((c) => c.videoId === clip.videoId && c.listId === clip.listId)) clips.push(clip);
      return;
    }
    const site = host(href);
    const name = NAMES[site] ?? fallback ?? site;
    if (solve || PRACTICE_HOSTS.includes(site)) practice.push({ href, name, kind: 'Solve' });
    else reading.push({ href, name, kind: site === 'arxiv.org' ? 'Paper' : kind });
  };

  add(links.youtube, 'Video', false);
  add(links.leetcode, 'Solve', true, 'LeetCode');
  add(links.practice, 'Solve', true, 'Practice problem');
  add(links.gfg, 'Solve', true, 'GeeksforGeeks');
  add(links.codestudio, 'Solve', true, 'Code360');
  add(links.neetcode, 'Solve', true, 'NeetCode');
  add(links.article, 'Article', false);
  add(links.doc, 'Docs', false);
  add(links.github, 'Code', false);

  const steps: LessonStep[] = [];
  if (clips.length > 0) steps.push('watch');
  if (clips.length > 0 || reading.length > 0 || problem.studyNote) steps.push('notes');
  steps.push('practice');

  const plan = { steps, clips, reading, practice };
  cache.set(problem, plan);
  return plan;
}

/** Steps done so far. A completed lesson has them all, however it was completed. */
export function stepsDone(steps: LessonStep[], saved: StepMap | undefined, complete: boolean): LessonStep[] {
  return complete ? steps : steps.filter((s) => saved?.[s]);
}

export function cleanLessonSteps(value: unknown): Record<string, StepMap> {
  const clean: Record<string, StepMap> = {};
  if (!value || typeof value !== 'object' || Array.isArray(value)) return clean;
  for (const [id, steps] of Object.entries(value as Record<string, StepMap>)) {
    if (!steps || typeof steps !== 'object') continue;
    const kept: StepMap = {};
    for (const s of ['watch', 'notes', 'practice'] as const) if (steps[s] === true) kept[s] = true;
    if (Object.keys(kept).length > 0) clean[id] = kept;
  }
  return clean;
}

const LABEL_ONLY =
  /^(why|how|when|what|note|common|strong|weak|classic|key|example|rule|fix|use|trap|tip|warning|never|always|not|and|or|vs|pros|cons|result|step|answer|question|follow|formula|goal|idea|intuition|definition|the trap|the fix|signal|prompt|check|self-check|target|pro tip|alternative|best|ask pacer|run a mock|run live|time|output|input)\b.{0,14}$/i;

/** The ideas a good answer would mention: what the guide itself put in bold. */
export function keyIdeas(note: string | undefined, max = 6): string[] {
  if (!note) return [];
  const found: string[] = [];
  for (const [, raw] of note.replace(/```[\s\S]*?```/g, '').matchAll(/\*\*([^*\n]+)\*\*/g)) {
    if (/[$\\]/.test(raw)) continue;
    const idea = raw
      .replace(/`/g, '')
      .replace(/^\d+[.)]\s*/, '')
      .replace(/\s*\([^)]*\)?/g, '')
      .replace(/[\s:!?.,—-]+$/, '')
      .trim();
    const words = idea.split(/\s+/).length;
    // One plain word in bold is emphasis ("grows **downward**"), not an idea.
    if (words === 1 && !/[A-Z]/.test(idea)) continue;
    if (idea.length < 4 || idea.length > 44 || words > 6 || LABEL_ONLY.test(idea) || !/[a-z]{3}/i.test(idea)) continue;
    if (found.some((f) => f.toLowerCase() === idea.toLowerCase())) continue;
    found.push(idea);
    if (found.length === max) break;
  }
  return found.length >= 2 ? found : [];
}

const stems = (text: string) => (text.toLowerCase().match(/[a-z0-9]{3,}/g) ?? []).map((w) => w.slice(0, 5));

/** Whether an answer mentions an idea, forgiving about endings and word order. */
export function mentions(answer: string, idea: string): boolean {
  const said = new Set(stems(answer));
  const wanted = stems(idea);
  return wanted.length > 0 && wanted.filter((w) => said.has(w)).length / wanted.length > 0.5;
}

export function clock(seconds: number): string {
  const s = Math.max(0, Math.floor(seconds));
  const h = Math.floor(s / 3600);
  const m = Math.floor((s % 3600) / 60);
  const tail = String(s % 60).padStart(2, '0');
  return h > 0 ? `${h}:${String(m).padStart(2, '0')}:${tail}` : `${m}:${tail}`;
}

export interface Moment {
  at: number;
  text: string;
}

/** Lines of a note that start with a time, such as "[3:12] why LRU needs two structures". */
export function momentsIn(note: string): Moment[] {
  return [...note.matchAll(/^\[(?:(\d+):)?(\d{1,2}):(\d{2})\]\s*(.*)$/gm)].map(([, h, m, s, text]) => ({
    at: Number(h ?? 0) * 3600 + Number(m) * 60 + Number(s),
    text,
  }));
}
