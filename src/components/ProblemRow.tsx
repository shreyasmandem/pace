import { forwardRef, useEffect, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import { Link } from 'react-router-dom';
import { lessonPlan, type LessonStep } from '../lib/lesson';
import { plainTitle } from '../lib/studyPlan';
import { Bookmark, Play, RotateCw, Sparkles } from 'lucide-react';
import type { ConfidenceRating, Problem } from '../types';
import { usePaceStore } from '../state/store';
import {
  CONFIDENCE_OPTIONS,
  formatDueLabel,
  isReviewDue,
  previewNextInterval,
} from '../lib/spacedRepetition';
import { useCourseraMode } from '../hooks/useCourseraMode';
import { getAdminCourseraForProblem } from '../data/adminCoursera';
import ResourceLinks from './ResourceLinks';
import StepTick from './lesson/StepTick';
import { SolveSweep } from './SolveBurst';
import styles from './ProblemRow.module.css';

interface ProblemRowProps {
  /** When set, the row is a lesson of this course: its title opens the lesson page. */
  learnTrackId?: string;
  problem: Problem;
  index: number;
  highlighted?: boolean;
  onOpenNotes?: (problemId: string) => void;
  onOpenTutor?: (problemId: string) => void;
}

const DIFFICULTY_CLASS: Record<string, string> = {
  Easy: styles.easy,
  Medium: styles.medium,
  Hard: styles.hard,
  Practice: styles.practice,
};

const NO_STEPS: LessonStep[] = [];

const RATING_CLASS: Record<ConfidenceRating, string> = {
  again: styles.confAgain,
  hard: styles.confHard,
  good: styles.confGood,
  easy: styles.confEasy,
};

const ProblemRow = forwardRef<HTMLDivElement, ProblemRowProps>(function ProblemRow(
  { problem, index, highlighted, onOpenNotes, onOpenTutor, learnTrackId },
  ref
) {
  const solved = usePaceStore((s) => !!s.progress[problem.id]);
  const toggleProblem = usePaceStore((s) => s.toggleProblem);
  const review = usePaceStore((s) => s.reviews?.[problem.id]);
  const rateProblemReview = usePaceStore((s) => s.rateProblemReview);
  const hasChat = usePaceStore((s) => !!s.tutorChats?.[problem.id]?.length);
  const hasNote = usePaceStore((s) => !!s.notes?.[problem.id]?.trim());
  const bookmarked = usePaceStore((s) => !!s.bookmarks[problem.id]);
  const toggleBookmark = usePaceStore((s) => s.toggleBookmark);

  const [burstKey, setBurstKey] = useState(0);
  const [popoverOpen, setPopoverOpen] = useState(false);
  const [popoverPos, setPopoverPos] = useState<{ top: number; left: number } | null>(null);
  const confBtnRef = useRef<HTMLButtonElement>(null);
  const popoverRef = useRef<HTMLDivElement>(null);

  const due = isReviewDue(review);
  const steps = learnTrackId ? lessonPlan(problem).steps : NO_STEPS;

  useEffect(() => {
    if (!popoverOpen) return;
    const handleOutside = (e: MouseEvent) => {
      const target = e.target as Node;
      if (
        popoverRef.current?.contains(target) ||
        confBtnRef.current?.contains(target)
      ) {
        return;
      }
      setPopoverOpen(false);
    };
    const handleKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setPopoverOpen(false);
    };
    const handleScroll = () => setPopoverOpen(false);
    document.addEventListener('mousedown', handleOutside);
    window.addEventListener('keydown', handleKey);
    window.addEventListener('scroll', handleScroll, true);
    return () => {
      document.removeEventListener('mousedown', handleOutside);
      window.removeEventListener('keydown', handleKey);
      window.removeEventListener('scroll', handleScroll, true);
    };
  }, [popoverOpen]);

  const openPopover = () => {
    if (popoverOpen) {
      setPopoverOpen(false);
      return;
    }
    const rect = confBtnRef.current?.getBoundingClientRect();
    if (!rect) return;
    const width = 264;
    const left = Math.max(12, Math.min(window.innerWidth - width - 12, rect.left));
    const showAbove = window.innerHeight - rect.bottom < 120;
    const top = showAbove ? rect.top - 92 : rect.bottom + 6;
    setPopoverPos({ top, left });
    setPopoverOpen(true);
  };

  const handleRate = (rating: ConfidenceRating) => {
    rateProblemReview(problem.id, rating);
    setPopoverOpen(false);
  };

  const handleTutorClick = () => {
    if (onOpenTutor) {
      onOpenTutor(problem.id);
    } else if (onOpenNotes) {
      onOpenNotes(problem.id);
    }
  };

  const courseraMode = useCourseraMode();
  const coursera = courseraMode !== 'off' ? getAdminCourseraForProblem(problem.id) : null;
  const replaceYoutube = Boolean(
    coursera && courseraMode === 'smart' && coursera.action === 'replace'
  );

  const primaryLink =
    problem.links?.leetcode ||
    problem.links?.practice ||
    problem.links?.gfg ||
    problem.links?.codestudio ||
    problem.links?.article ||
    problem.links?.github ||
    problem.links?.doc ||
    (replaceYoutube ? coursera?.url : problem.links?.youtube) ||
    coursera?.url;

  const confLabel = review
    ? due
      ? 'Due'
      : CONFIDENCE_OPTIONS.find((o) => o.rating === review.rating)?.short || 'Rated'
    : 'Rate';

  const confTitle = review
    ? `${formatDueLabel(review)} · Interval ${review.intervalDays}d · Click to rate confidence`
    : 'Rate recall confidence to schedule spaced repetition';

  return (
    <div ref={ref} className={`${styles.row} ${highlighted ? styles.highlighted : ''}`}>
      {solved && burstKey > 0 && <SolveSweep key={burstKey} />}
      <StepTick
        id={problem.id}
        title={plainTitle(problem.title)}
        steps={steps}
        done={solved}
        onToggle={() => toggleProblem(problem.id)}
        onComplete={() => setBurstKey((k) => k + 1)}
        className={styles.checkbox}
        doneClassName={styles.checked}
      />

      <span className={`${styles.index} mono`}>{String(index + 1).padStart(2, '0')}</span>

      <div className={styles.titleCol}>
        {learnTrackId ? (
          <Link
            to={`/learn/${learnTrackId}/${problem.id}`}
            className={`${styles.titleLink} ${solved ? styles.titleSolved : ''}`}
            title={plainTitle(problem.title)}
          >
            {plainTitle(problem.title)}
          </Link>
        ) : primaryLink ? (
          <a
            href={primaryLink}
            target="_blank"
            rel="noopener noreferrer"
            className={`${styles.titleLink} ${solved ? styles.titleSolved : ''}`}
            title={plainTitle(problem.title)}
          >
            {plainTitle(problem.title)}
          </a>
        ) : (
          <span className={`${styles.titleLink} ${solved ? styles.titleSolved : ''}`} title={plainTitle(problem.title)}>
            {plainTitle(problem.title)}
          </span>
        )}

        {(solved || review) && (
          <button
            ref={confBtnRef}
            type="button"
            className={`${styles.confPill} ${
              due
                ? styles.confDue
                : review
                ? RATING_CLASS[review.rating]
                : styles.confUnrated
            }`}
            onClick={openPopover}
            title={confTitle}
            aria-label={`Confidence rating: ${confLabel}`}
          >
            {due && <RotateCw size={9} />}
            <span>{confLabel}</span>
          </button>
        )}
      </div>

      <span className={`${styles.difficulty} ${DIFFICULTY_CLASS[problem.difficulty] ?? styles.practice}`}>
        {problem.difficulty}
      </span>

      <div className={styles.actions}>
        <ResourceLinks links={problem.links} problemId={problem.id} highlight={Boolean(learnTrackId) && !steps.includes('watch')} />

        {learnTrackId && steps.includes('watch') && (
          <Link
            to={`/learn/${learnTrackId}/${problem.id}`}
            className={`${styles.iconButton} ${styles.learnLink}`}
            aria-label="Watch in Pace"
            title="Watch in Pace"
          >
            <Play size={13} fill="currentColor" />
          </Link>
        )}

        <button
          className={`${styles.iconButton} ${styles.tutorBtn} ${hasChat || hasNote ? styles.tutorActive : ''}`}
          onClick={handleTutorClick}
          aria-label={problem.studyNote ? 'Study Guide & Pacer AI' : 'Ask Pacer'}
          title={problem.studyNote ? 'Study Guide & Pacer AI' : 'Ask Pacer'}
        >
          <Sparkles size={13} />
        </button>

        <button
          className={`${styles.iconButton} ${bookmarked ? styles.iconActive : ''}`}
          onClick={() => toggleBookmark(problem.id)}
          aria-pressed={bookmarked}
          aria-label="Bookmark"
          title="Bookmark"
        >
          <Bookmark size={14} fill={bookmarked ? 'currentColor' : 'none'} />
        </button>
      </div>

      {popoverOpen &&
        popoverPos &&
        typeof document !== 'undefined' &&
        createPortal(
          <div
            ref={popoverRef}
            className={styles.confPopover}
            style={{ top: popoverPos.top, left: popoverPos.left }}
            role="dialog"
            aria-label="Spaced repetition confidence"
          >
            <div className={styles.confPopoverTop}>
              <span>How well did you recall this?</span>
              {review && <span className={styles.confPopoverMeta}>{formatDueLabel(review)}</span>}
            </div>
            <div className={styles.confPopoverGrid}>
              {CONFIDENCE_OPTIONS.map((opt) => (
                <button
                  key={opt.rating}
                  type="button"
                  className={`${styles.confOptBtn} ${RATING_CLASS[opt.rating]} ${
                    review?.rating === opt.rating ? styles.confOptActive : ''
                  }`}
                  onClick={() => handleRate(opt.rating)}
                >
                  <strong>{opt.label}</strong>
                  <span className="mono">{previewNextInterval(review, opt.rating)}</span>
                </button>
              ))}
            </div>
          </div>,
          document.body
        )}
    </div>
  );
});

export default ProblemRow;
