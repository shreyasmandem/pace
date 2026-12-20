import { ALL_TRACKS, TRACK_META } from '../data';
import { addDaysToKey, todayDateKey } from './date';
import { isReviewDue } from './spacedRepetition';
import type { MockScorecard, ReviewState, TrackId } from '../types';
import { weigh, wholePercent } from './progress';

export interface TopicMasteryEntry {
  key: string;
  trackId: TrackId;
  trackShortLabel: string;
  accent: string;
  groupId: string;
  topicTitle: string;
  shortTitle: string;
  solved: number;
  total: number;
  completionPct: number;
  dueCount: number;
  shakyCount: number;
  masteryScore: number; // 0..100
}

export interface ReadinessReport {
  overallScore: number; // 0..100
  label: string;
  pillars: {
    coverage: number;
    retention: number;
    consistency: number;
    mocks: number;
  };
  strongest: TopicMasteryEntry[];
  weakest: TopicMasteryEntry[];
  allTopics: TopicMasteryEntry[];
}

function cleanTopicLabel(title: string): string {
  // Trim leading "01 · " or "Step 1 · " prefixes slightly for radar compactness while keeping meaning clear
  return title.replace(/^\d+\s*·\s*/, '').trim();
}

export function computeReadinessReport(params: {
  registeredTracks: TrackId[];
  progress: Record<string, boolean>;
  reviews: Record<string, ReviewState>;
  solveLog: Record<string, number>;
  mockHistory: MockScorecard[];
  streak: number;
}): ReadinessReport {
  const { registeredTracks, progress, reviews, solveLog, mockHistory, streak } = params;
  const today = todayDateKey();

  const topics: TopicMasteryEntry[] = [];
  let totalWeight = 0;
  let weightSolved = 0;
  let totalSolved = 0;

  for (const trackId of registeredTracks) {
    const track = ALL_TRACKS[trackId];
    const meta = TRACK_META[trackId];
    if (!track || !meta) continue;

    for (const group of track.groups) {
      let solved = 0;
      let dueCount = 0;
      let shakyCount = 0;
      let reviewAdjust = 0;

      for (const p of group.problems) {
        if (progress[p.id]) {
          solved += 1;
          totalSolved += 1;
        }
        const rev = reviews[p.id];
        if (rev) {
          if (isReviewDue(rev, today)) {
            dueCount += 1;
            reviewAdjust -= 8;
          }
          if (rev.rating === 'again') {
            shakyCount += 1;
            reviewAdjust -= 14;
          } else if (rev.rating === 'hard') {
            shakyCount += 1;
            reviewAdjust -= 6;
          } else if (rev.rating === 'easy') {
            reviewAdjust += 5;
          }
        }
      }

      const total = group.problems.length;
      if (total === 0) continue;
      const weighed = weigh(group.problems, progress);
      totalWeight += weighed.weight;
      weightSolved += weighed.weightSolved;
      const completionPct = wholePercent(weighed.percent);
      const avgAdjust = Math.round(reviewAdjust / Math.max(1, Math.min(total, 6)));
      const masteryScore = Math.max(0, Math.min(100, completionPct + avgAdjust));

      topics.push({
        key: `${trackId}::${group.id}`,
        trackId,
        trackShortLabel: meta.shortLabel,
        accent: meta.accent,
        groupId: group.id,
        topicTitle: group.title,
        shortTitle: cleanTopicLabel(group.title),
        solved,
        total,
        completionPct,
        dueCount,
        shakyCount,
        masteryScore,
      });
    }
  }

  // Pillar 1: Coverage (0..100)
  const coverage = totalWeight > 0 ? wholePercent((weightSolved / totalWeight) * 100) : 0;

  // Pillar 2: Retention (SM-2 health)
  const reviewEntries = Object.values(reviews || {});
  let retention = 0;
  if (reviewEntries.length > 0) {
    const healthy = reviewEntries.filter(
      (r) => !isReviewDue(r, today) && (r.rating === 'good' || r.rating === 'easy')
    ).length;
    retention = Math.round((healthy / reviewEntries.length) * 100);
  } else if (totalSolved > 0) {
    retention = 40; // Solved without SM-2 ratings yet
  }

  // Pillar 3: Consistency (active days in last 14d + streak bonus)
  let activeLast14 = 0;
  for (let i = 0; i < 14; i++) {
    const k = addDaysToKey(today, -i);
    if ((solveLog[k] || 0) > 0) activeLast14 += 1;
  }
  const consistency = Math.min(100, Math.round((activeLast14 / 10) * 80 + Math.min(20, streak * 3)));

  // Pillar 4: Mock Calibration
  let mocks = 0;
  if (mockHistory.length > 0) {
    const hireScore = mockHistory.reduce((acc, m) => {
      if (m.hiringSignal === 'Strong Hire') return acc + 100;
      if (m.hiringSignal === 'Hire') return acc + 85;
      if (m.hiringSignal === 'Lean Hire') return acc + 65;
      if (m.hiringSignal === 'Lean No Hire') return acc + 40;
      return acc + 20;
    }, 0);
    const volumeFactor = Math.min(1, mockHistory.length / 3);
    mocks = Math.round((hireScore / mockHistory.length) * (0.5 + 0.5 * volumeFactor));
  }

  const overallScore = Math.round(
    coverage * 0.45 + retention * 0.25 + consistency * 0.15 + mocks * 0.15
  );

  const label =
    overallScore >= 80
      ? 'Offer Ready'
      : overallScore >= 60
      ? 'Strong Trajectory'
      : overallScore >= 35
      ? 'Building Momentum'
      : overallScore > 0
      ? 'Early Ramp'
      : 'Getting Started';

  const strongest = [...topics]
    .filter((t) => t.solved > 0)
    .sort((a, b) => {
      if (b.masteryScore !== a.masteryScore) return b.masteryScore - a.masteryScore;
      return b.solved - a.solved;
    })
    .slice(0, 5);

  const weakest = [...topics]
    .filter((t) => t.completionPct < 100 || t.dueCount > 0 || t.shakyCount > 0)
    .sort((a, b) => {
      // Surface topics with active shaky/due items first, then partially-started weak topics, then 0% topics
      const urgencyA = a.shakyCount * 30 + a.dueCount * 20;
      const urgencyB = b.shakyCount * 30 + b.dueCount * 20;
      if (urgencyA !== urgencyB) return urgencyB - urgencyA;
      const startedA = a.solved > 0 ? 1 : 0;
      const startedB = b.solved > 0 ? 1 : 0;
      if (startedA !== startedB) return startedB - startedA;
      return a.masteryScore - b.masteryScore;
    })
    .slice(0, 5);

  return {
    overallScore,
    label,
    pillars: { coverage, retention, consistency, mocks },
    strongest,
    weakest,
    allTopics: topics,
  };
}
