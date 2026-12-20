import { useEffect, useState } from 'react';
import type { Mood } from './PacerBot';

/** How a quiz answer was marked. The quiz prompt asks for replies to open with one of these. */
export function verdict(reply: string): 'right' | 'wrong' | null {
  const start = reply.replace(/^[\s*#_>"']+/, '').toLowerCase();
  if (start.startsWith('correct')) return 'right';
  if (start.startsWith('not quite')) return 'wrong';
  return null;
}

/** Asks for one question at a time, marked in a way `verdict` can read. */
export const quizPrompt = (topic: string) =>
  `Quiz me on ${topic}, one short question at a time, and wait for my answer. When I answer, start your reply with exactly "Correct!" or "Not quite.", explain why in a line or two, then ask the next question. Make it a little harder each time I get one right.`;

const GLOW_MS = 3600;

/** Turns what the chat is doing into how Pacer looks. Call `finish` when a reply is complete. */
export function usePacerMood(doing: { loading: boolean; writing: boolean; failed: boolean; hearing?: boolean; typing?: boolean }): {
  mood: Mood;
  finish: (reply: string) => void;
} {
  const [after, setAfter] = useState<Mood | null>(null);
  useEffect(() => {
    if (!after) return;
    const id = setTimeout(() => setAfter(null), GLOW_MS);
    return () => clearTimeout(id);
  }, [after]);

  const mood: Mood = doing.loading
    ? doing.writing ? 'write' : 'think'
    : doing.failed ? 'oops'
    : doing.hearing ? 'hear'
    : after ?? (doing.typing ? 'listen' : 'idle');

  return {
    mood,
    finish: (reply) => {
      const mark = verdict(reply);
      setAfter(mark === 'right' ? 'win' : mark === 'wrong' ? 'aww' : 'happy');
    },
  };
}
