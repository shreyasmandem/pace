import { useMemo, useState, type CSSProperties } from 'react';
import { useDayKey } from '../lib/useDayKey';
import { Link } from 'react-router-dom';
import {
  ArrowRight,
  Plus,
} from 'lucide-react';
import { TRACK_META } from '../data';
import { getDayOfYear } from '../data/dailyQuotes';
import { useAggregateStat, useTrackStats, useVisibleTracks } from '../hooks/useTrackStats';
import { useAuthUser } from '../hooks/useAuth';
import { usePaceStore, currentStreak } from '../state/store';
import { useRaceCard } from '../state/race';
import { signInWithGoogle, firebaseEnabled } from '../lib/firebase';
import { publishToLeaderboard, buildPublishStats } from '../lib/leaderboard';
import CourseIcon from '../components/pixel/CourseIcon';
import Landscape from '../components/pixel/Landscape';
import Runner from '../components/pixel/Runner';
import CountUp from '../components/CountUp';
import Lane from '../components/Lane';
import Avatar from '../components/Avatar';
import HomeToday from '../components/plan/HomeToday';
import { useToday } from '../hooks/useStudyPlan';
import { trackPointer } from '../lib/trackPointer';
import styles from './Home.module.css';
import { wholePercent } from '../lib/progress';

export default function Home() {
  const { user } = useAuthUser();
  const aggregate = useAggregateStat();
  const trackStats = useTrackStats();
  const { visibleTrackOrder: TRACK_ORDER, visibleRegisteredTracks: registeredTracks } = useVisibleTracks();
  const registerTrack = usePaceStore((s) => s.registerTrack);
  const notes = usePaceStore((s) => s.notes);
  const bookmarks = usePaceStore((s) => s.bookmarks);
  const solveLog = usePaceStore((s) => s.solveLog);
  const { items: todayItems, isDone } = useToday();
  const todayKey = useDayKey(); // re-render at midnight so streaks/today-state never go stale
  const streak = currentStreak(solveLog);

  const [signingIn, setSigningIn] = useState(false);
  const [authError, setAuthError] = useState<string | null>(null);

  const handleGoogleSignIn = async () => {
    setAuthError(null);
    setSigningIn(true);
    try {
      const cred = await signInWithGoogle();
      if (cred?.user) {
        const store = usePaceStore.getState();
        publishToLeaderboard(cred.user.uid, cred.user, buildPublishStats(store.progress, store.solveLog));
      }
    } catch (err: any) {
      if (err?.code !== 'auth/popup-closed-by-user') {
        setAuthError('Sign-in failed. Please try again.');
      }
    } finally {
      setSigningIn(false);
    }
  };

  const noteCount = Object.keys(notes).length;
  const bookmarkCount = Object.keys(bookmarks).length;

  const todayDate = useMemo(() => new Date(), []);
  const dayOfYear = useMemo(() => getDayOfYear(todayDate), [todayDate]);
  const dateFormatted = useMemo(() => {
    return todayDate.toLocaleDateString('en-US', {
      weekday: 'long',
      month: 'short',
      day: 'numeric',
    });
  }, [todayDate]);

  const todaySolved = todayItems.filter(isDone).length;

  const firstName = user?.displayName
    ? user.displayName.trim().split(/\s+/)[0]
    : user?.email
    ? user.email.split('@')[0]
    : null;

  const timeGreeting = useMemo(() => {
    const hour = todayDate.getHours();
    if (hour < 12) return 'Good morning';
    if (hour < 17) return 'Good afternoon';
    return 'Good evening';
  }, [todayDate]);

  const headingText = firstName
    ? `${timeGreeting}, ${firstName}.`
    : user
    ? `${timeGreeting}, Engineer.`
    : `${timeGreeting}. Welcome to Pace.`;

  const solvedToday = (solveLog[todayKey] ?? 0) > 0;
  const trackCount = `${registeredTracks.length} track${registeredTracks.length === 1 ? '' : 's'}`;
  const summary =
    registeredTracks.length === 0
      ? "Pick a course below to start. Striver's A2Z, NeetCode 150 and Blind 75 are the usual first choices."
      : aggregate.solved === 0
      ? `${aggregate.total} problems across ${trackCount}. Solve the first one today to start a streak.`
      : `${aggregate.solved} of ${aggregate.total} solved across ${trackCount}. ${
          streak === 0
            ? 'Solve one today to start a new streak.'
            : solvedToday
            ? `Today counts: your streak is ${streak} day${streak === 1 ? '' : 's'}.`
            : `One solve today keeps your ${streak}-day streak.`
        }`;

  // With a list for today, the runner crosses the page as you work through it.
  const overall = registeredTracks.length > 0 ? aggregate.percent : 0;
  const runnerPercent = todayItems.length > 0 ? (todaySolved / todayItems.length) * 100 : overall;
  const runnerLabel =
    todayItems.length > 0
      ? todaySolved === todayItems.length
        ? `All ${todayItems.length} done today`
        : `${todaySolved} of ${todayItems.length} done today`
      : registeredTracks.length > 0
      ? `${wholePercent(overall)}% of your tracks done`
      : 'The start line';

  return (
    <>
      <header className={styles.scene}>
        <Landscape />
        <div className={styles.sceneInner}>
          <div className={styles.headerTop}>
            <span className={styles.date}>
              {dateFormatted} · Day {dayOfYear} of{' '}
              {(() => {
                const y = new Date().getFullYear();
                return (y % 4 === 0 && y % 100 !== 0) || y % 400 === 0 ? 366 : 365;
              })()}
            </span>
            {user && (
              <Link to="/settings" className={styles.account} title="Account & Display Name Settings">
                <Avatar
                  src={user.photoURL}
                  name={user.displayName || user.email}
                  className={styles.accountAvatar}
                  fallbackClassName={styles.accountInitial}
                />
                <span className={styles.accountName}>{user.displayName || user.email}</span>
              </Link>
            )}
          </div>
          <h1 className={styles.heading}>{headingText}</h1>
          <p className={styles.sub}>{summary}</p>
          <div className={styles.path}>
            <Runner percent={runnerPercent} />
          </div>
        </div>
      </header>

      <div className={styles.page}>
        <p className={styles.runnerLabel}>{runnerLabel}</p>

        <HomeToday />

      {!user && firebaseEnabled && (
        <section className={styles.homeAuthBanner}>
          <div className={styles.homeAuthContent}>
            <h2 className={styles.homeAuthTitle}>Keep your progress everywhere</h2>
            <p className={styles.homeAuthSub}>
              Sign in with Google to sync solved problems and streaks across your devices and join the global leaderboard.
            </p>
          </div>
          <div className={styles.homeAuthAction}>
            <button
              className={styles.homeGoogleBtn}
              onClick={handleGoogleSignIn}
              disabled={signingIn}
            >
              <svg className={styles.homeGoogleIcon} viewBox="0 0 24 24">
                <path
                  fill="#4285F4"
                  d="M22.56 12.25c0-.78-.07-1.53-.2-2.25H12v4.26h5.92c-.26 1.37-1.04 2.53-2.21 3.31v2.77h3.57c2.08-1.92 3.28-4.74 3.28-8.09z"
                />
                <path
                  fill="#34A853"
                  d="M12 23c2.97 0 5.46-.98 7.28-2.66l-3.57-2.77c-.98.66-2.23 1.06-3.71 1.06-2.86 0-5.29-1.93-6.16-4.53H2.18v2.84C3.99 20.53 7.7 23 12 23z"
                />
                <path
                  fill="#FBBC05"
                  d="M5.84 14.09c-.22-.66-.35-1.36-.35-2.09s.13-1.43.35-2.09V7.06H2.18C1.43 8.55 1 10.22 1 12s.43 3.45 1.18 4.94l2.85-2.22.81-.63z"
                />
                <path
                  fill="#EA4335"
                  d="M12 5.38c1.62 0 3.06.56 4.21 1.64l3.15-3.15C17.45 2.09 14.97 1 12 1 7.7 1 3.99 3.47 2.18 7.06l3.66 2.84c.87-2.6 3.3-4.52 6.16-4.52z"
                />
              </svg>
              <span>{signingIn ? 'Signing in…' : 'Sign in with Google'}</span>
            </button>
            {authError && <span className={styles.homeAuthErrorText}>{authError}</span>}
          </div>
        </section>
      )}

      <section className={styles.figures} aria-label="Your progress">
        <div>
          <span className={`${styles.figureValue} numeric`}>
            <CountUp value={wholePercent(overall)} />
            <span className="pct">%</span>
          </span>
          <span className={styles.figureLabel}>of enrolled tracks</span>
        </div>
        <div>
          <span className={`${styles.figureValue} numeric`}>
            <CountUp value={registeredTracks.length > 0 ? aggregate.solved : 0} />
          </span>
          <span className={styles.figureLabel}>
            {registeredTracks.length > 0 ? `solved of ${aggregate.total} (${trackCount})` : 'problems solved'}
          </span>
        </div>
        <div>
          <span className={`${styles.figureValue} numeric`}>
            <CountUp value={streak} />
          </span>
          <button type="button" className={styles.figureButton} onClick={() => useRaceCard.getState().setOpen(true)} aria-haspopup="dialog">
            day streak, see the climb
          </button>
        </div>
        <div>
          <span className={`${styles.figureValue} numeric`}>{noteCount}</span>
          <span className={styles.figureLabel}>{noteCount === 1 ? 'note' : 'notes'}</span>
        </div>
        <div>
          <span className={`${styles.figureValue} numeric`}>{bookmarkCount}</span>
          <span className={styles.figureLabel}>bookmarked</span>
        </div>
      </section>

      {/* Enrolled Curriculums Section */}
      {registeredTracks.length > 0 && (
        <section className={styles.curriculumSection}>
          <div className={styles.sectionHeader}>
            <div className={styles.sectionTitleRow}>
              <h2 className={styles.sectionTitle}>Enrolled Curriculums</h2>
              <span className={styles.sectionCountBadge}>
                {registeredTracks.length} of {TRACK_ORDER.length}
              </span>
            </div>
          </div>
          <div className={styles.courses}>
            {registeredTracks.map((id) => {
              const meta = TRACK_META[id];
              const stat = trackStats[id];
              if (!meta || !stat) return null;
              return (
                <Link
                  key={id}
                  to={`/track/${id}`}
                  className={`${styles.course} glow`}
                  data-tint
                  style={{ '--tint': meta.accent } as CSSProperties}
                  onPointerMove={trackPointer}
                >
                  <CourseIcon trackId={id} />
                  <div className={styles.courseText}>
                    <h3 className={styles.courseName}>{meta.label}</h3>
                    <p className={styles.courseSubtitle}>{meta.subtitle}</p>
                    <span className={styles.courseSource}>Source: {meta.source}</span>
                  </div>
                  <div className={styles.courseFoot}>
                    <Lane percent={stat.percent} color={meta.accent} />
                    <span className={`${styles.courseCount} mono`}>
                      {stat.solved}/{stat.total}
                    </span>
                    <span className={styles.courseCta}>
                      {stat.solved > 0 ? 'Continue' : 'Start'}
                      <ArrowRight size={15} />
                    </span>
                  </div>
                </Link>
              );
            })}
          </div>
        </section>
      )}

      {/* Available Curriculums Section */}
      {TRACK_ORDER.some((id) => !registeredTracks.includes(id)) && (
        <section className={styles.curriculumSection}>
          <div className={styles.sectionHeader}>
            <div className={styles.sectionTitleRow}>
              <h2 className={styles.sectionTitle}>
                {registeredTracks.length === 0 ? 'Choose Your Curriculum' : 'Available Curriculums'}
              </h2>
              <span className={styles.sectionCountBadge}>
                {TRACK_ORDER.length - registeredTracks.length} available
              </span>
            </div>
          </div>
          <p className={styles.sectionDesc}>
            Register for a track to unlock its problem list, video solutions, AI tutoring, and personal analytics.
          </p>

          <div className={styles.courses}>
            {TRACK_ORDER.filter((id) => !registeredTracks.includes(id)).map((id) => {
              const meta = TRACK_META[id];
              const stat = trackStats[id];
              if (!meta || !stat) return null;
              return (
                <div
                  key={id}
                  className={`${styles.course} glow`}
                  data-tint
                  style={{ '--tint': meta.accent } as CSSProperties}
                  onPointerMove={trackPointer}
                >
                  <CourseIcon trackId={id} />
                  <div className={styles.courseText}>
                    <h3 className={styles.courseName}>{meta.label}</h3>
                    <p className={styles.courseSubtitle}>{meta.subtitle}</p>
                    <span className={styles.courseSource}>Source: {meta.source}</span>
                  </div>
                  <div className={styles.courseFoot}>
                    <span className={styles.courseTotal}>{stat.total} problems</span>
                    <button type="button" className={styles.register} onClick={() => registerTrack(id)}>
                      <Plus size={14} /> Register
                    </button>
                  </div>
                </div>
              );
            })}
          </div>
        </section>
      )}
      </div>
    </>
  );
}
