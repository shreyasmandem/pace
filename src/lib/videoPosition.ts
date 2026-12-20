/**
 * How far each lesson's video got, in this browser only. Kept out of the store because it changes
 * every few seconds while playing. "Reset all progress" clears keys that start with pacer_.
 */
const KEY = 'pacer_video_positions';

export interface VideoPosition {
  at: number;
  length: number;
}

/** The part of a video that belongs to one lesson. With no end, it runs to the end of the video. */
export interface Section {
  start: number;
  end?: number;
}

function readAll(): Record<string, VideoPosition> {
  try {
    return JSON.parse(localStorage.getItem(KEY) ?? '{}') ?? {};
  } catch {
    return {};
  }
}

export const videoPosition = (key: string): VideoPosition | undefined => readAll()[key];

export function saveVideoPosition(key: string, position: VideoPosition): void {
  try {
    localStorage.setItem(KEY, JSON.stringify({ ...readAll(), [key]: position }));
  } catch {
    // Storage full or blocked: the video simply starts from the beginning next time.
  }
}

/** How much of the lesson's own part has gone by, 0 to 1. */
export function shareWatched(p: VideoPosition | undefined, { start, end }: Section): number {
  if (!p || p.length <= 0) return 0;
  const to = Math.min(end ?? p.length, p.length);
  const from = start < to ? start : 0;
  return Math.min(1, Math.max(0, (p.at - from) / (to - from)));
}

/** Right at the end, so opening it again starts from the beginning. */
export const isOver = (p: VideoPosition | undefined, section: Section) => shareWatched(p, section) >= 0.97;

/** Most of it is enough: nobody should have to sit through the recap and sign-off. */
export const isWatched = (p: VideoPosition | undefined, section: Section) => shareWatched(p, section) >= 0.8;
