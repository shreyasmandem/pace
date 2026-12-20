import { useState, type CSSProperties } from 'react';
import { Check, ExternalLink, BookOpen } from 'lucide-react';
import { TRACK_META } from '../../data';
import { usePaceStore, type PlanItem } from '../../state/store';
import { noteUserSolveIntent } from '../../lib/celebrate';
import { CONFIDENCE_OPTIONS, previewNextInterval } from '../../lib/spacedRepetition';
import { formatMinutes, plainTitle } from '../../lib/studyPlan';
import type { ProblemLinks, TrackId } from '../../types';
import ResourceLinks from '../ResourceLinks';
import { SolveBurst, SolveSweep } from '../SolveBurst';
import PlanMenu, { type MenuAction } from './PlanMenu';
import styles from './plan.module.css';

const LINK_LABELS: [keyof ProblemLinks, string][] = [
  ['leetcode', 'Solve on LeetCode'],
  ['practice', 'Open the problem'],
  ['gfg', 'Solve on GeeksforGeeks'],
  ['codestudio', 'Solve on Code360'],
  ['article', 'Read the article'],
  ['youtube', 'Watch the video'],
  ['doc', 'Read the docs'],
  ['github', 'Open on GitHub'],
];

function mainLink(links?: ProblemLinks | null): { href: string; label: string } | null {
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
  const link = mainLink(item.links as ProblemLinks | undefined);
  const track = item.trackId ? TRACK_META[item.trackId as TrackId] : undefined;
  const askRecall = done && item.problemId && onOpenGuide && review?.lastReviewed !== today;

  const toggle = () => {
    if (!done && item.problemId) noteUserSolveIntent(item.problemId);
    setJustTicked(!done);
    togglePlanItem(item.date, item.id);
  };

  const meta = [item.topicTitle !== item.title ? item.topicTitle : null, item.difficulty, item.minutes && formatMinutes(item.minutes)]
    .filter(Boolean)
    .join(' · ');

  return (
    <li className={`${styles.row} ${next ? styles.rowNext : ''} ${done ? styles.rowDone : ''}`} data-tint style={{ '--tint': track?.accent ?? 'var(--brand)' } as CSSProperties}>
      {done && justTicked && <SolveSweep />}
      <button
        type="button"
        className={styles.tick}
        aria-pressed={done}
        aria-label={done ? `Mark ${item.title} as not done` : `Mark ${item.title} as done`}
        onClick={toggle}
      >
        {done && <Check size={14} strokeWidth={3} />}
        {done && justTicked && <SolveBurst />}
      </button>
      <div className={styles.rowBody}>
        <span className={styles.rowTitle}>{plainTitle(item.title)}</span>
        {(track || meta) && (
          <span className={styles.rowMeta}>
            {track && <span className={styles.rowTrack}>{track.shortLabel}</span>}
            {track && meta && ' · '}
            {meta}
          </span>
        )}
        {next && (hasGuide || link) && (
          <div className={styles.rowStart}>
            {hasGuide && (
              <button type="button" className={styles.primary} onClick={onOpenGuide}>
                <BookOpen size={15} /> Read the guide
              </button>
            )}
            {link && (
              <a href={link.href} target="_blank" rel="noopener noreferrer" className={hasGuide ? styles.secondary : styles.primary}>
                {link.label} <ExternalLink size={14} />
              </a>
            )}
            {!hasGuide && onOpenGuide && item.problemId && (
              <button type="button" className={styles.secondary} onClick={onOpenGuide}>
                Ask Pacer for a hint
              </button>
            )}
          </div>
        )}
        {askRecall && <RecallButtons problemId={item.problemId!} question="How well did you know it?" />}
      </div>
      <div className={styles.rowLinks}>
        {!done && item.links && <ResourceLinks links={item.links as ProblemLinks} problemId={item.problemId} />}
        {!done && !next && hasGuide && (
          <button type="button" className={styles.textButton} onClick={onOpenGuide} aria-label={`Study guide for ${plainTitle(item.title)}`}>
            Guide
          </button>
        )}
      </div>
      {!done && actions && <PlanMenu label={`More for ${plainTitle(item.title)}`} actions={actions} />}
    </li>
  );
}
