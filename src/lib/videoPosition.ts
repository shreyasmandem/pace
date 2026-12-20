/**
 * How far each video got, in this browser only. Kept out of the store because it changes every few
 * seconds while playing. "Reset all progress" clears keys that start with pacer_.
 */
const KEY = 'pacer_video_positions';

export interface VideoPosition {
  at: number;
  length: number;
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

/** Right at the end, so opening it again starts from the beginning. */
export const isOver = (p: VideoPosition | undefined) => Boolean(p && p.length > 0 && p.at / p.length >= 0.97);

/** Most of it is enough: nobody should have to sit through the recap and sign-off. */
export const isWatched = (p: VideoPosition | undefined) => Boolean(p && p.length > 0 && p.at / p.length >= 0.8);
