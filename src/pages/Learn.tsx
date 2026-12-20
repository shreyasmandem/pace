import { useEffect, useMemo, useRef, useState, type CSSProperties } from 'react';
import { createPortal } from 'react-dom';
import { Link, Navigate, useParams } from 'react-router-dom';
import { ArrowRight, Check } from 'lucide-react';
import { TRACK_META, getTopicNote, getTrack } from '../data';
import { noteUserSolveIntent } from '../lib/celebrate';
import { buildPromptCue, getModeForTrack } from '../lib/flashcards';
import type { TutorContext } from '../lib/groq';
import { rememberLesson, resumeLesson } from '../lib/lastLesson';
import { lessonClips, lessonPlan, type Clip } from '../lib/lesson';
import { plainTitle } from '../lib/studyPlan';
import { isWatched, shareWatched, videoPosition } from '../lib/videoPosition';
import { usePaceStore } from '../state/store';
import type { Problem, TopicGroup, TrackId } from '../types';
import AITutorDrawer from '../components/AITutorDrawer';
import Lane from '../components/Lane';
import MarkdownView from '../components/MarkdownView';
import PythonScratchpad from '../components/PythonScratchpad';
import { SolveBurst, SolveSweep } from '../components/SolveBurst';
import AskPacer, { type PacerHandle } from '../components/lesson/AskPacer';
import LessonVideo, { clipKey, type VideoHandle } from '../components/lesson/LessonVideo';
import LinkRows from '../components/lesson/LinkRows';
import MyNotes, { QuickNote } from '../components/lesson/MyNotes';
import SelfCheck from '../components/lesson/SelfCheck';
import Syllabus, { topicName } from '../components/lesson/Syllabus';
import { RecallButtons } from '../components/plan/PlanRow';
import CourseIcon from '../components/pixel/CourseIcon';
import Runner from '../components/pixel/Runner';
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
  const language = usePaceStore((s) => s.tutorLanguage || 'python');
  const complete = usePaceStore((s) => Boolean(s.progress[lesson.id]));
  const toggleProblem = usePaceStore((s) => s.toggleProblem);

  const { reading, practice } = lessonPlan(lesson);
  const clips = useMemo(() => lessonClips(lesson, group.problems), [lesson, group]);
  const positionOf = (c: Clip) => videoPosition(clipKey(lesson.id, c));

  const [clipIndex, setClipIndex] = useState(0);
  const clip = clips[clipIndex];
  const [time, setTime] = useState(() => {
    return (clips[0] && positionOf(clips[0])) ?? { at: 0, length: 0 };
  });
  const [justDone, setJustDone] = useState(false);
  const [drawer, setDrawer] = useState(false);
  const video = useRef<VideoHandle>(null);
  const pacer = useRef<PacerHandle>(null);
  const notes = useRef<HTMLElement>(null);
  // Once it has been done this visit, unticking it is a choice: the video must not tick it again.
  const wasDone = useRef(complete);
  if (complete) wasDone.current = true;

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

  const toggle = () => {
    if (!complete) noteUserSolveIntent(lesson.id);
    setJustDone(!complete);
    toggleProblem(lesson.id);
  };

  // Fires many times near the end of a video. With several videos, the last one unwatched counts.
  const onWatched = () => {
    if (wasDone.current) return;
    if (!clips.every((c) => c === clip || isWatched(positionOf(c), c))) return;
    wasDone.current = true;
    toggle();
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

  // Whole numbers, so the runner jogs on now and then instead of twitching every second.
  const percent = complete ? 100 : clip ? Math.round(shareWatched(time, clip) * 100) : 0;

  const practicePart = (
    <section key="practice" className={styles.part}>
      <h2>Practice</h2>
      {practice && <LinkRows links={[practice]} big />}
      {!practice && !codeDrill && (
        <SelfCheck
          lessonId={lesson.id}
          cue={buildPromptCue(lesson, trackId)}
          title={title}
          studyNote={lesson.studyNote}
          onOpenNotes={() => notes.current?.scrollIntoView({ behavior: 'smooth' })}
          onMark={(answer) =>
            pacer.current?.ask(
              `Mark my answer to this lesson as an interviewer would. Say what is right, what is wrong, and the one thing to add.\n\nMy answer:\n${answer.slice(0, 4000)}`,
              'Mark my answer'
            )
          }
        />
      )}
      {canCode && (
        <details className={styles.pad} open={codeDrill}>
          <summary>{practice ? 'Try it here first' : 'Write it here'}</summary>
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
    </section>
  );

  const notesPart = (clip || reading.length > 0 || lesson.studyNote) && (
    <section key="notes" ref={notes} className={styles.part}>
      <h2>Notes</h2>
      {/* With no video, the reading is the lesson, so it comes first and stands out. */}
      {!clip && reading.length > 0 && <LinkRows links={reading} big />}
      {lesson.studyNote ? (
        <div className={styles.guide}>
          <MarkdownView content={lesson.studyNote} idPrefix="note" />
        </div>
      ) : (
        topicNote && <p className={styles.lead}>{topicNote}</p>
      )}
      {clip && reading.length > 0 && <LinkRows links={reading} />}
      <h3>Your notes</h3>
      <MyNotes lessonId={lesson.id} onSeek={clip ? (seconds) => video.current?.seek(seconds) : undefined} />
    </section>
  );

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

      <div className={styles.top}>
        <div className={styles.track}>
          <Runner percent={percent} pixel={3} />
        </div>
        <span className={styles.stretch} style={{ '--fill': percent / 100 } as CSSProperties} />
        <div className={styles.tickRow}>
          <button type="button" role="checkbox" aria-checked={complete} className={styles.tick} onClick={toggle}>
            <span className={`${styles.box} ${complete ? styles.boxDone : ''}`}>
              {complete && <Check size={14} strokeWidth={3.5} />}
              {complete && justDone && <SolveBurst />}
            </span>
            {complete ? 'Done' : 'Mark as done'}
          </button>
          {clip && !complete && <span className={styles.hint}>Watch 80% of the video and this ticks itself.</span>}
        </div>
      </div>

      {clip && (
        <section aria-label="Video">
          <LessonVideo
            ref={video}
            lessonId={lesson.id}
            clip={clip}
            title={title}
            onTime={(at, length) => {
              if (Math.floor(at) !== Math.floor(time.at) || length !== time.length) setTime({ at, length });
            }}
            onWatched={onWatched}
          />
          {clips.length > 1 && (
            <div className={styles.clips} role="group" aria-label="Videos in this lesson">
              {clips.map((c, i) => (
                <button
                  key={clipKey(lesson.id, c)}
                  type="button"
                  aria-pressed={i === clipIndex}
                  onClick={() => {
                    setClipIndex(i);
                    setTime(positionOf(c) ?? { at: 0, length: 0 });
                  }}
                >
                  Video {i + 1}
                </button>
              ))}
            </div>
          )}
          <QuickNote lessonId={lesson.id} at={time.at} video={video} />
        </section>
      )}

      {clip ? [practicePart, notesPart] : [notesPart, practicePart]}

      {complete && (
        <section className={styles.cleared} aria-live="polite">
          {justDone && <SolveSweep />}
          <h2>Topic cleared</h2>
          <RecallButtons problemId={lesson.id} question="How well do you know it?" />
        </section>
      )}

      <div className={styles.finish}>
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

      <AskPacer ref={pacer} lessonId={lesson.id} context={context} onOpenChat={() => setDrawer(true)} />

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
