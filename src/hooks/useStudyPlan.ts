import { useEffect, useMemo, useState } from 'react';
import { auth } from '../lib/firebase';
import { subscribeSyncStatus, type SyncStatus } from '../state/sync';
import { usePaceStore, type PlanItem } from '../state/store';
import { useDayKey } from '../lib/useDayKey';
import { getDueReviewIds } from '../lib/spacedRepetition';
import { buildPath, buildSchedule, checkFit, finishAtRealPace, pickToday, reviewSlots } from '../lib/studyPlan';

/** True once it's safe to write today's list: signed out, or the cloud copy has been merged in. */
function usePlanReady(): boolean {
  const [authKnown, setAuthKnown] = useState(!auth);
  const [status, setStatus] = useState<SyncStatus>('syncing');
  const [waitedLong, setWaitedLong] = useState(false);

  useEffect(() => {
    let live = true;
    auth?.authStateReady().then(() => live && setAuthKnown(true));
    const unsubscribe = subscribeSyncStatus(setStatus);
    const id = setTimeout(() => setWaitedLong(true), 10_000);
    return () => {
      live = false;
      unsubscribe();
      clearTimeout(id);
    };
  }, []);

  if (waitedLong) return true;
  if (!authKnown) return false;
  return auth?.currentUser ? status === 'synced' || status === 'offline' : true;
}

/** Fills in today's list the first time Pace is opened each day. Mounted once, in Layout. */
export function useDailyPlanFill(): void {
  const today = useDayKey();
  const ready = usePlanReady();
  const goal = usePaceStore((s) => s.studyGoal);

  useEffect(() => {
    if (!ready || !goal || goal.filledOn === today) return;
    const { planner, progress, reviews, fillPlanDay } = usePaceStore.getState();
    const path = buildPath(goal, progress);
    const { items, carriedIds } = pickToday(goal, path, planner, reviews, progress, today);
    fillPlanDay(today, items, carriedIds);
  }, [ready, goal, today]);
}

const NO_ITEMS: PlanItem[] = [];

/** Today's list and what is still open on it. Cheap enough for the sidebar. */
export function useToday() {
  const today = useDayKey();
  const goal = usePaceStore((s) => s.studyGoal);
  const items = usePaceStore((s) => s.planner?.[today]) ?? NO_ITEMS;
  const progress = usePaceStore((s) => s.progress);
  const reviews = usePaceStore((s) => s.reviews);

  return useMemo(() => {
    const isDone = (it: PlanItem) => (it.problemId ? Boolean(progress[it.problemId]) : Boolean(it.completed));
    const open = items.filter((it) => !isDone(it));
    const listed = new Set(items.map((it) => it.problemId));
    const due = getDueReviewIds(reviews, today).filter((id) => !listed.has(id));
    let reviewIds = due;
    if (goal) {
      const reviewedToday = Object.entries(reviews).filter(([id, r]) => r.lastReviewed === today && !listed.has(id)).length;
      reviewIds = due.slice(0, Math.max(0, reviewSlots(goal, items.length > 0) - reviewedToday));
    }
    return { today, goal, items, open, isDone, reviewIds, dueCount: due.length };
  }, [today, goal, items, progress, reviews]);
}

/** The whole plan worked out from the saved goal and current progress. */
export function useStudyPlan() {
  const today = useDayKey();
  const goal = usePaceStore((s) => s.studyGoal);
  const progress = usePaceStore((s) => s.progress);
  const planner = usePaceStore((s) => s.planner);
  const solveLog = usePaceStore((s) => s.solveLog);
  const customTracks = usePaceStore((s) => s.customTracks);

  return useMemo(() => {
    if (!goal) return null;
    const path = buildPath(goal, progress);
    const schedule = buildSchedule(goal, path, planner, today);
    return {
      goal,
      today,
      path,
      schedule,
      fit: checkFit(goal, path, schedule, planner, today),
      realFinish: finishAtRealPace(goal, path, solveLog, today),
    };
    // customTracks feeds the course registry that buildPath reads from.
  }, [goal, progress, planner, solveLog, customTracks, today]);
}
