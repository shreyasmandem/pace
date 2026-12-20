import { useEffect, useMemo, useRef, useState, type CSSProperties } from 'react';
import { Link, Navigate, useNavigate, useParams } from 'react-router-dom';
import { ArrowLeft, ArrowRight, BookOpen, Check, ChevronDown, ExternalLink, Sparkles, Square } from 'lucide-react';
import { TRACK_META, getTopicNote, getTrack, isCustomTrack } from '../data';
import { streamGroqTutor, type ChatHistoryEntry, type TutorContext } from '../lib/groq';
import { plainTitle } from '../lib/studyPlan';
import { usePaceStore } from '../state/store';
import type { Problem, TrackId } from '../types';
import AITutorDrawer from '../components/AITutorDrawer';
import Lane from '../components/Lane';
import MarkdownView from '../components/MarkdownView';
import styles from './Learn.module.css';

type Mode = NonNullable<TutorContext['mode']>;
const MODE: Partial<Record<string, Mode>> = {
  sysdesign: 'sysdesign',
  aiml: 'aiml',
  mlcore: 'mlcore',
  csfund: 'csfund',
  behavioral: 'behavioral',
  quant: 'quant',
};

/** Turns any YouTube link we store into something an iframe can play. */
function embedUrl(link?: string | null): string | null {
  if (!link) return null;
  const list = link.match(/[?&]list=([\w-]+)/)?.[1];
  const id = link.match(/[?&]v=([\w-]{11})/)?.[1] || link.match(/youtu\.be\/([\w-]{11})/)?.[1] || link.match(/\/embed\/([\w-]{11})/)?.[1];
  const base = 'https://www.youtube-nocookie.com/embed';
  if (id) return `${base}/${id}?rel=0&modestbranding=1${list ? `&list=${list}` : ''}`;
  if (list) return `${base}/videoseries?list=${list}&rel=0`;
  return null;
}

const ASKS = [
  { label: 'Explain it simply', prompt: 'Explain this topic in simple terms, as if I am new to it. Use one concrete example.' },
  { label: 'Summarize', prompt: 'Summarize this lesson in 5 bullet points I can revise the night before an interview.' },
  { label: 'Quiz me', prompt: 'Ask me 3 short questions that check whether I understood this lesson. Number them and wait for my answers. Do not give the answers yet.' },
  { label: 'Real-life example', prompt: 'Give me a real-life example of where this shows up in production systems or interviews.' },
];

export default function Learn() {
  const { trackId, problemId } = useParams<{ trackId: string; problemId?: string }>();
  const navigate = useNavigate();
  const id = (trackId ?? '') as TrackId;
  const meta = TRACK_META[id];
  const track = getTrack(id);
  const progress = usePaceStore((s) => s.progress);
  const toggleProblem = usePaceStore((s) => s.toggleProblem);
  const preferredLanguage = usePaceStore((s) => s.tutorLanguage || 'python');

  const flat = useMemo(() => track.groups.flatMap((g) => g.problems.map((p) => ({ p, g }))), [track]);
  const index = flat.findIndex((x) => x.p.id === problemId);
  const current = index >= 0 ? flat[index] : null;

  const [openGroups, setOpenGroups] = useState<Record<string, boolean>>({});
  const [reply, setReply] = useState('');
  const [thinking, setThinking] = useState(false);
  const [asked, setAsked] = useState('');
  const [question, setQuestion] = useState('');
  const [history, setHistory] = useState<ChatHistoryEntry[]>([]);
  const [drawer, setDrawer] = useState(false);
  const abortRef = useRef<AbortController | null>(null);
  const activeRef = useRef<HTMLButtonElement | null>(null);

  // A new lesson starts at the top with a clean tutor.
  useEffect(() => {
    abortRef.current?.abort();
    setReply('');
    setAsked('');
    setHistory([]);
    setThinking(false);
    window.scrollTo(0, 0);
    if (current) setOpenGroups((o) => ({ ...o, [current.g.id]: true }));
    return () => abortRef.current?.abort();
  }, [problemId]); // eslint-disable-line react-hooks/exhaustive-deps

  useEffect(() => {
    activeRef.current?.scrollIntoView({ block: 'nearest' });
  }, [problemId]);

  if (!meta || isCustomTrack(id) && flat.length === 0) return <Navigate to="/" replace />;
  if (!current) {
    const first = flat.find((x) => !progress[x.p.id]) ?? flat[0];
    return first ? <Navigate to={`/learn/${id}/${first.p.id}`} replace /> : <Navigate to={`/track/${id}`} replace />;
  }

  const { p: lesson, g: group } = current;
  const prev = flat[index - 1]?.p;
  const next = flat[index + 1]?.p;
  const solved = !!progress[lesson.id];
  const video = embedUrl(lesson.links.youtube);
  const done = flat.filter((x) => progress[x.p.id]).length;
  const percent = flat.length ? (done / flat.length) * 100 : 0;
  const tint = { '--tint': meta.accent } as CSSProperties;
  const source = lesson.links.doc || lesson.links.article || lesson.links.leetcode || lesson.links.practice || lesson.links.gfg;

  const context: TutorContext = {
    topicTitle: group.title,
    trackTitle: meta.label,
    patternTip: getTopicNote(id, group.id, group.title) ?? undefined,
    problems: group.problems.map((x) => ({ title: x.title, difficulty: x.difficulty })),
    currentProblem: {
      id: lesson.id,
      title: lesson.title,
      difficulty: lesson.difficulty,
      studyNote: lesson.studyNote,
      ddiaRef: lesson.ddiaRef,
      sourceRef: lesson.sourceRef,
    },
    preferredLanguage,
    mode: MODE[id] ?? 'dsa',
  };

  async function ask(text: string, label?: string) {
    const message = text.trim();
    if (!message || thinking) return;
    abortRef.current?.abort();
    const controller = new AbortController();
    abortRef.current = controller;
    const nextHistory: ChatHistoryEntry[] = [...history, { role: 'user', content: message }];
    setAsked(label ?? message);
    setReply('');
    setThinking(true);
    setQuestion('');
    try {
      const answer = await streamGroqTutor(context, nextHistory, message, {
        signal: controller.signal,
        onToken: (t) => setReply(t),
      });
      if (answer) {
        setReply(answer);
        setHistory([...nextHistory, { role: 'assistant', content: answer }]);
      }
    } catch (err) {
      if (!controller.signal.aborted) setReply(err instanceof Error ? err.message : 'Pacer could not answer just now. Try again.');
    } finally {
      setThinking(false);
    }
  }

  function finish() {
    if (!solved) toggleProblem(lesson.id);
    navigate(next ? `/learn/${id}/${next.id}` : `/track/${id}`);
  }

  return (
    <div className={styles.page} data-tint style={tint}>
      <aside className={styles.syllabus}>
        <Link to={`/track/${id}`} className={styles.back}>
          <ArrowLeft size={14} /> {meta.label}
        </Link>
        <div className={styles.progress}>
          <span>
            {done} of {flat.length} done
          </span>
          <Lane percent={percent} color={meta.accent} size="sm" />
        </div>
        <nav className={styles.groups} aria-label="Syllabus">
          {track.groups.map((g, gi) => {
            const gDone = g.problems.filter((x) => progress[x.id]).length;
            const open = openGroups[g.id] ?? false;
            return (
              <div key={g.id} className={styles.group}>
                <button
                  type="button"
                  className={styles.groupHead}
                  aria-expanded={open}
                  onClick={() => setOpenGroups((o) => ({ ...o, [g.id]: !open }))}
                >
                  <span className={styles.groupNum}>{String(gi + 1).padStart(2, '0')}</span>
                  <span className={styles.groupTitle}>{plainTitle(g.title).replace(/^\d+\s*·\s*/, '')}</span>
                  <span className={styles.groupCount}>
                    {gDone}/{g.problems.length}
                  </span>
                  <ChevronDown size={14} className={open ? styles.chevOpen : styles.chev} />
                </button>
                {open && (
                  <ul className={styles.items}>
                    {g.problems.map((x) => {
                      const isCurrent = x.id === lesson.id;
                      return (
                        <li key={x.id}>
                          <button
                            type="button"
                            ref={isCurrent ? activeRef : undefined}
                            className={`${styles.item} ${isCurrent ? styles.itemActive : ''}`}
                            aria-current={isCurrent ? 'true' : undefined}
                            onClick={() => navigate(`/learn/${id}/${x.id}`)}
                          >
                            <span className={`${styles.dot} ${progress[x.id] ? styles.dotDone : ''}`}>
                              {progress[x.id] && <Check size={10} strokeWidth={3.5} />}
                            </span>
                            <span className={styles.itemTitle}>{plainTitle(x.title)}</span>
                            {x.links.youtube && <span className={styles.itemKind}>Video</span>}
                          </button>
                        </li>
                      );
                    })}
                  </ul>
                )}
              </div>
            );
          })}
        </nav>
      </aside>

      <main className={styles.main}>
        <p className={styles.crumb}>
          {meta.shortLabel} · {plainTitle(group.title).replace(/^\d+\s*·\s*/, '')}
        </p>

        {video ? (
          <div className={styles.player}>
            <iframe
              key={lesson.id}
              src={video}
              title={plainTitle(lesson.title)}
              loading="lazy"
              allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture"
              allowFullScreen
              referrerPolicy="strict-origin-when-cross-origin"
            />
          </div>
        ) : (
          <div className={styles.noVideo}>
            <BookOpen size={20} />
            <span>This lesson is a reading and practice item. Start with the study guide below.</span>
          </div>
        )}

        <div className={styles.titleRow}>
          <h1 className={styles.title}>{plainTitle(lesson.title)}</h1>
          <span className={styles.diff}>{lesson.difficulty}</span>
        </div>

        <div className={styles.actions}>
          <button type="button" className={styles.ghost} disabled={!prev} onClick={() => prev && navigate(`/learn/${id}/${prev.id}`)}>
            <ArrowLeft size={15} /> Previous
          </button>
          <button type="button" className={styles.primary} onClick={finish}>
            {solved ? 'Next topic' : next ? 'Mark complete & next' : 'Mark complete'} <ArrowRight size={15} />
          </button>
          {!solved && next && (
            <button type="button" className={styles.ghost} onClick={() => navigate(`/learn/${id}/${next.id}`)}>
              Skip
            </button>
          )}
          {source && (
            <a className={styles.source} href={source} target="_blank" rel="noopener noreferrer">
              Open source <ExternalLink size={13} />
            </a>
          )}
        </div>

        <section className={styles.ai} aria-label="Pacer AI">
          <div className={styles.aiHead}>
            <Sparkles size={15} />
            <span>Dive deeper on this topic</span>
            <button type="button" className={styles.openChat} onClick={() => setDrawer(true)}>
              Open full chat
            </button>
          </div>
          <div className={styles.chips}>
            {ASKS.map((a) => (
              <button key={a.label} type="button" className={styles.chip} disabled={thinking} onClick={() => ask(a.prompt, a.label)}>
                {a.label}
              </button>
            ))}
          </div>
          {(asked || reply) && (
            <div className={styles.answer} aria-live="polite">
              <p className={styles.asked}>{asked}</p>
              {reply ? <MarkdownView content={reply} isStreaming={thinking} idPrefix="learn" /> : <p className={styles.muted}>Thinking…</p>}
              {thinking && (
                <button type="button" className={styles.stop} onClick={() => abortRef.current?.abort()}>
                  <Square size={11} /> Stop
                </button>
              )}
            </div>
          )}
          <form
            className={styles.askRow}
            onSubmit={(e) => {
              e.preventDefault();
              ask(question);
            }}
          >
            <input
              value={question}
              onChange={(e) => setQuestion(e.target.value)}
              placeholder={history.length ? 'Answer or ask a follow-up…' : 'Ask anything about this lesson…'}
              aria-label="Ask Pacer about this lesson"
            />
            <button type="submit" disabled={thinking || !question.trim()}>
              Ask
            </button>
          </form>
        </section>

        {lesson.studyNote && (
          <section className={styles.note}>
            <h2>Study guide</h2>
            <MarkdownView content={lesson.studyNote} idPrefix="note" />
          </section>
        )}
        {lesson.sourceRef && <p className={styles.muted}>Source: {lesson.sourceRef}</p>}
      </main>

      {drawer && (
        <AITutorDrawer
          topicKey={`${id}-${group.id}`}
          topicTitle={group.title}
          trackTitle={meta.label}
          patternTip={context.patternTip}
          problems={group.problems as Problem[]}
          currentProblem={lesson}
          mode={context.mode}
          onClose={() => setDrawer(false)}
        />
      )}
    </div>
  );
}
