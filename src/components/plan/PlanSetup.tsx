import { useEffect, useMemo, useRef, useState } from 'react';
import { TRACK_META } from '../../data';
import { useVisibleTracks } from '../../hooks/useTrackStats';
import { usePaceStore } from '../../state/store';
import { useDayKey } from '../../lib/useDayKey';
import { addDaysToKey } from '../../lib/date';
import { PlanError, designPlan, type PlanDraft } from '../../lib/designPlan';
import {
  buildPath,
  buildSchedule,
  checkFit,
  formatMinutes,
  isCodingTrack,
  monthsFromToday,
  plural,
  type StudyGoal,
} from '../../lib/studyPlan';
import PacerBot from '../pacer/PacerBot';
import FitSentence from './FitSentence';
import PlanProposal from './PlanProposal';
import styles from './plan.module.css';

const MINUTES = [30, 45, 60, 90, 120, 180, 240, 300];
const DAYS: [number, string, string][] = [
  [1, 'M', 'Monday'],
  [2, 'T', 'Tuesday'],
  [3, 'W', 'Wednesday'],
  [4, 'T', 'Thursday'],
  [5, 'F', 'Friday'],
  [6, 'S', 'Saturday'],
  [0, 'S', 'Sunday'],
];
const NOTE_KEY = 'pacer_plan_note';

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
        phases: [],
        startedOn: today,
        filledOn: null,
        updatedAt: 0,
      }
  );
  const change = (patch: Partial<StudyGoal>) => setGoal((g) => ({ ...g, ...patch }));

  const [note, setNote] = useState(() => localStorage.getItem(NOTE_KEY) ?? '');
  const [draft, setDraft] = useState<PlanDraft | null>(null);
  const [step, setStep] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const lastRequest = useRef('');
  const running = useRef<AbortController | null>(null);
  useEffect(() => () => running.current?.abort(), []);

  const fit = useMemo(() => {
    const path = buildPath(goal, progress);
    return checkFit(goal, path, buildSchedule(goal, path, planner, today, { includeToday: true }), planner, today);
  }, [goal, progress, planner, today]);

  const alreadyPlaced = Object.entries(planner).reduce(
    (n, [day, items]) => (day > today ? n + items.filter((it) => !it.completed).length : n),
    0
  );

  const validTime = goal.studyDays.length > 0 && (!goal.targetDate || goal.targetDate > today);
  const canSave = validTime && goal.trackIds.length > 0;

  const save = (next: StudyGoal) => {
    next.trackIds.forEach(registerTrack);
    setStudyGoal(next);
    onSaved();
  };

  const design = async (request?: string) => {
    const controller = new AbortController();
    running.current?.abort();
    running.current = controller;
    lastRequest.current = request ?? '';
    setError(null);
    localStorage.setItem(NOTE_KEY, note);
    const { reviews } = usePaceStore.getState();
    // Every course is on the table, but only the coding sheets they already use: those overlap.
    const mine = new Set([...goal.trackIds, ...visibleRegisteredTracks]);
    const hasSheet = [...mine].some(isCodingTrack);
    const courses = visibleTrackOrder.filter((id) => mine.has(id) || !isCodingTrack(id) || (!hasSheet && id === 'nc150'));
    try {
      const next = await designPlan({ goal, courses, progress, planner, reviews, today }, note, {
        draft: request ? draft ?? undefined : undefined,
        change: request,
        signal: controller.signal,
        onStep: setStep,
      });
      if (!controller.signal.aborted) setDraft(next);
    } catch (err) {
      if (controller.signal.aborted) return;
      setError(err instanceof PlanError ? err.message : 'Something went wrong while designing the plan. Try again.');
    } finally {
      if (running.current === controller) setStep(null);
    }
  };

  const stop = () => {
    running.current?.abort();
    setStep(null);
  };

  if (step) {
    return (
      <div className={styles.designing} data-tint>
        <PacerBot mood="think" subject="sysdesign" board />
        <p role="status">{step}…</p>
        <button type="button" className={styles.textButton} onClick={stop}>
          Stop
        </button>
      </div>
    );
  }

  if (draft) {
    return (
      <PlanProposal
        draft={draft}
        before={goal}
        error={error}
        unsent={error ? lastRequest.current : ''}
        onChange={design}
        onUse={() => save(draft.goal)}
        onBack={() => {
          setDraft(null);
          setError(null);
        }}
      />
    );
  }

  return (
    <form
      className={styles.setup}
      onSubmit={(e) => {
        e.preventDefault();
        if (validTime) design();
      }}
    >
      <label className={styles.brief}>
        <span>What are you preparing for?</span>
        <textarea
          rows={3}
          maxLength={1500}
          value={note}
          onChange={(e) => setNote(e.target.value)}
          placeholder="SDE 1 at Amazon. Fine with arrays and trees, weak at graphs and DP. Never done system design."
        />
      </label>

      <div className={styles.facts}>
        <label className={styles.fact}>
          <span>Interview date</span>
          <input
            type="date"
            className={styles.dateInput}
            min={addDaysToKey(today, 1)}
            value={goal.targetDate ?? ''}
            onChange={(e) => change({ targetDate: e.target.value || null })}
          />
        </label>
        <label className={styles.fact}>
          <span>Time a day</span>
          <select className={styles.dateInput} value={goal.minutesPerDay} onChange={(e) => change({ minutesPerDay: Number(e.target.value) })}>
            {[...new Set([...MINUTES, goal.minutesPerDay])]
              .sort((a, b) => a - b)
              .map((m) => (
                <option key={m} value={m}>
                  {formatMinutes(m)}
                </option>
              ))}
          </select>
        </label>
        <fieldset className={styles.fact}>
          <legend>Days</legend>
          <div className={styles.days}>
            {DAYS.map(([day, letter, name]) => {
              const on = goal.studyDays.includes(day);
              return (
                <button
                  key={day}
                  type="button"
                  aria-pressed={on}
                  aria-label={name}
                  onClick={() => change({ studyDays: on ? goal.studyDays.filter((d) => d !== day) : [...goal.studyDays, day] })}
                >
                  {letter}
                </button>
              );
            })}
          </div>
        </fieldset>
      </div>

      {error && (
        <p className={styles.bad} role="alert">
          {error}
        </p>
      )}

      <div className={styles.setupActions}>
        <button type="submit" className={styles.primary} disabled={!validTime}>
          Design my plan
        </button>
        {onCancel && (
          <button type="button" className={styles.secondary} onClick={onCancel}>
            Cancel
          </button>
        )}
        <span className={styles.quiet}>
          {goal.studyDays.length === 0 ? 'Pick at least one day.' : 'You see it before anything changes.'}
        </span>
      </div>

      <details className={styles.byHand}>
        <summary>{saved ? 'Change it yourself' : 'Choose courses yourself'}</summary>
        <div className={styles.byHandBody}>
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
                  onClick={() => change({ trackIds: on ? goal.trackIds.filter((t) => t !== id) : [...goal.trackIds, id] })}
                >
                  {TRACK_META[id].shortLabel}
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
            <span>Only the most important problems</span>
          </label>
          {goal.trackIds.length === 0 ? <p>Pick at least one course.</p> : validTime && <FitSentence goal={goal} fit={fit} />}
          {alreadyPlaced > 0 && (
            <p className={styles.quiet}>
              The plan works around {plural(alreadyPlaced, 'item')} you scheduled earlier.{' '}
              <button type="button" className={styles.textButton} onClick={clearUpcomingPlan}>
                Clear {alreadyPlaced === 1 ? 'it' : 'them'}
              </button>
            </p>
          )}
          <div className={styles.setupActions}>
            <button type="button" className={styles.secondary} disabled={!canSave} onClick={() => save(goal)}>
              {saved ? 'Save changes' : 'Start this plan'}
            </button>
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
        </div>
      </details>
    </form>
  );
}
