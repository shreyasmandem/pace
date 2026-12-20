import { useEffect, useRef, useState } from 'react';
import { Link } from 'react-router-dom';
import { Check, ChevronRight } from 'lucide-react';
import { FLAG } from '../../lib/sprites';
import { lessonPlan, stepsDone } from '../../lib/lesson';
import { plainTitle } from '../../lib/studyPlan';
import { usePaceStore } from '../../state/store';
import type { TopicGroup, TrackId } from '../../types';
import PixelArt from '../pixel/PixelArt';
import styles from './lesson.module.css';

export const topicName = (group: TopicGroup) => plainTitle(group.title).replace(/^\d+\s*·\s*/, '');

/** Every lesson of the course beside the one that is open. On narrow screens it folds to one line. */
export default function Syllabus({ trackId, groups, groupId, lessonId }: { trackId: TrackId; groups: TopicGroup[]; groupId: string; lessonId: string }) {
  const progress = usePaceStore((s) => s.progress);
  const lessonSteps = usePaceStore((s) => s.lessonSteps);
  const [unfolded, setUnfolded] = useState(false);
  const [opened, setOpened] = useState<Record<string, boolean>>({ [groupId]: true });
  const list = useRef<HTMLDivElement>(null);
  const current = useRef<HTMLAnchorElement>(null);

  useEffect(() => {
    setOpened((o) => ({ ...o, [groupId]: true }));
    setUnfolded(false);
  }, [groupId, lessonId]);

  // Scrolls the list alone. scrollIntoView would move the page as well.
  useEffect(() => {
    const box = list.current;
    const row = current.current;
    if (!box || !row) return;
    const top = row.getBoundingClientRect().top - box.getBoundingClientRect().top + box.scrollTop;
    box.scrollTo({ top: Math.max(0, top - box.clientHeight / 3) });
  }, [lessonId]);

  return (
    <aside className={`${styles.syllabus} ${unfolded ? styles.unfolded : ''}`}>
      <button type="button" className={styles.fold} aria-expanded={unfolded} onClick={() => setUnfolded((u) => !u)}>
        <span>{groups.length} topics</span>
        <span>All lessons</span>
        <ChevronRight size={15} />
      </button>
      <nav ref={list} className={styles.topics} aria-label="Lessons in this course">
        {groups.map((g, i) => {
          const done = g.problems.filter((p) => progress[p.id]).length;
          const cleared = done === g.problems.length;
          const open = opened[g.id] ?? false;
          return (
            <section key={g.id}>
              <button type="button" className={styles.topic} aria-expanded={open} onClick={() => setOpened((o) => ({ ...o, [g.id]: !open }))}>
                <span className={styles.topicNumber}>{String(i + 1).padStart(2, '0')}</span>
                <span className={styles.topicName}>{topicName(g)}</span>
                {cleared ? (
                  <PixelArt grid={FLAG} pixel={1.5} />
                ) : (
                  <span className={styles.topicCount}>
                    {done}/{g.problems.length}
                  </span>
                )}
              </button>
              {open && (
                <ol className={styles.lessons}>
                  {g.problems.map((p) => {
                    const { steps } = lessonPlan(p);
                    const complete = Boolean(progress[p.id]);
                    const finished = stepsDone(steps, lessonSteps[p.id], complete);
                    const here = p.id === lessonId;
                    return (
                      <li key={p.id}>
                        <Link
                          ref={here ? current : undefined}
                          to={`/learn/${trackId}/${p.id}`}
                          className={`${styles.lessonLink} ${here ? styles.here : ''} ${complete ? styles.lessonDone : ''}`}
                          aria-current={here ? 'page' : undefined}
                        >
                          <span className={`${styles.box} ${complete ? styles.boxDone : ''}`}>{complete && <Check size={11} strokeWidth={3.5} />}</span>
                          <span className={styles.lessonName}>{plainTitle(p.title)}</span>
                          {!complete && steps.length > 1 && (
                            <span className={styles.pips} title={`${finished.length} of ${steps.length} steps done`}>
                              {steps.map((s) => (
                                <i key={s} data-on={finished.includes(s) || undefined} />
                              ))}
                            </span>
                          )}
                        </Link>
                      </li>
                    );
                  })}
                </ol>
              )}
            </section>
          );
        })}
      </nav>
    </aside>
  );
}
