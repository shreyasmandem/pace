import { useState } from 'react';
import { TRACK_META } from '../../data';
import type { PlanDraft } from '../../lib/designPlan';
import { formatDay, formatMinutes, phaseDates, plainTitle, plural, type StudyGoal } from '../../lib/studyPlan';
import PacerBot from '../pacer/PacerBot';
import FitSentence from './FitSentence';
import styles from './plan.module.css';

const DAY_NAMES = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];
const daysText = (days: number[]) =>
  days.length === 7 ? 'every day' : [...days].sort((a, b) => ((a + 6) % 7) - ((b + 6) % 7)).map((d) => DAY_NAMES[d]).join(', ');

/** Pacer's plan, laid out on the real calendar, before it replaces anything. */
export default function PlanProposal({
  draft,
  before,
  error,
  unsent,
  onChange,
  onUse,
  onBack,
}: {
  draft: PlanDraft;
  before: StudyGoal;
  error: string | null;
  /** A request that failed, kept so it needn't be typed again. */
  unsent: string;
  onChange: (request: string) => void;
  onUse: () => void;
  onBack: () => void;
}) {
  const [request, setRequest] = useState(unsent);
  const { goal, path, schedule, leftOut } = draft;
  const dates = phaseDates(goal.phases, schedule);
  const leftOutCount = leftOut.reduce((n, g) => n + g.titles.length, 0);

  // Only when the note said something the controls didn't.
  const changed = [
    goal.targetDate !== before.targetDate && goal.targetDate && `the interview to ${formatDay(goal.targetDate)}`,
    goal.minutesPerDay !== before.minutesPerDay && `your time to ${formatMinutes(goal.minutesPerDay)} a day`,
    daysText(goal.studyDays) !== daysText(before.studyDays) && `your days to ${daysText(goal.studyDays)}`,
  ].filter(Boolean);

  return (
    <div className={styles.proposal}>
      <div className={styles.reply} data-tint>
        <PacerBot mood="happy" pixel={2} />
        <div>
          <p>{draft.reply}</p>
          {changed.length > 0 && <p className={styles.quiet}>From what you wrote, this also sets {changed.join(' and ')}.</p>}
        </div>
      </div>

      <ol className={styles.phases}>
        {goal.phases.map((phase, i) => (
          <li key={i}>
            <span className={styles.phaseDate}>
              {dates[i] ? `${formatDay(dates[i].from)} to ${formatDay(dates[i].to)}` : 'Already on your list'}
            </span>
            <div>
              <h3>{phase.name}</h3>
              <p className={styles.phaseWhy}>{phase.why}</p>
              <ul className={styles.phaseTopics}>
                {phase.topics.map((key) => {
                  const topic = path.topics.get(key);
                  if (!topic) return null;
                  return (
                    <li key={key} data-tint style={{ '--tint': TRACK_META[topic.trackId].accent } as React.CSSProperties}>
                      {plainTitle(topic.title)} <span>{topic.total - topic.done}</span>
                    </li>
                  );
                })}
              </ul>
            </div>
          </li>
        ))}
      </ol>

      <div>
        <FitSentence goal={goal} fit={draft.fit} />
        <p className={styles.quiet}>
          {plural(path.units.length, 'item')} from {goal.trackIds.map((id) => TRACK_META[id].shortLabel).join(', ')}
          {goal.scope === 'core' && ', most important problems only'}.
        </p>
      </div>

      {leftOutCount > 0 && (
        <details className={styles.byHand}>
          <summary>Left out: {plural(leftOutCount, 'topic')}</summary>
          <ul className={styles.leftOut}>
            {leftOut.map((g, i) => (
              <li key={i}>
                <p>{g.titles.map(plainTitle).join(', ')}</p>
                {g.why && <p className={styles.quiet}>{g.why}</p>}
              </li>
            ))}
          </ul>
        </details>
      )}

      <form
        className={styles.ask}
        onSubmit={(e) => {
          e.preventDefault();
          if (request.trim()) onChange(request.trim());
        }}
      >
        <input
          type="text"
          value={request}
          maxLength={500}
          onChange={(e) => setRequest(e.target.value)}
          aria-label="Ask Pacer to change the plan"
          placeholder="Change something, like “more DP, less theory”"
        />
        <button type="submit" className={styles.secondary} disabled={!request.trim()}>
          Redo
        </button>
      </form>
      {error && (
        <p className={styles.bad} role="alert">
          {error}
        </p>
      )}

      <div className={styles.setupActions}>
        <button type="button" className={styles.primary} onClick={onUse}>
          Use this plan
        </button>
        <button type="button" className={styles.secondary} onClick={onBack}>
          Back
        </button>
      </div>
    </div>
  );
}
