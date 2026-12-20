import { doc, onSnapshot, setDoc, type Unsubscribe } from 'firebase/firestore';
import { onAuthStateChanged, type User } from 'firebase/auth';
import { auth, db } from '../lib/firebase';
import { usePaceStore, currentStreak, type ChatMessage, type PlanItem, type TrackId, type TutorLanguage } from './store';
import type { CustomTrack, ReviewState, MockScorecard } from '../types';
import { syncCustomTracksRegistry } from '../data';
import { cleanGoal, type StudyGoal } from '../lib/studyPlan';
import { cleanLessonSteps, type StepMap } from '../lib/lesson';
import { publishToLeaderboard, buildPublishStats } from '../lib/leaderboard';
import {
  getLocalDeletedUsers,
  setLocalDeletedUsers,
  getLocalBannedUsers,
  setLocalBannedUsers,
  isPaceAdmin,
  isGhostModeEnabled,
  setLocalGhostMode,
} from '../lib/admin';

export type SyncStatus = 'signed-out' | 'syncing' | 'synced' | 'offline';

type SyncableState = {
  progress: Record<string, boolean>;
  lessonSteps: Record<string, StepMap>;
  notes: Record<string, string>;
  bookmarks: Record<string, boolean>;
  reviews: Record<string, ReviewState>;
  mockHistory: MockScorecard[];
  codeDrafts: Record<string, string>;
  solveLog: Record<string, number>;
  planner: Record<string, PlanItem[]>;
  studyGoal: StudyGoal | null;
  registeredTracks: TrackId[];
  customTracks: Record<string, CustomTrack>;
  tutorLanguage?: TutorLanguage;
  tutorChats?: Record<string, ChatMessage[]>;
};

const SYNC_FIELDS: (keyof SyncableState)[] = [
  'progress',
  'lessonSteps',
  'notes',
  'bookmarks',
  'reviews',
  'mockHistory',
  'codeDrafts',
  'solveLog',
  'planner',
  'studyGoal',
  'registeredTracks',
  'customTracks',
  'tutorLanguage',
  'tutorChats',
];

function cleanProgressMap(map: Record<string, boolean> | undefined): Record<string, boolean> {
  const clean: Record<string, boolean> = {};
  if (!map) return clean;
  for (const [k, v] of Object.entries(map)) {
    if (v === true) clean[k] = true;
  }
  return clean;
}

function cleanNotesMap(map: Record<string, string> | undefined): Record<string, string> {
  const clean: Record<string, string> = {};
  if (!map) return clean;
  for (const [k, v] of Object.entries(map)) {
    if (typeof v === 'string' && v.trim()) clean[k] = v;
  }
  return clean;
}

function cleanBookmarksMap(map: Record<string, boolean> | undefined): Record<string, boolean> {
  const clean: Record<string, boolean> = {};
  if (!map) return clean;
  for (const [k, v] of Object.entries(map)) {
    if (v === true) clean[k] = true;
  }
  return clean;
}

function cleanPlannerMap(map: Record<string, PlanItem[]> | undefined): Record<string, PlanItem[]> {
  const clean: Record<string, PlanItem[]> = {};
  if (!map) return clean;
  for (const [k, v] of Object.entries(map)) {
    if (Array.isArray(v) && v.length > 0) clean[k] = v;
  }
  return clean;
}

function cleanCustomTracksMap(map: Record<string, CustomTrack> | undefined): Record<string, CustomTrack> {
  const clean: Record<string, CustomTrack> = {};
  if (!map || typeof map !== 'object') return clean;
  for (const [k, v] of Object.entries(map)) {
    if (v && typeof v === 'object' && typeof v.id === 'string' && v.id.startsWith('oa_')) {
      clean[k] = v;
    }
  }
  return clean;
}

function cleanRegisteredTracks(list: any, customTracks?: Record<string, CustomTrack>): TrackId[] {
  if (!Array.isArray(list)) return [];
  const validBuiltIn: string[] = ['a2z', 'nc150', 'nc250', 'blind75', 'csfund', 'sysdesign', 'aiml', 'mlcore', 'behavioral', 'quant'];
  return list.filter((id) => {
    if (typeof id !== 'string') return false;
    if (validBuiltIn.includes(id)) return true;
    if (id.startsWith('oa_')) {
      return !customTracks || Boolean(customTracks[id]);
    }
    return false;
  });
}

function cleanTutorChatsMap(map: Record<string, ChatMessage[]> | undefined): Record<string, ChatMessage[]> {
  const clean: Record<string, ChatMessage[]> = {};
  if (!map) return clean;
  for (const [k, v] of Object.entries(map)) {
    if (Array.isArray(v) && v.length > 0) clean[k] = v;
  }
  return clean;
}

function cleanReviewsMap(map: Record<string, ReviewState> | undefined): Record<string, ReviewState> {
  const clean: Record<string, ReviewState> = {};
  if (!map || typeof map !== 'object') return clean;
  for (const [k, v] of Object.entries(map)) {
    if (v && typeof v === 'object' && typeof v.nextReview === 'string' && typeof v.rating === 'string') {
      clean[k] = v;
    }
  }
  return clean;
}

function cleanMockHistoryList(list: MockScorecard[] | undefined): MockScorecard[] {
  if (!Array.isArray(list)) return [];
  return list
    .filter((m) => m && typeof m === 'object' && typeof m.id === 'string' && typeof m.title === 'string')
    .slice(0, 50);
}

function cleanCodeDraftsMap(map: Record<string, string> | undefined): Record<string, string> {
  const clean: Record<string, string> = {};
  if (!map || typeof map !== 'object') return clean;
  for (const [k, v] of Object.entries(map)) {
    if (typeof v === 'string' && v.trim()) clean[k] = v;
  }
  return clean;
}

function pickSyncable(state: ReturnType<typeof usePaceStore.getState>): SyncableState {
  const customTracks = cleanCustomTracksMap(state.customTracks);
  return {
    progress: cleanProgressMap(state.progress),
    lessonSteps: cleanLessonSteps(state.lessonSteps),
    notes: cleanNotesMap(state.notes),
    bookmarks: cleanBookmarksMap(state.bookmarks),
    reviews: cleanReviewsMap(state.reviews),
    mockHistory: cleanMockHistoryList(state.mockHistory),
    codeDrafts: cleanCodeDraftsMap(state.codeDrafts),
    solveLog: state.solveLog || {},
    planner: cleanPlannerMap(state.planner),
    studyGoal: cleanGoal(state.studyGoal),
    registeredTracks: cleanRegisteredTracks(state.registeredTracks, customTracks),
    customTracks,
    tutorLanguage: state.tutorLanguage || 'python',
    tutorChats: cleanTutorChatsMap(state.tutorChats),
  };
}

function newerGoal(a: StudyGoal | null, b: StudyGoal | null): StudyGoal | null {
  if (!a || !b) return a ?? b;
  return a.updatedAt >= b.updatedAt ? a : b;
}

function mergeLessonSteps(a: Record<string, StepMap>, b: Record<string, StepMap>, progress: Record<string, boolean>) {
  const merged: Record<string, StepMap> = {};
  for (const id of new Set([...Object.keys(a), ...Object.keys(b)])) {
    if (!progress[id]) merged[id] = { ...b[id], ...a[id] };
  }
  return merged;
}

function mergeSolveLog(a: Record<string, number> | undefined, b: Record<string, number> | undefined) {
  const merged: Record<string, number> = { ...(b || {}) };
  for (const [day, count] of Object.entries(a || {})) {
    merged[day] = Math.max(merged[day] || 0, count);
  }
  return merged;
}

function valuesEqual(a: unknown, b: unknown): boolean {
  if (a === b) return true;
  if (a == null || b == null) return false;
  if (typeof a !== typeof b) return false;
  if (Array.isArray(a) || Array.isArray(b)) {
    if (!Array.isArray(a) || !Array.isArray(b) || a.length !== b.length) return false;
    return a.every((v, i) => valuesEqual(v, b[i]));
  }
  if (typeof a === 'object' && typeof b === 'object') {
    const aObj = a as Record<string, unknown>;
    const bObj = b as Record<string, unknown>;
    const aKeys = Object.keys(aObj);
    const bKeys = Object.keys(bObj);
    if (aKeys.length !== bKeys.length) return false;
    return aKeys.every((k) => k in bObj && valuesEqual(aObj[k], bObj[k]));
  }
  return false;
}

let unsubscribeSnapshot: Unsubscribe | null = null;
let unsubscribeModeration: Unsubscribe | null = null;
let unsubscribeStore: (() => void) | null = null;
let applyingRemoteUpdate = false;
let pushTimer: ReturnType<typeof setTimeout> | null = null;
let currentUid: string | null = null;
let lastPushedAt = 0;
let isInitialLoad = true;
let hasSeenRemoteDoc = false;

const listeners = new Set<(status: SyncStatus) => void>();
let status: SyncStatus = 'signed-out';

function setStatus(next: SyncStatus) {
  status = next;
  listeners.forEach((l) => l(status));
}

export function subscribeSyncStatus(listener: (status: SyncStatus) => void) {
  listeners.add(listener);
  listener(status);
  return () => {
    listeners.delete(listener);
  };
}

function handleAccountPurged() {
  stopListening();
  applyingRemoteUpdate = true;
  try {
    usePaceStore.getState().resetAll();
  } catch (err) {
    console.error('Failed to reset store on account purge:', err);
  }
  applyingRemoteUpdate = false;

  try {
    const del = localStorage.getItem('pace_admin_deleted_users_v1');
    const ban = localStorage.getItem('pace_admin_banned_users_v1');
    localStorage.clear();
    if (del) localStorage.setItem('pace_admin_deleted_users_v1', del);
    if (ban) localStorage.setItem('pace_admin_banned_users_v1', ban);
  } catch {
    // ignore
  }

  try {
    sessionStorage.setItem('pace_account_deleted_notice', 'true');
    window.dispatchEvent(new CustomEvent('pace-account-status', { detail: { status: 'deleted' } }));
  } catch {
    // ignore
  }

  if (auth) {
    auth.signOut().catch(() => {});
  }
  setStatus('signed-out');
}

function handleAccountSuspended() {
  stopListening();
  try {
    sessionStorage.setItem('pace_account_suspended_notice', 'true');
    window.dispatchEvent(new CustomEvent('pace-account-status', { detail: { status: 'suspended' } }));
  } catch {
    // ignore
  }

  if (auth) {
    auth.signOut().catch(() => {});
  }
  setStatus('signed-out');
}

function stopListening() {
  unsubscribeSnapshot?.();
  unsubscribeSnapshot = null;
  unsubscribeModeration?.();
  unsubscribeModeration = null;
  unsubscribeStore?.();
  unsubscribeStore = null;
  if (pushTimer) clearTimeout(pushTimer);
  pushTimer = null;
  currentUid = null;
  lastPushedAt = 0;
  isInitialLoad = true;
  hasSeenRemoteDoc = false;
}

function pushToFirestore(uid: string) {
  if (!db) return;
  // Guard: Never push if this account is marked deleted or banned
  if (getLocalDeletedUsers().includes(uid) || getLocalBannedUsers().includes(uid)) {
    return;
  }
  const state = usePaceStore.getState();
  const payload = pickSyncable(state);
  const now = Date.now();
  lastPushedAt = now;

  // Use mergeFields so that deleted keys inside maps are completely overwritten and removed
  const ghostMode = isGhostModeEnabled();
  setDoc(
    doc(db, 'users', uid),
    {
      progress: payload.progress,
      lessonSteps: payload.lessonSteps,
      notes: payload.notes,
      bookmarks: payload.bookmarks,
      reviews: payload.reviews,
      mockHistory: payload.mockHistory,
      codeDrafts: payload.codeDrafts,
      solveLog: payload.solveLog,
      planner: payload.planner,
      studyGoal: payload.studyGoal,
      registeredTracks: payload.registeredTracks,
      customTracks: payload.customTracks,
      tutorLanguage: payload.tutorLanguage || 'python',
      tutorChats: payload.tutorChats || {},
      ghostMode,
      resetVersion: 2,
      updatedAt: now,
    },
    {
      mergeFields: [
        'progress',
        'lessonSteps',
        'notes',
        'bookmarks',
        'reviews',
        'mockHistory',
        'codeDrafts',
        'solveLog',
        'planner',
        'studyGoal',
        'registeredTracks',
        'customTracks',
        'tutorLanguage',
        'tutorChats',
        'ghostMode',
        'resetVersion',
        'updatedAt',
      ],
    }
  )
    .then(() => {
      hasSeenRemoteDoc = true;
      setStatus('synced');
      publishToLeaderboard(uid, auth?.currentUser ?? null, buildPublishStats(payload.progress, payload.solveLog));
    })
    .catch(() => setStatus('offline'));
}

function schedulePush(uid: string) {
  // Nothing has arrived from the server yet. The first snapshot merges local changes and pushes them.
  if (isInitialLoad) return;
  if (pushTimer) clearTimeout(pushTimer);
  setStatus('syncing');
  pushTimer = setTimeout(() => {
    pushTimer = null;
    pushToFirestore(uid);
  }, 500);
}

async function startSyncing(user: User) {
  if (!db) return;
  currentUid = user.uid;
  isInitialLoad = true;

  // Immediate check against local caches
  if (getLocalBannedUsers().includes(user.uid)) {
    handleAccountSuspended();
    return;
  }
  if (getLocalDeletedUsers().includes(user.uid)) {
    handleAccountPurged();
    return;
  }

  setStatus('syncing');

  // Listen to system/moderation doc for real-time ban/delete enforcement
  const moderationRef = doc(db, 'system', 'moderation');
  unsubscribeModeration = onSnapshot(
    moderationRef,
    (modSnap) => {
      if (modSnap.exists()) {
        const modData = modSnap.data();
        const deletedUsers: string[] = Array.isArray(modData.deletedUsers) ? modData.deletedUsers : [];
        const bannedUsers: string[] = Array.isArray(modData.bannedUsers) ? modData.bannedUsers : [];

        setLocalDeletedUsers(deletedUsers);
        setLocalBannedUsers(bannedUsers);

        if (bannedUsers.includes(user.uid)) {
          handleAccountSuspended();
          return;
        }
        if (deletedUsers.includes(user.uid)) {
          handleAccountPurged();
          return;
        }
      }
    },
    (err) => console.warn('Moderation listener warning:', err)
  );

  // Immediately broadcast user to the community leaderboard on sign-in
  const initialStore = usePaceStore.getState();
  publishToLeaderboard(user.uid, user, buildPublishStats(initialStore.progress, initialStore.solveLog));

  const ref = doc(db, 'users', user.uid);

  unsubscribeSnapshot = onSnapshot(
    ref,
    { includeMetadataChanges: true },
    (snap) => {
      // Ignore in-flight local writes
      if (snap.metadata.hasPendingWrites) return;

      // The first snapshot is usually this browser's cached copy, which can be days old. Merging
      // that and pushing it back would overwrite work done on another device since, so wait for
      // the server's copy unless there is no connection.
      if (isInitialLoad && snap.metadata.fromCache && navigator.onLine) return;

      const remoteData = snap.data() as Partial<SyncableState & { updatedAt?: number; resetVersion?: number; deleted?: boolean; banned?: boolean; ghostMode?: boolean }>;

      // Sync ghost mode preference across devices for admin
      if (isPaceAdmin(user) && remoteData?.ghostMode !== undefined) {
        setLocalGhostMode(Boolean(remoteData.ghostMode));
      }

      // Check for ban status
      if (remoteData?.banned === true || getLocalBannedUsers().includes(user.uid)) {
        handleAccountSuspended();
        return;
      }

      // Check for deletion status
      if (remoteData?.deleted === true || getLocalDeletedUsers().includes(user.uid)) {
        handleAccountPurged();
        return;
      }

      if (!snap.exists()) {
        // Only treat missing doc as purged if we previously observed the remote doc existing, or user is explicitly in deleted list
        if (hasSeenRemoteDoc || getLocalDeletedUsers().includes(user.uid)) {
          handleAccountPurged();
          return;
        }
        // First sign-in on this account: seed remote doc from local
        if (isInitialLoad) {
          isInitialLoad = false;
          pushToFirestore(user.uid);
        }
        return;
      }

      hasSeenRemoteDoc = true;
      const remoteUpdatedAt = remoteData?.updatedAt || 0;

      // Check if remote data needs the global v2 reset
      if (!remoteData?.resetVersion || remoteData.resetVersion < 2) {
        isInitialLoad = false;
        syncCustomTracksRegistry({});
        const cleanReset: SyncableState = {
          progress: {},
          lessonSteps: {},
          notes: cleanNotesMap(remoteData.notes),
          bookmarks: cleanBookmarksMap(remoteData.bookmarks),
          reviews: {},
          mockHistory: cleanMockHistoryList(remoteData.mockHistory),
          codeDrafts: cleanCodeDraftsMap(remoteData.codeDrafts),
          solveLog: {},
          planner: cleanPlannerMap(remoteData.planner),
          studyGoal: null,
          registeredTracks: [],
          customTracks: {},
          tutorChats: {},
        };
        applyingRemoteUpdate = true;
        usePaceStore.setState(cleanReset);
        applyingRemoteUpdate = false;
        pushToFirestore(user.uid);
        return;
      }

      // If this snapshot is just the echo of our own write, do not revert or re-apply
      if (!isInitialLoad && lastPushedAt > 0 && remoteUpdatedAt === lastPushedAt) {
        setStatus(snap.metadata.fromCache ? 'offline' : 'synced');
        return;
      }

      const local = pickSyncable(usePaceStore.getState());

      if (isInitialLoad) {
        isInitialLoad = false;
        const hasLocalProgress =
          Object.keys(local.progress).length > 0 ||
          Object.keys(local.lessonSteps).length > 0 ||
          Object.keys(local.bookmarks).length > 0 ||
          Object.keys(local.notes).length > 0 ||
          Object.keys(local.reviews).length > 0 ||
          local.mockHistory.length > 0 ||
          Object.keys(local.codeDrafts).length > 0 ||
          Object.keys(local.planner).length > 0 ||
          local.studyGoal !== null ||
          local.registeredTracks.length > 0 ||
          Object.keys(local.customTracks || {}).length > 0 ||
          Object.keys(local.tutorChats || {}).length > 0;

        // One-time merge on initial sign-in if this device had offline solves before logging in
        if (hasLocalProgress && remoteUpdatedAt > 0) {
          const mergedCustomTracks = {
            ...cleanCustomTracksMap(remoteData.customTracks),
            ...(local.customTracks || {}),
          };
          syncCustomTracksRegistry(mergedCustomTracks);
          const mergedRegistered = Array.from(
            new Set([
              ...cleanRegisteredTracks(remoteData.registeredTracks, mergedCustomTracks),
              ...cleanRegisteredTracks(local.registeredTracks, mergedCustomTracks),
            ])
          );
          const mergedMockMap = new Map<string, MockScorecard>();
          for (const m of cleanMockHistoryList(remoteData.mockHistory)) mergedMockMap.set(m.id, m);
          for (const m of local.mockHistory) mergedMockMap.set(m.id, m);
          const mergedMocks = [...mergedMockMap.values()]
            .sort((a, b) => b.createdAt - a.createdAt)
            .slice(0, 50);

          const mergedProgress = { ...cleanProgressMap(remoteData.progress), ...local.progress };
          const merged: SyncableState = {
            progress: mergedProgress,
            lessonSteps: mergeLessonSteps(local.lessonSteps, cleanLessonSteps(remoteData.lessonSteps), mergedProgress),
            notes: {
              ...cleanNotesMap(remoteData.notes),
              ...local.notes,
            },
            bookmarks: {
              ...cleanBookmarksMap(remoteData.bookmarks),
              ...local.bookmarks,
            },
            reviews: {
              ...cleanReviewsMap(remoteData.reviews),
              ...local.reviews,
            },
            mockHistory: mergedMocks,
            codeDrafts: {
              ...cleanCodeDraftsMap(remoteData.codeDrafts),
              ...local.codeDrafts,
            },
            solveLog: mergeSolveLog(local.solveLog, remoteData.solveLog),
            planner: {
              ...cleanPlannerMap(remoteData.planner),
              ...local.planner,
            },
            studyGoal: newerGoal(local.studyGoal, cleanGoal(remoteData.studyGoal)),
            registeredTracks: mergedRegistered,
            customTracks: mergedCustomTracks,
            tutorLanguage: remoteData.tutorLanguage || local.tutorLanguage || 'python',
            tutorChats: {
              ...cleanTutorChatsMap(remoteData.tutorChats),
              ...(local.tutorChats || {}),
            },
          };

          applyingRemoteUpdate = true;
          usePaceStore.setState(merged);
          applyingRemoteUpdate = false;
          pushToFirestore(user.uid);
          return;
        }
      }

      // If the user has a pending local action on this device, let local changes proceed
      if (pushTimer) {
        return;
      }

      // Clean remote state from Firestore
      const remoteCustomTracks = cleanCustomTracksMap(remoteData.customTracks);
      syncCustomTracksRegistry(remoteCustomTracks);
      const cleanRemote: SyncableState = {
        progress: cleanProgressMap(remoteData.progress),
        lessonSteps: cleanLessonSteps(remoteData.lessonSteps),
        notes: cleanNotesMap(remoteData.notes),
        bookmarks: cleanBookmarksMap(remoteData.bookmarks),
        reviews: cleanReviewsMap(remoteData.reviews),
        mockHistory: cleanMockHistoryList(remoteData.mockHistory),
        codeDrafts: cleanCodeDraftsMap(remoteData.codeDrafts),
        solveLog: remoteData.solveLog || {},
        planner: cleanPlannerMap(remoteData.planner),
        studyGoal: cleanGoal(remoteData.studyGoal),
        registeredTracks: cleanRegisteredTracks(remoteData.registeredTracks, remoteCustomTracks),
        customTracks: remoteCustomTracks,
        tutorLanguage: remoteData.tutorLanguage || local.tutorLanguage || 'python',
        tutorChats: cleanTutorChatsMap(remoteData.tutorChats),
      };

      const hasDiff = SYNC_FIELDS.some((k) => !valuesEqual(local[k], cleanRemote[k]));
      if (hasDiff) {
        applyingRemoteUpdate = true;
        usePaceStore.setState(cleanRemote);
        applyingRemoteUpdate = false;
      }

      // Leaderboard always mirrors the state this device actually holds after syncing.
      const synced = usePaceStore.getState();
      publishToLeaderboard(user.uid, user, buildPublishStats(synced.progress, synced.solveLog));

      setStatus(snap.metadata.fromCache ? 'offline' : 'synced');
    },
    () => setStatus('offline')
  );

  unsubscribeStore = usePaceStore.subscribe((state, prevState) => {
    if (applyingRemoteUpdate) return;
    const changed = SYNC_FIELDS.some((k) => state[k] !== prevState[k]);
    if (changed && currentUid) {
      schedulePush(currentUid);
    }
  });
}

/** Call once at app startup. */
export function initSync() {
  if (!auth) {
    setStatus('signed-out');
    return () => {};
  }
  const unsubscribeAuth = onAuthStateChanged(auth, (user) => {
    stopListening();
    if (user) startSyncing(user);
    else setStatus('signed-out');
  });
  return () => {
    unsubscribeAuth();
    stopListening();
  };
}
