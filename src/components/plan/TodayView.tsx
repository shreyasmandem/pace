import { useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import { Plus } from 'lucide-react';
import { findProblemById } from '../../data';
import { usePaceStore, type PlanItem } from '../../state/store';
import { useToday, type useStudyPlan } from '../../hooks/useStudyPlan';
import { addDaysToKey } from '../../lib/date';
import {
  REVIEW_MINUTES,
  formatDay,
  formatMinutes,
  mondayOf,
  plainTitle,
  plural,
  toPlanItem,
  weekdayOf,
} from '../../lib/studyPlan';
import { CHEER_FRAME } from '../../lib/sprites';
import PixelArt from '../pixel/PixelArt';
import ResourceLinks from '../ResourceLinks';
import AddToDay from './AddToDay';
import PlanRow, { RecallButtons } from './PlanRow';
import styles from './plan.module.css';

type Plan = NonNullable<ReturnType<typeof useStudyPlan>>;

export default function TodayView({ plan, onOpenProblem }: { plan: Plan; onOpenProblem: (problemId: string) => void }) {
  const { goal, path, schedule, fit } = plan;
  const { today, items, open, isDone, reviewIds, dueCount } = useToday();
  const planner = usePaceStore((s) => s.planner);
  const addToPlan = usePaceStore((s) => s.addToPlan);
  const movePlanItem = usePaceStore((s) => s.movePlanItem);
  const removeFromPlan = usePaceStore((s) => s.removeFromPlan);
  const skipInPlan = usePaceStore((s) => s.skipInPlan);
  const [adding, setAdding] = useState(false);
  // What was finished before this visit goes to the bottom. Something ticked just now stays put,
  // so the list doesn't jump and "how well did you know it?" appears where the tick was.
  const [doneBefore] = useState(() => new Set(items.filter(isDone).map((it) => it.id)));
  const sinks = (it: PlanItem) => doneBefore.has(it.id) && isDone(it);
  const ordered = [...items.filter((it) => !sinks(it)), ...items.filter(sinks)];

  const reviews = useMemo(() => reviewIds.flatMap((id) => findProblemById(id) ?? []), [reviewIds]);
  const guides = useMemo(
    () => new Set(items.flatMap((it) => (it.problemId && findProblemById(it.problemId)?.problem.studyNote ? it.problemId : []))),
    [items]
  );

  const nextStudyDay = useMemo(() => {
    let day = addDaysToKey(today, 1);
    while (!goal.studyDays.includes(weekdayOf(day))) day = addDaysToKey(day, 1);
    return day;
  }, [today, goal.studyDays]);

  // The next things in the path that aren't already on a list.
  const upNext = schedule.days.find((d) => d.units.length > 0)?.units[0];
  const minutesOpen = open.reduce((n, it) => n + (it.minutes ?? 25), 0) + reviews.length * REVIEW_MINUTES;
  const leftCount = open.length + reviews.length;
  const doneCount = items.length - open.length;
  const studyDay = goal.studyDays.includes(weekdayOf(today));
  const nextId = reviews.length === 0 ? open[0]?.id : undefined;

  const headline =
    leftCount > 0
      ? `${plural(leftCount, 'thing')} left today`
      : doneCount > 0
        ? 'Done for today'
        : path.units.length === 0
          ? 'Nothing left to plan'
          : studyDay
            ? 'Nothing on today’s list'
            : 'Rest day';
  const subline =
    leftCount > 0
      ? `About ${formatMinutes(minutesOpen)}.${doneCount > 0 ? ` ${doneCount} already done.` : ''}`
      : doneCount > 0
        ? `You finished ${doneCount === 1 ? 'the one thing' : `all ${doneCount} things`} on your list.`
        : path.units.length > 0 && !studyDay
          ? `Your next study day is ${formatDay(nextStudyDay, { weekday: true })}.`
          : '';

  const actionsFor = (it: PlanItem) => {
    const list = [
      {
        label: `Move to ${nextStudyDay === addDaysToKey(today, 1) ? 'tomorrow' : formatDay(nextStudyDay, { weekday: true })}`,
        onSelect: () => movePlanItem(today, nextStudyDay, it.id),
      },
    ];
    if (it.problemId) {
      list.push({ label: 'Ask Pacer about it', onSelect: () => onOpenProblem(it.problemId!) });
      list.push({ label: 'Leave it out of my plan', onSelect: () => skipInPlan(it.problemId!) });
    } else {
      list.push({ label: 'Delete', onSelect: () => removeFromPlan(today, it.id) });
    }
    return list;
  };

  return (
    <>
      <header className={styles.headline}>
        <h2>{headline}</h2>
        {leftCount === 0 && doneCount > 0 && (
          <span className={styles.cheer}>
            <PixelArt grid={CHEER_FRAME} pixel={4} />
          </span>
        )}
        {subline && <p>{subline}</p>}
        {fit.status === 'late' && (
          <p>
            Your plan runs past your interview. <Link to="/planner?view=roadmap">See how to fix it</Link>
          </p>
        )}
      </header>

      {reviews.length > 0 && (
        <section className={styles.section}>
          <h3>Review first</h3>
          <p className={styles.quiet}>You solved these before. Try to recall the approach, then say how it went.</p>
          <ul className={styles.rows}>
            {reviews.map((r) => (
              <li key={r.problem.id} className={`${styles.row} ${styles.rowPlain}`}>
                <div className={styles.rowBody}>
                  <span className={styles.rowTitle}>{plainTitle(r.problem.title)}</span>
                  <span className={styles.rowMeta}>
                    <span className={styles.rowTrack} style={{ color: r.accent }}>
                      {r.trackShortLabel}
                    </span>{' '}
                    · {r.problem.difficulty} · {formatMinutes(REVIEW_MINUTES)}
                  </span>
                  <RecallButtons problemId={r.problem.id} question="How did it go?" />
                </div>
                <div className={styles.rowLinks}>
                  <ResourceLinks links={r.problem.links} problemId={r.problem.id} highlight={!r.problem.links?.youtube} />
                </div>
              </li>
            ))}
          </ul>
          {dueCount > reviews.length && (
            <p className={styles.quiet}>
              {dueCount - reviews.length} more {dueCount - reviews.length === 1 ? 'is' : 'are'} due and can wait a day, or{' '}
              <Link to="/review">do them now as flashcards</Link>.
            </p>
          )}
        </section>
      )}

      {items.length > 0 && (
        <section className={styles.section}>
          {reviews.length > 0 && <h3>Then new work</h3>}
          <ul className={styles.rows}>
            {ordered.map((it) => (
              <PlanRow
                key={it.id}
                item={it}
                today={today}
                done={isDone(it)}
                next={it.id === nextId}
                hasGuide={Boolean(it.problemId && guides.has(it.problemId))}
                onOpenGuide={() => it.problemId && onOpenProblem(it.problemId)}
                actions={actionsFor(it)}
              />
            ))}
          </ul>
        </section>
      )}

      <div className={styles.listActions}>
        {open.length === 0 && reviews.length === 0 && upNext && (
          <button type="button" className={styles.primary} onClick={() => addToPlan(today, [toPlanItem(upNext, today)])}>
            {doneCount > 0 ? 'Give me one more' : 'Study anyway'}
          </button>
        )}
        {!adding && (
          <button type="button" className={styles.secondary} onClick={() => setAdding(true)}>
            <Plus size={15} /> Add something
          </button>
        )}
      </div>
      {adding && <AddToDay today={today} onClose={() => setAdding(false)} />}

      <WeekStrip plan={plan} planner={planner} isDone={isDone} todayCount={items.length} />
    </>
  );
}

function WeekStrip({
  plan,
  planner,
  isDone,
  todayCount,
}: {
  plan: Plan;
  planner: Record<string, PlanItem[]>;
  isDone: (it: PlanItem) => boolean;
  todayCount: number;
}) {
  const { today, schedule } = plan;
  const start = mondayOf(today);
  const days = Array.from({ length: 7 }, (_, i) => addDaysToKey(start, i));

  return (
    <section className={styles.section}>
      <h3>This week</h3>
      <ol className={styles.week}>
        {days.map((day) => {
          const listed = planner[day] ?? [];
          const ahead = schedule.days.find((d) => d.date === day);
          const count = day === today ? todayCount : day > today ? (ahead ? ahead.units.length + ahead.own.length : 0) : listed.length;
          const done = day <= today ? listed.filter(isDone).length : 0;
          const label = count === 0 ? 'nothing planned' : day > today ? `${count} planned` : `${done} of ${count} done`;
          return (
            <li key={day} className={day === today ? styles.weekToday : undefined} aria-label={`${formatDay(day, { weekday: true })}: ${label}`}>
              <span className={styles.weekDay}>{formatDay(day, { weekday: true }).split(/[ ,]/)[0]}</span>
              <span className={styles.weekDots} aria-hidden="true">
                {count === 0 ? <i className={styles.dotNone} /> : Array.from({ length: Math.min(count, 8) }, (_, i) => <i key={i} data-done={i < done || undefined} />)}
              </span>
            </li>
          );
        })}
      </ol>
    </section>
  );
}
