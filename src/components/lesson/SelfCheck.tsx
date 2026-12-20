import { useState } from 'react';
import { Check } from 'lucide-react';
import { keyIdeas, mentions } from '../../lib/lesson';
import { usePaceStore } from '../../state/store';
import styles from './lesson.module.css';

const ENOUGH = 40;

/**
 * Practice for lessons that have nothing to solve elsewhere: answer from memory, then see which of
 * the guide's main ideas made it in. Works without Pacer; Pacer can mark the answer as well.
 */
export default function SelfCheck({
  lessonId,
  cue,
  title,
  studyNote,
  onOpenNotes,
  onMark,
}: {
  lessonId: string;
  cue: string;
  title: string;
  studyNote?: string;
  onOpenNotes: () => void;
  onMark: (answer: string) => void;
}) {
  const key = `answer:${lessonId}`;
  const answer = usePaceStore((s) => s.codeDrafts[key] ?? '');
  const setDraft = usePaceStore((s) => s.setCodeDraft);
  const [checked, setChecked] = useState(false);
  const ideas = keyIdeas(studyNote);
  const hits = ideas.filter((i) => mentions(answer, i));
  const ready = answer.trim().length >= ENOUGH;

  return (
    <div>
      <p className={styles.cue}>
        {cue} <strong>{title}</strong>
      </p>
      <textarea
        className={styles.paper}
        value={answer}
        onChange={(e) => {
          setDraft(key, e.target.value);
          setChecked(false);
        }}
        rows={7}
        placeholder="Answer from memory, the way you would say it to an interviewer."
        aria-label="Your answer"
      />
      <div className={styles.row}>
        {ideas.length > 0 && (
          <button type="button" className={styles.side} disabled={!ready} onClick={() => setChecked(true)}>
            Check my answer
          </button>
        )}
        <button type="button" className={styles.side} disabled={!ready} onClick={() => onMark(answer)}>
          Ask Pacer to mark it
        </button>
        {!ready && <span className={styles.hint}>A couple of sentences is enough to check.</span>}
      </div>
      {checked && (
        <div className={styles.verdict} aria-live="polite">
          <h3>
            You covered {hits.length} of {ideas.length} main ideas
          </h3>
          <ul>
            {ideas.map((i, n) => {
              const hit = hits.includes(i);
              return (
                <li key={i} data-hit={hit || undefined} style={{ animationDelay: `${n * 70}ms` }}>
                  <span className={`${styles.box} ${hit ? styles.boxDone : ''}`}>{hit && <Check size={11} strokeWidth={3.5} />}</span>
                  {i}
                  {!hit && <span className={styles.srOnly}>not mentioned</span>}
                </li>
              );
            })}
          </ul>
          <p className={styles.hint}>
            This looks for the words the guide uses, so trust yourself if you said it another way.{' '}
            {hits.length < ideas.length && (
              <button type="button" className={styles.textLink} onClick={onOpenNotes}>
                Reread the guide
              </button>
            )}
          </p>
        </div>
      )}
    </div>
  );
}
