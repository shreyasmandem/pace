import { useEffect, useRef, useState, type CSSProperties } from 'react';
import { createPortal } from 'react-dom';
import { Check } from 'lucide-react';
import { noteUserSolveIntent } from '../../lib/celebrate';
import { STEP_LABEL, stepsDone, type LessonStep } from '../../lib/lesson';
import { usePaceStore } from '../../state/store';
import { SolveBurst } from '../SolveBurst';
import styles from './lesson.module.css';

const WIDTH = 216;

/**
 * The tick box of a lesson in a list. It fills as steps are done. A lesson with several steps asks
 * which ones, because it is only complete with all of them.
 */
export default function StepTick({
  id,
  title,
  steps,
  done,
  onToggle,
  onComplete,
  className,
  doneClassName = '',
  iconSize = 12,
}: {
  id?: string;
  title: string;
  /** Empty for anything that is not a lesson: then it is a plain tick box. */
  steps: LessonStep[];
  done: boolean;
  onToggle: () => void;
  onComplete?: () => void;
  className: string;
  doneClassName?: string;
  iconSize?: number;
}) {
  const saved = usePaceStore((s) => (id ? s.lessonSteps[id] : undefined));
  const setLessonStep = usePaceStore((s) => s.setLessonStep);
  const [at, setAt] = useState<{ top: number; left: number; accent: string } | null>(null);
  const [burst, setBurst] = useState(0);
  const button = useRef<HTMLButtonElement>(null);
  const popover = useRef<HTMLDivElement>(null);
  const finished = stepsDone(steps, saved, done);
  const part = done || steps.length === 0 ? 0 : finished.length / steps.length;

  useEffect(() => {
    if (!at) return;
    popover.current?.querySelector('button')?.focus({ preventScroll: true });
    const close = (e: Event) => {
      if (e instanceof KeyboardEvent) {
        if (e.key !== 'Escape') return;
        button.current?.focus();
      } else if (popover.current?.contains(e.target as Node) || button.current?.contains(e.target as Node)) return;
      setAt(null);
    };
    document.addEventListener('mousedown', close);
    document.addEventListener('keydown', close);
    window.addEventListener('scroll', close, true);
    return () => {
      document.removeEventListener('mousedown', close);
      document.removeEventListener('keydown', close);
      window.removeEventListener('scroll', close, true);
    };
  }, [at]);

  const celebrate = () => {
    if (id) noteUserSolveIntent(id);
    setBurst((b) => b + 1);
    onComplete?.();
  };

  const click = () => {
    if (done) return onToggle();
    if (steps.length < 2) {
      celebrate();
      return onToggle();
    }
    if (at) return setAt(null);
    const box = button.current!.getBoundingClientRect();
    const height = steps.length * 40 + 96;
    setAt({
      left: Math.max(12, Math.min(window.innerWidth - WIDTH - 12, box.left - 8)),
      top: box.bottom + height > window.innerHeight ? box.top - height - 6 : box.bottom + 8,
      accent: getComputedStyle(button.current!).getPropertyValue('--accent').trim(),
    });
  };

  const flip = (step: LessonStep) => {
    const turnOn = !finished.includes(step);
    if (turnOn && finished.length === steps.length - 1) {
      celebrate();
      setAt(null);
    }
    setLessonStep(id!, step, turnOn, steps);
  };

  return (
    <>
      <button
        ref={button}
        type="button"
        className={`${className} ${done ? doneClassName : ''} ${part > 0 ? styles.tickPart : ''}`}
        style={part > 0 ? ({ '--part': part } as CSSProperties) : undefined}
        aria-pressed={done}
        aria-haspopup={!done && steps.length > 1 ? 'dialog' : undefined}
        aria-label={
          done
            ? `Mark ${title} as not done`
            : part > 0
            ? `${title}: ${finished.length} of ${steps.length} steps done`
            : `Mark ${title} as done`
        }
        title={part > 0 ? `${finished.length} of ${steps.length} steps done` : undefined}
        onClick={click}
      >
        {done && <Check size={iconSize} strokeWidth={3} />}
        {done && burst > 0 && <SolveBurst key={burst} />}
      </button>
      {at &&
        createPortal(
          <div
            ref={popover}
            className={styles.stepMenu}
            style={{ top: at.top, left: at.left, width: WIDTH, '--tint': at.accent } as CSSProperties}
            data-tint
            role="dialog"
            aria-label={`Steps of ${title}`}
          >
            <p>What have you done?</p>
            {steps.map((s) => (
              <button key={s} type="button" role="checkbox" aria-checked={finished.includes(s)} onClick={() => flip(s)}>
                <span className={styles.box}>{finished.includes(s) && <Check size={11} strokeWidth={3.5} />}</span>
                {STEP_LABEL[s]}
              </button>
            ))}
            <button
              type="button"
              className={styles.stepMenuAll}
              onClick={() => {
                setAt(null);
                celebrate();
                onToggle();
              }}
            >
              All of it
            </button>
          </div>,
          document.body
        )}
    </>
  );
}
