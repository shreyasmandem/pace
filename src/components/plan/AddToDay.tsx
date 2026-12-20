import { useMemo, useState } from 'react';
import { ALL_TRACKS, TRACK_META, TRACK_ORDER } from '../../data';
import { usePaceStore } from '../../state/store';
import { addDaysToKey } from '../../lib/date';
import { estimateMinutes, formatDay, plainTitle, toPlanItem, topicKeyOf, type PlanUnit } from '../../lib/studyPlan';
import type { TrackId } from '../../types';
import styles from './plan.module.css';

function search(query: string, ownTracks: TrackId[]): PlanUnit[] {
  const words = query.toLowerCase().split(/\s+/).filter(Boolean);
  const out: PlanUnit[] = [];
  // The same problem is in several sheets; show the student's own sheet first.
  for (const trackId of new Set([...ownTracks, ...TRACK_ORDER])) {
    for (const group of ALL_TRACKS[trackId]?.groups ?? []) {
      for (const problem of group.problems) {
        const title = problem.title.toLowerCase();
        if (!words.every((w) => title.includes(w))) continue;
        out.push({
          problem,
          trackId,
          topicKey: topicKeyOf(trackId, group.id),
          topicTitle: group.title.split(' · ').pop()!,
          minutes: estimateMinutes(problem, trackId, group.id),
        });
        if (out.length === 6) return out;
      }
    }
  }
  return out;
}

/** Adds a course problem, or anything typed in, to a chosen day. */
export default function AddToDay({ today, onClose }: { today: string; onClose: () => void }) {
  const addToPlan = usePaceStore((s) => s.addToPlan);
  const registeredTracks = usePaceStore((s) => s.registeredTracks);
  const [query, setQuery] = useState('');
  const [date, setDate] = useState(today);
  const [added, setAdded] = useState<string | null>(null);
  const text = query.trim();
  const hits = useMemo(() => (text.length >= 2 ? search(text, registeredTracks) : []), [text, registeredTracks]);

  const finish = (title: string) => {
    setAdded(title);
    setQuery('');
  };

  return (
    <div className={styles.add}>
      <div className={styles.addFields}>
        <input
          type="text"
          autoFocus
          value={query}
          placeholder="Search a problem, or type your own task"
          aria-label="Search a problem, or type your own task"
          onChange={(e) => setQuery(e.target.value)}
          onKeyDown={(e) => e.key === 'Escape' && onClose()}
        />
        <input
          type="date"
          value={date}
          min={today}
          max={addDaysToKey(today, 365)}
          aria-label="Day"
          onChange={(e) => setDate(e.target.value || today)}
        />
        <button type="button" className={styles.secondary} onClick={onClose}>
          Close
        </button>
      </div>
      {text && (
        <ul className={styles.addResults}>
          {hits.map((u) => (
            <li key={u.problem.id}>
              <button
                type="button"
                onClick={() => {
                  addToPlan(date, [{ ...toPlanItem(u, date), auto: false }]);
                  finish(plainTitle(u.problem.title));
                }}
              >
                <span>{plainTitle(u.problem.title)}</span>
                <span className={styles.quiet}>
                  {TRACK_META[u.trackId].shortLabel} · {u.problem.difficulty}
                </span>
              </button>
            </li>
          ))}
          <li>
            <button
              type="button"
              onClick={() => {
                addToPlan(date, [{ date, title: text, type: 'topic', topicTitle: 'Your own task', minutes: 30, auto: false }]);
                finish(text);
              }}
            >
              <span>Add “{text}” as your own task</span>
            </button>
          </li>
        </ul>
      )}
      {added && !text && (
        <p className={styles.quiet} role="status">
          Added “{added}” to {date === today ? 'today' : formatDay(date, { weekday: true })}.
        </p>
      )}
    </div>
  );
}
