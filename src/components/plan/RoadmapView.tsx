import { useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import { ChevronRight } from 'lucide-react';
import { TRACK_META, getTrack } from '../../data';
import { usePaceStore } from '../../state/store';
import type { useStudyPlan } from '../../hooks/useStudyPlan';
import { addDaysToKey } from '../../lib/date';
import { formatDay, formatMinutes, groupByWeek, isFutureDate, lastNewDay, mondayOf, phaseDates, plainTitle, plural, topicKeyOf, topicTitle, type PlanWeek } from '../../lib/studyPlan';
import { findProblemById } from '../../data';
import type { TrackId } from '../../types';
import Lane from '../Lane';
import CourseIcon from '../pixel/CourseIcon';
import Runner from '../pixel/Runner';
import PlanMenu from './PlanMenu';
import styles from './plan.module.css';

type Plan = NonNullable<ReturnType<typeof useStudyPlan>>;
const WEEKS_SHOWN = 5;

export default function RoadmapView({ plan }: { plan: Plan }) {
  const { goal, path, schedule, today } = plan;
  const setStudyGoal = usePaceStore((s) => s.setStudyGoal);
  const [showAll, setShowAll] = useState(false);
  const [openTopic, setOpenTopic] = useState<string | null>(null);

  const weeks = useMemo(() => groupByWeek(schedule), [schedule]);
  const deadline = lastNewDay(goal, today);
  const lateFrom = deadline ? weeks.findIndex((w) => w.start > deadline) : -1;
  const shown = showAll ? weeks : weeks.slice(0, WEEKS_SHOWN);

  // Pacer's phase is named where it begins.
  const phaseAt = useMemo(() => {
    const starts = new Map<string, { name: string; why: string }[]>();
    phaseDates(goal.phases ?? [], schedule).forEach((dates, i) => {
      if (!dates) return;
      const week = mondayOf(dates.from);
      starts.set(week, [...(starts.get(week) ?? []), goal.phases[i]]);
    });
    return starts;
  }, [goal, schedule]);

  const tracks = useMemo(() => {
    const byTrack = new Map<TrackId, { done: number; total: number; weight: number; weightDone: number }>();
    for (const t of path.topics.values()) {
      const entry = byTrack.get(t.trackId) ?? { done: 0, total: 0, weight: 0, weightDone: 0 };
      entry.done += t.done;
      entry.total += t.total;
      entry.weight += t.weight;
      entry.weightDone += t.weightDone;
      byTrack.set(t.trackId, entry);
    }
    return [...byTrack];
  }, [path]);

  const doFirst = (key: string) => setStudyGoal({ ...goal, first: [key, ...goal.first.filter((k) => k !== key)] });
  const skip = (key: string) =>
    setStudyGoal({ ...goal, skipped: [...goal.skipped, key], first: goal.first.filter((k) => k !== key) });

  return (
    <>
      <section className={styles.section}>
        <ul className={styles.trackBars}>
          {tracks.map(([id, t]) => (
            <li key={id}>
              <CourseIcon trackId={id} pixel={2} />
              <Link to={`/track/${id}`}>{TRACK_META[id].label}</Link>
              <span className="numeric">
                {t.done} of {t.total}
              </span>
              <Lane percent={t.weight ? (t.weightDone / t.weight) * 100 : 0} color={TRACK_META[id].accent} size="sm" />
            </li>
          ))}
        </ul>
      </section>

      {weeks.length === 0 ? (
        <p className={styles.quiet}>
          {path.units.length === 0 ? 'Everything in this plan is done. Add a course with Edit plan.' : 'Today’s list finishes the plan.'}
        </p>
      ) : (
        <ol className={styles.weeks}>
          {shown.map((week, i) => (
            <WeekBlock
              key={week.start}
              week={week}
              phases={phaseAt.get(week.start)}
              today={today}
              lateMarker={i === lateFrom}
              openTopic={openTopic}
              onToggleTopic={(id) => setOpenTopic((v) => (v === id ? null : id))}
              onDoFirst={doFirst}
              onSkip={skip}
              trackCount={goal.trackIds.length}
            />
          ))}
          {!showAll && weeks.length > WEEKS_SHOWN && (
            <li className={styles.weekBlock}>
              <span />
              <button type="button" className={styles.secondary} onClick={() => setShowAll(true)}>
                Show the other {plural(weeks.length - WEEKS_SHOWN, 'week')}
              </button>
            </li>
          )}
          {deadline && goal.targetDate && (
            <>
              {plan.fit.status !== 'late' && addDaysToKey(deadline, 1) < goal.targetDate && (
                <li className={styles.weekBlock}>
                  <span className={styles.weekDate}>{formatDay(addDaysToKey(deadline, 1))}</span>
                  <div>
                    <h3>Revise and do mock interviews</h3>
                    <p className={styles.quiet}>
                      Kept free of new topics. Work through <Link to="/review">your flashcards</Link> and run timed mocks with Pacer.
                    </p>
                  </div>
                </li>
              )}
              <li className={styles.weekBlock}>
                <span className={styles.weekDate}>{formatDay(goal.targetDate)}</span>
                <h3 className={styles.good}>Interview</h3>
              </li>
            </>
          )}
        </ol>
      )}

      {goal.skipped.length > 0 && <Skipped plan={plan} />}
    </>
  );
}

function WeekBlock({
  week,
  phases = [],
  today,
  lateMarker,
  openTopic,
  onToggleTopic,
  onDoFirst,
  onSkip,
  trackCount,
}: {
  week: PlanWeek;
  phases?: { name: string; why: string }[];
  today: string;
  lateMarker: boolean;
  openTopic: string | null;
  onToggleTopic: (id: string) => void;
  onDoFirst: (key: string) => void;
  onSkip: (key: string) => void;
  trackCount: number;
}) {
  const current = week.start <= today;
  return (
    <>
      {lateMarker && (
        <li className={styles.lateMarker}>From here on there isn’t enough time before your interview.</li>
      )}
      <li className={styles.weekBlock}>
        <span className={styles.weekDate}>{current ? 'This week' : formatDay(week.start)}</span>
        <div>
          {phases.map((p) => (
            <div key={p.name} className={styles.phaseStart}>
              <strong>{p.name}</strong>
              <p className={styles.quiet}>{p.why}</p>
            </div>
          ))}
          <h3>
            {plural(week.count, 'item')}
            {current && ' after today'}, about {formatMinutes(week.minutes)}
          </h3>
          <ul className={styles.topics}>
            {week.topics.map((t) => {
              const id = `${week.start}:${t.key}`;
              const open = openTopic === id;
              return (
                <li key={t.key}>
                  <div className={styles.topicRow}>
                    <button type="button" className={styles.topicButton} aria-expanded={open} onClick={() => onToggleTopic(id)}>
                      <ChevronRight size={14} className={open ? styles.chevronOpen : undefined} />
                      <span>{t.title}</span>
                    </button>
                    <span className={styles.topicMeta}>
                      {trackCount > 1 && `${TRACK_META[t.trackId].shortLabel} · `}
                      {plural(t.units.length, 'item')}
                      {t.finishes && ', topic done'}
                    </span>
                    <PlanMenu
                      label={`Change ${t.title}`}
                      actions={[
                        { label: 'Do this topic next', onSelect: () => onDoFirst(t.key) },
                        { label: 'Skip this topic', onSelect: () => onSkip(t.key) },
                      ]}
                    />
                  </div>
                  {open && (
                    <ul className={styles.topicProblems}>
                      {t.units.map((u) => (
                        <li key={u.problem.id}>
                          <Link to={`/track/${u.trackId}?highlight=${encodeURIComponent(u.problem.id)}`}>{plainTitle(u.problem.title)}</Link>
                          <span>{u.problem.difficulty}</span>
                        </li>
                      ))}
                    </ul>
                  )}
                </li>
              );
            })}
            {week.own.map((it) => (
              <li key={it.id} className={styles.topicRow}>
                <span className={styles.ownItem}>{plainTitle(it.title)}</span>
                <span className={styles.topicMeta}>added by you, {formatDay(it.date, { weekday: true })}</span>
              </li>
            ))}
          </ul>
        </div>
      </li>
    </>
  );
}

function Skipped({ plan }: { plan: Plan }) {
  const { goal } = plan;
  const setStudyGoal = usePaceStore((s) => s.setStudyGoal);

  const names = useMemo(() => {
    const topics = new Map<string, string>();
    for (const id of goal.trackIds) for (const g of getTrack(id).groups) topics.set(topicKeyOf(id, g.id), topicTitle(id, g.id, g.title));
    return goal.skipped.flatMap((key) => {
      const title = topics.get(key) ?? findProblemById(key)?.problem.title;
      return title ? [{ key, title }] : [];
    });
  }, [goal]);
  if (names.length === 0) return null;

  return (
    <section className={styles.section}>
      <h3>Left out of your plan</h3>
      <ul className={styles.topics}>
        {names.map(({ key, title }) => (
          <li key={key} className={styles.topicRow}>
            <span className={styles.ownItem}>{plainTitle(title)}</span>
            <button
              type="button"
              className={styles.textButton}
              onClick={() => setStudyGoal({ ...goal, skipped: goal.skipped.filter((k) => k !== key) })}
            >
              Put back
            </button>
          </li>
        ))}
      </ul>
    </section>
  );
}

/** Where today sits between the start and the interview, and where the work is expected to end. */
export function PaceLine({ plan }: { plan: Plan }) {
  const { goal, fit, today, realFinish } = plan;
  const target = isFutureDate(goal.targetDate, today) ? goal.targetDate : null;
  const finish = fit.finishDate;
  const end = [target, finish].filter((d): d is string => Boolean(d)).sort().pop();
  if (!end || fit.status === 'done' || end <= today) return null;

  const at = (key: string) => Date.UTC(+key.slice(0, 4), +key.slice(5, 7) - 1, +key.slice(8));
  const start = goal.startedOn < today ? goal.startedOn : today;
  const pos = (key: string) => Math.min(100, Math.max(0, ((at(key) - at(start)) / (at(end) - at(start))) * 100));
  const late = fit.status === 'late';
  const marks = [
    ...(finish ? [{ label: late ? 'Work ends' : 'New topics done', date: finish }] : []),
    ...(target ? [{ label: 'Interview', date: target }] : []),
  ].sort((a, b) => a.date.localeCompare(b.date));

  return (
    <figure className={styles.paceLine}>
      <div className={styles.paceTrack} aria-hidden="true">
        <span className={styles.paceGone} style={{ width: `${pos(today)}%` }} />
        {finish && (
          <span
            className={`${styles.pacePlanned} ${late ? styles.paceLate : ''}`}
            style={{ left: `${pos(today)}%`, width: `${pos(finish) - pos(today)}%` }}
          />
        )}
        <span className={styles.paceRunner}>
          <Runner percent={pos(today)} flag={target === end} />
        </span>
        {target && target !== end && <i className={styles.paceTarget} style={{ left: `${pos(target)}%` }} />}
      </div>
      <figcaption>
        <span>Today</span>
        {marks.map((m) => (
          <span key={m.label}>
            {m.label} {formatDay(m.date)}
          </span>
        ))}
      </figcaption>
      {realFinish && finish && realFinish > addDaysToKey(finish, 6) && (
        <p className={styles.quiet}>At the speed of your last two weeks, you’d finish around {formatDay(realFinish)} instead.</p>
      )}
    </figure>
  );
}
