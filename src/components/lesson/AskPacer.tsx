import { forwardRef, useEffect, useImperativeHandle, useRef, useState } from 'react';
import { streamGroqTutor, type TutorContext } from '../../lib/groq';
import type { LessonStep } from '../../lib/lesson';
import { usePaceStore, type ChatMessage } from '../../state/store';
import MarkdownView from '../MarkdownView';
import styles from './lesson.module.css';

const ASKS = {
  simple: { label: 'Explain it simply', prompt: 'Explain this topic in simple terms, as if I am new to it. Use one concrete example.' },
  sum: { label: 'Summarize', prompt: 'Summarize this lesson in 5 bullet points I can revise the night before an interview.' },
  real: { label: 'Real-life example', prompt: 'Give me a real-life example of where this shows up in production systems or interviews.' },
  quiz: {
    label: 'Quiz me',
    prompt: 'Ask me 3 short questions that check whether I understood this lesson. Number them and wait for my answers. Do not give the answers yet.',
  },
  hint: { label: 'Give me a hint', prompt: 'Give me one hint that gets me moving on this, without giving the answer away.' },
};
const FOR_STEP: Record<LessonStep, (keyof typeof ASKS)[]> = {
  watch: ['simple', 'real', 'sum', 'quiz'],
  notes: ['simple', 'sum', 'real', 'quiz'],
  practice: ['hint', 'quiz', 'simple', 'real', 'sum'],
};
const NONE: ChatMessage[] = [];

export interface PacerHandle {
  ask: (prompt: string, label: string) => void;
}

/** Pacer inside the lesson. Shares its conversation with the full chat, so either can carry on. */
const AskPacer = forwardRef<PacerHandle, { lessonId: string; step: LessonStep; context: TutorContext; onOpenChat: () => void }>(function AskPacer(
  { lessonId, step, context, onOpenChat },
  ref
) {
  const chat = usePaceStore((s) => s.tutorChats?.[lessonId] ?? NONE);
  const add = usePaceStore((s) => s.addTutorMessage);
  const [question, setQuestion] = useState('');
  const [shown, setShown] = useState<{ asked: string; reply: string; failed?: boolean } | null>(null);
  const [thinking, setThinking] = useState(false);
  const abort = useRef<AbortController | null>(null);
  const root = useRef<HTMLElement>(null);

  useEffect(() => () => abort.current?.abort(), []);

  async function ask(prompt: string, label = prompt) {
    const message = prompt.trim();
    if (!message || thinking) return;
    const controller = new AbortController();
    abort.current = controller;
    setQuestion('');
    setThinking(true);
    setShown({ asked: label, reply: '' });
    let partial = '';
    try {
      const history = [...chat.map(({ role, content }) => ({ role, content })), { role: 'user' as const, content: message }];
      const reply = await streamGroqTutor(context, history, message, {
        signal: controller.signal,
        onToken: (t) => {
          partial = t;
          setShown({ asked: label, reply: t });
        },
      });
      if (reply) {
        add(lessonId, { role: 'user', content: message });
        add(lessonId, { role: 'assistant', content: reply });
        setShown({ asked: label, reply });
      }
    } catch (err) {
      if (controller.signal.aborted) setShown(partial ? { asked: label, reply: partial } : null);
      else setShown({ asked: label, reply: err instanceof Error ? err.message : 'Pacer could not answer just now. Try again.', failed: true });
    } finally {
      setThinking(false);
    }
  }

  useImperativeHandle(ref, () => ({
    ask: (prompt, label) => {
      root.current?.scrollIntoView({ block: 'center', behavior: 'smooth' });
      void ask(prompt, label);
    },
  }));

  return (
    <section ref={root} className={styles.pacer} aria-label="Ask Pacer">
      <div className={styles.pacerHead}>
        <h2>Stuck? Ask Pacer</h2>
        <button type="button" className={styles.textLink} onClick={onOpenChat}>
          {chat.length > 0 ? 'Open the whole chat' : 'Open full chat'}
        </button>
      </div>
      <div className={styles.asks}>
        {FOR_STEP[step].map((k) => (
          <button key={k} type="button" disabled={thinking} onClick={() => ask(ASKS[k].prompt, ASKS[k].label)}>
            {ASKS[k].label}
          </button>
        ))}
      </div>
      {shown && (
        <div className={styles.reply} data-failed={shown.failed || undefined} aria-live="polite">
          <p className={styles.asked}>{shown.asked}</p>
          {shown.reply ? <MarkdownView content={shown.reply} isStreaming={thinking} idPrefix="pacer" /> : <p className={styles.hint}>Thinking…</p>}
          {thinking && (
            <button type="button" className={styles.textLink} onClick={() => abort.current?.abort()}>
              Stop
            </button>
          )}
        </div>
      )}
      <form
        className={styles.quick}
        onSubmit={(e) => {
          e.preventDefault();
          void ask(question);
        }}
      >
        <input
          value={question}
          onChange={(e) => setQuestion(e.target.value)}
          placeholder={shown && !shown.failed ? 'Answer or ask a follow-up' : 'Ask anything about this lesson'}
          aria-label="Ask Pacer about this lesson"
        />
        <button type="submit" disabled={thinking || !question.trim()}>
          Ask
        </button>
      </form>
    </section>
  );
});

export default AskPacer;
