import { useEffect, useMemo, useRef, useState, type CSSProperties } from 'react';
import { Link } from 'react-router-dom';
import { ArrowRight, RotateCcw, X } from 'lucide-react';
import { useAuthUser } from '../../hooks/useAuth';
import { useToday } from '../../hooks/useStudyPlan';
import { useVisibleTracks } from '../../hooks/useTrackStats';
import { isGhostModeEnabled, isPaceAdmin } from '../../lib/admin';
import { acquireBodyScrollLock } from '../../lib/bodyScrollLock';
import { addDaysToKey } from '../../lib/date';
import { buildPublishStats, subscribeLeaderboard, type LeaderboardEntry } from '../../lib/leaderboard';
import { buildRace, describe, firstName, readLastLook, saveLastLook, type LastLook, type RaceMetric } from '../../lib/race';
import { FLAME } from '../../lib/sprites';
import { useDayKey } from '../../lib/useDayKey';
import { useRaceCard } from '../../state/race';
import { usePaceStore } from '../../state/store';
import PixelArt from '../pixel/PixelArt';
import Climb from './Climb';
import styles from './race.module.css';

const TABS: { metric: RaceMetric; label: string }[] = [
  { metric: 'streak', label: 'Streak' },
  { metric: 'weeklyCount', label: 'This week' },
  { metric: 'solvedCount', label: 'All time' },
];

function names(list: LeaderboardEntry[]): string {
  const first = firstName(list[0].displayName);
  if (list.length === 1) return first;
  if (list.length === 2) return `${first} and ${firstName(list[1].displayName)}`;
  return `${first} and ${list.length - 1} others`;
}

/** The last seven days as flames, lit on the days you solved something. */
function Week({ solveLog, today }: { solveLog: Record<string, number>; today: string }) {
  const days = Array.from({ length: 7 }, (_, i) => addDaysToKey(today, i - 6));
  return (
    <ol className={styles.week}>
      {days.map((key) => {
        const lit = (solveLog[key] ?? 0) > 0;
        const day = new Date(`${key}T12:00`).toLocaleDateString('en-US', { weekday: 'short' });
        return (
          <li key={key} className={`${lit ? styles.lit : ''} ${key === today ? styles.today : ''}`}>
            <span data-tint style={{ '--tint': lit ? 'var(--brand)' : 'var(--text-tertiary)' } as CSSProperties}>
              <PixelArt grid={FLAME} pixel={2} />
            </span>
            <span aria-hidden="true">{key === today ? 'Today' : day}</span>
            <span className={styles.spoken}>{`${key === today ? 'Today' : day}: ${lit ? 'solved' : 'nothing solved'}`}</span>
          </li>
        );
      })}
    </ol>
  );
}

/** You and the people nearest you on the leaderboard, on the same mountain. Dark in both themes. */
export default function RaceCard() {
  const close = () => useRaceCard.getState().setOpen(false);
  const dialog = useRef<HTMLDialogElement>(null);
  const { user } = useAuthUser();
  const today = useDayKey();
  const { open: openToday } = useToday();
  const { visibleRegisteredTracks: tracks } = useVisibleTracks();
  const progress = usePaceStore((s) => s.progress);
  const solveLog = usePaceStore((s) => s.solveLog);

  const [metric, setMetric] = useState<RaceMetric>('streak');
  const [replay, setReplay] = useState(0);
  const [entries, setEntries] = useState<LeaderboardEntry[] | null>(null);
  const [failed, setFailed] = useState(false);
  const looks = useRef<Partial<Record<RaceMetric, { last?: LastLook }>>>({});

  useEffect(() => {
    dialog.current?.showModal();
    return acquireBodyScrollLock();
  }, []);

  useEffect(
    () =>
      subscribeLeaderboard('streak', undefined, (list, error) => {
        setEntries(list);
        setFailed(Boolean(error));
      }),
    []
  );

  // eslint-disable-next-line react-hooks/exhaustive-deps -- today: the streak and week move on at midnight
  const stats = useMemo(() => buildPublishStats(progress, solveLog), [progress, solveLog, today]);
  const mine = stats[metric];
  const who = user?.uid ?? 'guest';
  const others = useMemo(
    () => entries?.filter((e) => e.uid !== user?.uid && !e.ghostMode) ?? null,
    [entries, user?.uid]
  );

  // Other people solving things shouldn't restart the climb unless it changes who is where.
  const race = useMemo(() => {
    if (!others) return null;
    looks.current[metric] ??= { last: readLastLook(who, metric) };
    return buildRace(others, metric, mine, looks.current[metric]!.last);
  }, [others, metric, mine, who]);
  const field = race ? JSON.stringify(race.racers) : '';
  // eslint-disable-next-line react-hooks/exhaustive-deps
  const racers = useMemo(() => race?.racers ?? [], [field]);

  useEffect(() => {
    if (others && others.length > 0 && !failed) saveLastLook(who, metric, others, mine);
  }, [others, failed, who, metric, mine]);

  const text = failed
    ? { title: "Can't see the mountain", detail: 'The leaderboard did not load. Check your connection and open this again.' }
    : race
      ? describe(race, metric, mine)
      : { title: 'Packing the ropes', detail: 'Finding the people closest to you.' };
  const solvedToday = (solveLog[today] ?? 0) > 0;
  const next = openToday.length > 0 ? '/planner' : tracks[0] ? `/learn/${tracks[0]}` : '/';

  return (
    <dialog
      ref={dialog}
      className={styles.card}
      aria-labelledby="race-title"
      onClose={close}
      onClick={(e) => e.target === dialog.current && dialog.current.close()}
    >
      <div className={styles.inner}>
        <header className={styles.head}>
          <div aria-live="polite">
            <h2 id="race-title" className={styles.title}>{text.title}</h2>
            <p className={styles.detail}>{text.detail}</p>
          </div>
          <button type="button" className={styles.close} onClick={() => dialog.current?.close()} aria-label="Close">
            <X size={18} />
          </button>
        </header>

        <div className={styles.bar}>
          <div className={styles.tabs} role="group" aria-label="Climb by">
            {TABS.map((t) => (
              <button key={t.metric} type="button" aria-pressed={metric === t.metric} onClick={() => setMetric(t.metric)}>
                {t.label}
              </button>
            ))}
          </div>
          {race && !failed && mine > 0 && (
            <button type="button" className={styles.again} onClick={() => setReplay((n) => n + 1)}>
              <RotateCcw size={14} />
              Climb again
            </button>
          )}
        </div>

        {race && !failed ? (
          <Climb key={`${metric}-${replay}`} racers={racers} metric={metric} />
        ) : (
          !failed && <div className={styles.waiting} />
        )}

        {race && !failed && (race.passed.length > 0 || race.passedBy.length > 0) && (
          <p className={styles.news}>
            {race.passed.length > 0 && <strong>You passed {names(race.passed)} since you last looked. </strong>}
            {race.passedBy.length > 0 && <span>{names(race.passedBy)} passed you.</span>}
          </p>
        )}

        <footer className={styles.foot}>
          <div className={styles.streak}>
            <p>
              <strong>{stats.streak}</strong> day streak
            </p>
            <Week solveLog={solveLog} today={today} />
          </div>
          <div className={styles.actions}>
            <Link to={next} className={styles.go} onClick={close}>
              {solvedToday ? 'Solve another' : stats.streak > 0 ? 'Keep the streak' : 'Solve one now'}
              <ArrowRight size={16} />
            </Link>
            <Link to="/stats" className={styles.quiet} onClick={close}>
              Full leaderboard
            </Link>
          </div>
        </footer>

        {!user && (
          <p className={styles.note}>
            Only you can see yourself here. <Link to="/login" onClick={close}>Log in</Link> to join everyone else's climb.
          </p>
        )}
        {user && isPaceAdmin(user) && isGhostModeEnabled() && (
          <p className={styles.note}>Ghost mode is on, so only you can see yourself here.</p>
        )}
      </div>
    </dialog>
  );
}
