import { useState, type RefObject } from 'react';
import { clock, momentsIn } from '../../lib/lesson';
import { usePaceStore } from '../../state/store';
import type { VideoHandle } from './LessonVideo';
import styles from './lesson.module.css';

/** One line, saved with the time it was written at in the video. */
export function QuickNote({ lessonId, at, video }: { lessonId: string; at: number; video: RefObject<VideoHandle> }) {
  const [text, setText] = useState('');
  const [saved, setSaved] = useState(false);
  const setNote = usePaceStore((s) => s.setNote);

  const save = () => {
    const line = text.trim();
    if (!line) return;
    const note = usePaceStore.getState().notes[lessonId]?.trimEnd() ?? '';
    setNote(lessonId, `${note ? `${note}\n` : ''}[${clock(video.current?.now() ?? at)}] ${line}`);
    setText('');
    setSaved(true);
  };

  return (
    <form
      className={styles.quick}
      onSubmit={(e) => {
        e.preventDefault();
        save();
      }}
    >
      <span className={styles.stamp}>{clock(at)}</span>
      <input
        value={text}
        maxLength={300}
        onChange={(e) => {
          setText(e.target.value);
          setSaved(false);
        }}
        placeholder={saved ? 'Saved to your notes. Add another?' : 'Note down this moment'}
        aria-label="Note at this point in the video"
      />
      <button type="submit" disabled={!text.trim()}>
        Save
      </button>
    </form>
  );
}

/** The student's own notes. Lines that start with a time become buttons back into the video. */
export default function MyNotes({ lessonId, onSeek }: { lessonId: string; onSeek?: (seconds: number) => void }) {
  const note = usePaceStore((s) => s.notes[lessonId] ?? '');
  const setNote = usePaceStore((s) => s.setNote);
  const moments = onSeek ? momentsIn(note) : [];

  return (
    <>
      {moments.length > 0 && (
        <ul className={styles.moments}>
          {moments.map((m, i) => (
            <li key={`${m.at}-${i}`}>
              <button type="button" onClick={() => onSeek!(m.at)} title="Play from here">
                <span className={styles.stamp}>{clock(m.at)}</span>
                {m.text}
              </button>
            </li>
          ))}
        </ul>
      )}
      <textarea
        className={styles.paper}
        value={note}
        onChange={(e) => setNote(lessonId, e.target.value)}
        rows={Math.min(16, Math.max(5, note.split('\n').length + 1))}
        placeholder="Put it in your own words. These show up on the flashcard for this lesson too."
        aria-label="Your notes"
      />
    </>
  );
}
