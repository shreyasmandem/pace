import type { CSSProperties } from 'react';
import { Check } from 'lucide-react';
import { STEP_LABEL, type LessonStep } from '../../lib/lesson';
import { SolveBurst } from '../SolveBurst';
import Runner from '../pixel/Runner';
import styles from './lesson.module.css';

/** The tick box of one part, beside its name at the top and again where that part is on the page. */
export function StepBox({ step, done, burst, onMark }: { step: LessonStep; done: boolean; burst: boolean; onMark: (step: LessonStep, done: boolean) => void }) {
  return (
    <button
      type="button"
      role="checkbox"
      aria-checked={done}
      aria-label={`${STEP_LABEL[step]} done`}
      title={done ? 'Mark as not done' : 'Mark as done'}
      className={`${styles.box} ${styles.tabBox} ${done ? styles.boxDone : ''}`}
      onClick={() => onMark(step, !done)}
    >
      {done && <Check size={13} strokeWidth={3.5} />}
      {burst && <SolveBurst />}
    </button>
  );
}

/**
 * The lesson as a short course to run: one stretch per part, the flag at the end. The names jump to
 * that part of the page. Parts can be ticked in any order.
 */
export default function StepTabs({
  steps,
  done,
  justDone,
  watched,
  onJump,
  onMark,
}: {
  steps: LessonStep[];
  done: LessonStep[];
  justDone: LessonStep | null;
  /** How much of the video has played, 0 to 1. */
  watched: number;
  onJump: (step: LessonStep) => void;
  onMark: (step: LessonStep, done: boolean) => void;
}) {
  return (
    <div style={{ '--steps': steps.length } as CSSProperties}>
      <div className={styles.track}>
        <Runner percent={(done.length / steps.length) * 100} pixel={3} />
      </div>
      <div className={styles.tabs} role="group" aria-label="Parts of this lesson">
        {steps.map((s) => {
          const isDone = done.includes(s);
          const fill = isDone ? 1 : s === 'watch' ? watched : 0;
          return (
            <div key={s}>
              <span className={styles.stretch} style={{ '--fill': fill } as CSSProperties} />
              <span className={styles.tab}>
                <button type="button" onClick={() => onJump(s)}>
                  {STEP_LABEL[s]}
                </button>
                <StepBox step={s} done={isDone} burst={justDone === s} onMark={onMark} />
              </span>
            </div>
          );
        })}
      </div>
    </div>
  );
}
