import { useEffect, useMemo, useRef, useState, type CSSProperties } from 'react';
import { createPortal } from 'react-dom';
import { Link, Navigate, useParams, useSearchParams } from 'react-router-dom';
import { ArrowRight, Check } from 'lucide-react';
import { TRACK_META, getTopicNote, getTrack } from '../data';
import { noteUserSolveIntent } from '../lib/celebrate';
import { buildPromptCue, getModeForTrack } from '../lib/flashcards';
import type { TutorContext } from '../lib/groq';
import { rememberLesson, resumeLesson } from '../lib/lastLesson';
import { STEP_LABEL, lessonPlan, stepsDone, type LessonStep } from '../lib/lesson';
import { plainTitle } from '../lib/studyPlan';
import { isWatched, videoPosition } from '../lib/videoPosition';
import { usePaceStore } from '../state/store';
import type { Problem, TopicGroup, TrackId } from '../types';
import AITutorDrawer from '../components/AITutorDrawer';
import Lane from '../components/Lane';
import MarkdownView from '../components/MarkdownView';
import PythonScratchpad from '../components/PythonScratchpad';
import { SolveSweep } from '../components/SolveBurst';
import AskPacer, { type PacerHandle } from '../components/lesson/AskPacer';
import LessonVideo, { clipKey, type VideoHandle } from '../components/lesson/LessonVideo';
import LinkRows from '../components/lesson/LinkRows';
import MyNotes, { QuickNote } from '../components/lesson/MyNotes';
import SelfCheck from '../components/lesson/SelfCheck';
import StepTabs from '../components/lesson/StepTabs';
import Syllabus, { topicName } from '../components/lesson/Syllabus';
import { RecallButtons } from '../components/plan/PlanRow';
import CourseIcon from '../components/pixel/CourseIcon';
import styles from '../components/lesson/lesson.module.css';

/** Lessons you write code for, where the scratchpad is open from the start. */
const isCodeDrill = (id: string) => /^(ml-drill-|ai-code-|cs-drill-|cs-sql-)/.test(id);
const DSA = new Set<string>(['a2z', 'nc150', 'nc250', 'blind75']);

export default function Learn() {
  const { trackId, problemId } = useParams<{ trackId: string; problemId?: string }>();
  const id = (trackId ?? '') as TrackId;
  const meta = TRACK_META[id];
  const track = getTrack(id);
  const progress = usePaceStore((s) => s.progress);
  const lessons = useMemo(() => track.groups.flatMap((group) => group.problems.map((problem) => ({ problem, group }))), [track]);
  const index = lessons.findIndex((x) => x.problem.id === problemId);

  if (!meta) return <Navigate to="/" replace />;
  if (index < 0) {
    const resume = resumeLesson(id, lessons.map((x) => x.problem.id), progress);
    return <Navigate to={resume ? `/learn/${id}/${resume}` : `/track/${id}`} replace />;
  }

  const { problem, group } = lessons[index];
  const done = lessons.filter((x) => progress[x.problem.id]).length;

  return (
    <div className={styles.page} data-tint style={{ '--tint': meta.accent } as CSSProperties}>
      <header className={styles.bar}>
        <Link to={`/track/${id}`} className={styles.back}>
          <CourseIcon trackId={id} pixel={2} />
          <span>{meta.label}</span>
        </Link>
        <div className={styles.barProgress}>
          <Lane percent={(done / lessons.length) * 100} color={meta.accent} size="sm" />
        </div>
        <span className={styles.barCount}>
          {done} of {lessons.length} done
        </span>
      </header>
      <div className={styles.columns}>
        <Syllabus trackId={id} groups={track.groups} groupId={group.id} lessonId={problem.id} />
        <Lesson
          key={problem.id}
          trackId={id}
          group={group}
          topicNumber={track.groups.indexOf(group) + 1}
          lesson={problem}
          prev={lessons[index - 1]?.problem}
          next={lessons[index + 1]?.problem}
        />
      </div>
    </div>
  );
}

function Lesson({
  trackId,
  group,
  topicNumber,
  lesson,
  prev,
  next,
}: {
  trackId: TrackId;
  group: TopicGroup;
  topicNumber: number;
  lesson: Problem;
  prev?: Problem;
  next?: Problem;
}) {
  const meta = TRACK_META[trackId];
  const [params] = useSearchParams();
  const language = usePaceStore((s) => s.tutorLanguage || 'python');
  const complete = usePaceStore((s) => Boolean(s.progress[lesson.id]));
  const saved = usePaceStore((s) => s.lessonSteps[lesson.id]);
  const setLessonStep = usePaceStore((s) => s.setLessonStep);

  const { steps, clips, reading, practice } = lessonPlan(lesson);
  const done = stepsDone(steps, saved, complete);

  const [step, setStep] = useState<LessonStep>(() => {
    const asked = params.get('step') as LessonStep | null;
    return asked && steps.includes(asked) ? asked : steps[0];
  });
  const [clipIndex, setClipIndex] = useState(0);
  const clip = clips[clipIndex];
  const [time, setTime] = useState(() => {
    const p = clips[0] && videoPosition(clipKey(clips[0]));
    return p ?? { at: 0, length: 0 };
  });
  const [justDone, setJustDone] = useState<LessonStep | null>(null);
  const [justCleared, setJustCleared] = useState(false);
  const [drawer, setDrawer] = useState(false);
  const video = useRef<VideoHandle>(null);
  const pacer = useRef<PacerHandle>(null);
  const top = useRef<HTMLDivElement>(null);

  useEffect(() => {
    window.scrollTo(0, 0);
    rememberLesson(trackId, lesson.id);
  }, [trackId, lesson.id]);

  const title = plainTitle(lesson.title);
  const mode = getModeForTrack(trackId);
  const topicNote = getTopicNote(trackId, group.id, group.title) ?? undefined;
  const codeDrill = isCodeDrill(lesson.id);
  const canCode = codeDrill || DSA.has(trackId);
  const to = (p: Problem) => `/learn/${trackId}/${p.id}`;

  const open = (s: LessonStep) => {
    setStep(s);
    // Keep the steps in view: the next panel may be much shorter than the one just left.
    if (top.current && top.current.getBoundingClientRect().top < 0) top.current.scrollIntoView();
  };

  const mark = (s: LessonStep, value: boolean) => {
    const last = value && done.length === steps.length - 1 && !done.includes(s);
    if (last) noteUserSolveIntent(lesson.id);
    setLessonStep(lesson.id, s, value, steps);
    setJustDone(value ? s : null);
    setJustCleared(last);
  };

  // Fires many times near the end of a video, so it must do nothing once the step is done.
  const onWatched = () => {
    if (done.includes('watch')) return;
    if (clips.every((c) => c === clip || isWatched(videoPosition(clipKey(c))))) mark('watch', true);
  };

  const seek = (seconds: number) => {
    open('watch');
    video.current?.seek(seconds);
  };

  const context: TutorContext = {
    topicTitle: group.title,
    trackTitle: meta.label,
    patternTip: topicNote,
    problems: group.problems.map((x) => ({ title: x.title, difficulty: x.difficulty })),
    currentProblem: {
      id: lesson.id,
      title: lesson.title,
      difficulty: lesson.difficulty,
      studyNote: lesson.studyNote,
      ddiaRef: lesson.ddiaRef,
      sourceRef: lesson.sourceRef,
    },
    preferredLanguage: language,
    mode,
  };

  const watched = time.length > 0 ? Math.min(1, time.at / time.length) : 0;
  const stepDone = done.includes(step);

  return (
    <main className={styles.main}>
      <p className={styles.crumb}>
        Topic {topicNumber} · {topicName(group)}
      </p>
      <h1 className={styles.title}>{title}</h1>
      <p className={styles.meta}>
        <span data-difficulty={lesson.difficulty}>{lesson.difficulty}</span>
        {lesson.sourceRef && <span>{lesson.sourceRef}</span>}
        {lesson.ddiaRef && <span>{lesson.ddiaRef}</span>}
      </p>

      <div ref={top} className={styles.top}>
        <StepTabs steps={steps} done={done} open={step} justDone={justDone} watched={watched} onOpen={open} onMark={mark} />
      </div>

      {clip && (
        <LessonVideo
          ref={video}
          clip={clip}
          title={title}
          docked={step !== 'watch'}
          onTime={(at, length) => {
            if (Math.floor(at) !== Math.floor(time.at) || length !== time.length) setTime({ at, length });
          }}
          onWatched={onWatched}
          onExpand={() => open('watch')}
        />
      )}

      <div key={step} className={styles.panel}>
        {step === 'watch' && (
          <>
            {clips.length > 1 && (
              <div className={styles.clips} role="group" aria-label="Videos in this lesson">
                {clips.map((c, i) => (
                  <button
                    key={clipKey(c)}
                    type="button"
                    aria-pressed={i === clipIndex}
                    onClick={() => {
                      setClipIndex(i);
                      setTime(videoPosition(clipKey(c)) ?? { at: 0, length: 0 });
                    }}
                  >
                    Video {i + 1}
                  </button>
                ))}
              </div>
            )}
            <QuickNote lessonId={lesson.id} at={time.at} video={video} />
          </>
        )}

        {step === 'notes' && (
          <>
            {/* With no video, the reading is the lesson, so it comes first and stands out. */}
            {!clip && reading.length > 0 && (
              <section className={styles.block}>
                <h2>Start here</h2>
                <LinkRows links={reading} big />
              </section>
            )}
            {lesson.studyNote ? (
              <section className={styles.guide} data-after={!clip && reading.length > 0 ? '' : undefined}>
                <MarkdownView content={lesson.studyNote} idPrefix="note" />
              </section>
            ) : (
              topicNote && (
                <section className={styles.block}>
                  <h2>The idea behind this topic</h2>
                  <p className={styles.lead}>{topicNote}</p>
                </section>
              )
            )}
            {clip && reading.length > 0 && (
              <section className={styles.block}>
                <h2>{lesson.studyNote ? 'Go deeper' : 'Read'}</h2>
                <LinkRows links={reading} />
              </section>
            )}
            <section className={styles.block}>
              <h2>Your notes</h2>
              <MyNotes lessonId={lesson.id} onSeek={clip ? seek : undefined} />
            </section>
          </>
        )}

        {step === 'practice' && (
          <>
            {practice.length > 0 && (
              <section className={styles.block}>
                <h2>Solve it</h2>
                <LinkRows links={practice} big={!clip} />
              </section>
            )}
            {practice.length === 0 && !codeDrill && (
              <section className={styles.block}>
                <h2>Say it back</h2>
                <SelfCheck
                  lessonId={lesson.id}
                  cue={buildPromptCue(lesson, trackId)}
                  title={title}
                  studyNote={lesson.studyNote}
                  onOpenNotes={() => open('notes')}
                  onMark={(answer) =>
                    pacer.current?.ask(
                      `Mark my answer to this lesson as an interviewer would. Say what is right, what is wrong, and the one thing to add.\n\nMy answer:\n${answer.slice(0, 4000)}`,
                      'Mark my answer'
                    )
                  }
                />
              </section>
            )}
            {canCode && (
              <details className={styles.pad} open={codeDrill}>
                <summary>{practice.length > 0 ? 'Try it here first' : 'Write it here'}</summary>
                <PythonScratchpad
                  draftKey={lesson.id}
                  problemId={lesson.id}
                  title={title}
                  mode={mode}
                  onAskPacerReview={(code) =>
                    pacer.current?.ask(
                      `Review my Python for "${title}". Check correctness, edge cases and complexity, and point at the exact lines to fix.\n\n\`\`\`python\n${code.slice(0, 5000)}\n\`\`\``,
                      'Review my code'
                    )
                  }
                />
              </details>
            )}
          </>
        )}
      </div>

      {complete && (
        <section className={styles.cleared} aria-live="polite">
          {justCleared && <SolveSweep />}
          <h2>Topic cleared</h2>
          <RecallButtons problemId={lesson.id} question="How well do you know it?" />
        </section>
      )}

      <div className={styles.finish}>
        <button type="button" role="checkbox" aria-checked={stepDone} className={styles.tickLine} onClick={() => mark(step, !stepDone)}>
          <span className={`${styles.box} ${stepDone ? styles.boxDone : ''}`}>{stepDone && <Check size={11} strokeWidth={3.5} />}</span>
          {STEP_LABEL[step]} done
        </button>
        <div className={styles.move}>
          {prev && (
            <Link to={to(prev)} className={styles.textLink} title={plainTitle(prev.title)}>
              Previous
            </Link>
          )}
          <Link to={next ? to(next) : `/track/${trackId}`} className={styles.go}>
            {next ? 'Next topic' : 'Back to the course'} <ArrowRight size={16} />
          </Link>
        </div>
      </div>
      {next && <p className={styles.upNext}>Up next: {plainTitle(next.title)}</p>}

      <AskPacer ref={pacer} lessonId={lesson.id} step={step} context={context} onOpenChat={() => setDrawer(true)} />

      {/* On the body, so the square corners of this page don't reach the shared drawer. */}
      {drawer &&
        createPortal(
          <div data-tint style={{ '--tint': meta.accent } as CSSProperties}>
            <AITutorDrawer
              topicKey={lesson.id}
              topicTitle={group.title}
              trackTitle={meta.label}
              patternTip={topicNote}
              problems={group.problems}
              currentProblem={lesson}
              mode={mode}
              initialTab="tutor"
              onClose={() => setDrawer(false)}
            />
          </div>,
          document.body
        )}
    </main>
  );
}
