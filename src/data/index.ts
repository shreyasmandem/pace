import a2zRaw from './a2z.json';
import nc150Raw from './neetcode150.json';
import nc250Raw from './neetcode250.json';
import blind75Raw from './blind75.json';
import sysdesignRaw from './sysdesign.json';
import aimlRaw from './aiml.json';
import mlcoreRaw from './mlcore.json';
import csfundRaw from './csfund.json';
import behavioralRaw from './behavioral.json';
import quantRaw from './quant.json';
import topicNotesRaw from './topic-notes.json';
import companiesRaw from './companies.json';
import type {
  A2ZData,
  GroupedTrackData,
  NormalizedTrack,
  TopicNotes,
  TrackId,
  TrackMeta,
  CompanyMeta,
  CompanyProblem,
  CustomTrack,
} from '../types';

export const COMPANIES: CompanyMeta[] = companiesRaw as CompanyMeta[];

const a2z = a2zRaw as A2ZData;
const nc150 = nc150Raw as GroupedTrackData;
const nc250 = nc250Raw as GroupedTrackData;
const blind75 = blind75Raw as GroupedTrackData;
const sysdesign = sysdesignRaw as GroupedTrackData;
const aiml = aimlRaw as GroupedTrackData;
const mlcore = mlcoreRaw as GroupedTrackData;
const csfund = csfundRaw as GroupedTrackData;
const behavioral = behavioralRaw as GroupedTrackData;
const quant = quantRaw as GroupedTrackData;

export const topicNotes = topicNotesRaw as TopicNotes;

export const TRACK_META: Record<TrackId, TrackMeta> = {
  a2z: {
    id: 'a2z',
    label: "Striver's A2Z DSA Sheet",
    shortLabel: 'A2Z',
    subtitle: 'Every data structure and algorithm, from the ground up.',
    source: 'take U forward',
    sourceUrl: 'https://takeuforward.org/prep-hub/strivers-a2z-dsa-sheet',
    accent: 'var(--track-a2z)',
  },
  nc150: {
    id: 'nc150',
    label: 'NeetCode 150',
    shortLabel: 'NC 150',
    subtitle: 'The modern interview core, curated pattern by pattern.',
    source: 'NeetCode',
    sourceUrl: 'https://neetcode.io/practice/practice/neetcode150',
    accent: 'var(--track-nc150)',
  },
  nc250: {
    id: 'nc250',
    label: 'NeetCode 250',
    shortLabel: 'NC 250',
    subtitle: 'NeetCode 150, deepened with 100 more problems.',
    source: 'NeetCode',
    sourceUrl: 'https://neetcode.io/practice/practice/neetcode250',
    accent: 'var(--track-nc250)',
  },
  blind75: {
    id: 'blind75',
    label: 'Blind 75',
    shortLabel: 'Blind 75',
    subtitle: 'The original, iconic 75 — still a great gut check.',
    source: 'NeetCode',
    sourceUrl: 'https://neetcode.io/practice/practice/blind75',
    accent: 'var(--track-blind75)',
  },
  sysdesign: {
    id: 'sysdesign',
    label: 'System Design Mastery',
    shortLabel: 'SysDesign',
    subtitle: 'Zero-to-placement HLD, LLD, DDIA internals, coding drills & mocks.',
    source: 'DDIA · Hello Interview · Primer',
    sourceUrl: 'https://github.com/donnemartin/system-design-primer',
    accent: 'var(--track-sysdesign)',
  },
  aiml: {
    id: 'aiml',
    label: 'AI & ML System Design',
    shortLabel: 'AI / ML SD',
    subtitle: 'Classical ML, Transformers, vLLM, RAG, Agents & frontier lab mocks.',
    source: 'CS336 · Anthropic · Chip Huyen',
    sourceUrl: 'https://github.com/chiphuyen/aie-book',
    accent: 'var(--track-aiml)',
  },
  mlcore: {
    id: 'mlcore',
    label: 'Core ML & LLM Mechanics',
    shortLabel: 'ML & LLM',
    subtitle: 'Math, classical ML, Transformers, RLHF/GRPO, coding drills & orals.',
    source: 'CS229 · Karpathy · Deep-ML',
    sourceUrl: 'https://cs229.stanford.edu/main_notes.pdf',
    accent: 'var(--track-mlcore)',
  },
  csfund: {
    id: 'csfund',
    label: 'CS Fundamentals Mastery',
    shortLabel: 'CS Core',
    subtitle: 'OS, DBMS, SQL, Networks, OOP, Architecture, Linux, Security & drills.',
    source: 'OSTEP · CMU 15-445 · Kurose',
    sourceUrl: 'https://pages.cs.wisc.edu/~remzi/OSTEP/',
    accent: 'var(--track-csfund)',
  },
  behavioral: {
    id: 'behavioral',
    label: 'Behavioral, HM & Project Deep-Dive',
    shortLabel: 'Behavioral',
    subtitle: 'STARL, Amazon 16 LPs, Frontier Lab culture, Project defense, XYZ resume & negotiation.',
    source: 'TIH · Dan Croitor · Levels.fyi',
    sourceUrl: 'https://www.techinterviewhandbook.org/behavioral-interview/',
    accent: 'var(--track-behavioral)',
  },
  quant: {
    id: 'quant',
    label: 'Probability, Puzzles & Quant / OA',
    shortLabel: 'Quant & OA',
    subtitle: 'Stat 110, Bayes, Markov chains, EV/Game theory, classic puzzles, 80-in-8 & Monte Carlo.',
    source: 'Harvard Stat 110 · Jane Street · Brainstellar',
    sourceUrl: 'https://probabilitybook.net/',
    accent: 'var(--track-quant)',
  },
} as Record<TrackId, TrackMeta>;

export const ADMIN_ONLY_TRACKS: TrackId[] = [];

export const BASE_TRACK_ORDER: TrackId[] = ['a2z', 'nc150', 'nc250', 'blind75', 'csfund', 'sysdesign', 'aiml', 'mlcore', 'behavioral', 'quant'];
export const BASE_PUBLIC_TRACK_ORDER: TrackId[] = ['a2z', 'nc150', 'nc250', 'blind75', 'csfund', 'sysdesign', 'aiml', 'mlcore', 'behavioral', 'quant'];

export const TRACK_ORDER: TrackId[] = [...BASE_TRACK_ORDER];
export const PUBLIC_TRACK_ORDER: TrackId[] = [...BASE_PUBLIC_TRACK_ORDER];

function normalizeA2Z(): NormalizedTrack {
  return {
    id: 'a2z',
    title: a2z.title,
    groups: a2z.steps.flatMap((step) =>
      step.subSteps.map((sub) => ({
        ...sub,
        title: `${step.title} · ${sub.title}`,
      }))
    ),
  };
}

function normalizeGrouped(data: GroupedTrackData): NormalizedTrack {
  return { id: data.trackId, title: data.title, groups: data.groups };
}

const NORMALIZED: Record<TrackId, NormalizedTrack> = {
  a2z: normalizeA2Z(),
  nc150: normalizeGrouped(nc150),
  nc250: normalizeGrouped(nc250),
  blind75: normalizeGrouped(blind75),
  sysdesign: normalizeGrouped(sysdesign),
  aiml: normalizeGrouped(aiml),
  mlcore: normalizeGrouped(mlcore),
  csfund: normalizeGrouped(csfund),
  behavioral: normalizeGrouped(behavioral),
  quant: normalizeGrouped(quant),
} as Record<TrackId, NormalizedTrack>;

const customTracksRegistry: Record<string, CustomTrack> = {};

export function syncCustomTracksRegistry(customTracks: Record<string, CustomTrack> | undefined) {
  // Remove old custom tracks from TRACK_META, NORMALIZED, and order arrays
  for (const key of Object.keys(customTracksRegistry)) {
    delete customTracksRegistry[key];
  }
  for (const key of Object.keys(TRACK_META)) {
    if (key.startsWith('oa_')) {
      delete TRACK_META[key as TrackId];
    }
  }
  for (const key of Object.keys(NORMALIZED)) {
    if (key.startsWith('oa_')) {
      delete NORMALIZED[key as TrackId];
    }
  }

  const sortedCustom = Object.values(customTracks || {}).sort((a, b) => b.createdAt - a.createdAt);

  for (const ct of sortedCustom) {
    if (!ct || !ct.id) continue;
    customTracksRegistry[ct.id] = ct;
    TRACK_META[ct.id] = {
      id: ct.id,
      label: ct.title,
      shortLabel: ct.shortLabel || ct.title.slice(0, 18),
      subtitle: ct.subtitle,
      source: `Pacer AI • ${ct.companyName} OA Ready`,
      sourceUrl: `#/company/${ct.companyId}`,
      // Course pages set --accent from this, so it can't point back at --accent.
      accent: !ct.accent || ct.accent === 'var(--accent)' ? 'var(--brand)' : ct.accent,
      isCustom: true,
      companyId: ct.companyId,
      companyName: ct.companyName,
    };
    NORMALIZED[ct.id] = {
      id: ct.id,
      title: ct.title,
      groups: Array.isArray(ct.groups) ? ct.groups : [],
    };
  }

  // Rebuild TRACK_ORDER and PUBLIC_TRACK_ORDER in place so imports see updated list
  const customIds = sortedCustom.map((c) => c.id);
  TRACK_ORDER.splice(0, TRACK_ORDER.length, ...BASE_TRACK_ORDER, ...customIds);
  PUBLIC_TRACK_ORDER.splice(0, PUBLIC_TRACK_ORDER.length, ...BASE_PUBLIC_TRACK_ORDER, ...customIds);
}

// Immediately hydrate custom tracks from localStorage on module load so initial render has all metadata
try {
  if (typeof window !== 'undefined' && window.localStorage) {
    const raw = window.localStorage.getItem('pace-store');
    if (raw) {
      const parsed = JSON.parse(raw);
      const persistedCustom = parsed?.state?.customTracks;
      if (persistedCustom && typeof persistedCustom === 'object') {
        syncCustomTracksRegistry(persistedCustom);
      }
    }
  }
} catch {
  // ignore
}

export function getCustomTrack(id: string): CustomTrack | undefined {
  return customTracksRegistry[id];
}

export function isCustomTrack(trackId: string): boolean {
  return trackId.startsWith('oa_');
}

export function isAdminOnlyTrack(trackId: string): boolean {
  return ADMIN_ONLY_TRACKS.includes(trackId as TrackId);
}

export function getVisibleTrackOrder(isAdmin: boolean): TrackId[] {
  const customIds = Object.values(customTracksRegistry)
    .sort((a, b) => b.createdAt - a.createdAt)
    .map((c) => c.id);
  const base = isAdmin ? BASE_TRACK_ORDER : BASE_PUBLIC_TRACK_ORDER;
  return [...base, ...customIds];
}

export function filterVisibleTracks(tracks: TrackId[], isAdmin: boolean): TrackId[] {
  return tracks.filter((id) => {
    if (!isAdmin && isAdminOnlyTrack(id)) return false;
    return id in TRACK_META;
  });
}

/** The A2Z track keeps its step/subStep hierarchy for the sheet page; every other track is a flat list of groups. */
export function getA2ZSteps() {
  return a2z.steps;
}

export function getTrack(id: TrackId): NormalizedTrack {
  return NORMALIZED[id] || { id, title: 'Custom Track', groups: [] };
}

export function getAllProblems(id: TrackId) {
  return (NORMALIZED[id]?.groups || []).flatMap((g) => g.problems);
}

export function getTopicNote(trackId: TrackId, groupId: string, groupTitle: string): string | null {
  if (trackId.startsWith('oa_')) {
    return customTracksRegistry[trackId]?.sectionMeta?.[groupId]?.reasoning ?? null;
  }
  if (trackId === 'a2z') return topicNotes.a2z[groupId] ?? null;
  if (trackId === 'sysdesign') return topicNotes.sysdesign?.[groupId] ?? null;
  if (trackId === 'aiml') return topicNotes.aiml?.[groupId] ?? null;
  if (trackId === 'mlcore') return topicNotes.mlcore?.[groupId] ?? null;
  if (trackId === 'csfund') return topicNotes.csfund?.[groupId] ?? null;
  if (trackId === 'behavioral') return topicNotes.behavioral?.[groupId] ?? null;
  if (trackId === 'quant') return topicNotes.quant?.[groupId] ?? null;
  return topicNotes.neetcode[groupTitle] ?? null;
}

export const ALL_TRACKS = NORMALIZED;

export interface ResolvedProblemRef {
  trackId: TrackId;
  trackLabel: string;
  trackShortLabel: string;
  accent: string;
  groupId: string;
  groupTitle: string;
  problem: import('../types').Problem;
}

export function findProblemById(problemId: string): ResolvedProblemRef | null {
  for (const trackId of TRACK_ORDER) {
    const track = NORMALIZED[trackId];
    const meta = TRACK_META[trackId];
    if (!track || !meta) continue;
    for (const group of track.groups) {
      for (const problem of group.problems) {
        if (problem.id === problemId) {
          return {
            trackId,
            trackLabel: meta.label,
            trackShortLabel: meta.shortLabel,
            accent: meta.accent,
            groupId: group.id,
            groupTitle: group.title,
            problem,
          };
        }
      }
    }
  }
  return null;
}

const companyCache = new Map<string, CompanyProblem[]>();

export function getCompanyMeta(id: string): CompanyMeta | undefined {
  return COMPANIES.find((c) => c.id === id);
}

export function getFeaturedCompanies(): CompanyMeta[] {
  return COMPANIES.filter((c) => c.featured);
}

export async function fetchCompanyProblems(id: string): Promise<CompanyProblem[]> {
  if (companyCache.has(id)) {
    return companyCache.get(id)!;
  }
  const res = await fetch(`/data/companies/${id}.json`);
  if (!res.ok) {
    throw new Error(`Failed to load company questions for ${id}`);
  }
  const data: CompanyProblem[] = await res.json();
  companyCache.set(id, data);
  return data;
}
