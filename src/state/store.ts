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
import { addDaysToKey, todayDateKey } from '../lib/date';
import { scheduleReview } from '../lib/spacedRepetition';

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
}

interface PaceState {
  theme: Theme;
  setTheme: (t: Theme) => void;

  tutorLanguage: TutorLanguage;
  setTutorLanguage: (lang: TutorLanguage) => void;

  progress: Record<string, boolean>;
  toggleProblem: (id: string) => void;
  setManyProblems: (ids: string[], value: boolean) => void;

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
  clearDayPlan: (date: string) => void;
  autoGeneratePlan: (trackId: TrackId, startDate: string, daysCount: number, problemsPerDay: number) => void;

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
      theme: 'system',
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

          for (const id of trackProblemIds) {
            if (protectedIds.has(id)) continue;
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
            progress,
            notes,
            bookmarks,
            reviews,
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
          return {
            progress,
            reviews,
            solveLog: log,
          };
        }),
      setManyProblems: (ids, value) =>
        set((state) => {
          const progress = { ...state.progress };
          const log = { ...state.solveLog };
          const day = todayISO();
          let delta = 0;
          for (const id of ids) {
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
          return { progress, solveLog: log };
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
            const day = todayISO();

            if (nextCompleted && !wasSolved) {
              progress[target.problemId] = true;
              log[day] = (log[day] || 0) + 1;
            } else if (!nextCompleted && wasSolved) {
              delete progress[target.problemId];
              log[day] = (log[day] || 0) - 1;
              if (log[day] <= 0) delete log[day];
            }
            return { planner, progress, solveLog: log };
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
          planner[toDay] = [...targetList, { ...item, date: toDay }];
          return { planner };
        }),

      clearDayPlan: (date) =>
        set((state) => {
          const planner = { ...(state.planner || {}) };
          delete planner[date];
          return { planner };
        }),

      autoGeneratePlan: (trackId, startDate, daysCount, problemsPerDay) =>
        set((state) => {
          const track = getTrack(trackId);
          if (!track) return state;

          const unsolved: Array<{ problem: any; topicTitle: string }> = [];
          for (const group of track.groups) {
            for (const p of group.problems) {
              if (!state.progress[p.id]) {
                unsolved.push({ problem: p, topicTitle: group.title });
              }
            }
          }

          const planner = { ...(state.planner || {}) };

          let index = 0;
          for (let dayOffset = 0; dayOffset < daysCount; dayOffset++) {
            if (index >= unsolved.length) break;

            const dayIso = addDaysToKey(startDate, dayOffset);

            const dailyBatch = unsolved.slice(index, index + problemsPerDay);
            index += dailyBatch.length;

            const items: PlanItem[] = dailyBatch.map(({ problem, topicTitle }) => ({
              id: 'plan_' + Date.now() + '_' + Math.random().toString(36).slice(2, 7),
              date: dayIso,
              title: problem.title,
              type: 'problem',
              trackId,
              topicTitle,
              problemId: problem.id,
              difficulty: problem.difficulty,
              links: problem.links,
              completed: false,
            }));

            planner[dayIso] = [...(planner[dayIso] || []), ...items];
          }

          return { planner };
        }),

      resetTrack: (problemIds) =>
        set((state) => {
          const progress = { ...state.progress };
          const notes = { ...state.notes };
          const bookmarks = { ...state.bookmarks };
          const reviews = { ...(state.reviews || {}) };
          const codeDrafts = { ...(state.codeDrafts || {}) };
          for (const id of problemIds) {
            delete progress[id];
            delete notes[id];
            delete bookmarks[id];
            delete reviews[id];
            delete codeDrafts[id];
          }
          return { progress, notes, bookmarks, reviews, codeDrafts };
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
          notes: {},
          bookmarks: {},
          reviews: {},
          mockHistory: [],
          codeDrafts: {},
          solveLog: {},
          tutorChats: {},
          planner: {},
          registeredTracks: [],
          customTracks: {},
        });
      },

      exportSnapshot: () => {
        const {
          progress,
          notes,
          bookmarks,
          reviews,
          mockHistory,
          codeDrafts,
          solveLog,
          tutorChats,
          planner,
          registeredTracks,
          customTracks,
          tutorLanguage,
        } = get();
        return JSON.stringify(
          {
            exportedAt: new Date().toISOString(),
            progress,
            notes,
            bookmarks,
            reviews: reviews || {},
            mockHistory: mockHistory || [],
            codeDrafts: codeDrafts || {},
            solveLog,
            tutorChats: tutorChats || {},
            planner: planner || {},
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
            notes: isPlainObject(parsed.notes) ? parsed.notes : {},
            bookmarks: isPlainObject(parsed.bookmarks) ? parsed.bookmarks : {},
            reviews: isPlainObject(parsed.reviews) ? (parsed.reviews as Record<string, ReviewState>) : {},
            mockHistory: Array.isArray(parsed.mockHistory) ? (parsed.mockHistory as MockScorecard[]) : [],
            codeDrafts: isPlainObject(parsed.codeDrafts) ? (parsed.codeDrafts as Record<string, string>) : {},
            solveLog: isPlainObject(parsed.solveLog) ? parsed.solveLog : {},
            tutorChats: isPlainObject(parsed.tutorChats) ? parsed.tutorChats : {},
            planner: isPlainObject(parsed.planner) ? parsed.planner : {},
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
        tutorLanguage: state.tutorLanguage || 'python',
        sidebarCollapsed: Boolean(state.sidebarCollapsed),
        progress: state.progress,
        notes: state.notes,
        tutorChats: state.tutorChats || {},
        bookmarks: state.bookmarks,
        reviews: state.reviews || {},
        mockHistory: state.mockHistory || [],
        codeDrafts: state.codeDrafts || {},
        solveLog: state.solveLog,
        planner: state.planner || {},
        registeredTracks: state.registeredTracks || [],
        customTracks: state.customTracks || {},
      }),
      merge: (persistedState: any, currentState: PaceState): PaceState => {
        if (shouldResetProgressOnLoad) {
          syncCustomTracksRegistry({});
          return {
            ...currentState,
            theme: persistedState?.theme ?? currentState.theme,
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
          tutorLanguage: persistedState?.tutorLanguage ?? 'python',
          progress: isPlainObject(persistedState?.progress) ? persistedState.progress : {},
          notes: isPlainObject(persistedState?.notes) ? persistedState.notes : {},
          tutorChats: isPlainObject(persistedState?.tutorChats) ? persistedState.tutorChats : {},
          bookmarks: isPlainObject(persistedState?.bookmarks) ? persistedState.bookmarks : {},
          reviews: isPlainObject(persistedState?.reviews) ? persistedState.reviews : {},
          mockHistory: Array.isArray(persistedState?.mockHistory) ? persistedState.mockHistory : [],
          codeDrafts: isPlainObject(persistedState?.codeDrafts) ? persistedState.codeDrafts : {},
          solveLog: isPlainObject(persistedState?.solveLog) ? persistedState.solveLog : {},
          planner: isPlainObject(persistedState?.planner) ? persistedState.planner : {},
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
  let streak = 0;
  const today = todayISO();
  for (let offset = 0; ; offset += 1) {
    const iso = addDaysToKey(today, -offset);
    if (solveLog[iso]) {
      streak += 1;
    } else if (streak === 0 && offset === 0) {
      // Today not solved yet doesn't break a streak that started yesterday.
      continue;
    } else {
      break;
    }
  }
  return streak;
}

export type { TrackId };
