import type { CSSProperties } from 'react';
import { Check } from 'lucide-react';
import { STEP_LABEL, type LessonStep } from '../../lib/lesson';
import { SolveBurst } from '../SolveBurst';
import Runner from '../pixel/Runner';
import styles from './lesson.module.css';

/**
 * The lesson as a short course to run: one stretch per step, the flag at the end. Steps can be
 * opened and ticked in any order.
 */
export default function StepTabs({
  steps,
  done,
  open,
  justDone,
  watched,
  onOpen,
  onMark,
}: {
  steps: LessonStep[];
  done: LessonStep[];
  open: LessonStep;
  justDone: LessonStep | null;
  /** How much of the video has played, 0 to 1. */
  watched: number;
  onOpen: (step: LessonStep) => void;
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
            <div key={s} className={open === s ? styles.tabOpen : ''}>
              <span className={styles.stretch} style={{ '--fill': fill } as CSSProperties} />
              <span className={styles.tab}>
                <button type="button" aria-current={open === s ? 'step' : undefined} onClick={() => onOpen(s)}>
                  {STEP_LABEL[s]}
                </button>
                <button
                  type="button"
                  role="checkbox"
                  aria-checked={isDone}
                  aria-label={`${STEP_LABEL[s]} done`}
                  title={isDone ? 'Mark as not done' : 'Mark as done'}
                  className={`${styles.box} ${styles.tabBox} ${isDone ? styles.boxDone : ''}`}
                  onClick={() => onMark(s, !isDone)}
                >
                  {isDone && <Check size={13} strokeWidth={3.5} />}
                  {justDone === s && <SolveBurst />}
                </button>
              </span>
            </div>
          );
        })}
      </div>
    </div>
  );
}
