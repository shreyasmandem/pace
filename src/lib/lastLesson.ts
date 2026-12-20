/**
 * The lesson last opened in each course, in this browser only, so "Continue learning" carries on
 * from there even if it was left unticked. "Reset all progress" clears keys that start with pacer_.
 */
const KEY = 'pacer_last_lesson';

function readAll(): Record<string, string> {
  try {
    return JSON.parse(localStorage.getItem(KEY) ?? '{}') ?? {};
  } catch {
    return {};
  }
}

export function rememberLesson(trackId: string, lessonId: string): void {
  try {
    localStorage.setItem(KEY, JSON.stringify({ ...readAll(), [trackId]: lessonId }));
  } catch {
    // Storage full or blocked: Continue falls back to the first lesson that isn't done.
  }
}

/** The last lesson opened if it isn't done, else the next one after it that isn't. */
export function resumeLesson(trackId: string, lessonIds: string[], progress: Record<string, boolean>): string | undefined {
  const from = Math.max(0, lessonIds.indexOf(readAll()[trackId] ?? ''));
  return [...lessonIds.slice(from), ...lessonIds.slice(0, from)].find((id) => !progress[id]) ?? lessonIds[0];
}
