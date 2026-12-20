import { useMemo, useState, type CSSProperties } from 'react';
import { Link } from 'react-router-dom';
import { ArrowRight, BookOpen, ExternalLink } from 'lucide-react';
import { TRACK_META, findProblemById } from '../../data';
import { usePaceStore, type PlanItem } from '../../state/store';
import { bestPractice, lessonPlan } from '../../lib/lesson';
import { CONFIDENCE_OPTIONS, previewNextInterval } from '../../lib/spacedRepetition';
import { formatMinutes, plainTitle } from '../../lib/studyPlan';
import type { ProblemLinks, TrackId } from '../../types';
import ResourceLinks from '../ResourceLinks';
import StepTick from '../lesson/StepTick';
import { SolveSweep } from '../SolveBurst';
import PlanMenu, { type MenuAction } from './PlanMenu';
import styles from './plan.module.css';

const LINK_LABELS: [keyof ProblemLinks, string][] = [
  ['article', 'Read the article'],
  ['youtube', 'Watch the video'],
  ['doc', 'Read the docs'],
  ['github', 'Open on GitHub'],
];

function mainLink(links?: ProblemLinks | null): { href: string; label: string } | null {
  const solve = bestPractice(links);
  if (solve) return { href: solve.href, label: `Solve on ${solve.name}` };
  for (const [key, label] of LINK_LABELS) {
    const href = links?.[key];
    if (href) return { href, label };
  }
  return null;
}

/** Four buttons that schedule the next review of something just solved or recalled. */
export function RecallButtons({ problemId, question }: { problemId: string; question: string }) {
  const review = usePaceStore((s) => s.reviews[problemId]);
  const rate = usePaceStore((s) => s.rateProblemReview);
  return (
    <div className={styles.recall} role="group" aria-label={question}>
      <span className={styles.recallQuestion}>{question}</span>
      {CONFIDENCE_OPTIONS.map((o) => (
        <button key={o.rating} type="button" onClick={() => rate(problemId, o.rating)} title={`Comes back in ${previewNextInterval(review, o.rating)}`}>
          {o.label} <span>{previewNextInterval(review, o.rating)}</span>
        </button>
      ))}
    </div>
  );
}

export default function PlanRow({
  item,
  today,
  done,
  next,
  hasGuide,
  onOpenGuide,
  actions,
}: {
  item: PlanItem;
  today: string;
  done: boolean;
  /** The one thing to do now: gets the big button. */
  next?: boolean;
  hasGuide?: boolean;
  onOpenGuide?: () => void;
  actions?: MenuAction[];
}) {
  const togglePlanItem = usePaceStore((s) => s.togglePlanItem);
  const [justTicked, setJustTicked] = useState(false);
  const review = usePaceStore((s) => (item.problemId ? s.reviews[item.problemId] : undefined));
  const track = item.trackId ? TRACK_META[item.trackId as TrackId] : undefined;
  const askRecall = done && item.problemId && onOpenGuide && review?.lastReviewed !== today;

  const lesson = useMemo(() => {
    const found = item.problemId ? findProblemById(item.problemId) : null;
    return found && { to: `/learn/${found.trackId}/${found.problem.id}`, steps: lessonPlan(found.problem).steps, links: found.problem.links };
  }, [item.problemId]);
  // The course's own links first: the copy saved with the plan may be out of date.
  const links = lesson?.links ?? (item.links as ProblemLinks | undefined);
  const link = mainLink(links);

  const meta = [item.topicTitle !== item.title ? item.topicTitle : null, item.difficulty, item.minutes && formatMinutes(item.minutes)]
    .filter(Boolean)
    .join(' · ');

  return (
    <li className={`${styles.row} ${next ? styles.rowNext : ''} ${done ? styles.rowDone : ''}`} data-tint style={{ '--tint': track?.accent ?? 'var(--brand)' } as CSSProperties}>
      {done && justTicked && <SolveSweep />}
      <StepTick
        id={item.problemId}
        title={plainTitle(item.title)}
        steps={lesson?.steps ?? []}
        done={done}
        onToggle={() => togglePlanItem(item.date, item.id)}
        onComplete={() => setJustTicked(true)}
        className={styles.tick}
        iconSize={14}
      />
      <div className={styles.rowBody}>
        {lesson ? (
          <Link to={lesson.to} className={`${styles.rowTitle} ${styles.rowTitleLink}`}>
            {plainTitle(item.title)}
          </Link>
        ) : (
          <span className={styles.rowTitle}>{plainTitle(item.title)}</span>
        )}
        {(track || meta) && (
          <span className={styles.rowMeta}>
            {track && <span className={styles.rowTrack}>{track.shortLabel}</span>}
            {track && meta && ' · '}
            {meta}
          </span>
        )}
        {next && (lesson || hasGuide || link) && (
          <div className={styles.rowStart}>
            {lesson && (
              <Link to={lesson.to} className={styles.primary}>
                Start the lesson <ArrowRight size={15} />
              </Link>
            )}
            {!lesson && hasGuide && (
              <button type="button" className={styles.primary} onClick={onOpenGuide}>
                <BookOpen size={15} /> Read the guide
              </button>
            )}
            {link && (
              <a href={link.href} target="_blank" rel="noopener noreferrer" className={lesson || hasGuide ? styles.secondary : styles.primary}>
                {link.label} <ExternalLink size={14} />
              </a>
            )}
            {!lesson && !hasGuide && onOpenGuide && item.problemId && (
              <button type="button" className={styles.secondary} onClick={onOpenGuide}>
                Ask Pacer for a hint
              </button>
            )}
          </div>
        )}
        {askRecall && <RecallButtons problemId={item.problemId!} question="How well did you know it?" />}
      </div>
      <div className={styles.rowLinks}>
        {!done && links && <ResourceLinks links={links} problemId={item.problemId} highlight={Boolean(lesson && !lesson.steps.includes('watch'))} />}
        {!done && hasGuide && (lesson || !next) && (
          <button type="button" className={styles.textButton} onClick={onOpenGuide} aria-label={`Study guide for ${plainTitle(item.title)}`}>
            Guide
          </button>
        )}
      </div>
      {!done && actions && <PlanMenu label={`More for ${plainTitle(item.title)}`} actions={actions} />}
    </li>
  );
}
