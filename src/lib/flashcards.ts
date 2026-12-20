import { ALL_TRACKS, TRACK_META, TRACK_ORDER, getTopicNote } from '../data';
import { getDueReviewIds } from './spacedRepetition';
import type { Problem, ReviewState, TrackId } from '../types';

export type DeckId = 'due' | 'bookmarked' | 'csfund' | 'behavioral' | 'quant' | 'mlcore' | 'aiml' | 'sysdesign' | 'dsa' | 'all';

export interface FlashcardItem {
  id: string;
  trackId: TrackId;
  trackShortLabel: string;
  trackLabel: string;
  accent: string;
  mode: 'dsa' | 'sysdesign' | 'aiml' | 'mlcore' | 'csfund' | 'behavioral' | 'quant';
  groupId: string;
  groupTitle: string;
  title: string;
  difficulty: string;
  sourceRef?: string;
  promptCue: string;
  answerMarkdown: string;
  problem: Problem;
  patternTip?: string;
}

export function getModeForTrack(trackId: TrackId): 'dsa' | 'sysdesign' | 'aiml' | 'mlcore' | 'csfund' | 'behavioral' | 'quant' {
  if (trackId === 'behavioral') return 'behavioral';
  if (trackId === 'quant') return 'quant';
  if (trackId === 'csfund') return 'csfund';
  if (trackId === 'sysdesign') return 'sysdesign';
  if (trackId === 'aiml') return 'aiml';
  if (trackId === 'mlcore') return 'mlcore';
  return 'dsa';
}

export function buildPromptCue(problem: Problem, trackId: TrackId): string {
  if (problem.id.startsWith('ml-drill-') || problem.id.startsWith('ai-code-')) {
    return 'State the exact equations, tensor shapes, and numerical traps before coding from scratch:';
  }
  if (problem.id.includes('-mock-')) {
    return 'Outline your 45-minute structure, core trade-offs, and key failure modes for:';
  }
  if (problem.id.startsWith('sd-lld-') || problem.id.startsWith('sd-lc-')) {
    return 'Sketch the core entities, natural design patterns, and concurrency invariants for:';
  }
  if (problem.id.startsWith('cs-sql-lc-')) {
    return 'Write the exact SQL query, check NULL / tie-breaking edge cases, and explain the execution plan for:';
  }
  if (problem.id.startsWith('cs-drill-')) {
    return 'State the concurrency invariants, lock ordering, or bit/algorithm logic before coding:';
  }
  if (trackId === 'behavioral') {
    return 'Recall the exact STARL/CFAS structure, key hiring signals, rejected alternatives, and traps for:';
  }
  if (trackId === 'quant') {
    return 'Derive the exact probability/EV answer, mental shortcut, and edge-case twist before flipping for:';
  }
  if (trackId === 'csfund') {
    return 'Recall the exact under-the-hood mechanics, formulas, and classic interview traps for:';
  }
  if (trackId === 'mlcore') {
    return 'Derive from first principles and recall the core formulas, intuition, and traps for:';
  }
  if (trackId === 'aiml') {
    return 'Frame the metrics, architecture, GPU/KV-cache math, and eval strategy for:';
  }
  if (trackId === 'sysdesign') {
    return 'Explain the core mechanics, scale math, and DDIA failure modes for:';
  }
  return 'Recall the optimal pattern, key invariant, edge cases, and Big-O complexity for:';
}

function buildCard(
  trackId: TrackId,
  groupId: string,
  groupTitle: string,
  problem: Problem,
  personalNote?: string
): FlashcardItem {
  const meta = TRACK_META[trackId];
  const patternTip = getTopicNote(trackId, groupId, groupTitle) ?? undefined;
  const parts: string[] = [];

  if (problem.studyNote) {
    parts.push(problem.studyNote);
  } else {
    if (patternTip) {
      parts.push(`### Pattern Intuition\n${patternTip}`);
    } else {
      parts.push(
        `### Active Recall Check\nWalk through the brute-force bottleneck, optimal invariant, tricky edge cases, and exact time/space complexity for **${problem.title}**.`
      );
    }
  }

  if (personalNote && personalNote.trim()) {
    parts.push(`### Your Personal Notes\n${personalNote.trim()}`);
  }

  return {
    id: problem.id,
    trackId,
    trackShortLabel: meta?.shortLabel || trackId,
    trackLabel: meta?.label || trackId,
    accent: meta?.accent || 'var(--brand)',
    mode: getModeForTrack(trackId),
    groupId,
    groupTitle,
    title: problem.title,
    difficulty: problem.difficulty,
    sourceRef: problem.sourceRef || problem.ddiaRef,
    promptCue: buildPromptCue(problem, trackId),
    answerMarkdown: parts.join('\n\n'),
    problem,
    patternTip,
  };
}

export function buildAllFlashcardPools(state: {
  progress: Record<string, boolean>;
  bookmarks: Record<string, boolean>;
  notes: Record<string, string>;
  reviews: Record<string, ReviewState>;
}): Record<DeckId, FlashcardItem[]> {
  const byId = new Map<string, FlashcardItem>();
  const csfund: FlashcardItem[] = [];
  const behavioral: FlashcardItem[] = [];
  const quant: FlashcardItem[] = [];
  const mlcore: FlashcardItem[] = [];
  const aiml: FlashcardItem[] = [];
  const sysdesign: FlashcardItem[] = [];
  const dsa: FlashcardItem[] = [];

  const studyTracks: TrackId[] = ['csfund', 'behavioral', 'quant', 'mlcore', 'aiml', 'sysdesign'];
  const orderedTracks: TrackId[] = [
    ...studyTracks,
    ...TRACK_ORDER.filter((t) => !studyTracks.includes(t)),
  ];

  for (const trackId of orderedTracks) {
    const track = ALL_TRACKS[trackId];
    if (!track) continue;
    const isStudyGuideTrack = studyTracks.includes(trackId);

    for (const group of track.groups) {
      for (const problem of group.problems) {
        const note = state.notes?.[problem.id];
        const card = buildCard(trackId, group.id, group.title, problem, note);

        if (!byId.has(problem.id)) {
          byId.set(problem.id, card);
        }

        if (trackId === 'csfund') {
          csfund.push(card);
        } else if (trackId === 'behavioral') {
          behavioral.push(card);
        } else if (trackId === 'quant') {
          quant.push(card);
        } else if (trackId === 'mlcore') {
          mlcore.push(card);
        } else if (trackId === 'aiml') {
          aiml.push(card);
        } else if (trackId === 'sysdesign') {
          sysdesign.push(card);
        } else if (
          !isStudyGuideTrack &&
          (state.progress?.[problem.id] ||
            state.bookmarks?.[problem.id] ||
            state.reviews?.[problem.id] ||
            Boolean(note?.trim()))
        ) {
          if (!dsa.some((c) => c.id === problem.id)) {
            dsa.push(card);
          }
        }
      }
    }
  }

  const dueIds = getDueReviewIds(state.reviews);
  const due: FlashcardItem[] = [];
  for (const id of dueIds) {
    const c = byId.get(id);
    if (c) due.push(c);
  }

  const bookmarked: FlashcardItem[] = [];
  for (const [id, active] of Object.entries(state.bookmarks || {})) {
    if (!active) continue;
    const c = byId.get(id);
    if (c) bookmarked.push(c);
  }

  const all = [...csfund, ...behavioral, ...quant, ...mlcore, ...aiml, ...sysdesign];

  return {
    due,
    bookmarked,
    csfund,
    behavioral,
    quant,
    mlcore,
    aiml,
    sysdesign,
    dsa,
    all,
  };
}

export function shuffleCards<T>(items: T[]): T[] {
  const arr = [...items];
  for (let i = arr.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [arr[i], arr[j]] = [arr[j], arr[i]];
  }
  return arr;
}
