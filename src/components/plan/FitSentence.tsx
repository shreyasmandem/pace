import { useMemo } from 'react';
import { addDaysToKey } from '../../lib/date';
import { useDayKey } from '../../lib/useDayKey';
import { usePaceStore } from '../../state/store';
import { daysBetweenKeys } from '../../lib/spacedRepetition';
import {
  buildPath,
  buildSchedule,
  checkFit,
  formatDay,
  formatMinutes,
  formatSpan,
  lastNewDay,
  type PlanFit,
  type PlanPath,
  type StudyGoal,
} from '../../lib/studyPlan';
import styles from './plan.module.css';

/** Says in one line whether the plan reaches the interview date. */
export default function FitSentence({ goal, fit }: { goal: StudyGoal; fit: PlanFit }) {
  const today = useDayKey();
  const perDay = `${formatMinutes(goal.minutesPerDay)} a day`;

  if (fit.status === 'done') return <p>Everything in this plan is done.</p>;
  if (fit.status === 'fits' && fit.finishDate) {
    return (
      <p>
        <strong className={styles.good}>It fits.</strong> At {perDay} you finish on {formatDay(fit.finishDate)},{' '}
        {formatSpan(fit.spareDays)} before your interview.
      </p>
    );
  }
  if (fit.status === 'late') {
    const deadline = lastNewDay(goal, today);
    return (
      <p>
        <strong className={styles.bad}>It doesn’t fit yet.</strong>{' '}
        {fit.finishDate
          ? `At ${perDay} you finish on ${formatDay(fit.finishDate)}. New topics need to be done by ${formatDay(deadline ?? goal.targetDate!)} to leave time to revise.`
          : `At ${perDay} this takes more than three years.`}
      </p>
    );
  }
  const passed = goal.targetDate !== null && goal.targetDate <= today;
  return (
    <p>
      {passed && <strong>Your interview date has passed. Set a new one if you have it. </strong>}
      {fit.finishDate ? `At ${perDay} you finish around ${formatDay(fit.finishDate)}.` : `At ${perDay} this takes more than three years.`}
    </p>
  );
}

/** One-tap ways to make a plan that doesn't fit, fit. Each button says exactly what it changes. */
export function FitFixes({
  goal,
  fit,
  path,
  onChange,
}: {
  goal: StudyGoal;
  fit: PlanFit;
  path: PlanPath;
  onChange: (patch: Partial<StudyGoal>) => void;
}) {
  const today = useDayKey();
  const progress = usePaceStore((s) => s.progress);
  const planner = usePaceStore((s) => s.planner);

  const core = useMemo(() => {
    if (fit.status !== 'late' || goal.scope === 'core') return null;
    const coreGoal: StudyGoal = { ...goal, scope: 'core' };
    const corePath = buildPath(coreGoal, progress);
    if (corePath.units.length >= path.units.length) return null;
    const schedule = buildSchedule(coreGoal, corePath, planner, today, { includeToday: true });
    return { count: corePath.units.length, fits: checkFit(coreGoal, corePath, schedule, planner, today).status !== 'late' };
  }, [goal, fit.status, path, progress, planner, today]);

  if (fit.status !== 'late') return null;

  // Leaves the same share of the runway for revision as the plan itself does.
  const laterDate = fit.finishDate
    ? addDaysToKey(fit.finishDate, 1 + Math.min(7, Math.max(1, Math.ceil(daysBetweenKeys(today, fit.finishDate) * 0.12))))
    : null;

  return (
    <div className={styles.fixes}>
      {fit.minutesNeeded && (
        <button type="button" className={styles.secondary} onClick={() => onChange({ minutesPerDay: fit.minutesNeeded! })}>
          Study {formatMinutes(fit.minutesNeeded)} a day
        </button>
      )}
      {core && (
        <button type="button" className={styles.secondary} onClick={() => onChange({ scope: 'core' })}>
          Cut to the core {core.count} {core.fits ? '(fits)' : '(closer, still late)'}
        </button>
      )}
      {laterDate && (
        <button type="button" className={styles.secondary} onClick={() => onChange({ targetDate: laterDate })}>
          Move the date to {formatDay(laterDate)}
        </button>
      )}
    </div>
  );
}
