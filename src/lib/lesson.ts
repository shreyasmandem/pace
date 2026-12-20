import type { Problem, ProblemLinks } from '../types';

export interface Clip {
  videoId: string | null;
  listId: string | null;
  /** Where the link asks to start, in seconds. */
  start: number;
  /** Where the next lesson in the same video begins. */
  end?: number;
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

const SOLVE_FIELDS: (keyof ProblemLinks)[] = ['leetcode', 'practice', 'gfg', 'codestudio', 'neetcode'];
const READ_FIELDS: (keyof ProblemLinks)[] = ['article', 'doc', 'github'];
const PREFERRED = ['LeetCode', 'GeeksforGeeks'];

/**
 * The one place to practise. A topic is often listed on several sites, and they all set the same
 * problem, so only the best is offered: LeetCode, then GeeksforGeeks, then whatever there is.
 */
export function bestPractice(links: ProblemLinks | null | undefined): LessonLink | null {
  const options: LessonLink[] = [];
  for (const field of [...SOLVE_FIELDS, ...READ_FIELDS]) {
    const href = links?.[field];
    if (!href || isYouTube(href)) continue;
    const site = host(href);
    if (SOLVE_FIELDS.includes(field) || PRACTICE_HOSTS.includes(site)) options.push({ href, name: NAMES[site] ?? site, kind: 'Solve' });
  }
  return PREFERRED.map((name) => options.find((o) => o.name === name)).find(Boolean) ?? options[0] ?? null;
}

/** Whether a link filed as reading really goes to a site for solving. */
export const isPracticeSite = (href: string) => PRACTICE_HOSTS.includes(host(href));

export interface LessonPlan {
  clips: Clip[];
  reading: LessonLink[];
  practice: LessonLink | null;
}

const cache = new WeakMap<Problem, LessonPlan>();

/**
 * The lesson's videos, each cut to its own part. Some topics are one long video with a lesson
 * starting every few minutes, so a part ends where the topic's next one starts.
 */
export function lessonClips(lesson: Problem, topic: Problem[]): Clip[] {
  const others = topic.flatMap((p) => lessonPlan(p).clips);
  return lessonPlan(lesson).clips.map((clip) => {
    const later = others.filter((o) => clip.videoId && o.videoId === clip.videoId && o.start > clip.start).map((o) => o.start);
    return later.length > 0 ? { ...clip, end: Math.min(...later) } : clip;
  });
}

export function lessonPlan(problem: Problem): LessonPlan {
  const known = cache.get(problem);
  if (known) return known;

  const links = problem.links ?? {};
  const clips: Clip[] = [];
  const reading: LessonLink[] = [];
  const seen = new Set<string>();

  const add = (href: string | null | undefined, kind: string) => {
    if (!href || seen.has(href)) return;
    seen.add(href);
    const clip = toClip(href);
    if (clip) {
      if (!clips.some((c) => c.videoId === clip.videoId && c.listId === clip.listId)) clips.push(clip);
      return;
    }
    const site = host(href);
    if (kind === 'Solve' || PRACTICE_HOSTS.includes(site)) return;
    reading.push({ href, name: NAMES[site] ?? site, kind: site === 'arxiv.org' ? 'Paper' : kind });
  };

  add(links.youtube, 'Video');
  // A few of these are videos, whatever field they are filed under.
  for (const field of SOLVE_FIELDS) add(links[field], 'Solve');
  add(links.article, 'Article');
  add(links.doc, 'Docs');
  add(links.github, 'Code');

  const plan = { clips, reading, practice: bestPractice(links) };
  cache.set(problem, plan);
  return plan;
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
