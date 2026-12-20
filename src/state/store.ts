import { create } from 'zustand';
import { persist } from 'zustand/middleware';
import type {
  TrackId,
  CustomTrack,
  ConfidenceRating,
  ReviewState,
  MockScorecard,
} from '../types';
import {
  BASE_TRACK_ORDER,
  getAllProblems,
  getTrack,
  syncCustomTracksRegistry,
  TRACK_META,
} from '../data';
import { todayDateKey } from '../lib/date';
import { streakInfo } from '../lib/streak';
import { scheduleReview } from '../lib/spacedRepetition';
import { cleanLessonSteps, type LessonStep, type StepMap } from '../lib/lesson';
import { cleanGoal, type StudyGoal } from '../lib/studyPlan';

export type Theme = 'light' | 'dark' | 'system';

export type TutorLanguage =
  | 'python'
  | 'cpp'
  | 'java'
  | 'javascript'
  | 'typescript'
  | 'go'
  | 'rust'
  | 'neutral';

/**
 * Pace became a dark-first design in version 2. Before that 'system' was the default, so it
 * rarely meant someone had chosen it: move those to dark once, and leave real choices alone.
 */
const LOOK_VERSION = 2;

function restoreTheme(saved: any, fallback: Theme): Theme {
  if (saved?.theme === 'system' && saved.lookVersion !== LOOK_VERSION) return 'dark';
  return saved?.theme ?? fallback;
}

function todayISO(): string {
  return todayDateKey();
}

function isPlainObject(v: unknown): v is Record<string, any> {
  return typeof v === 'object' && v !== null && !Array.isArray(v);
}

function sanitizeRegisteredTracks(
  list: unknown,
  customTracks?: Record<string, CustomTrack>
): TrackId[] {
  if (!Array.isArray(list)) return [];
  const seen = new Set<TrackId>();
  const out: TrackId[] = [];
  for (const raw of list) {
    if (typeof raw !== 'string') continue;
    const isBuiltIn = (BASE_TRACK_ORDER as string[]).includes(raw);
    const isValidCustom = raw.startsWith('oa_') && Boolean(customTracks?.[raw]);
    if ((isBuiltIn || isValidCustom) && !seen.has(raw as TrackId)) {
      seen.add(raw as TrackId);
      out.push(raw as TrackId);
    }
  }
  return out;
}

function dropUnfinishedPlanned(
  planner: Record<string, PlanItem[]>,
  day: string,
  progress: Record<string, boolean>
): void {
  if (!planner[day]) return;
  const rest = planner[day].filter((it) => !it.auto || it.completed || (it.problemId && progress[it.problemId]));
  if (rest.length > 0) planner[day] = rest;
  else delete planner[day];
}

function dropTrackFromGoal(goal: StudyGoal | null, trackId: TrackId): StudyGoal | null {
  if (!goal?.trackIds.includes(trackId)) return goal;
  const trackIds = goal.trackIds.filter((id) => id !== trackId);
  return trackIds.length > 0 ? { ...goal, trackIds, updatedAt: Date.now() } : null;
}

export interface ChatMessage {
  id: string;
  role: 'user' | 'assistant';
  content: string;
  timestamp: number;
}

export interface PlanItem {
  id: string;
  date: string; // YYYY-MM-DD
  title: string;
  type: 'topic' | 'problem';
  trackId?: string;
  topicTitle: string;
  problemId?: string;
  difficulty?: string;
  links?: {
    leetcode?: string | null;
    gfg?: string | null;
    codestudio?: string | null;
    youtube?: string | null;
    neetcode?: string | null;
    article?: string | null;
    practice?: string | null;
    github?: string | null;
    doc?: string | null;
  };
  completed?: boolean;
  /** Put there by the study plan rather than by hand, so the plan may replace it. */
  auto?: boolean;
  minutes?: number;
}

interface PaceState {
  theme: Theme;
  lookVersion: number;
  setTheme: (t: Theme) => void;

  tutorLanguage: TutorLanguage;
  setTutorLanguage: (lang: TutorLanguage) => void;

  progress: Record<string, boolean>;
  toggleProblem: (id: string) => void;
  setManyProblems: (ids: string[], value: boolean) => void;

  /** Steps done in lessons that are not complete yet. A complete lesson has no entry: it has them all. */
  lessonSteps: Record<string, StepMap>;
  /** Marks one step. The lesson becomes complete with its last step, and stops being complete if one is undone. */
  setLessonStep: (id: string, step: LessonStep, done: boolean, steps: LessonStep[]) => void;

  notes: Record<string, string>;
  setNote: (id: string, text: string) => void;

  tutorChats: Record<string, ChatMessage[]>;
  addTutorMessage: (topicKey: string, message: { role: 'user' | 'assistant'; content: string }) => void;
  clearTutorChat: (topicKey: string) => void;
  clearAllTutorChats: () => void;

  bookmarks: Record<string, boolean>;
  toggleBookmark: (id: string) => void;

  reviews: Record<string, ReviewState>;
  rateProblemReview: (id: string, rating: ConfidenceRating) => void;
  clearProblemReview: (id: string) => void;

  mockHistory: MockScorecard[];
  saveMockScorecard: (card: Omit<MockScorecard, 'id' | 'createdAt'> & { id?: string; createdAt?: number }) => MockScorecard;
  deleteMockScorecard: (id: string) => void;

  codeDrafts: Record<string, string>;
  setCodeDraft: (key: string, code: string) => void;
  clearCodeDraft: (key: string) => void;

  solveLog: Record<string, number>;

  searchOpen: boolean;
  setSearchOpen: (v: boolean) => void;

  sidebarCollapsed: boolean;
  toggleSidebar: () => void;
  setSidebarCollapsed: (v: boolean) => void;

  planner: Record<string, PlanItem[]>;
  addToPlan: (date: string, items: Omit<PlanItem, 'id'>[]) => void;
  removeFromPlan: (date: string, itemId: string) => void;
  togglePlanItem: (date: string, itemId: string) => void;
  movePlanItem: (fromDay: string, toDay: string, itemId: string) => void;
  clearUpcomingPlan: () => void;

  studyGoal: StudyGoal | null;
  /** Saves the goal. Today's unfinished planned items are dropped so the day fills again from it. */
  setStudyGoal: (goal: StudyGoal | null) => void;
  /** Takes one problem out of the plan without reshuffling the rest of today. */
  skipInPlan: (problemId: string) => void;
  fillPlanDay: (date: string, items: Omit<PlanItem, 'id'>[], carriedIds: string[]) => void;

  registeredTracks: TrackId[];
  registerTrack: (trackId: TrackId) => void;
  unregisterTrack: (trackId: TrackId) => void;
  isRegistered: (trackId: TrackId) => boolean;

  customTracks: Record<string, CustomTrack>;
  saveCustomTrack: (track: CustomTrack) => void;
  deleteCustomTrack: (trackId: TrackId) => void;
  renameCustomTrack: (trackId: TrackId, newTitle: string) => void;

  resetTrack: (problemIds: string[]) => void;
  resetAll: () => void;

  exportSnapshot: () => string;
  importSnapshot: (json: string) => boolean;
}

const RESET_PROGRESS_V2_KEY = 'pace_progress_reset_v2_registration';

function checkAndPerformGlobalReset(): boolean {
  if (typeof window === 'undefined') return false;
  try {
    const done = localStorage.getItem(RESET_PROGRESS_V2_KEY);
    if (!done) {
      localStorage.setItem(RESET_PROGRESS_V2_KEY, 'true');
      return true;
    }
  } catch {
    // ignore
  }
  return false;
}

const shouldResetProgressOnLoad = checkAndPerformGlobalReset();

export const usePaceStore = create<PaceState>()(
  persist(
    (set, get) => ({
      theme: 'dark',
      lookVersion: LOOK_VERSION,
      setTheme: (theme) => set({ theme }),

      tutorLanguage: 'python',
      setTutorLanguage: (tutorLanguage) => set({ tutorLanguage }),

      registeredTracks: [],
      registerTrack: (trackId) =>
        set((state) => {
          if (!(trackId in TRACK_META)) return state;
          const current = state.registeredTracks || [];
          if (current.includes(trackId)) return state;
          return { registeredTracks: [...current, trackId] };
        }),
      unregisterTrack: (trackId) =>
        set((state) => {
          const current = state.registeredTracks || [];
          const nextRegistered = current.filter((id) => id !== trackId);

          const isCustom = trackId.startsWith('oa_');
          const track = getTrack(trackId);
          const trackProblemIds = new Set<string>();
          if (track) {
            for (const group of track.groups) {
              for (const p of group.problems) {
                trackProblemIds.add(p.id);
              }
            }
          }

          // Protect problem IDs that still belong to other registered tracks (or built-in tracks when removing a custom OA track)
          const protectedIds = new Set<string>();
          const tracksToProtect = isCustom
            ? [...BASE_TRACK_ORDER, ...nextRegistered]
            : nextRegistered;
          for (const otherId of tracksToProtect) {
            for (const p of getAllProblems(otherId)) {
              protectedIds.add(p.id);
            }
          }

          const progress = { ...state.progress };
          const notes = { ...state.notes };
          const bookmarks = { ...state.bookmarks };
          const reviews = { ...(state.reviews || {}) };
          const lessonSteps = { ...state.lessonSteps };

          for (const id of trackProblemIds) {
            if (protectedIds.has(id)) continue;
            delete lessonSteps[id];
            delete progress[id];
            delete notes[id];
            delete bookmarks[id];
            delete reviews[id];
          }

          const planner = { ...state.planner };
          for (const [day, items] of Object.entries(planner)) {
            const filtered = items.filter(
              (it) =>
                it.trackId !== trackId &&
                (!it.problemId || !trackProblemIds.has(it.problemId) || protectedIds.has(it.problemId))
            );
            if (filtered.length > 0) planner[day] = filtered;
            else delete planner[day];
          }

          // If this is a custom OA track, also remove it from customTracks
          const customTracks = { ...(state.customTracks || {}) };
          if (isCustom && customTracks[trackId]) {
            delete customTracks[trackId];
            syncCustomTracksRegistry(customTracks);
          }

          return {
            registeredTracks: nextRegistered,
            customTracks,
            studyGoal: dropTrackFromGoal(state.studyGoal, trackId),
            progress,
            notes,
            bookmarks,
            reviews,
            lessonSteps,
            planner,
          };
        }),
      isRegistered: (trackId) => {
        return (get().registeredTracks || []).includes(trackId);
      },

      customTracks: {},
      saveCustomTrack: (track) =>
        set((state) => {
          const customTracks = {
            ...(state.customTracks || {}),
            [track.id]: track,
          };
          syncCustomTracksRegistry(customTracks);
          const currentRegistered = state.registeredTracks || [];
          const nextRegistered = currentRegistered.includes(track.id)
            ? currentRegistered
            : [track.id, ...currentRegistered];
          return {
            customTracks,
            registeredTracks: nextRegistered,
          };
        }),
      deleteCustomTrack: (trackId) =>
        set((state) => {
          const customTracks = { ...(state.customTracks || {}) };
          delete customTracks[trackId];
          syncCustomTracksRegistry(customTracks);
          const nextRegistered = (state.registeredTracks || []).filter((id) => id !== trackId);
          const planner = { ...(state.planner || {}) };
          for (const [day, items] of Object.entries(planner)) {
            const filtered = items.filter((it) => it.trackId !== trackId);
            if (filtered.length > 0) planner[day] = filtered;
            else delete planner[day];
          }
          return {
            customTracks,
            registeredTracks: nextRegistered,
            planner,
            studyGoal: dropTrackFromGoal(state.studyGoal, trackId),
          };
        }),
      renameCustomTrack: (trackId, newTitle) =>
        set((state) => {
          const trimmed = newTitle.trim();
          if (!trimmed) return state;
          const existing = state.customTracks?.[trackId];
          if (!existing) return state;
          const updated: CustomTrack = {
            ...existing,
            title: trimmed,
            shortLabel: trimmed.length > 20 ? trimmed.slice(0, 18) + '…' : trimmed,
          };
          const customTracks = {
            ...(state.customTracks || {}),
            [trackId]: updated,
          };
          syncCustomTracksRegistry(customTracks);
          return { customTracks };
        }),

      progress: {},
      toggleProblem: (id) =>
        set((state) => {
          const next = !state.progress[id];
          const log = { ...state.solveLog };
          const day = todayISO();
          log[day] = (log[day] || 0) + (next ? 1 : -1);
          if (log[day] <= 0) delete log[day];
          const progress = { ...state.progress };
          const reviews = { ...(state.reviews || {}) };
          if (next) {
            progress[id] = true;
          } else {
            delete progress[id];
            delete reviews[id];
          }
          const lessonSteps = { ...state.lessonSteps };
          delete lessonSteps[id];
          return {
            progress,
            reviews,
            lessonSteps,
            solveLog: log,
          };
        }),
      lessonSteps: {},
      setLessonStep: (id, step, done, steps) =>
        set((state) => {
          const wasComplete = Boolean(state.progress[id]);
          const saved: StepMap = {};
          for (const s of steps) if (s === step ? done : wasComplete || state.lessonSteps[id]?.[s]) saved[s] = true;
          const complete = steps.every((s) => saved[s]);

          const lessonSteps = { ...state.lessonSteps };
          if (complete || Object.keys(saved).length === 0) delete lessonSteps[id];
          else lessonSteps[id] = saved;
          if (complete === wasComplete) return { lessonSteps };

          const progress = { ...state.progress };
          const reviews = { ...(state.reviews || {}) };
          const solveLog = { ...state.solveLog };
          const day = todayISO();
          solveLog[day] = (solveLog[day] || 0) + (complete ? 1 : -1);
          if (solveLog[day] <= 0) delete solveLog[day];
          if (complete) progress[id] = true;
          else {
            delete progress[id];
            delete reviews[id];
          }
          return { lessonSteps, progress, reviews, solveLog };
        }),
      setManyProblems: (ids, value) =>
        set((state) => {
          const progress = { ...state.progress };
          const lessonSteps = { ...state.lessonSteps };
          const log = { ...state.solveLog };
          const day = todayISO();
          let delta = 0;
          for (const id of ids) {
            delete lessonSteps[id];
            const current = !!progress[id];
            if (value && !current) {
              progress[id] = true;
              delta++;
            } else if (!value && current) {
              delete progress[id];
              delta--;
            }
          }
          if (delta !== 0) {
            log[day] = Math.max(0, (log[day] || 0) + delta);
            if (log[day] <= 0) delete log[day];
          }
          return { progress, lessonSteps, solveLog: log };
        }),

      notes: {},
      setNote: (id, text) =>
        set((state) => {
          const notes = { ...state.notes };
          if (text.trim()) notes[id] = text;
          else delete notes[id];
          return { notes };
        }),

      tutorChats: {},
      addTutorMessage: (topicKey, message) =>
        set((state) => {
          const tutorChats = state.tutorChats || {};
          const current = tutorChats[topicKey] || [];
          const newMessage: ChatMessage = {
            id: 'msg_' + Date.now() + '_' + Math.random().toString(36).slice(2, 7),
            role: message.role,
            content: message.content,
            timestamp: Date.now(),
          };
          return {
            tutorChats: {
              ...tutorChats,
              [topicKey]: [...current, newMessage],
            },
          };
        }),
      clearTutorChat: (topicKey) =>
        set((state) => {
          const tutorChats = { ...(state.tutorChats || {}) };
          delete tutorChats[topicKey];
          return { tutorChats };
        }),
      clearAllTutorChats: () =>
        set({ tutorChats: {} }),

      bookmarks: {},
      toggleBookmark: (id) =>
        set((state) => {
          const bookmarks = { ...state.bookmarks };
          if (bookmarks[id]) delete bookmarks[id];
          else bookmarks[id] = true;
          return { bookmarks };
        }),

      reviews: {},
      rateProblemReview: (id, rating) =>
        set((state) => {
          const reviews = { ...(state.reviews || {}) };
          reviews[id] = scheduleReview(reviews[id], rating, todayISO());
          return { reviews };
        }),
      clearProblemReview: (id) =>
        set((state) => {
          const reviews = { ...(state.reviews || {}) };
          delete reviews[id];
          return { reviews };
        }),

      mockHistory: [],
      saveMockScorecard: (card) => {
        const entry: MockScorecard = {
          ...card,
          id: card.id || 'mock_' + Date.now() + '_' + Math.random().toString(36).slice(2, 7),
          createdAt: card.createdAt || Date.now(),
        };
        set((state) => ({
          mockHistory: [entry, ...(state.mockHistory || [])].slice(0, 50),
        }));
        return entry;
      },
      deleteMockScorecard: (id) =>
        set((state) => ({
          mockHistory: (state.mockHistory || []).filter((m) => m.id !== id),
        })),

      codeDrafts: {},
      setCodeDraft: (key, code) =>
        set((state) => {
          const codeDrafts = { ...(state.codeDrafts || {}) };
          if (code.trim()) codeDrafts[key] = code;
          else delete codeDrafts[key];
          return { codeDrafts };
        }),
      clearCodeDraft: (key) =>
        set((state) => {
          const codeDrafts = { ...(state.codeDrafts || {}) };
          delete codeDrafts[key];
          return { codeDrafts };
        }),

      solveLog: {},

      searchOpen: false,
      setSearchOpen: (v) => set({ searchOpen: v }),

      sidebarCollapsed: false,
      toggleSidebar: () => set((state) => ({ sidebarCollapsed: !state.sidebarCollapsed })),
      setSidebarCollapsed: (v) => set({ sidebarCollapsed: v }),

      planner: {},
      addToPlan: (date, items) =>
        set((state) => {
          const planner = { ...(state.planner || {}) };
          const existing = planner[date] || [];
          const newItems: PlanItem[] = items.map((it) => ({
            ...it,
            id: 'plan_' + Date.now() + '_' + Math.random().toString(36).slice(2, 7),
            completed: it.problemId ? !!state.progress[it.problemId] : !!it.completed,
          }));
          planner[date] = [...existing, ...newItems];
          return { planner };
        }),

      removeFromPlan: (date, itemId) =>
        set((state) => {
          const planner = { ...(state.planner || {}) };
          if (!planner[date]) return state;
          planner[date] = planner[date].filter((it) => it.id !== itemId);
          if (planner[date].length === 0) delete planner[date];
          return { planner };
        }),

      togglePlanItem: (date, itemId) =>
        set((state) => {
          const planner = { ...(state.planner || {}) };
          const list = planner[date];
          if (!list) return state;
          const target = list.find((it) => it.id === itemId);
          if (!target) return state;

          const currentCompleted = target.problemId
            ? Boolean(state.progress[target.problemId])
            : Boolean(target.completed);
          const nextCompleted = !currentCompleted;
          planner[date] = list.map((it) =>
            it.id === itemId ? { ...it, completed: nextCompleted } : it
          );

          if (target.problemId) {
            const wasSolved = Boolean(state.progress[target.problemId]);
            const progress = { ...state.progress };
            const log = { ...state.solveLog };
            const lessonSteps = { ...state.lessonSteps };
            delete lessonSteps[target.problemId];
            const day = todayISO();

            if (nextCompleted && !wasSolved) {
              progress[target.problemId] = true;
              log[day] = (log[day] || 0) + 1;
            } else if (!nextCompleted && wasSolved) {
              delete progress[target.problemId];
              log[day] = (log[day] || 0) - 1;
              if (log[day] <= 0) delete log[day];
              const reviews = { ...(state.reviews || {}) };
              delete reviews[target.problemId];
              return { planner, progress, reviews, lessonSteps, solveLog: log };
            }
            return { planner, progress, lessonSteps, solveLog: log };
          }

          return { planner };
        }),

      movePlanItem: (fromDay, toDay, itemId) =>
        set((state) => {
          const planner = { ...(state.planner || {}) };
          const sourceList = planner[fromDay] || [];
          const item = sourceList.find((it) => it.id === itemId);
          if (!item) return state;

          planner[fromDay] = sourceList.filter((it) => it.id !== itemId);
          if (planner[fromDay].length === 0) delete planner[fromDay];

          const targetList = planner[toDay] || [];
          // The student chose this day, so from here on it is their item and the plan leaves it alone.
          planner[toDay] = [...targetList, { ...item, date: toDay, auto: false }];
          return { planner };
        }),

      clearUpcomingPlan: () =>
        set((state) => {
          const today = todayISO();
          const planner: Record<string, PlanItem[]> = {};
          for (const [day, items] of Object.entries(state.planner || {})) {
            const kept = day < today ? items : items.filter((it) => it.completed);
            if (kept.length > 0) planner[day] = kept;
          }
          return { planner };
        }),

      studyGoal: null,
      setStudyGoal: (goal) =>
        set((state) => {
          const today = todayISO();
          const planner = { ...(state.planner || {}) };
          dropUnfinishedPlanned(planner, today, state.progress);
          return { planner, studyGoal: goal && { ...goal, filledOn: null, updatedAt: Date.now() } };
        }),
      skipInPlan: (problemId) =>
        set((state) => {
          if (!state.studyGoal) return state;
          const skipped = [...new Set([...state.studyGoal.skipped, problemId])];
          const planner: Record<string, PlanItem[]> = {};
          for (const [day, items] of Object.entries(state.planner || {})) {
            const rest = items.filter((it) => it.problemId !== problemId || it.completed);
            if (rest.length > 0) planner[day] = rest;
          }
          return { planner, studyGoal: { ...state.studyGoal, skipped, updatedAt: Date.now() } };
        }),
      fillPlanDay: (date, items, carriedIds) =>
        set((state) => {
          if (!state.studyGoal) return state;
          const planner = { ...(state.planner || {}) };
          dropUnfinishedPlanned(planner, date, state.progress);
          const carried = new Set(carriedIds);
          if (carried.size > 0) {
            for (const [day, list] of Object.entries(planner)) {
              if (day >= date) continue;
              const rest = list.filter((it) => !carried.has(it.id));
              if (rest.length > 0) planner[day] = rest;
              else delete planner[day];
            }
          }
          const added = items.map((it, i) => ({ ...it, id: `plan_${Date.now()}_${i}_${Math.random().toString(36).slice(2, 7)}` }));
          if (added.length > 0) planner[date] = [...(planner[date] || []), ...added];
          return { planner, studyGoal: { ...state.studyGoal, filledOn: date, updatedAt: Date.now() } };
        }),

      resetTrack: (problemIds) =>
        set((state) => {
          const progress = { ...state.progress };
          const notes = { ...state.notes };
          const bookmarks = { ...state.bookmarks };
          const reviews = { ...(state.reviews || {}) };
          const codeDrafts = { ...(state.codeDrafts || {}) };
          const lessonSteps = { ...state.lessonSteps };
          for (const id of problemIds) {
            delete lessonSteps[id];
            delete codeDrafts[`answer:${id}`];
            delete progress[id];
            delete notes[id];
            delete bookmarks[id];
            delete reviews[id];
            delete codeDrafts[id];
          }
          return { progress, notes, bookmarks, reviews, codeDrafts, lessonSteps };
        }),
      resetAll: () => {
        try {
          if (typeof window !== 'undefined' && window.localStorage) {
            const toRemove: string[] = [];
            for (let i = 0; i < window.localStorage.length; i++) {
              const k = window.localStorage.key(i);
              if (
                k &&
                (k.startsWith('pacer_') ||
                  k.startsWith('pace_tutor') ||
                  k.includes('chat') ||
                  k.includes('tutor'))
              ) {
                toRemove.push(k);
              }
            }
            toRemove.forEach((k) => window.localStorage.removeItem(k));
          }
        } catch {
          // ignore
        }

        syncCustomTracksRegistry({});
        set({
          progress: {},
          lessonSteps: {},
          notes: {},
          bookmarks: {},
          reviews: {},
          mockHistory: [],
          codeDrafts: {},
          solveLog: {},
          tutorChats: {},
          planner: {},
          studyGoal: null,
          registeredTracks: [],
          customTracks: {},
        });
      },

      exportSnapshot: () => {
        const {
          progress,
          lessonSteps,
          notes,
          bookmarks,
          reviews,
          mockHistory,
          codeDrafts,
          solveLog,
          tutorChats,
          planner,
          studyGoal,
          registeredTracks,
          customTracks,
          tutorLanguage,
        } = get();
        return JSON.stringify(
          {
            exportedAt: new Date().toISOString(),
            progress,
            lessonSteps: lessonSteps || {},
            notes,
            bookmarks,
            reviews: reviews || {},
            mockHistory: mockHistory || [],
            codeDrafts: codeDrafts || {},
            solveLog,
            tutorChats: tutorChats || {},
            planner: planner || {},
            studyGoal: studyGoal || null,
            registeredTracks: registeredTracks || [],
            customTracks: customTracks || {},
            tutorLanguage: tutorLanguage || 'python',
          },
          null,
          2
        );
      },
      importSnapshot: (json) => {
        try {
          const parsed = JSON.parse(json);
          if (!isPlainObject(parsed)) return false;
          const importedCustomTracks = isPlainObject(parsed.customTracks)
            ? (parsed.customTracks as Record<string, CustomTrack>)
            : {};
          syncCustomTracksRegistry(importedCustomTracks);
          set({
            progress: isPlainObject(parsed.progress) ? parsed.progress : {},
            lessonSteps: cleanLessonSteps(parsed.lessonSteps),
            notes: isPlainObject(parsed.notes) ? parsed.notes : {},
            bookmarks: isPlainObject(parsed.bookmarks) ? parsed.bookmarks : {},
            reviews: isPlainObject(parsed.reviews) ? (parsed.reviews as Record<string, ReviewState>) : {},
            mockHistory: Array.isArray(parsed.mockHistory) ? (parsed.mockHistory as MockScorecard[]) : [],
            codeDrafts: isPlainObject(parsed.codeDrafts) ? (parsed.codeDrafts as Record<string, string>) : {},
            solveLog: isPlainObject(parsed.solveLog) ? parsed.solveLog : {},
            tutorChats: isPlainObject(parsed.tutorChats) ? parsed.tutorChats : {},
            planner: isPlainObject(parsed.planner) ? parsed.planner : {},
            studyGoal: cleanGoal(parsed.studyGoal),
            registeredTracks: sanitizeRegisteredTracks(
              parsed.registeredTracks,
              importedCustomTracks
            ),
            customTracks: importedCustomTracks,
            tutorLanguage:
              typeof parsed.tutorLanguage === 'string'
                ? (parsed.tutorLanguage as TutorLanguage)
                : 'python',
          });
          return true;
        } catch {
          return false;
        }
      },
    }),
    {
      name: 'pace-store',
      partialize: (state) => ({
        theme: state.theme,
        lookVersion: LOOK_VERSION,
        tutorLanguage: state.tutorLanguage || 'python',
        sidebarCollapsed: Boolean(state.sidebarCollapsed),
        progress: state.progress,
        lessonSteps: state.lessonSteps || {},
        notes: state.notes,
        tutorChats: state.tutorChats || {},
        bookmarks: state.bookmarks,
        reviews: state.reviews || {},
        mockHistory: state.mockHistory || [],
        codeDrafts: state.codeDrafts || {},
        solveLog: state.solveLog,
        planner: state.planner || {},
        studyGoal: state.studyGoal || null,
        registeredTracks: state.registeredTracks || [],
        customTracks: state.customTracks || {},
      }),
      merge: (persistedState: any, currentState: PaceState): PaceState => {
        if (shouldResetProgressOnLoad) {
          syncCustomTracksRegistry({});
          return {
            ...currentState,
            theme: restoreTheme(persistedState, currentState.theme),
            tutorLanguage: persistedState?.tutorLanguage ?? 'python',
            sidebarCollapsed: Boolean(persistedState?.sidebarCollapsed),
            progress: {},
            notes: isPlainObject(persistedState?.notes) ? persistedState.notes : {},
            tutorChats: isPlainObject(persistedState?.tutorChats) ? persistedState.tutorChats : {},
            bookmarks: isPlainObject(persistedState?.bookmarks) ? persistedState.bookmarks : {},
            reviews: {},
            mockHistory: Array.isArray(persistedState?.mockHistory) ? persistedState.mockHistory : [],
            codeDrafts: isPlainObject(persistedState?.codeDrafts) ? persistedState.codeDrafts : {},
            solveLog: {},
            planner: isPlainObject(persistedState?.planner) ? persistedState.planner : {},
            studyGoal: null,
            registeredTracks: [],
            customTracks: {},
          };
        }

        const customTracks = isPlainObject(persistedState?.customTracks)
          ? (persistedState.customTracks as Record<string, CustomTrack>)
          : {};
        syncCustomTracksRegistry(customTracks);

        return {
          ...currentState,
          ...(isPlainObject(persistedState) ? persistedState : {}),
          theme: restoreTheme(persistedState, currentState.theme),
          lookVersion: LOOK_VERSION,
          tutorLanguage: persistedState?.tutorLanguage ?? 'python',
          progress: isPlainObject(persistedState?.progress) ? persistedState.progress : {},
          lessonSteps: cleanLessonSteps(persistedState?.lessonSteps),
          notes: isPlainObject(persistedState?.notes) ? persistedState.notes : {},
          tutorChats: isPlainObject(persistedState?.tutorChats) ? persistedState.tutorChats : {},
          bookmarks: isPlainObject(persistedState?.bookmarks) ? persistedState.bookmarks : {},
          reviews: isPlainObject(persistedState?.reviews) ? persistedState.reviews : {},
          mockHistory: Array.isArray(persistedState?.mockHistory) ? persistedState.mockHistory : [],
          codeDrafts: isPlainObject(persistedState?.codeDrafts) ? persistedState.codeDrafts : {},
          solveLog: isPlainObject(persistedState?.solveLog) ? persistedState.solveLog : {},
          planner: isPlainObject(persistedState?.planner) ? persistedState.planner : {},
          studyGoal: cleanGoal(persistedState?.studyGoal),
          sidebarCollapsed: Boolean(persistedState?.sidebarCollapsed),
          registeredTracks: sanitizeRegisteredTracks(
            persistedState?.registeredTracks,
            customTracks
          ),
          customTracks,
        };
      },
    }
  )
);

export function trackProgressCount(progress: Record<string, boolean>, problemIds: string[]): number {
  let n = 0;
  for (const id of problemIds) if (progress[id]) n += 1;
  return n;
}

export function currentStreak(solveLog: Record<string, number>): number {
  return streakInfo(solveLog).streak;
}

export type { TrackId };
