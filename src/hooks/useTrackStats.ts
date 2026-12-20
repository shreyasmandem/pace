import { useMemo } from 'react';
import {
  getAllProblems,
  TRACK_ORDER,
  getVisibleTrackOrder,
  filterVisibleTracks,
} from '../data';
import { usePaceStore } from '../state/store';
import { useAuthUser } from './useAuth';
import { isPaceAdmin } from '../lib/admin';
import { weigh, weighTogether, type Weighed } from '../lib/progress';
import type { TrackId } from '../types';

export interface TrackStat extends Weighed {
  id: TrackId;
}

export function useVisibleTracks() {
  const { user, loading } = useAuthUser();
  const isAdmin = isPaceAdmin(user);
  const rawRegisteredTracks = usePaceStore((s) => s.registeredTracks || []);
  const customTracks = usePaceStore((s) => s.customTracks);

  const visibleTrackOrder = useMemo(() => getVisibleTrackOrder(isAdmin), [isAdmin, customTracks]);
  const visibleRegisteredTracks = useMemo(
    () => filterVisibleTracks(rawRegisteredTracks, isAdmin),
    [rawRegisteredTracks, isAdmin, customTracks]
  );

  return {
    isAdmin,
    authLoading: loading,
    visibleTrackOrder,
    visibleRegisteredTracks,
  };
}

export function useTrackStats(): Record<TrackId, TrackStat> {
  const progress = usePaceStore((s) => s.progress);
  const customTracks = usePaceStore((s) => s.customTracks);

  return useMemo(() => {
    const out = {} as Record<TrackId, TrackStat>;
    for (const id of TRACK_ORDER) {
      out[id] = { id, ...weigh(getAllProblems(id), progress) };
    }
    return out;
  }, [progress, customTracks]);
}

export interface DifficultyBreakdown {
  easy: { solved: number; total: number };
  medium: { solved: number; total: number };
  hard: { solved: number; total: number };
}

export function useDifficultyBreakdown(trackId: TrackId): DifficultyBreakdown {
  const progress = usePaceStore((s) => s.progress);
  const customTracks = usePaceStore((s) => s.customTracks);

  return useMemo(() => {
    const out: DifficultyBreakdown = {
      easy: { solved: 0, total: 0 },
      medium: { solved: 0, total: 0 },
      hard: { solved: 0, total: 0 },
    };
    for (const p of getAllProblems(trackId)) {
      const bucket =
        p.difficulty === 'Easy' ? out.easy : p.difficulty === 'Medium' ? out.medium : p.difficulty === 'Hard' ? out.hard : null;
      if (!bucket) continue;
      bucket.total += 1;
      if (progress[p.id]) bucket.solved += 1;
    }
    return out;
  }, [trackId, progress, customTracks]);
}

export function useAggregateStat() {
  const stats = useTrackStats();
  const { visibleRegisteredTracks } = useVisibleTracks();

  return useMemo(
    () => weighTogether(visibleRegisteredTracks.map((id) => stats[id]).filter(Boolean)),
    [stats, visibleRegisteredTracks]
  );
}
