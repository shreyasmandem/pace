import { useMemo, useState } from 'react';
import { TRACK_META, getTrack } from '../../data';
import { useVisibleTracks } from '../../hooks/useTrackStats';
import { usePaceStore } from '../../state/store';
import { useDayKey } from '../../lib/useDayKey';
import { addDaysToKey } from '../../lib/date';
import {
  buildPath,
  buildSchedule,
  checkFit,
  formatMinutes,
  monthsFromToday,
  plural,
  type StudyGoal,
} from '../../lib/studyPlan';
import type { TrackId } from '../../types';
import FitSentence, { FitFixes } from './FitSentence';
import styles from './plan.module.css';

const MINUTES = [30, 45, 60, 90, 120, 180, 240];
const DAYS: [number, string, string][] = [
  [1, 'M', 'Monday'],
  [2, 'T', 'Tuesday'],
  [3, 'W', 'Wednesday'],
  [4, 'T', 'Thursday'],
  [5, 'F', 'Friday'],
  [6, 'S', 'Saturday'],
  [0, 'S', 'Sunday'],
];
const MONTHS = [1, 2, 3, 6];

export default function PlanSetup({ onSaved, onCancel }: { onSaved: () => void; onCancel?: () => void }) {
  const today = useDayKey();
  const saved = usePaceStore((s) => s.studyGoal);
  const progress = usePaceStore((s) => s.progress);
  const planner = usePaceStore((s) => s.planner);
  const setStudyGoal = usePaceStore((s) => s.setStudyGoal);
  const registerTrack = usePaceStore((s) => s.registerTrack);
  const clearUpcomingPlan = usePaceStore((s) => s.clearUpcomingPlan);
  const { visibleTrackOrder, visibleRegisteredTracks } = useVisibleTracks();

  const [goal, setGoal] = useState<StudyGoal>(
    () =>
      saved ?? {
        targetDate: monthsFromToday(today, 3),
        minutesPerDay: 60,
        studyDays: [1, 2, 3, 4, 5, 6],
        trackIds: visibleRegisteredTracks.length > 0 ? visibleRegisteredTracks : ['nc150'],
        scope: 'all',
        first: [],
        skipped: [],
        startedOn: today,
        filledOn: null,
        updatedAt: 0,
      }
  );
  const change = (patch: Partial<StudyGoal>) => setGoal((g) => ({ ...g, ...patch }));

  const preview = useMemo(() => {
    const path = buildPath(goal, progress);
    const schedule = buildSchedule(goal, path, planner, today, { includeToday: true });
    return { path, fit: checkFit(goal, path, schedule, planner, today) };
  }, [goal, progress, planner, today]);

  const leftIn = useMemo(() => {
    const out = {} as Record<TrackId, number>;
    for (const id of visibleTrackOrder) {
      out[id] = getTrack(id).groups.reduce((n, g) => n + g.problems.filter((p) => !progress[p.id]).length, 0);
    }
    return out;
  }, [visibleTrackOrder, progress]);

  const alreadyPlaced = Object.entries(planner).reduce(
    (n, [day, items]) => (day > today ? n + items.filter((it) => !it.completed).length : n),
    0
  );

  const canSave = goal.trackIds.length > 0 && goal.studyDays.length > 0 && (!goal.targetDate || goal.targetDate > today);

  const save = () => {
    goal.trackIds.forEach(registerTrack);
    setStudyGoal(goal);
    onSaved();
  };

  return (
    <form
      className={styles.setup}
      onSubmit={(e) => {
        e.preventDefault();
        if (canSave) save();
      }}
    >
      <fieldset className={styles.field}>
        <legend>When is your interview?</legend>
        <div className={styles.options}>
          {MONTHS.map((m) => {
            const key = monthsFromToday(today, m);
            return (
              <button
                key={m}
                type="button"
                className={styles.option}
                aria-pressed={goal.targetDate === key}
                onClick={() => change({ targetDate: key })}
              >
                In {plural(m, 'month')}
              </button>
            );
          })}
          <button
            type="button"
            className={styles.option}
            aria-pressed={goal.targetDate === null}
            onClick={() => change({ targetDate: null })}
          >
            No date yet
          </button>
          <input
            type="date"
            className={styles.dateInput}
            aria-label="Interview date"
            min={addDaysToKey(today, 1)}
            value={goal.targetDate ?? ''}
            onChange={(e) => change({ targetDate: e.target.value || null })}
          />
        </div>
      </fieldset>

      <fieldset className={styles.field}>
        <legend>How long can you study on a normal day?</legend>
        <div className={styles.options}>
          {(MINUTES.includes(goal.minutesPerDay) ? MINUTES : [...MINUTES, goal.minutesPerDay].sort((a, b) => a - b)).map((m) => (
            <button
              key={m}
              type="button"
              className={styles.option}
              aria-pressed={goal.minutesPerDay === m}
              onClick={() => change({ minutesPerDay: m })}
            >
              {formatMinutes(m)}
            </button>
          ))}
        </div>
      </fieldset>

      <fieldset className={styles.field}>
        <legend>Which days?</legend>
        <div className={styles.options}>
          {DAYS.map(([day, letter, name]) => {
            const on = goal.studyDays.includes(day);
            return (
              <button
                key={day}
                type="button"
                className={`${styles.option} ${styles.dayOption}`}
                aria-pressed={on}
                aria-label={name}
                onClick={() =>
                  change({ studyDays: on ? goal.studyDays.filter((d) => d !== day) : [...goal.studyDays, day] })
                }
              >
                {letter}
              </button>
            );
          })}
        </div>
      </fieldset>

      <fieldset className={styles.field}>
        <legend>What do you want to cover?</legend>
        <div className={styles.options}>
          {visibleTrackOrder.map((id) => {
            const on = goal.trackIds.includes(id);
            return (
              <button
                key={id}
                type="button"
                className={styles.option}
                aria-pressed={on}
                title={TRACK_META[id].label}
                onClick={() =>
                  change({ trackIds: on ? goal.trackIds.filter((t) => t !== id) : [...goal.trackIds, id] })
                }
              >
                {TRACK_META[id].shortLabel} <span className={styles.optionCount}>{leftIn[id]} left</span>
              </button>
            );
          })}
        </div>
        <label className={styles.check}>
          <input
            type="checkbox"
            checked={goal.scope === 'core'}
            onChange={(e) => change({ scope: e.target.checked ? 'core' : 'all' })}
          />
          <span>
            Only the core. Big sheets shrink to the problems they share with NeetCode 150 (NeetCode 150 itself shrinks to
            Blind 75), and other courses skip their Hard topics.
          </span>
        </label>
      </fieldset>

      <div className={styles.preview} aria-live="polite">
        {goal.trackIds.length === 0 ? (
          <p>Pick at least one course.</p>
        ) : goal.studyDays.length === 0 ? (
          <p>Pick at least one day.</p>
        ) : (
          <>
            <p className={styles.previewTotal}>
              {plural(preview.path.units.length, 'item')} left, about {formatMinutes(preview.path.minutesLeft)} of work.
            </p>
            <FitSentence goal={goal} fit={preview.fit} />
            <FitFixes goal={goal} fit={preview.fit} path={preview.path} onChange={change} />
          </>
        )}
        {alreadyPlaced > 0 && (
          <p className={styles.quiet}>
            {plural(alreadyPlaced, 'item')} you scheduled earlier {alreadyPlaced === 1 ? 'is' : 'are'} on later days. The plan
            works around {alreadyPlaced === 1 ? 'it' : 'them'}.{' '}
            <button type="button" className={styles.textButton} onClick={clearUpcomingPlan}>
              Clear {alreadyPlaced === 1 ? 'it' : 'them'}
            </button>
          </p>
        )}
      </div>

      <div className={styles.setupActions}>
        <button type="submit" className={styles.primary} disabled={!canSave}>
          {saved ? 'Save changes' : 'Start this plan'}
        </button>
        {onCancel && (
          <button type="button" className={styles.secondary} onClick={onCancel}>
            Cancel
          </button>
        )}
        {saved && (
          <button
            type="button"
            className={`${styles.textButton} ${styles.pushRight}`}
            onClick={() => {
              setStudyGoal(null);
              onSaved();
            }}
          >
            Stop using a plan
          </button>
        )}
      </div>
    </form>
  );
}
