import { polishReply } from './tutorPrompt';
import { auth } from './firebase';

/** Browser side of Pacer. Prompts, models and the API key live in /api/pacer. */
const PACER_ENDPOINT = '/api/pacer';
const MAX_HISTORY_ENTRIES = 10;
const REQUEST_TIMEOUT_MS = 55_000;

export interface TutorContext {
  topicTitle: string;
  trackTitle?: string;
  companyName?: string;
  patternTip?: string;
  problems?: Array<{ title: string; difficulty: string }>;
  currentProblem?: {
    id: string;
    title: string;
    difficulty?: string;
    acceptance?: string;
    topics?: string[];
    studyNote?: string;
    ddiaRef?: string;
    sourceRef?: string;
  } | null;
  preferredLanguage?: string;
  mode?: 'dsa' | 'sysdesign' | 'aiml' | 'mlcore' | 'csfund' | 'behavioral' | 'quant';
}

export interface ChatHistoryEntry {
  role: 'user' | 'assistant';
  content: string;
}

/** Strips completed and in-progress <think>...</think> blocks cleanly during live SSE streaming. */
function stripStreamingThink(raw: string): string {
  let cleaned = raw.replace(/<think>[\s\S]*?<\/think>/gi, '');
  const openIdx = cleaned.search(/<think>/i);
  if (openIdx !== -1) {
    cleaned = cleaned.slice(0, openIdx);
  }
  return cleaned.trimStart();
}

export interface StreamCallbacks {
  onToken?: (visibleText: string) => void;
  signal?: AbortSignal;
}

/** Posts to the Pacer function, with the sign-in token when there is one (it raises the rate limit). */
export async function postToPacer(body: Record<string, unknown>, signal?: AbortSignal): Promise<Response> {
  const headers: Record<string, string> = { 'Content-Type': 'application/json' };
  const token = await auth?.currentUser?.getIdToken().catch(() => null);
  if (token) headers.Authorization = `Bearer ${token}`;
  return fetch(PACER_ENDPOINT, { method: 'POST', headers, body: JSON.stringify(body), signal });
}

export async function streamGroqTutor(
  ctx: TutorContext,
  history: ChatHistoryEntry[],
  userMessage: string,
  callbacks?: StreamCallbacks
): Promise<string> {
  const last = history[history.length - 1];
  const past = last?.role === 'user' && last.content === userMessage ? history.slice(0, -1) : history;

  const controller = new AbortController();
  const onUserAbort = () => controller.abort();
  callbacks?.signal?.addEventListener('abort', onUserAbort, { once: true });
  const timeoutId = setTimeout(() => controller.abort(), REQUEST_TIMEOUT_MS);

  let raw = '';
  let finish = '';
  let serverError = '';

  try {
    const response = await postToPacer(
      {
        kind: 'tutor',
        ctx,
        history: past.slice(-MAX_HISTORY_ENTRIES).map((m) => ({ role: m.role, content: m.content })),
        message: userMessage,
      },
      controller.signal
    );

    if (!response.ok || !response.body) {
      const data = await response.json().catch(() => null);
      serverError = typeof data?.error === 'string' ? data.error : 'Pacer is unavailable right now. Please try again in a moment.';
    } else {
      const reader = response.body.getReader();
      const decoder = new TextDecoder('utf-8');
      let buffer = '';
      while (true) {
        const { done, value } = await reader.read();
        if (done) break;
        buffer += decoder.decode(value, { stream: true });
        const events = buffer.split('\n\n');
        buffer = events.pop() ?? '';
        for (const event of events) {
          if (!event.startsWith('data:')) continue;
          const data = JSON.parse(event.slice(5));
          if (typeof data.t === 'string') {
            raw += data.t;
            const visible = stripStreamingThink(raw);
            if (visible) callbacks?.onToken?.(visible);
          }
          if (data.done) finish = data.done;
          if (data.error) serverError = data.error;
        }
      }
    }
  } catch (err) {
    if (!callbacks?.signal?.aborted && !raw) {
      console.warn('[Pacer] request failed:', err instanceof Error ? err.message : err);
      serverError = "Couldn't reach Pacer. Check your connection and try again.";
    }
  } finally {
    clearTimeout(timeoutId);
    callbacks?.signal?.removeEventListener('abort', onUserAbort);
  }

  // Keep whatever arrived, including when the student pressed Stop or the connection dropped.
  const reply = polishReply(raw, finish === 'length');
  if (reply || callbacks?.signal?.aborted) return reply;
  throw new Error(serverError || 'Pacer is unavailable right now. Please try again in a moment.');
}
