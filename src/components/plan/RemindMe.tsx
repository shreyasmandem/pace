import { useState } from 'react';
import { downloadIcsFile, googleStudyBlockUrl, studyBlockIcs } from '../../lib/calendar';
import type { StudyGoal } from '../../lib/studyPlan';
import styles from './plan.module.css';

/** Puts a repeating study block in the student's own calendar, which then does the reminding. */
export default function RemindMe({ goal, today, onClose }: { goal: StudyGoal; today: string; onClose: () => void }) {
  const [time, setTime] = useState('19:00');
  return (
    <div className={styles.remind}>
      <label>
        Study at
        <input type="time" value={time} onChange={(e) => e.target.value && setTime(e.target.value)} />
        on your study days
      </label>
      <div className={styles.fixes}>
        <a className={styles.primary} href={googleStudyBlockUrl(goal, time, today)} target="_blank" rel="noopener noreferrer">
          Add to Google Calendar
        </a>
        <button type="button" className={styles.secondary} onClick={() => downloadIcsFile('pace-study.ics', studyBlockIcs(goal, time, today))}>
          Apple or Outlook file
        </button>
        <button type="button" className={styles.textButton} onClick={onClose}>
          Close
        </button>
      </div>
    </div>
  );
}
