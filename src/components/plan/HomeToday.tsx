import { Link, useNavigate } from 'react-router-dom';
import { findProblemById } from '../../data';
import { useToday } from '../../hooks/useStudyPlan';
import { REVIEW_MINUTES, formatMinutes, plural } from '../../lib/studyPlan';
import PlanRow from './PlanRow';
import styles from './plan.module.css';

const ROWS = 3;

/** Today's list on the home page, so starting doesn't need a visit to the planner. */
export default function HomeToday() {
  const navigate = useNavigate();
  const { today, goal, items, open, isDone, reviewIds } = useToday();

  if (!goal && items.length === 0) {
    return (
      <section className={styles.homeBlock}>
        <div className={styles.homePrompt}>
          <div>
            <h2>Know what to study today</h2>
            <p>
              Say when your interview is and how much time you have. Pace works out a short list for each day, and moves the work if
              you miss one.
            </p>
          </div>
          <Link to="/planner" className={styles.primary}>
            Make my plan
          </Link>
        </div>
      </section>
    );
  }

  const left = open.length + reviewIds.length;
  const minutes = open.reduce((n, it) => n + (it.minutes ?? 25), 0) + reviewIds.length * REVIEW_MINUTES;
  // Anything ticked today stays visible so a wrong tick can be undone here.
  const shown = [...open, ...items.filter(isDone)].slice(0, ROWS);

  return (
    <section className={styles.homeBlock}>
      <div className={styles.homeHead}>
        <h2>{left > 0 ? `Today: ${plural(left, 'thing')} left, about ${formatMinutes(minutes)}` : items.length > 0 ? 'Done for today' : 'Nothing planned today'}</h2>
        <Link to="/planner">{goal ? 'Open my plan' : 'Make a plan'}</Link>
      </div>
      <ul className={styles.rows}>
        {reviewIds.length > 0 && (
          <li className={`${styles.row} ${styles.rowPlain}`}>
            <div className={styles.rowBody}>
              <span className={styles.rowTitle}>{plural(reviewIds.length, 'problem')} to review</span>
              <span className={styles.rowMeta}>You solved {reviewIds.length === 1 ? 'it' : 'them'} before. Check it stuck.</span>
            </div>
            <Link to="/planner" className={styles.secondary}>
              Review
            </Link>
          </li>
        )}
        {shown.map((it) => {
          const hasGuide = Boolean(it.problemId && findProblemById(it.problemId)?.problem.studyNote);
          return (
            <PlanRow
              key={it.id}
              item={it}
              today={today}
              done={isDone(it)}
              next={reviewIds.length === 0 && it.id === open[0]?.id}
              hasGuide={hasGuide}
              onOpenGuide={() => it.problemId && navigate(`/planner?open=${encodeURIComponent(it.problemId)}`)}
            />
          );
        })}
      </ul>
    </section>
  );
}
