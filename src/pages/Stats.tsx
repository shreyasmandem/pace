import { useState, useEffect, useMemo } from 'react';
import { todayDateKey } from '../lib/date';
import { useDayKey } from '../lib/useDayKey';
import { createPortal } from 'react-dom';
import { Link } from 'react-router-dom';
import {
  Flame,
  Trophy,
  Zap,
  LogIn,
  CheckCircle2,
  Medal,
  Crown,
  LayoutGrid,
  BarChart3,
  X,
  ArrowRight,
  AlertTriangle,
  Copy,
  Check,
  Award,
  RotateCw,
  Trash2,
  Target,
  TrendingUp,
  Sparkles,
} from 'lucide-react';
import { TRACK_META, ALL_TRACKS } from '../data';
import { useAggregateStat, useTrackStats, useVisibleTracks } from '../hooks/useTrackStats';
import { usePaceStore, currentStreak } from '../state/store';
import { getDueReviewIds } from '../lib/spacedRepetition';
import { computeReadinessReport } from '../lib/readiness';
import { useAuthUser } from '../hooks/useAuth';
import { signInWithGoogle } from '../lib/firebase';
import {
  subscribeLeaderboard,
  longestStreak,
  calculateWeeklySolves,
  calculateTier,
  type LeaderboardEntry,
  type LeaderboardError,
} from '../lib/leaderboard';
import { isPaceAdmin, isGhostModeEnabled } from '../lib/admin';
import Lane from '../components/Lane';
import InteractiveHeatmap from '../components/InteractiveHeatmap';
import AchievementBadges from '../components/AchievementBadges';
import CountUp from '../components/CountUp';
import Avatar from '../components/Avatar';
import styles from './Stats.module.css';

export default function Stats() {
  const { user } = useAuthUser();
  const aggregate = useAggregateStat();
  const trackStats = useTrackStats();
  const { visibleRegisteredTracks: registeredTracks } = useVisibleTracks();

  const progress = usePaceStore((s) => s.progress || {});
  const solveLog = usePaceStore((s) => s.solveLog || {});
  const reviews = usePaceStore((s) => s.reviews || {});
  const mockHistory = usePaceStore((s) => s.mockHistory || []);
  const deleteMockScorecard = usePaceStore((s) => s.deleteMockScorecard);
  const dueReviewCount = useMemo(() => getDueReviewIds(reviews).length, [reviews]);
  const totalReviewedCount = Object.keys(reviews).length;
  const hireRate = useMemo(() => {
    if (mockHistory.length === 0) return null;
    const hires = mockHistory.filter(
      (m) => m.hiringSignal === 'Strong Hire' || m.hiringSignal === 'Hire'
    ).length;
    return Math.round((hires / mockHistory.length) * 100);
  }, [mockHistory]);

  useDayKey(); // re-render at midnight so streaks/today-state never go stale
  const streak = currentStreak(solveLog);
  const readiness = useMemo(
    () =>
      computeReadinessReport({
        registeredTracks,
        progress,
        reviews,
        solveLog,
        mockHistory,
        streak,
      }),
    [registeredTracks, progress, reviews, solveLog, mockHistory, streak]
  );
  const maxStreak = longestStreak(solveLog);
  const solvedToday = (solveLog[todayDateKey()] || 0) > 0;
  const weeklySolves = calculateWeeklySolves(solveLog);
  const activeDaysCount = Object.keys(solveLog).filter(
    (k) => (solveLog[k] || 0) > 0
  ).length;

  // View mode: 'progress' | 'leaderboard' | 'both'
  const [viewMode, setViewMode] = useState<'progress' | 'leaderboard' | 'both'>(
    'both'
  );

  // Leaderboard tab state: 'solvedCount' | 'streak' | 'weeklyCount'
  const [leaderboardTab, setLeaderboardTab] = useState<
    'solvedCount' | 'streak' | 'weeklyCount'
  >('solvedCount');
  const [leaderboard, setLeaderboard] = useState<LeaderboardEntry[]>([]);
  const [leaderboardError, setLeaderboardError] = useState<LeaderboardError | null>(null);
  const [copiedRules, setCopiedRules] = useState(false);
  const [signingIn, setSigningIn] = useState(false);

  // Inspect competitor modal state
  const [inspectEntry, setInspectEntry] = useState<LeaderboardEntry | null>(null);
  const [ghostMode, setGhostMode] = useState<boolean>(() => isGhostModeEnabled());

  useEffect(() => {
    function handleGhostChange(e: Event) {
      const customEvent = e as CustomEvent<{ enabled: boolean }>;
      if (customEvent.detail && typeof customEvent.detail.enabled === 'boolean') {
        setGhostMode(customEvent.detail.enabled);
      } else {
        setGhostMode(isGhostModeEnabled());
      }
    }
    window.addEventListener('pace-ghost-mode-change', handleGhostChange);
    return () => window.removeEventListener('pace-ghost-mode-change', handleGhostChange);
  }, []);

  // Difficulty breakdown across registered tracks
  const diffBreakdown = useMemo(() => {
    let easySolved = 0,
      easyTotal = 0;
    let medSolved = 0,
      medTotal = 0;
    let hardSolved = 0,
      hardTotal = 0;

    for (const trackId of registeredTracks) {
      const track = ALL_TRACKS[trackId];
      if (!track) continue;
      for (const group of track.groups) {
        for (const p of group.problems) {
          const diff = p.difficulty?.toLowerCase();
          const isSolved = progress[p.id];
          if (diff === 'easy') {
            easyTotal++;
            if (isSolved) easySolved++;
          } else if (diff === 'medium') {
            medTotal++;
            if (isSolved) medSolved++;
          } else if (diff === 'hard') {
            hardTotal++;
            if (isSolved) hardSolved++;
          }
        }
      }
    }

    return {
      easy: {
        solved: easySolved,
        total: easyTotal,
        pct: easyTotal ? Math.round((easySolved / easyTotal) * 100) : 0,
      },
      medium: {
        solved: medSolved,
        total: medTotal,
        pct: medTotal ? Math.round((medSolved / medTotal) * 100) : 0,
      },
      hard: {
        solved: hardSolved,
        total: hardTotal,
        pct: hardTotal ? Math.round((hardSolved / hardTotal) * 100) : 0,
      },
    };
  }, [progress, registeredTracks]);

  const totalSolvedAll = useMemo(
    () => Object.values(progress).filter(Boolean).length,
    [progress]
  );

  // Current user object for leaderboard (standardized across sync.ts, Home, Settings, Stats)
  const currentUserObj = useMemo(() => {
    if (!user) return undefined;
    const isGhost = isPaceAdmin(user) && ghostMode;
    return {
      uid: user.uid,
      displayName:
        user.displayName || (user.email ? user.email.split('@')[0] : 'You'),
      photoURL: user.photoURL || undefined,
      solvedCount: isGhost ? 0 : totalSolvedAll,
      streak: isGhost ? 0 : streak,
      weeklyCount: isGhost ? 0 : weeklySolves,
      activeDays: isGhost ? 0 : activeDaysCount,
    };
  }, [user, totalSolvedAll, streak, weeklySolves, activeDaysCount, ghostMode]);

  // Subscribe to real-time leaderboard entries from Firestore
  useEffect(() => {
    const unsubscribe = subscribeLeaderboard(
      leaderboardTab,
      currentUserObj,
      (data, err) => {
        setLeaderboard(data);
        setLeaderboardError(err);
      }
    );
    return () => {
      unsubscribe();
    };
  }, [leaderboardTab, currentUserObj]);

  const currentUserEntry = leaderboard.find((e) => e.isCurrentUser);
  const userRank = currentUserEntry?.rank ?? null;
  const userTier = calculateTier(aggregate.solved);

  // Next user to overtake for motivation
  const nextTargetEntry =
    userRank && userRank > 1 ? leaderboard[userRank - 2] : null;

  const handleSignIn = async () => {
    setSigningIn(true);
    try {
      await signInWithGoogle();
    } catch (err) {
      console.warn('Google sign-in error:', err);
    } finally {
      setSigningIn(false);
    }
  };

  // Real podium top 3 only when 3 or more real competitors exist
  const podiumTop3 = leaderboard.length >= 3 ? leaderboard.slice(0, 3) : [];
  const tableRows = leaderboard.length >= 3 ? leaderboard.slice(3) : leaderboard;

  return (
    <div className={styles.page}>
      <header className={styles.hero}>
        <div className={styles.heroText}>
          <h1 className={styles.heading}>Progress, Streaks &amp; Leaderboard</h1>
          <p className={styles.sub}>
            Real-time performance analytics, solve consistency, and global community
            rankings. Compete with everyone who joins Pace.
          </p>
        </div>

        {/* View Mode Switcher */}
        <div className={styles.viewModeToggle}>
          <button
            className={`${styles.viewModeBtn} ${
              viewMode === 'progress' ? styles.viewModeBtnActive : ''
            }`}
            onClick={() => setViewMode('progress')}
          >
            <BarChart3 size={15} />
            <span>My Progress</span>
          </button>
          <button
            className={`${styles.viewModeBtn} ${
              viewMode === 'leaderboard' ? styles.viewModeBtnActive : ''
            }`}
            onClick={() => setViewMode('leaderboard')}
          >
            <Trophy size={15} />
            <span>Leaderboard</span>
            {userRank && (
              <span className={styles.modeBadge}>#{userRank}</span>
            )}
          </button>
          <button
            className={`${styles.viewModeBtn} ${
              viewMode === 'both' ? styles.viewModeBtnActive : ''
            }`}
            onClick={() => setViewMode('both')}
          >
            <LayoutGrid size={15} />
            <span>Unified</span>
          </button>
        </div>
      </header>

      {/* Metrics Overview Strip */}
      <section className={styles.metricsGrid}>
        <div className={styles.metricCard} onClick={() => setViewMode('progress')}>
          <div className={styles.metricTop}>
            <span>Total Solved</span>
            <CheckCircle2 size={15} color="var(--difficulty-easy)" />
          </div>
          <span className={styles.metricValue}>
            <CountUp value={aggregate.solved} />
          </span>
          <span className={styles.metricSub}>
            {Math.round(aggregate.percent)}% of {aggregate.total} curriculum problems
          </span>
        </div>

        <div className={styles.metricCard} onClick={() => setViewMode('progress')}>
          <div className={styles.metricTop}>
            <span>Active Streak</span>
            <Flame
              size={15}
              color={streak > 0 ? 'var(--accent)' : 'var(--text-tertiary)'}
            />
          </div>
          <span className={styles.metricValue}>
            <CountUp value={streak} /> <span style={{ fontSize: '1rem' }}>{streak === 1 ? 'day' : 'days'}</span>
          </span>
          <span className={styles.metricSub}>
            {solvedToday
              ? "Today's solve is in."
              : streak > 0
                ? 'Solve one today to keep it going'
                : 'Solve a problem to start one'}
          </span>
        </div>

        <div className={styles.metricCard} onClick={() => setViewMode('progress')}>
          <div className={styles.metricTop}>
            <span>All-Time Longest</span>
            <Zap size={15} color="#f0b429" />
          </div>
          <span className={styles.metricValue}>
            <CountUp value={maxStreak} /> <span style={{ fontSize: '1rem' }}>{maxStreak === 1 ? 'day' : 'days'}</span>
          </span>
          <span className={styles.metricSub}>Your personal record run</span>
        </div>

        <div
          className={styles.metricCard}
          onClick={() => setViewMode('leaderboard')}
          title="Click to view full Leaderboard"
        >
          <div className={styles.metricTop}>
            <span>Global Standing</span>
            <Trophy size={15} color="var(--accent)" />
          </div>
          <span className={styles.metricValue}>
            {userRank ? `#${userRank}` : 'Unranked'}
          </span>
          <span className={styles.metricSub}>
            {user ? 'View Community Rankings →' : 'Sign in to claim rank →'}
          </span>
        </div>
      </section>

      {/* Integrated Leaderboard Snapshot inside Progress View */}
      {(viewMode === 'progress' || viewMode === 'both') && (
        <section className={styles.progressLeaderboardCard}>
          <div className={styles.plLeft}>
            <div className={styles.plRankMedal}>
              {userRank && userRank <= 3
                ? userRank === 1
                  ? '👑'
                  : userRank === 2
                  ? '🥈'
                  : '🥉'
                : '🏆'}
            </div>
            <div className={styles.plInfo}>
              <div className={styles.plTitleRow}>
                <span className={styles.plTitle}>Community Standing</span>
                <span className={styles.plRankTag}>
                  {userRank ? `Rank #${userRank}` : 'Unregistered'}
                </span>
                <span
                  style={{
                    fontSize: '0.75rem',
                    fontWeight: 600,
                    color: userTier.color,
                  }}
                >
                  {userTier.tier} Tier
                </span>
              </div>
              <span className={styles.plSub}>
                {nextTargetEntry ? (
                  <span>
                    <strong>
                      {leaderboardTab === 'streak'
                        ? `${Math.max(1, nextTargetEntry.streak - streak + 1)} more days in a row`
                        : leaderboardTab === 'weeklyCount'
                        ? `${Math.max(1, nextTargetEntry.weeklyCount - weeklySolves + 1)} more this week`
                        : `${Math.max(1, nextTargetEntry.solvedCount - totalSolvedAll + 1)} more problems`}
                    </strong>{' '}
                    and you pass {nextTargetEntry.displayName} (#{nextTargetEntry.rank}).
                  </span>
                ) : user ? (
                  "You're first on the Pace leaderboard."
                ) : (
                  'Sign in with Google to publish your score and compete with registered solvers.'
                )}
              </span>
            </div>
          </div>

          <button
            className={styles.plActionBtn}
            onClick={() => setViewMode('leaderboard')}
          >
            <span>View Full Leaderboard</span>
            <ArrowRight size={14} />
          </button>
        </section>
      )}

      {/* Global Community Leaderboard Section */}
      {(viewMode === 'leaderboard' || viewMode === 'both') && (
        <section className={styles.leaderboardSection}>
          <div className={styles.leaderboardHeader}>
            <div className={styles.leaderboardTitleGroup}>
              <span className={styles.livePulseDot} />
              <h2 className={styles.leaderboardTitle}>Global Leaderboard</h2>
            </div>

            <div className={styles.tabs}>
              <button
                className={`${styles.tabBtn} ${
                  leaderboardTab === 'solvedCount' ? styles.tabBtnActive : ''
                }`}
                onClick={() => setLeaderboardTab('solvedCount')}
              >
                <Trophy size={13} />
                <span>Top Solvers</span>
              </button>

              <button
                className={`${styles.tabBtn} ${
                  leaderboardTab === 'streak' ? styles.tabBtnActive : ''
                }`}
                onClick={() => setLeaderboardTab('streak')}
              >
                <Flame size={13} />
                <span>Streak Masters</span>
              </button>

              <button
                className={`${styles.tabBtn} ${
                  leaderboardTab === 'weeklyCount' ? styles.tabBtnActive : ''
                }`}
                onClick={() => setLeaderboardTab('weeklyCount')}
              >
                <Zap size={13} />
                <span>Weekly Sprint</span>
              </button>
            </div>
          </div>

          {leaderboardError?.code === 'permission-denied' && (
            <div className={styles.rulesNoticeCard}>
              <div className={styles.rulesNoticeHeader}>
                <AlertTriangle size={16} color="var(--accent)" />
                <strong>Firestore Rules Setup Required for Community Leaderboard</strong>
              </div>
              <p className={styles.rulesNoticeText}>
                Firestore security rules currently block public access to the <code>/leaderboard</code> collection. To allow all registered community members to see each other on this leaderboard:
              </p>
              <ol className={styles.rulesNoticeList}>
                <li>
                  Open your{' '}
                  <a
                    href="https://console.firebase.google.com/project/pace-dsa-tracker/firestore/rules"
                    target="_blank"
                    rel="noopener noreferrer"
                  >
                    Firebase Console → Firestore Database → Rules
                  </a>.
                </li>
                <li>
                  Paste the rules configuration below and click <strong>Publish</strong>:
                </li>
              </ol>
              <pre className={styles.rulesNoticeCode}>
{`rules_version = '2';
service cloud.firestore {
  match /databases/{database}/documents {
    match /users/{userId} {
      allow read, write: if request.auth != null && request.auth.uid == userId;
    }
    match /leaderboard/{userId} {
      allow read: if true;
      allow write: if request.auth != null && request.auth.uid == userId;
    }
  }
}`}
              </pre>
              <button
                className={styles.copyRulesBtn}
                onClick={() => {
                  navigator.clipboard.writeText(`rules_version = '2';
service cloud.firestore {
  match /databases/{database}/documents {
    match /users/{userId} {
      allow read, write: if request.auth != null && request.auth.uid == userId;
    }
    match /leaderboard/{userId} {
      allow read: if true;
      allow write: if request.auth != null && request.auth.uid == userId;
    }
  }
}`);
                  setCopiedRules(true);
                  setTimeout(() => setCopiedRules(false), 2500);
                }}
              >
                {copiedRules ? (
                  <>
                    <Check size={14} />
                    <span>Copied Rules to Clipboard!</span>
                  </>
                ) : (
                  <>
                    <Copy size={14} />
                    <span>Copy Firestore Rules</span>
                  </>
                )}
              </button>
            </div>
          )}

          {/* Top 3 Podium */}
          {podiumTop3.length >= 3 && (
            <div className={styles.podiumGrid}>
              {/* Rank 2 - Silver */}
              <div
                className={`${styles.podiumCard} ${styles.podium2}`}
                onClick={() => setInspectEntry(podiumTop3[1])}
              >
                <div className={styles.podiumCrown}>🥈</div>
                <div className={styles.avatarWrap}>
                  <Avatar
                    src={podiumTop3[1].photoURL}
                    name={podiumTop3[1].displayName}
                    className={styles.avatarImg}
                  />
                </div>
                <span className={styles.podiumName}>
                  {podiumTop3[1].displayName}
                  {podiumTop3[1].isCurrentUser && ' (You)'}
                </span>
                <span className={styles.podiumScore}>
                  {leaderboardTab === 'streak'
                    ? `${podiumTop3[1].streak}d`
                    : leaderboardTab === 'weeklyCount'
                    ? podiumTop3[1].weeklyCount
                    : podiumTop3[1].solvedCount}
                </span>
                <span className={styles.podiumScoreLabel}>
                  {leaderboardTab === 'streak'
                    ? 'Active Streak'
                    : leaderboardTab === 'weeklyCount'
                    ? 'Solved this week'
                    : 'Problems Solved'}
                </span>
                <div className={styles.podiumStreak}>
                  <Flame size={12} />
                  <span>{podiumTop3[1].streak} day streak</span>
                </div>
              </div>

              {/* Rank 1 - Gold */}
              <div
                className={`${styles.podiumCard} ${styles.podium1}`}
                onClick={() => setInspectEntry(podiumTop3[0])}
              >
                <div className={styles.podiumCrown}>👑</div>
                <div className={styles.avatarWrap}>
                  <Avatar
                    src={podiumTop3[0].photoURL}
                    name={podiumTop3[0].displayName}
                    className={styles.avatarImg}
                  />
                </div>
                <span className={styles.podiumName}>
                  {podiumTop3[0].displayName}
                  {podiumTop3[0].isCurrentUser && ' (You)'}
                </span>
                <span className={styles.podiumScore}>
                  {leaderboardTab === 'streak'
                    ? `${podiumTop3[0].streak}d`
                    : leaderboardTab === 'weeklyCount'
                    ? podiumTop3[0].weeklyCount
                    : podiumTop3[0].solvedCount}
                </span>
                <span className={styles.podiumScoreLabel}>
                  {leaderboardTab === 'streak'
                    ? 'Active Streak'
                    : leaderboardTab === 'weeklyCount'
                    ? 'Solved this week'
                    : 'Problems Solved'}
                </span>
                <div className={styles.podiumStreak}>
                  <Flame size={12} />
                  <span>{podiumTop3[0].streak} day streak</span>
                </div>
              </div>

              {/* Rank 3 - Bronze */}
              <div
                className={`${styles.podiumCard} ${styles.podium3}`}
                onClick={() => setInspectEntry(podiumTop3[2])}
              >
                <div className={styles.podiumCrown}>🥉</div>
                <div className={styles.avatarWrap}>
                  <Avatar
                    src={podiumTop3[2].photoURL}
                    name={podiumTop3[2].displayName}
                    className={styles.avatarImg}
                  />
                </div>
                <span className={styles.podiumName}>
                  {podiumTop3[2].displayName}
                  {podiumTop3[2].isCurrentUser && ' (You)'}
                </span>
                <span className={styles.podiumScore}>
                  {leaderboardTab === 'streak'
                    ? `${podiumTop3[2].streak}d`
                    : leaderboardTab === 'weeklyCount'
                    ? podiumTop3[2].weeklyCount
                    : podiumTop3[2].solvedCount}
                </span>
                <span className={styles.podiumScoreLabel}>
                  {leaderboardTab === 'streak'
                    ? 'Active Streak'
                    : leaderboardTab === 'weeklyCount'
                    ? 'Solved this week'
                    : 'Problems Solved'}
                </span>
                <div className={styles.podiumStreak}>
                  <Flame size={12} />
                  <span>{podiumTop3[2].streak} day streak</span>
                </div>
              </div>
            </div>
          )}

          {leaderboard.length === 0 && (
            <div style={{ textAlign: 'center', padding: '40px 16px', color: 'var(--text-secondary)' }}>
              <Crown size={32} color="var(--accent)" style={{ marginBottom: '8px' }} />
              <h3 style={{ fontSize: '1.1rem', color: 'var(--text-primary)', marginBottom: '4px' }}>
                No Competitors Yet
              </h3>
              <p style={{ fontSize: '0.85rem', color: 'var(--text-tertiary)', maxWidth: '42ch', margin: '0 auto 16px' }}>
                Be the first to sign in with your Google account and claim Rank #1 on the Pace leaderboard!
              </p>
              {!user && (
                <button className={styles.signInBtn} onClick={handleSignIn} disabled={signingIn}>
                  <LogIn size={14} />
                  <span>{signingIn ? 'Signing in...' : 'Sign in with Google'}</span>
                </button>
              )}
            </div>
          )}

          {/* Table rows */}
          {tableRows.length > 0 && (
            <div className={styles.leaderboardTable}>
              <div className={styles.rowHeader}>
                <span>Rank</span>
                <span>Solver</span>
                <span className={styles.tierCell}>Tier</span>
                <span className={styles.streakCell}>Streak</span>
                <span style={{ textAlign: 'right' }}>
                  {leaderboardTab === 'streak'
                    ? 'Streak'
                    : leaderboardTab === 'weeklyCount'
                    ? 'Weekly'
                    : 'Solved'}
                </span>
              </div>

              {tableRows.map((entry) => {
              const tierMeta = calculateTier(entry.solvedCount);
              const isMe = entry.isCurrentUser;
              const primaryScore =
                leaderboardTab === 'streak'
                  ? `${entry.streak}d`
                  : leaderboardTab === 'weeklyCount'
                  ? entry.weeklyCount
                  : entry.solvedCount;

              return (
                <div
                  key={entry.uid}
                  className={`${styles.leaderboardRow} ${
                    isMe ? styles.rowCurrentUser : ''
                  }`}
                  onClick={() => setInspectEntry(entry)}
                  title="Click to view solver details"
                >
                  <span className={styles.rankBadge}>
                    {entry.rank && entry.rank <= 3 ? (
                      entry.rank === 1 ? '🥇' : entry.rank === 2 ? '🥈' : '🥉'
                    ) : (
                      `#${entry.rank}`
                    )}
                  </span>

                  <div className={styles.solverCell}>
                    <div className={styles.userAvatarSm}>
                      <Avatar
                        src={entry.photoURL}
                        name={entry.displayName}
                        className={styles.avatarImg}
                      />
                    </div>
                    <div className={styles.solverInfo}>
                      <span className={styles.solverName}>
                        {entry.displayName}
                      </span>
                      {isMe && (
                        <span className={styles.youBadge}>
                          {isPaceAdmin(user) && ghostMode ? 'You (Ghost)' : 'You'}
                        </span>
                      )}
                    </div>
                  </div>

                  <div className={styles.tierCell}>
                    <span
                      className={styles.tierPill}
                      style={{ color: tierMeta.color, background: tierMeta.bg }}
                    >
                      {tierMeta.tier}
                    </span>
                  </div>

                  <div className={styles.streakCell}>
                    <Flame
                      size={13}
                      color={
                        entry.streak > 0 ? 'var(--accent)' : 'var(--text-tertiary)'
                      }
                    />
                    <span>{entry.streak}d</span>
                  </div>

                  <span className={styles.scoreCell}>{primaryScore}</span>
                </div>
              );
            })}
          </div>
          )}

          {/* Personal Rank / Join Banner */}
          <div className={styles.personalBanner}>
            <div className={styles.personalLeft}>
              <div className={styles.personalRankIcon}>
                {user ? (
                  isPaceAdmin(user) && ghostMode ? (
                    '👻'
                  ) : userRank && userRank <= 3 ? (
                    userRank === 1 ? '👑' : userRank === 2 ? '🥈' : '🥉'
                  ) : (
                    <Medal size={20} color="var(--accent)" />
                  )
                ) : (
                  <Crown size={20} color="var(--accent)" />
                )}
              </div>
              <div className={styles.personalText}>
                <span className={styles.personalTitle}>
                  {user
                    ? isPaceAdmin(user) && ghostMode
                      ? 'Ghost Mode Active'
                      : userRank
                      ? `You're #${userRank} on Pace`
                      : 'Working out your rank…'
                    : 'See where you stand'}
                </span>
                <span className={styles.personalSub}>
                  {user ? (
                    isPaceAdmin(user) && ghostMode ? (
                      <span>
                        <strong>Ghost Mode active.</strong> Your solves and streak are hidden from the community leaderboard and display as zero.
                      </span>
                    ) : nextTargetEntry ? (
                      <span>
                        <strong>
                          {leaderboardTab === 'streak'
                            ? `${Math.max(1, nextTargetEntry.streak - streak + 1)} more days in a row`
                            : leaderboardTab === 'weeklyCount'
                            ? `${Math.max(1, nextTargetEntry.weeklyCount - weeklySolves + 1)} more this week`
                            : `${Math.max(1, nextTargetEntry.solvedCount - totalSolvedAll + 1)} more problems`}
                        </strong>{' '}
                        and you pass {nextTargetEntry.displayName} (#{nextTargetEntry.rank}).
                      </span>
                    ) : (
                      "You're first. Everyone else is chasing you now."
                    )
                  ) : (
                    'Sign in with Google to put your solves on the leaderboard.'
                  )}
                </span>
              </div>
            </div>

            {!user && (
              <button
                className={styles.signInBtn}
                onClick={handleSignIn}
                disabled={signingIn}
              >
                <LogIn size={14} />
                <span>{signingIn ? 'Signing in...' : 'Sign in with Google'}</span>
              </button>
            )}
          </div>
        </section>
      )}

      {/* Difficulty Breakdown */}
      {(viewMode === 'progress' || viewMode === 'both') && (
        <section className={styles.diffSection}>
          <div className={styles.diffHeader}>
            <span className={styles.diffTitle}>Curriculum Mastery by Difficulty</span>
            <span style={{ fontSize: '0.75rem', color: 'var(--text-tertiary)' }}>
              {registeredTracks.length > 0
                ? `Across your ${registeredTracks.length} registered track${registeredTracks.length > 1 ? 's' : ''}`
                : 'No tracks registered'}
            </span>
          </div>

          <div className={styles.diffGrid}>
            <div className={styles.diffCard}>
              <div className={styles.diffCardTop}>
                <span
                  className={styles.diffCardName}
                  style={{ color: 'var(--difficulty-easy)' }}
                >
                  Easy
                </span>
                <span className={styles.diffCardValue}>
                  {diffBreakdown.easy.solved}/{diffBreakdown.easy.total}
                </span>
              </div>
              <div className={styles.diffBarTrack}>
                <div
                  className={`${styles.diffBarFill} ${styles.easyFill}`}
                  style={{ width: `${diffBreakdown.easy.pct}%` }}
                />
              </div>
              <span style={{ fontSize: '0.7rem', color: 'var(--text-tertiary)' }}>
                {diffBreakdown.easy.pct}% completed
              </span>
            </div>

            <div className={styles.diffCard}>
              <div className={styles.diffCardTop}>
                <span
                  className={styles.diffCardName}
                  style={{ color: 'var(--difficulty-medium)' }}
                >
                  Medium
                </span>
                <span className={styles.diffCardValue}>
                  {diffBreakdown.medium.solved}/{diffBreakdown.medium.total}
                </span>
              </div>
              <div className={styles.diffBarTrack}>
                <div
                  className={`${styles.diffBarFill} ${styles.mediumFill}`}
                  style={{ width: `${diffBreakdown.medium.pct}%` }}
                />
              </div>
              <span style={{ fontSize: '0.7rem', color: 'var(--text-tertiary)' }}>
                {diffBreakdown.medium.pct}% completed
              </span>
            </div>

            <div className={styles.diffCard}>
              <div className={styles.diffCardTop}>
                <span
                  className={styles.diffCardName}
                  style={{ color: 'var(--difficulty-hard)' }}
                >
                  Hard
                </span>
                <span className={styles.diffCardValue}>
                  {diffBreakdown.hard.solved}/{diffBreakdown.hard.total}
                </span>
              </div>
              <div className={styles.diffBarTrack}>
                <div
                  className={`${styles.diffBarFill} ${styles.hardFill}`}
                  style={{ width: `${diffBreakdown.hard.pct}%` }}
                />
              </div>
              <span style={{ fontSize: '0.7rem', color: 'var(--text-tertiary)' }}>
                {diffBreakdown.hard.pct}% completed
              </span>
            </div>
          </div>
        </section>
      )}

      {/* Interactive Heatmap */}
      {(viewMode === 'progress' || viewMode === 'both') && (
        <InteractiveHeatmap solveLog={solveLog} />
      )}

      {/* Achievement & Milestones Badges */}
      {(viewMode === 'progress' || viewMode === 'both') && (
        <AchievementBadges
          solvedCount={aggregate.solved}
          streak={streak}
          maxStreak={maxStreak}
          solveLog={solveLog}
          userRank={userRank}
        />
      )}

      {/* Weakness Radar & Interview Readiness Score */}
      {(viewMode === 'progress' || viewMode === 'both') && (
        <section className={styles.radarBlock}>
          <div className={styles.readinessHeader}>
            <div className={styles.readinessTitleRow}>
              <Target size={17} color="var(--accent)" />
              <h2 className={styles.blockTitle} style={{ margin: 0 }}>
                Interview Readiness &amp; Weakness Radar
              </h2>
            </div>
            <Link to="/planner?smart=weakness" className={styles.weaknessPlanBtn}>
              <Sparkles size={13} />
              <span>Auto-Plan Weak Topics →</span>
            </Link>
          </div>

          <div className={styles.radarHeroCard}>
            <div className={styles.scoreGaugeWrap}>
              <div
                className={styles.scoreGauge}
                style={{
                  background: `conic-gradient(var(--accent) ${readiness.overallScore * 3.6}deg, var(--surface-hover) 0deg)`,
                }}
              >
                <div className={styles.scoreGaugeInner}>
                  <span className={`${styles.scoreNum} numeric`}>{readiness.overallScore}</span>
                  <span className={styles.scoreOutOf}>/ 100</span>
                </div>
              </div>
              <span className={styles.scoreLabel}>{readiness.label}</span>
            </div>

            <div className={styles.pillarGrid}>
              {[
                { label: 'Curriculum Coverage', val: readiness.pillars.coverage, weight: '45%' },
                { label: 'SM-2 Retention Health', val: readiness.pillars.retention, weight: '25%' },
                { label: '14-Day Consistency', val: readiness.pillars.consistency, weight: '15%' },
                { label: 'Mock Calibration', val: readiness.pillars.mocks, weight: '15%' },
              ].map((p) => (
                <div key={p.label} className={styles.pillarRow}>
                  <div className={styles.pillarTop}>
                    <span className={styles.pillarName}>
                      {p.label} <small>({p.weight})</small>
                    </span>
                    <span className={`${styles.pillarVal} mono`}>{p.val}%</span>
                  </div>
                  <div className={styles.diffBarTrack}>
                    <div
                      className={styles.pillarFill}
                      style={{ width: `${p.val}%` }}
                    />
                  </div>
                </div>
              ))}
            </div>
          </div>

          {registeredTracks.length > 0 && (
            <div className={styles.radarCols}>
              <div className={styles.radarCol}>
                <div className={styles.radarColHead}>
                  <TrendingUp size={14} color="var(--difficulty-easy)" />
                  <span>Strongest Topics</span>
                </div>
                {readiness.strongest.length === 0 ? (
                  <p className={styles.radarEmpty}>
                    Solve and rate items to see your strongest areas light up here.
                  </p>
                ) : (
                  <div className={styles.radarTopicList}>
                    {readiness.strongest.map((t) => (
                      <Link
                        key={t.key}
                        to={`/track/${t.trackId}`}
                        className={styles.radarTopicRow}
                      >
                        <div className={styles.radarTopicTop}>
                          <span className={styles.radarTopicName} title={t.topicTitle}>
                            {t.shortTitle}
                          </span>
                          <span className={`${styles.radarScoreStrong} mono`}>
                            {t.masteryScore}%
                          </span>
                        </div>
                        <div className={styles.radarTopicSub}>
                          <span style={{ color: t.accent }}>{t.trackShortLabel}</span>
                          <span className="mono">
                            {t.solved}/{t.total} solved
                          </span>
                        </div>
                      </Link>
                    ))}
                  </div>
                )}
              </div>

              <div className={styles.radarCol}>
                <div className={styles.radarColHead}>
                  <Target size={14} color="var(--difficulty-hard)" />
                  <span>Focus Next (Weakest &amp; Due)</span>
                </div>
                {readiness.weakest.length === 0 ? (
                  <p className={styles.radarEmpty}>
                    Every enrolled topic is at 100% with zero shaky reviews!
                  </p>
                ) : (
                  <div className={styles.radarTopicList}>
                    {readiness.weakest.map((t) => (
                      <Link
                        key={t.key}
                        to={`/track/${t.trackId}`}
                        className={styles.radarTopicRow}
                      >
                        <div className={styles.radarTopicTop}>
                          <span className={styles.radarTopicName} title={t.topicTitle}>
                            {t.shortTitle}
                          </span>
                          <span className={`${styles.radarScoreWeak} mono`}>
                            {t.masteryScore}%
                          </span>
                        </div>
                        <div className={styles.radarTopicSub}>
                          <span style={{ color: t.accent }}>{t.trackShortLabel}</span>
                          <span className="mono">
                            {t.solved}/{t.total}
                            {t.dueCount > 0 ? ` · ${t.dueCount} due` : ''}
                            {t.shakyCount > 0 ? ` · ${t.shakyCount} shaky` : ''}
                          </span>
                        </div>
                      </Link>
                    ))}
                  </div>
                )}
              </div>
            </div>
          )}
        </section>
      )}

      {/* Spaced Repetition & Mock Interview Scorecards */}
      {(viewMode === 'progress' || viewMode === 'both') && (
        <section className={styles.readinessBlock}>
          <div className={styles.readinessHeader}>
            <div className={styles.readinessTitleRow}>
              <Award size={17} color="var(--accent)" />
              <h2 className={styles.blockTitle} style={{ margin: 0 }}>
                Retention &amp; Mock Interview Scorecards
              </h2>
            </div>
            <Link to="/review" className={styles.reviewJumpLink}>
              <RotateCw size={13} />
              <span>
                {dueReviewCount > 0 ? `Review ${dueReviewCount} due →` : 'Open Flashcard Studio →'}
              </span>
            </Link>
          </div>

          <div className={styles.readinessSummaryGrid}>
            <div className={styles.readinessStat}>
              <span className={styles.readinessStatLabel}>Spaced Reviews Due</span>
              <span className={styles.readinessStatVal}>{dueReviewCount}</span>
              <span className={styles.readinessStatSub}>
                {totalReviewedCount} total items scheduled in SM-2
              </span>
            </div>
            <div className={styles.readinessStat}>
              <span className={styles.readinessStatLabel}>Timed Mocks Completed</span>
              <span className={styles.readinessStatVal}>{mockHistory.length}</span>
              <span className={styles.readinessStatSub}>
                {hireRate !== null
                  ? `${hireRate}% Hire / Strong Hire rate`
                  : 'Run a timed mock in Pacer AI'}
              </span>
            </div>
          </div>

          {mockHistory.length > 0 ? (
            <div className={styles.mockList}>
              {mockHistory.slice(0, 8).map((card) => {
                const signalClass =
                  card.hiringSignal === 'Strong Hire' || card.hiringSignal === 'Hire'
                    ? styles.signalHire
                    : card.hiringSignal === 'Lean Hire'
                    ? styles.signalLean
                    : styles.signalNoHire;
                const modeLabel =
                  card.mode === 'behavioral'
                    ? 'Behavioral'
                    : card.mode === 'quant'
                    ? 'Quant & OA'
                    : card.mode === 'csfund'
                    ? 'CS Core'
                    : card.mode === 'mlcore'
                    ? 'ML & LLM'
                    : card.mode === 'aiml'
                    ? 'AI / ML SD'
                    : card.mode === 'sysdesign'
                    ? 'SysDesign'
                    : 'DSA';
                const minsUsed = Math.max(1, Math.round(card.durationSec / 60));
                const dateText = new Date(card.createdAt).toLocaleDateString(undefined, {
                  month: 'short',
                  day: 'numeric',
                });

                return (
                  <div key={card.id} className={styles.mockCard}>
                    <div className={styles.mockCardTop}>
                      <div className={styles.mockCardTitleWrap}>
                        <span className={styles.mockModeTag}>{modeLabel}</span>
                        <strong className={styles.mockCardTitle}>{card.title}</strong>
                      </div>
                      <div className={styles.mockCardRight}>
                        <span className={`${styles.signalPill} ${signalClass}`}>
                          {card.hiringSignal}
                        </span>
                        <span className={`${styles.mockMetaText} mono`}>
                          {minsUsed}m · {dateText}
                        </span>
                        <button
                          type="button"
                          className={styles.mockDeleteBtn}
                          onClick={() => deleteMockScorecard(card.id)}
                          title="Delete scorecard"
                          aria-label="Delete scorecard"
                        >
                          <Trash2 size={13} />
                        </button>
                      </div>
                    </div>

                    {card.scores.length > 0 && (
                      <div className={styles.mockDims}>
                        {card.scores.map((s) => (
                          <span key={s.label} className={styles.mockDimPill}>
                            <span>{s.label}</span>
                            <strong className="mono">{s.score}/5</strong>
                          </span>
                        ))}
                      </div>
                    )}

                    {card.summary && <p className={styles.mockSummary}>{card.summary}</p>}
                  </div>
                );
              })}
            </div>
          ) : (
            <div className={styles.mockEmpty}>
              Open any problem or topic in <strong>Pacer AI</strong>, click the{' '}
              <strong>Timer</strong> icon to start a 30/45/60-min timed mock, and click{' '}
              <strong>End &amp; Grade</strong> to log your hiring scorecard here.
            </div>
          )}
        </section>
      )}

      {/* By Track Progress Breakdown */}
      {(viewMode === 'progress' || viewMode === 'both') && (
        <section className={styles.trackBlock}>
          <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: 'var(--space-3)' }}>
            <h2 className={styles.blockTitle} style={{ margin: 0 }}>Registered Track Completion</h2>
            <Link to="/settings" style={{ fontSize: '0.78rem', color: 'var(--accent)', textDecoration: 'none' }}>
              Manage Tracks →
            </Link>
          </div>
          {registeredTracks.length === 0 ? (
            <div style={{ padding: '24px', textAlign: 'center', background: 'var(--surface)', borderRadius: 'var(--radius-md)', border: '1px solid var(--border-hairline)' }}>
              <p style={{ fontSize: '0.85rem', color: 'var(--text-secondary)', marginBottom: '12px' }}>
                You have not registered for any tracks yet. Register for a track to unlock your completion breakdown and progress analytics.
              </p>
              <Link to="/settings" style={{ display: 'inline-flex', alignItems: 'center', gap: '6px', fontSize: '0.82rem', fontWeight: 600, color: 'var(--accent)', textDecoration: 'none' }}>
                Register for Tracks <ArrowRight size={14} />
              </Link>
            </div>
          ) : (
            <div className={styles.trackList}>
              {registeredTracks.map((id) => {
                const meta = TRACK_META[id];
                const stat = trackStats[id];
                if (!meta || !stat) return null;
                return (
                  <Link
                    key={id}
                    to={`/track/${id}`}
                    className={styles.trackRow}
                    title={`Open ${meta.label}`}
                  >
                    <span className={styles.trackName}>{meta.shortLabel}</span>
                    <div className={styles.trackLaneWrap}>
                      <Lane percent={stat.percent} color={meta.accent} />
                    </div>
                    <span className={`${styles.trackFraction} mono`}>
                      {stat.solved}/{stat.total}
                    </span>
                    <span
                      style={{ fontSize: '0.75rem', color: 'var(--text-tertiary)' }}
                    >
                      {Math.round(stat.percent)}%
                    </span>
                  </Link>
                );
              })}
            </div>
          )}
        </section>
      )}

      {/* Competitor Comparison Modal (portaled to document.body above MobileNav/Sidebar) */}
      {inspectEntry &&
        typeof document !== 'undefined' &&
        createPortal(
          <div
            className={styles.modalOverlay}
            onClick={() => setInspectEntry(null)}
          >
            <div
              className={styles.modalContent}
              onClick={(e) => e.stopPropagation()}
            >
              <div className={styles.modalHeader}>
                <h3 className={styles.modalTitle}>Competitor Profile</h3>
                <button
                  className={styles.modalCloseBtn}
                  onClick={() => setInspectEntry(null)}
                >
                  <X size={18} />
                </button>
              </div>

              <div className={styles.modalBody}>
                <div className={styles.compareProfileTop}>
                  <div className={styles.compareAvatar}>
                    <Avatar
                      src={inspectEntry.photoURL}
                      name={inspectEntry.displayName}
                      className={styles.avatarImg}
                    />
                  </div>
                <div className={styles.compareDetails}>
                  <span className={styles.compareName}>
                    {inspectEntry.displayName}
                    {inspectEntry.isCurrentUser && ' (You)'}
                  </span>
                  <div className={styles.compareMeta}>
                    <span
                      className={styles.tierPill}
                      style={{
                        color: calculateTier(inspectEntry.solvedCount).color,
                        background: calculateTier(inspectEntry.solvedCount).bg,
                      }}
                    >
                      {calculateTier(inspectEntry.solvedCount).tier}
                    </span>
                    <span style={{ fontSize: '0.8rem', color: 'var(--text-secondary)' }}>
                      Rank #{inspectEntry.rank}
                    </span>
                  </div>
                </div>
              </div>

              <div className={styles.compareCardGrid}>
                <div className={styles.compareCard}>
                  <span className={styles.compareCardLabel}>Total Solved</span>
                  <span className={styles.compareCardVal}>
                    {inspectEntry.solvedCount}
                  </span>
                </div>
                <div className={styles.compareCard}>
                  <span className={styles.compareCardLabel}>Active Streak</span>
                  <span className={styles.compareCardVal}>
                    {inspectEntry.streak} days
                  </span>
                </div>
                <div className={styles.compareCard}>
                  <span className={styles.compareCardLabel}>Weekly Solves</span>
                  <span className={styles.compareCardVal}>
                    {inspectEntry.weeklyCount}
                  </span>
                </div>
                <div className={styles.compareCard}>
                  <span className={styles.compareCardLabel}>Active Days</span>
                  <span className={styles.compareCardVal}>
                    {inspectEntry.activeDays}
                  </span>
                </div>
              </div>

              <div className={styles.compareNudgeBox}>
                {inspectEntry.isCurrentUser ? (
                  <span>This is you. A solve a day keeps you climbing.</span>
                ) : totalSolvedAll >= inspectEntry.solvedCount ? (
                  <span>
                    You're ahead of {inspectEntry.displayName} by{' '}
                    <strong>
                      {totalSolvedAll - inspectEntry.solvedCount}{' '}
                      {totalSolvedAll - inspectEntry.solvedCount === 1 ? 'problem' : 'problems'}
                    </strong>
                    .
                  </span>
                ) : (
                  <span>
                    <strong>
                      {inspectEntry.solvedCount - totalSolvedAll} more{' '}
                      {inspectEntry.solvedCount - totalSolvedAll === 1 ? 'solve' : 'solves'}
                    </strong>{' '}
                    and you catch {inspectEntry.displayName}.
                  </span>
                )}
              </div>
            </div>
          </div>
        </div>,
          document.body
        )}
    </div>
  );
}
