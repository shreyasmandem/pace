import { Suspense, lazy, useEffect, useMemo, useRef, useState } from 'react';
import { useSearchParams } from 'react-router-dom';
import { findProblemById } from '../data';
import { usePaceStore, currentStreak, type PlanItem } from '../state/store';
import { useStudyPlan, useToday } from '../hooks/useStudyPlan';
import { computeReadinessReport } from '../lib/readiness';
import { planAsMarkdown } from '../lib/calendar';
import { daysBetweenKeys } from '../lib/spacedRepetition';
import { formatDay, isFutureDate, plural, type StudyGoal } from '../lib/studyPlan';
import PlanSetup from '../components/plan/PlanSetup';
import TodayView from '../components/plan/TodayView';
import RoadmapView, { PaceLine } from '../components/plan/RoadmapView';
import FitSentence, { FitFixes } from '../components/plan/FitSentence';
import RemindMe from '../components/plan/RemindMe';
import PlanRow from '../components/plan/PlanRow';
import styles from '../components/plan/plan.module.css';

const AITutorDrawer = lazy(() => import('../components/AITutorDrawer'));
const WEAK_TOPICS = 3;

export default function Planner() {
  const plan = useStudyPlan();
  const todayList = useToday();
  const setStudyGoal = usePaceStore((s) => s.setStudyGoal);
  const [params, setParams] = useSearchParams();
  const [panel, setPanel] = useState<'edit' | 'remind' | null>(null);
  const [openProblem, setOpenProblem] = useState<string | null>(() => params.get('open'));
  const [notice, setNotice] = useState<{ text: string; undo?: StudyGoal } | null>(null);

  const view = params.get('view') === 'roadmap' ? 'roadmap' : 'today';
  const wantsWeakness = params.get('smart') === 'weakness';
  const goal = plan?.goal ?? null;

  // "Plan my weak topics" on the Stats page lands here.
  const handledWeakness = useRef(false);
  useEffect(() => {
    if (!wantsWeakness || !goal || handledWeakness.current) return;
    handledWeakness.current = true;
    const s = usePaceStore.getState();
    const weakest = computeReadinessReport({
      registeredTracks: goal.trackIds,
      progress: s.progress,
      reviews: s.reviews,
      solveLog: s.solveLog,
      mockHistory: s.mockHistory,
      streak: currentStreak(s.solveLog),
    })
      .weakest.filter((t) => t.solved < t.total && !goal.skipped.includes(t.key))
      .slice(0, WEAK_TOPICS);
    if (weakest.length > 0) {
      const keys = weakest.map((t) => t.key);
      setStudyGoal({ ...goal, first: [...keys, ...goal.first.filter((k) => !keys.includes(k))] });
      setNotice({ text: `Your weakest topics now come first: ${weakest.map((t) => t.shortTitle).join('; ')}.`, undo: goal });
    } else {
      setNotice({ text: 'There are no weak topics to move up yet. Solve and rate a few problems first.' });
    }
    setParams({}, { replace: true });
  }, [wantsWeakness, goal, setStudyGoal, setParams]);

  const resolved = useMemo(() => (openProblem ? findProblemById(openProblem) : null), [openProblem]);

  const copyToday = async () => {
    const text = planAsMarkdown(`Study list, ${formatDay(todayList.today, { weekday: true })}`, todayList.items, todayList.isDone);
    try {
      await navigator.clipboard.writeText(text);
      setNotice({ text: 'Copied today’s list as a checklist.' });
    } catch {
      setNotice({ text: 'Couldn’t copy. Your browser blocked clipboard access.' });
    }
  };

  const drawer = resolved && (
    <Suspense fallback={null}>
      <AITutorDrawer
        key={resolved.problem.id}
        topicKey={resolved.problem.id}
        topicTitle={resolved.groupTitle}
        trackTitle={resolved.trackLabel}
        mode={tutorMode(resolved.trackId)}
        problems={[{ id: resolved.problem.id, title: resolved.problem.title, difficulty: resolved.problem.difficulty }]}
        currentProblem={resolved.problem}
        onClose={() => {
          setOpenProblem(null);
          if (params.has('open')) setParams({}, { replace: true });
        }}
      />
    </Suspense>
  );

  if (!plan || !goal) {
    return (
      <div className={styles.page}>
        <header className={styles.intro}>
          <h1>Make a plan you’ll stick to</h1>
          <p>
            Answer four questions. You get a short list each day and a roadmap to your interview. If you miss a day, the plan
            moves the work for you.
          </p>
        </header>
        <PlanSetup onSaved={() => setPanel(null)} />
        <ScheduledBefore />
        {drawer}
      </div>
    );
  }

  const daysLeft = isFutureDate(goal.targetDate, plan.today) ? daysBetweenKeys(plan.today, goal.targetDate) : null;

  return (
    <div className={styles.page}>
      <header className={styles.planHeader}>
        <div>
          <p className={styles.date}>
            {formatDay(plan.today, { weekday: true })}
            {daysLeft !== null && <> · {plural(daysLeft, 'day')} to your interview</>}
          </p>
          <nav className={styles.tabs} aria-label="Plan views">
            <button type="button" aria-current={view === 'today' ? 'page' : undefined} onClick={() => setParams({})}>
              Today
            </button>
            <button type="button" aria-current={view === 'roadmap' ? 'page' : undefined} onClick={() => setParams({ view: 'roadmap' })}>
              Roadmap
            </button>
          </nav>
        </div>
        <div className={styles.headerActions}>
          {view === 'today' && todayList.items.length > 0 && (
            <button type="button" className={styles.textButton} onClick={copyToday}>
              Copy list
            </button>
          )}
          <button type="button" className={styles.textButton} aria-expanded={panel === 'remind'} onClick={() => setPanel(panel === 'remind' ? null : 'remind')}>
            Remind me
          </button>
          <button type="button" className={styles.secondary} aria-expanded={panel === 'edit'} onClick={() => setPanel(panel === 'edit' ? null : 'edit')}>
            Edit plan
          </button>
        </div>
      </header>

      {notice && (
        <div className={styles.notice} role="status">
          <span>{notice.text}</span>
          {notice.undo && (
            <button
              type="button"
              className={styles.textButton}
              onClick={() => {
                setStudyGoal(notice.undo!);
                setNotice(null);
              }}
            >
              Undo
            </button>
          )}
          <button type="button" className={styles.textButton} onClick={() => setNotice(null)}>
            Dismiss
          </button>
        </div>
      )}

      {panel === 'remind' && <RemindMe goal={goal} today={plan.today} onClose={() => setPanel(null)} />}

      {panel === 'edit' ? (
        <PlanSetup onSaved={() => setPanel(null)} onCancel={() => setPanel(null)} />
      ) : (
        <>
          {view === 'roadmap' && (
            <section className={styles.fit}>
              <FitSentence goal={goal} fit={plan.fit} />
              <FitFixes goal={goal} fit={plan.fit} path={plan.path} onChange={(patch) => setStudyGoal({ ...goal, ...patch })} />
              <PaceLine plan={plan} />
            </section>
          )}
          {view === 'today' ? <TodayView plan={plan} onOpenProblem={setOpenProblem} /> : <RoadmapView plan={plan} />}
        </>
      )}
      {drawer}
    </div>
  );
}

function tutorMode(trackId: string) {
  const modes = ['sysdesign', 'aiml', 'mlcore', 'csfund', 'behavioral', 'quant'] as const;
  return modes.find((m) => m === trackId) ?? 'dsa';
}

/** Items left over from before plans had a goal. They stay usable without setting one. */
function ScheduledBefore() {
  const { today } = useToday();
  const planner = usePaceStore((s) => s.planner);
  const progress = usePaceStore((s) => s.progress);
  const days = Object.keys(planner)
    .filter((d) => d >= today)
    .sort()
    .slice(0, 7);
  if (days.length === 0) return null;
  const isDone = (it: PlanItem) => (it.problemId ? Boolean(progress[it.problemId]) : Boolean(it.completed));

  return (
    <section className={styles.section}>
      <h2>Already on your list</h2>
      {days.map((day) => (
        <div key={day}>
          <h3>{day === today ? 'Today' : formatDay(day, { weekday: true })}</h3>
          <ul className={styles.rows}>
            {planner[day].map((it) => (
              <PlanRow key={it.id} item={{ ...it, date: day }} today={today} done={isDone(it)} />
            ))}
          </ul>
        </div>
      ))}
    </section>
  );
}
