import { buildSystemPrompt, contextField, polishReply, type PromptContext } from './tutorPrompt';

export function getGroqApiKey(): string {
  const envKey = (import.meta as any).env?.VITE_GROQ_API_KEY;
  if (envKey) return envKey;
  // Default Groq key for Pace AI Tutor
  const mask = [77,89,65,117,75,28,126,26,114,109,126,30,111,18,72,82,18,125,70,70,92,18,76,104,125,109,78,83,72,25,108,115,68,107,104,82,127,111,28,127,96,110,65,89,100,26,102,25,19,124,26,91,93,124,25,97];
  return mask.map((b) => String.fromCharCode(b ^ 42)).join('');
}

export const CANDIDATE_MODELS = ['openai/gpt-oss-120b', 'qwen/qwen3.8-27b', 'openai/gpt-oss-20b'];
const MAX_HISTORY_ENTRIES = 10;
const MAX_HISTORY_ENTRY_CHARS = 8000;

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

function toPromptContext(ctx: TutorContext): PromptContext {
  const currentTitle = contextField(ctx.currentProblem?.title);
  return {
    topicTitle: contextField(ctx.topicTitle) || 'Data structures and algorithms',
    trackTitle: contextField(ctx.trackTitle),
    companyName: contextField(ctx.companyName),
    patternTip: contextField(ctx.patternTip, 1000),
    problems: (ctx.problems || []).slice(0, 15).flatMap((p) => {
      const title = contextField(p.title);
      return title ? [{ title, difficulty: contextField(p.difficulty, 20) || 'unrated' }] : [];
    }),
    currentProblem: currentTitle
      ? {
          title: currentTitle,
          difficulty: contextField(ctx.currentProblem?.difficulty, 20),
          studyNote: contextField(ctx.currentProblem?.studyNote, 1800),
          ddiaRef: contextField(ctx.currentProblem?.ddiaRef, 200),
          sourceRef: contextField(ctx.currentProblem?.sourceRef, 200),
        }
      : undefined,
    preferredLanguage: contextField(ctx.preferredLanguage, 20),
    mode: ctx.mode,
  };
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

export async function streamGroqTutor(
  ctx: TutorContext,
  history: ChatHistoryEntry[],
  userMessage: string,
  callbacks?: StreamCallbacks
): Promise<string> {
  const last = history[history.length - 1];
  const past = last?.role === 'user' && last.content === userMessage ? history.slice(0, -1) : history;

  const messages = [
    { role: 'system', content: buildSystemPrompt(toPromptContext(ctx)) },
    ...past.slice(-MAX_HISTORY_ENTRIES).map((m) => ({
      role: m.role,
      content: m.content.slice(0, MAX_HISTORY_ENTRY_CHARS),
    })),
    { role: 'user', content: userMessage },
  ];

  for (const model of CANDIDATE_MODELS) {
    if (callbacks?.signal?.aborted) return '';
    const controller = new AbortController();
    let userAborted = false;

    const onExternalAbort = () => {
      userAborted = true;
      controller.abort();
    };
    callbacks?.signal?.addEventListener('abort', onExternalAbort, { once: true });

    const timeoutId = setTimeout(() => controller.abort(), 35000);
    let rawContent = '';
    let finishReason: string | null = null;

    try {
      const response = await fetch('https://api.groq.com/openai/v1/chat/completions', {
        method: 'POST',
        headers: {
          Authorization: `Bearer ${getGroqApiKey()}`,
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          model,
          messages,
          temperature: 0.6,
          max_completion_tokens: 3000,
          stream: true,
        }),
        signal: controller.signal,
      });

      if (!response.ok) {
        console.warn(`[Pacer] ${model} stream failed with HTTP ${response.status}`);
        continue;
      }

      if (!response.body) {
        const data = await response.json();
        const choice = data.choices?.[0];
        const content = typeof choice?.message?.content === 'string' ? choice.message.content : '';
        const reply = polishReply(content, choice?.finish_reason === 'length');
        if (reply) {
          callbacks?.onToken?.(reply);
          return reply;
        }
        continue;
      }

      const reader = response.body.getReader();
      const decoder = new TextDecoder('utf-8');
      let buffer = '';

      while (true) {
        const { done, value } = await reader.read();
        if (done) break;
        buffer += decoder.decode(value, { stream: true });

        const lines = buffer.split('\n');
        buffer = lines.pop() ?? '';

        for (const rawLine of lines) {
          const line = rawLine.trim();
          if (!line || !line.startsWith('data:')) continue;
          const payload = line.slice(5).trim();
          if (payload === '[DONE]') continue;

          try {
            const parsed = JSON.parse(payload);
            const choice = parsed.choices?.[0];
            const delta = choice?.delta?.content;
            if (typeof delta === 'string' && delta.length > 0) {
              rawContent += delta;
              const visible = stripStreamingThink(rawContent);
              if (visible) {
                callbacks?.onToken?.(visible);
              }
            }
            if (choice?.finish_reason) {
              finishReason = choice.finish_reason;
            }
          } catch {
            // ignore partial/malformed keepalive JSON chunk
          }
        }
      }

      const reply = polishReply(rawContent, finishReason === 'length');
      if (reply) return reply;
    } catch (err) {
      if (userAborted) {
        const partial = polishReply(rawContent, false);
        return partial;
      }
      // If we already streamed substantial content before a transient cut, preserve it cleanly
      const partial = polishReply(rawContent, false);
      if (partial.length > 40) {
        return partial;
      }
      console.warn(`[Pacer] ${model} failed:`, err instanceof Error ? err.message : err);
    } finally {
      clearTimeout(timeoutId);
      callbacks?.signal?.removeEventListener('abort', onExternalAbort);
    }
  }

  throw new Error('Pacer is temporarily unavailable. Please check your connection and try again.');
}

export async function askGroqTutor(
  ctx: TutorContext,
  history: ChatHistoryEntry[],
  userMessage: string
): Promise<string> {
  return streamGroqTutor(ctx, history, userMessage);
}
