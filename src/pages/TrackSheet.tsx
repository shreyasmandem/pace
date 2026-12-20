import { useCallback, useEffect, useMemo, useState, type CSSProperties } from 'react';
import { useParams, useSearchParams, Navigate, Link, useNavigate } from 'react-router-dom';
import { Check, Play, Plus, Search, Trash2 } from 'lucide-react';
import { getTopicNote, getTrack, TRACK_META, getCustomTrack } from '../data';
import { useDifficultyBreakdown, useTrackStats, useVisibleTracks } from '../hooks/useTrackStats';
import { usePaceStore } from '../state/store';
import { isReviewDue } from '../lib/spacedRepetition';
import type { TrackId, Problem } from '../types';
import Lane from '../components/Lane';
import TopicSection from '../components/TopicSection';
import AITutorDrawer from '../components/AITutorDrawer';
import ConfirmDialog from '../components/ConfirmDialog';
import CourseIcon from '../components/pixel/CourseIcon';
import CountUp from '../components/CountUp';
import Runner from '../components/pixel/Runner';
import styles from './TrackSheet.module.css';

const BASE_DIFFICULTIES = ['All', 'Easy', 'Medium', 'Hard'];
const STATUSES = ['All', 'Solved', 'Unsolved', 'Due'];

interface TutorSessionState {
  topicKey: string;
  topicId: string;
  topicTitle: string;
  problems: Problem[];
  currentProblem?: Problem | null;
}

export default function TrackSheet() {
  const { trackId } = useParams<{ trackId: string }>();
  const navigate = useNavigate();
  const [searchParams] = useSearchParams();
  const highlightId = searchParams.get('highlight');

  const [query, setQuery] = useState('');
  const [difficulty, setDifficulty] = useState('All');
  const [status, setStatus] = useState('All');
  const [tutorSession, setTutorSession] = useState<TutorSessionState | null>(null);
  const [confirmDeleteCustom, setConfirmDeleteCustom] = useState(false);

  // Reset filters when switching tracks
  useEffect(() => {
    setQuery('');
    setDifficulty('All');
    setStatus('All');
  }, [trackId]);

  const handleCloseTutor = useCallback(() => {
    setTutorSession(null);
  }, []);

  const progress = usePaceStore((s) => s.progress);
  const reviews = usePaceStore((s) => s.reviews || {});
  const customTracks = usePaceStore((s) => s.customTracks);
  const deleteCustomTrack = usePaceStore((s) => s.deleteCustomTrack);
  const { visibleRegisteredTracks: registeredTracks } = useVisibleTracks();
  const registerTrack = usePaceStore((s) => s.registerTrack);
  const stats = useTrackStats();
  const isValidTrack = Boolean(trackId && trackId in TRACK_META);
  const safeId = (isValidTrack ? trackId : 'a2z') as TrackId;
  const breakdown = useDifficultyBreakdown(safeId);
  const track = getTrack(safeId);

  const hasPractice = useMemo(
    () => track.groups.some((g) => g.problems.some((p) => p.difficulty === 'Practice')),
    [track.groups]
  );
  const difficulties = hasPractice ? [...BASE_DIFFICULTIES, 'Practice'] : BASE_DIFFICULTIES;

  const dueCount = useMemo(() => {
    let n = 0;
    for (const g of track.groups) {
      for (const p of g.problems) {
        if (isReviewDue(reviews[p.id])) n++;
      }
    }
    return n;
  }, [track.groups, reviews]);

  const filteredGroups = useMemo(() => {
    const q = query.trim().toLowerCase();
    return track.groups
      .map((group) => {
        const problems = group.problems.filter((p) => {
          if (q && !p.title.toLowerCase().includes(q)) return false;
          if (difficulty !== 'All' && p.difficulty !== difficulty) return false;
          const solved = !!progress[p.id];
          if (status === 'Solved' && !solved) return false;
          if (status === 'Unsolved' && solved) return false;
          if (status === 'Due' && !isReviewDue(reviews[p.id])) return false;
          return true;
        });
        return { ...group, problems };
      })
      .filter((g) => g.problems.length > 0);
  }, [track.groups, query, difficulty, status, progress, reviews]);

  if (!isValidTrack) {
    return <Navigate to="/" replace />;
  }

  const id = safeId;
  const meta = TRACK_META[id];
  const stat = stats[id] || { solved: 0, total: 0, percent: 0 };
  const isEnrolled = registeredTracks.includes(id);
  const customTrack = customTracks?.[id] || getCustomTrack(id);

  const tint = { '--tint': meta.accent } as CSSProperties;

  if (!isEnrolled) {
    return (
      <div className={styles.page} data-tint style={tint}>
        <header className={styles.hero}>
          <CourseIcon trackId={id} pixel={5} />
          <div className={styles.heroText}>
            <h1 className={styles.title}>{meta.label}</h1>
            <p className={styles.subtitle}>{meta.subtitle}</p>
            <a href={meta.sourceUrl} target="_blank" rel="noreferrer" className={styles.sourceLink}>
              Source curriculum: {meta.source} ↗
            </a>
          </div>
        </header>

        {/* Enrollment / Registration Gate */}
        <div className={styles.gateContainer}>
          <h2 className={styles.gateTitle}>Register to Unlock {meta.shortLabel}</h2>
          <p className={styles.gateDesc}>
            You haven't registered for this curriculum yet. Register now to unlock problem checklists,
            step-by-step topics, solution bookmarks, personal notes, Pacer AI mentor integration,
            and personalized progress analytics.
          </p>

          <div className={styles.gateFeatures}>
            <div className={styles.gateFeatureItem}>
              <span className={styles.gateFeatureLabel}>Curated Problems</span>
              <span className={styles.gateFeatureVal}>{stat.total} Questions</span>
            </div>
            <div className={styles.gateFeatureItem}>
              <span className={styles.gateFeatureLabel}>Core Topics</span>
              <span className={styles.gateFeatureVal}>{track.groups.length} Patterns</span>
            </div>
            <div className={styles.gateFeatureItem}>
              <span className={styles.gateFeatureLabel}>Curriculum Source</span>
              <span className={styles.gateFeatureVal}>{meta.source}</span>
            </div>
          </div>

          <button className={styles.registerCtaBtn} onClick={() => registerTrack(id)}>
            <Plus size={16} />
            <span>Register for {meta.shortLabel}</span>
          </button>
        </div>
      </div>
    );
  }

  return (
    <div className={styles.page} data-tint style={tint}>
      <header className={styles.hero}>
        <CourseIcon trackId={id} pixel={5} />
        <div className={styles.heroText}>
          <div className={styles.badgeRow}>
            <div className={styles.registeredBadge}>
              <Check size={12} />
              <span>{customTrack ? 'Personalized OA Track' : 'Registered Track'}</span>
            </div>
            {customTrack && (
              <button
                type="button"
                className={styles.deleteCustomBtn}
                onClick={() => setConfirmDeleteCustom(true)}
                title="Delete personalized OA track"
              >
                <Trash2 size={13} />
                <span>Delete Track</span>
              </button>
            )}
          </div>
          <h1 className={styles.title}>{meta.label}</h1>
          <p className={styles.subtitle}>{meta.subtitle}</p>
          <Link to={`/learn/${id}`} className={styles.learnBtn}>
            <Play size={14} fill="currentColor" />
            <span>{stat.solved > 0 ? 'Continue learning' : 'Start learning'}</span>
          </Link>
          {customTrack ? (
            <Link to={`/company/${customTrack.companyId}`} className={styles.sourceLink}>
              View all {customTrack.companyName} questions & OA Ready Studio →
            </Link>
          ) : (
            <a href={meta.sourceUrl} target="_blank" rel="noreferrer" className={styles.sourceLink}>
              Source curriculum: {meta.source} ↗
            </a>
          )}
        </div>
      </header>

      <section className={styles.progress} aria-label="Progress">
        <div className={styles.progressTop}>
          <span className={`${styles.heroFigure} numeric`}>
            <CountUp value={Math.round(stat.percent)} />
            <span className="pct">%</span>
          </span>
          <span className={styles.heroFraction}>
            <span className="numeric">{stat.solved}</span> of <span className="numeric">{stat.total}</span> solved
          </span>
          <div className={styles.difficultyBreakdown}>
            <span className={styles.diffEasy}>
              Easy <span className="mono">{breakdown.easy.solved}/{breakdown.easy.total}</span>
            </span>
            <span className={styles.diffMedium}>
              Medium <span className="mono">{breakdown.medium.solved}/{breakdown.medium.total}</span>
            </span>
            <span className={styles.diffHard}>
              Hard <span className="mono">{breakdown.hard.solved}/{breakdown.hard.total}</span>
            </span>
          </div>
        </div>
        <div className={styles.path}>
          <Runner percent={stat.percent} />
        </div>
        <Lane percent={stat.percent} color={meta.accent} size="lg" />
      </section>

      {customTrack && (
        <div className={styles.oaReasoningBanner}>
          <div className={styles.oaReasoningTop}>
            <span className={styles.oaReasoningLabel}>Why this path</span>
            <span className={`${styles.oaTimeTag} mono`}>
              {customTrack.days}d · {customTrack.hoursPerDay}h/day
            </span>
          </div>
          <p className={styles.oaReasoningBody}>{customTrack.overallReasoning}</p>
        </div>
      )}

      <div className={styles.toolbar}>
        <label className={styles.search}>
          <Search size={15} />
          <input
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Search this track..."
          />
        </label>
        <div className={styles.chips}>
          {difficulties.map((d) => (
            <button
              key={d}
              className={`${styles.chip} ${difficulty === d ? styles.chipActive : ''}`}
              onClick={() => setDifficulty(d)}
            >
              {d}
            </button>
          ))}
        </div>
        <div className={styles.chips}>
          {STATUSES.map((s) => (
            <button
              key={s}
              className={`${styles.chip} ${status === s ? styles.chipActive : ''}`}
              onClick={() => setStatus(s)}
            >
              {s === 'Due' && dueCount > 0 ? `Due (${dueCount})` : s}
            </button>
          ))}
        </div>
      </div>

      <div className={styles.groups}>
        {filteredGroups.length === 0 && (
          <p className={styles.empty}>No problems match these filters.</p>
        )}
        {filteredGroups.map((group, i) => (
          <TopicSection
            key={group.id}
            group={group}
            index={i}
            accent={meta.accent}
            note={getTopicNote(id, group.id, group.title)}
            defaultOpen={i === 0 && !query && difficulty === 'All' && status === 'All'}
            forceOpen={Boolean(query.trim()) || status === 'Due'}
            highlightId={highlightId}
            learnTrackId={customTrack ? undefined : id}
            onOpenTutor={(session) => {
              setTutorSession({
                topicKey: session.currentProblem ? session.currentProblem.id : `${safeId}_${session.topicId}`,
                topicId: session.topicId,
                topicTitle: session.currentProblem ? session.currentProblem.title : session.topicTitle,
                problems: session.problems,
                currentProblem: session.currentProblem,
              });
            }}
            onOpenNotes={(problemId) => {
              const prob = group.problems.find((p) => p.id === problemId);
              setTutorSession({
                topicKey: prob ? prob.id : `${safeId}_${group.id}`,
                topicId: group.id,
                topicTitle: prob ? prob.title : group.title,
                problems: group.problems,
                currentProblem: prob || null,
              });
            }}
          />
        ))}
      </div>

      {tutorSession && (
        <AITutorDrawer
          topicKey={tutorSession.topicKey}
          topicTitle={tutorSession.topicTitle}
          trackTitle={meta.label}
          patternTip={getTopicNote(id, tutorSession.topicId, tutorSession.topicTitle) ?? undefined}
          problems={tutorSession.problems}
          currentProblem={tutorSession.currentProblem}
          mode={
            id === 'sysdesign'
              ? 'sysdesign'
              : id === 'aiml'
              ? 'aiml'
              : id === 'mlcore'
              ? 'mlcore'
              : id === 'csfund'
              ? 'csfund'
              : id === 'behavioral'
              ? 'behavioral'
              : id === 'quant'
              ? 'quant'
              : 'dsa'
          }
          onClose={handleCloseTutor}
        />
      )}

      {confirmDeleteCustom && customTrack && (
        <ConfirmDialog
          title={`Delete "${customTrack.title}"?`}
          body={`This removes your personalized "${customTrack.title}" OA Ready track from your enrolled tracks.`}
          confirmLabel="Delete Track"
          onConfirm={() => {
            deleteCustomTrack(customTrack.id);
            setConfirmDeleteCustom(false);
            navigate('/');
          }}
          onCancel={() => setConfirmDeleteCustom(false)}
        />
      )}
    </div>
  );
}
