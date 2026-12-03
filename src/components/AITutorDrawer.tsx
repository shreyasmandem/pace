import { useCallback, useEffect, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import {
  BookOpen,
  Bot,
  Check,
  Copy,
  GraduationCap,
  Maximize2,
  Minimize2,
  NotebookPen,
  RotateCcw,
  Send,
  Sparkles,
  X,
} from 'lucide-react';
import { usePaceStore } from '../state/store';
import { askGroqTutor, type TutorContext } from '../lib/groq';
import { acquireBodyScrollLock } from '../lib/bodyScrollLock';
import ErrorBoundary from './ErrorBoundary';
import styles from './AITutorDrawer.module.css';

export interface AITutorDrawerProps {
  topicKey: string;
  topicTitle: string;
  trackTitle?: string;
  companyName?: string;
  patternTip?: string;
  mode?: 'dsa' | 'sysdesign' | 'aiml' | 'mlcore';
  problems?: Array<{ id: string; title: string; difficulty: string }>;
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
  onClose: () => void;
}

const EMPTY_MESSAGES: any[] = [];

export default function AITutorDrawer({
  topicKey,
  topicTitle,
  trackTitle,
  companyName,
  patternTip,
  mode,
  problems,
  currentProblem,
  onClose,
}: AITutorDrawerProps) {
  const effectiveChatKey = currentProblem?.id || topicKey;
  const hasStudyGuide = Boolean(currentProblem?.studyNote);
  const referenceBadge = currentProblem?.sourceRef || currentProblem?.ddiaRef;
  const isMLCore =
    mode === 'mlcore' ||
    Boolean(currentProblem?.id?.startsWith('ml-')) ||
    Boolean(trackTitle?.toLowerCase().includes('core ml'));
  const isAIML =
    !isMLCore &&
    (mode === 'aiml' ||
      Boolean(currentProblem?.id?.startsWith('ai-')) ||
      Boolean(trackTitle?.toLowerCase().includes('ai & ml')));
  const isSystemDesign =
    !isMLCore &&
    !isAIML &&
    (mode === 'sysdesign' ||
      Boolean(currentProblem?.id?.startsWith('sd-')) ||
      Boolean(trackTitle?.toLowerCase().includes('system design')));
  const isMLCodingDrill = Boolean(currentProblem?.id && currentProblem.id.startsWith('ml-drill-'));
  const isLLDItem = Boolean(
    currentProblem?.id &&
      (currentProblem.id.startsWith('sd-lld-') ||
        currentProblem.id.startsWith('sd-lc-') ||
        currentProblem.id.startsWith('sd-patterns-') ||
        currentProblem.id.startsWith('sd-oop-'))
  );
  const isAICodingOrMath = Boolean(
    currentProblem?.id &&
      (currentProblem.id.startsWith('ai-code-') ||
        currentProblem.id.startsWith('ai-attention') ||
        currentProblem.id.startsWith('ai-modern-llm') ||
        currentProblem.id.startsWith('ai-flash-') ||
        currentProblem.id.startsWith('ai-sparse-moe') ||
        currentProblem.id.startsWith('ai-backprop') ||
        currentProblem.id.startsWith('ai-tokenization'))
  );

  const [tab, setTab] = useState<'guide' | 'tutor' | 'notes'>(() => {
    const existingCount = usePaceStore.getState().tutorChats?.[effectiveChatKey]?.length ?? 0;
    return hasStudyGuide && existingCount === 0 ? 'guide' : 'tutor';
  });
  const [input, setInput] = useState('');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [lastFailedMessage, setLastFailedMessage] = useState<string | null>(null);
  const [confirmClear, setConfirmClear] = useState(false);
  const [copiedKey, setCopiedKey] = useState<string | null>(null);
  const [isClosing, setIsClosing] = useState(false);
  const [isFullScreen, setIsFullScreen] = useState(false);
  const [thinkingStep, setThinkingStep] = useState(0);

  const messagesEndRef = useRef<HTMLDivElement>(null);
  const textareaRef = useRef<HTMLTextAreaElement>(null);
  const notesTextareaRef = useRef<HTMLTextAreaElement>(null);
  const closingTimeoutRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  const onCloseRef = useRef(onClose);
  onCloseRef.current = onClose;

  const historyPushedRef = useRef(false);
  const stateKeyRef = useRef<string>('');
  const touchStartRef = useRef<{ x: number; y: number; isLeftEdge: boolean } | null>(null);

  const tutorLanguage = usePaceStore((s) => s.tutorLanguage || 'python');

  const langDisplayName =
    tutorLanguage === 'python'
      ? 'Python 3'
      : tutorLanguage === 'cpp'
      ? 'C++'
      : tutorLanguage === 'java'
      ? 'Java'
      : tutorLanguage === 'javascript'
      ? 'JavaScript'
      : tutorLanguage === 'typescript'
      ? 'TypeScript'
      : tutorLanguage === 'go'
      ? 'Go'
      : tutorLanguage === 'rust'
      ? 'Rust'
      : 'Neutral';

  const THINKING_MESSAGES = isMLCore
    ? [
        'Pacer is deriving it from first principles…',
        'Checking tensor shapes & numerical stability…',
        'Tracing a small numeric example…',
        'Writing it up…',
      ]
    : isAIML
    ? [
        'Pacer is framing the ML problem…',
        'Checking GPU, KV-cache & latency math…',
        'Weighing evals & failure modes…',
        'Writing it up…',
      ]
    : isSystemDesign
    ? [
        'Pacer is checking the requirements…',
        'Estimating bottlenecks & scale…',
        'Weighing architecture trade-offs…',
        'Writing it up…',
      ]
    : [
        'Pacer is reading your question…',
        'Working through a small example…',
        'Checking the edge cases…',
        'Writing it up…',
      ];

  // Dynamic thinking step rotation
  useEffect(() => {
    if (!loading) {
      setThinkingStep(0);
      return;
    }
    const interval = setInterval(() => {
      setThinkingStep((prev) => (prev + 1) % THINKING_MESSAGES.length);
    }, 2000);
    return () => clearInterval(interval);
  }, [loading, THINKING_MESSAGES.length]);

  // Handle close action (from UI button, backdrop, Escape key, or swipe gestures)
  const handleClose = useCallback(() => {
    if (isClosing) return;
    setIsClosing(true);

    if (historyPushedRef.current) {
      historyPushedRef.current = false;
      try {
        if (window.history.state?.pacerDrawer === stateKeyRef.current) {
          window.history.back();
        }
      } catch {
        // ignore
      }
    }

    closingTimeoutRef.current = setTimeout(() => {
      onCloseRef.current();
    }, 240);
  }, [isClosing]);

  // Push history state on mobile viewports only so back swipe closes drawer instead of navigating away
  useEffect(() => {
    const isMobileViewport = typeof window !== 'undefined' && window.innerWidth <= 760;
    if (isMobileViewport) {
      const key = 'pacer_' + Date.now();
      stateKeyRef.current = key;
      try {
        window.history.pushState({ pacerDrawer: key }, '', window.location.href);
        historyPushedRef.current = true;
      } catch {
        // ignore
      }
    }

    const handlePopState = () => {
      if (historyPushedRef.current) {
        historyPushedRef.current = false;
        setIsClosing(true);
        closingTimeoutRef.current = setTimeout(() => {
          onCloseRef.current();
        }, 240);
      }
    };

    window.addEventListener('popstate', handlePopState);

    return () => {
      window.removeEventListener('popstate', handlePopState);
      if (closingTimeoutRef.current) {
        clearTimeout(closingTimeoutRef.current);
      }
      if (historyPushedRef.current) {
        historyPushedRef.current = false;
        try {
          if (window.history.state?.pacerDrawer === stateKeyRef.current) {
            window.history.back();
          }
        } catch {
          // ignore
        }
      }
    };
  }, []);

  // Ref-counted body and document scroll lock
  useEffect(() => acquireBodyScrollLock(), []);

  // Escape key closes modal or exits fullscreen first
  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        if (isFullScreen) {
          setIsFullScreen(false);
        } else {
          handleClose();
        }
      }
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [handleClose, isFullScreen]);

  // Touch handlers for mobile swipe navigation
  const handleTouchStart = (e: React.TouchEvent) => {
    const touch = e.touches[0];
    touchStartRef.current = {
      x: touch.clientX,
      y: touch.clientY,
      isLeftEdge: touch.clientX < 70,
    };
  };

  const handleTouchEnd = (e: React.TouchEvent) => {
    if (!touchStartRef.current) return;
    const touch = e.changedTouches[0];
    const deltaX = touch.clientX - touchStartRef.current.x;
    const deltaY = touch.clientY - touchStartRef.current.y;
    const isLeftEdge = touchStartRef.current.isLeftEdge;
    touchStartRef.current = null;

    // Swipe right to dismiss:
    // Started near left edge and moved right > 45px, or generic swipe right > 90px
    const isHorizontalSwipeRight =
      (isLeftEdge && deltaX > 45 && Math.abs(deltaX) > Math.abs(deltaY) * 1.2) ||
      (deltaX > 90 && Math.abs(deltaX) > Math.abs(deltaY) * 1.4);

    if (isHorizontalSwipeRight) {
      handleClose();
    }
  };

  const handleHeaderTouchEnd = (e: React.TouchEvent) => {
    if (!touchStartRef.current) return;
    const touch = e.changedTouches[0];
    const deltaX = touch.clientX - touchStartRef.current.x;
    const deltaY = touch.clientY - touchStartRef.current.y;

    // Swipe down on header / mobile handle > 50px
    if (deltaY > 50 && deltaY > Math.abs(deltaX) * 1.2) {
      touchStartRef.current = null;
      handleClose();
      return;
    }

    // Swipe right on header > 50px
    if (deltaX > 50 && deltaX > Math.abs(deltaY) * 1.2) {
      touchStartRef.current = null;
      handleClose();
      return;
    }
  };

  // Reset input, errors, and default tab whenever the active problem/topic key changes
  useEffect(() => {
    setInput('');
    setError(null);
    setConfirmClear(false);
    const existingCount = usePaceStore.getState().tutorChats?.[effectiveChatKey]?.length ?? 0;
    setTab(hasStudyGuide && existingCount === 0 ? 'guide' : 'tutor');
  }, [effectiveChatKey, hasStudyGuide]);

  // Zustand Store - safe defensive access with stable EMPTY_MESSAGES fallback
  const chatMessages = usePaceStore((s) => s.tutorChats?.[effectiveChatKey] ?? EMPTY_MESSAGES);
  const addTutorMessage = usePaceStore((s) => s.addTutorMessage);
  const clearTutorChat = usePaceStore((s) => s.clearTutorChat);

  // Manual note support (tied to current problem if present, or topicKey)
  const noteKey = effectiveChatKey;
  const note = usePaceStore((s) => (s.notes && s.notes[noteKey]) ?? '');
  const setNote = usePaceStore((s) => s.setNote);

  // Auto scroll to bottom of chat
  const scrollToBottom = (smooth = true) => {
    messagesEndRef.current?.scrollIntoView({ behavior: smooth ? 'smooth' : 'auto' });
  };

  useEffect(() => {
    if (tab === 'tutor') {
      scrollToBottom(false);
    }
  }, [chatMessages.length, tab, effectiveChatKey]);

  useEffect(() => {
    if (loading) {
      scrollToBottom(true);
    }
  }, [loading, thinkingStep]);

  useEffect(() => {
    if (tab === 'tutor') {
      textareaRef.current?.focus();
    } else if (tab === 'notes') {
      notesTextareaRef.current?.focus();
    }
  }, [tab, effectiveChatKey]);

  // Context passed to Groq
  const tutorContext: TutorContext = {
    topicTitle,
    trackTitle,
    companyName,
    patternTip,
    problems: problems?.map((p) => ({ title: p.title, difficulty: p.difficulty })),
    currentProblem,
    preferredLanguage: tutorLanguage,
    mode: isMLCore ? 'mlcore' : isAIML ? 'aiml' : isSystemDesign ? 'sysdesign' : 'dsa',
  };

  const handleSendMessage = async (textToSend?: string, isRetry = false) => {
    const fallbackRetry = isRetry
      ? lastFailedMessage || [...chatMessages].reverse().find((m) => m.role === 'user')?.content || ''
      : '';
    const messageContent = (textToSend ?? (isRetry ? fallbackRetry : input)).trim();
    if (!messageContent || loading) return;

    if (!isRetry) {
      setInput('');
      if (textareaRef.current) {
        textareaRef.current.style.height = 'auto';
      }
      addTutorMessage(effectiveChatKey, { role: 'user', content: messageContent });
    }
    setError(null);
    setLastFailedMessage(null);

    setLoading(true);
    try {
      const history = isRetry
        ? chatMessages
        : [...chatMessages, { role: 'user' as const, content: messageContent }];
      const assistantReply = await askGroqTutor(tutorContext, history, messageContent);

      addTutorMessage(effectiveChatKey, { role: 'assistant', content: assistantReply });
    } catch (err: any) {
      setLastFailedMessage(messageContent);
      setError(err?.message || 'Failed to connect to AI Tutor. Please try again.');
    } finally {
      setLoading(false);
    }
  };

  const handleInputChange = (e: React.ChangeEvent<HTMLTextAreaElement>) => {
    setInput(e.target.value);
    if (textareaRef.current) {
      textareaRef.current.style.height = 'auto';
      textareaRef.current.style.height = `${Math.min(textareaRef.current.scrollHeight, 120)}px`;
    }
  };

  const handleKeyDown = (e: React.KeyboardEvent<HTMLTextAreaElement>) => {
    if (e.key === 'Enter' && !e.shiftKey) {
      e.preventDefault();
      handleSendMessage();
    }
  };

  const handleCopyCode = async (code: string, key: string) => {
    try {
      await navigator.clipboard.writeText(code);
      setCopiedKey(key);
      setTimeout(() => setCopiedKey((prev) => (prev === key ? null : prev)), 2000);
    } catch {
      // ignore clipboard errors on restricted contexts
    }
  };

  // Helper to render markdown text and code blocks cleanly
  const renderFormattedContent = (content: string, messageKey: string) => {
    if (!content || typeof content !== 'string') return null;
    try {
      // Split by code blocks ```lang ... ``` (supports c++, c#, objective-c, trailing spaces, CRLF)
      const codeBlockRegex = /```([^\n`]*)\r?\n([\s\S]*?)```/g;
      const parts: React.ReactNode[] = [];
      let lastIndex = 0;
      let match: RegExpExecArray | null;
      let blockCounter = 0;

      while ((match = codeBlockRegex.exec(content)) !== null) {
        // Text before code block
        if (match.index > lastIndex) {
          const textSegment = content.slice(lastIndex, match.index);
          parts.push(
            <div key={`text-${lastIndex}`} className={styles.textBlock}>
              {renderInlineMarkdown(textSegment)}
            </div>
          );
        }

        const lang = match[1].trim() || 'code';
        const code = match[2];
        const codeIndex = blockCounter++;
        const blockCopyKey = `${messageKey}-${codeIndex}`;

        parts.push(
          <div key={`code-${codeIndex}`} className={styles.codeBlockWrapper}>
            <div className={styles.codeBlockHeader}>
              <span className={styles.codeBlockLang}>{lang}</span>
              <button
                type="button"
                className={styles.copyBtn}
                onClick={() => handleCopyCode(code, blockCopyKey)}
                title="Copy code"
              >
                {copiedKey === blockCopyKey ? (
                  <>
                    <Check size={12} className={styles.copyCheck} />
                    <span>Copied</span>
                  </>
                ) : (
                  <>
                    <Copy size={12} />
                    <span>Copy</span>
                  </>
                )}
              </button>
            </div>
            <pre className={styles.codePre}>
              <code>{code}</code>
            </pre>
          </div>
        );

        lastIndex = match.index + match[0].length;
      }

      if (lastIndex < content.length) {
        parts.push(
          <div key={`text-end`} className={styles.textBlock}>
            {renderInlineMarkdown(content.slice(lastIndex))}
          </div>
        );
      }

      return parts;
    } catch {
      return (
        <div className={styles.textBlock}>
          <p className={styles.paragraph}>{content}</p>
        </div>
      );
    }
  };

  // Inline formatting helper (with clean Markdown table support)
  const renderInlineMarkdown = (text: string) => {
    const lines = text.split(/\r?\n/);
    const nodes: React.ReactNode[] = [];
    let i = 0;

    while (i < lines.length) {
      const line = lines[i];

      // Markdown table: | h1 | h2 | followed by | --- | --- |
      if (
        line.trim().startsWith('|') &&
        line.trim().endsWith('|') &&
        i + 1 < lines.length &&
        /^\|[\s:|-]+\|$/.test(lines[i + 1].trim())
      ) {
        const parseRow = (r: string) =>
          r
            .trim()
            .slice(1, -1)
            .split('|')
            .map((cell) => cell.trim());

        const headers = parseRow(line);
        const rows: string[][] = [];
        let j = i + 2;
        while (j < lines.length && lines[j].trim().startsWith('|') && lines[j].trim().endsWith('|')) {
          rows.push(parseRow(lines[j]));
          j++;
        }

        nodes.push(
          <div key={`tbl-${i}`} className={styles.tableWrap}>
            <table className={styles.mdTable}>
              <thead>
                <tr>
                  {headers.map((h, hIdx) => (
                    <th key={hIdx}>{formatBoldAndCode(h)}</th>
                  ))}
                </tr>
              </thead>
              <tbody>
                {rows.map((r, rIdx) => (
                  <tr key={rIdx}>
                    {r.map((cell, cIdx) => (
                      <td key={cIdx}>{formatBoldAndCode(cell)}</td>
                    ))}
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        );
        i = j;
        continue;
      }

      // Headers
      if (line.startsWith('### ')) {
        nodes.push(<h4 key={i} className={styles.h4}>{formatBoldAndCode(line.slice(4))}</h4>);
      } else if (line.startsWith('## ')) {
        nodes.push(<h3 key={i} className={styles.h3}>{formatBoldAndCode(line.slice(3))}</h3>);
      } else if (line.startsWith('# ')) {
        nodes.push(<h2 key={i} className={styles.h2}>{formatBoldAndCode(line.slice(2))}</h2>);
      } else if (line.startsWith('- ') || line.startsWith('* ')) {
        nodes.push(
          <div key={i} className={styles.listItem}>
            <span aria-hidden="true">• </span>
            {formatBoldAndCode(line.slice(2))}
          </div>
        );
      } else if (/^\s+-\s+/.test(line)) {
        const trimmed = line.replace(/^\s+-\s+/, '');
        nodes.push(
          <div key={i} className={styles.nestedListItem}>
            <span aria-hidden="true">◦ </span>
            {formatBoldAndCode(trimmed)}
          </div>
        );
      } else {
        const numMatch = line.match(/^(\d+\.)\s+(.*)$/);
        if (numMatch) {
          nodes.push(
            <div key={i} className={styles.numberedItem}>
              <span className={styles.bold}>{numMatch[1]} </span>
              {formatBoldAndCode(numMatch[2])}
            </div>
          );
        } else if (!line.trim()) {
          nodes.push(<div key={i} className={styles.spacer} />);
        } else {
          nodes.push(<p key={i} className={styles.paragraph}>{formatBoldAndCode(line)}</p>);
        }
      }
      i++;
    }

    return nodes;
  };

  const formatBoldAndCode = (str: string): React.ReactNode => {
    const segments = str.split(/(`[^`]+`|\*\*[^*]+\*\*|\*[^*\n]+\*)/g);
    return segments.map((seg, i) => {
      if (seg.startsWith('`') && seg.endsWith('`') && seg.length > 2) {
        return <code key={i} className={styles.inlineCode}>{seg.slice(1, -1)}</code>;
      }
      if (seg.startsWith('**') && seg.endsWith('**') && seg.length > 4) {
        const inner = seg.slice(2, -2);
        return (
          <strong key={i} className={styles.bold}>
            {inner.includes('`') ? formatBoldAndCode(inner) : inner}
          </strong>
        );
      }
      if (seg.startsWith('*') && seg.endsWith('*') && seg.length > 2) {
        const inner = seg.slice(1, -1);
        return <em key={i}>{inner.includes('`') ? formatBoldAndCode(inner) : inner}</em>;
      }
      return seg;
    });
  };

  const targetTitle = currentProblem?.title || topicTitle;

  const starterPrompts = isMLCore
    ? isMLCodingDrill
      ? [
          {
            title: 'Code From Scratch (NumPy / PyTorch)',
            prompt: `Walk me through "${targetTitle}" from first principles and write a clean, vectorized, numerically stable Python (NumPy/PyTorch) implementation with explicit tensor shape comments and a quick sanity test.`,
          },
          {
            title: 'Step-by-Step Math & Tensor Shapes',
            prompt: `Derive the exact equations and trace every intermediate tensor shape on a tiny 2x2 numeric example for "${targetTitle}" before writing code.`,
          },
          {
            title: 'Numerical Traps & Interview Follow-Ups',
            prompt: `What numerical stability traps (overflow, underflow, broadcasting bugs, ddof, gradient vanishing) and frontier-lab follow-ups trip candidates up on "${targetTitle}"?`,
          },
          {
            title: 'Run an ML Coding Screen Mock',
            prompt: `Run an interactive placement / frontier-lab ML coding screen mock on "${targetTitle}". Give me the exact function signature, input shapes, and edge-case constraints first, then wait for my code or approach one turn at a time before scoring me.`,
          },
        ]
      : [
          {
            title: 'Derive From First Principles',
            prompt: `Derive "${targetTitle}" cleanly from first principles: intuition, exact equations without skipped steps, a tiny concrete numeric example, and why each design choice matters.`,
          },
          {
            title: 'Code Mini Implementation (NumPy / PyTorch)',
            prompt: `Show a concise, clean Python (NumPy/PyTorch) implementation illustrating "${targetTitle}" with explicit tensor shapes so I can see the math executing in code.`,
          },
          {
            title: 'Interview Traps & Debugging Checks',
            prompt: `What rapid-fire oral questions, misconceptions, mathematical traps, and real training/inference bugs do placement and Anthropic/OpenAI/Gemini interviewers ask on "${targetTitle}"?`,
          },
          {
            title: 'Run an ML Oral Mock Interview',
            prompt: `Run an interactive placement / Anthropic / OpenAI / DeepMind ML technical oral mock on "${targetTitle}". Ask me one concrete derivation, debugging, or tensor-shape question first and wait for my answer before probing deeper, then give me a hiring scorecard at the end.`,
          },
        ]
    : isAIML
    ? isAICodingOrMath
      ? [
          {
            title: 'First-Principles Intuition & Math',
            prompt: `Explain "${targetTitle}" from first principles: exact equations, tensor shapes, why each design choice exists, and what breaks if you get it wrong.`,
          },
          {
            title: 'Implement From Scratch (PyTorch / Python)',
            prompt: `Write a clean, numerically stable Python/PyTorch implementation for "${targetTitle}" from scratch with explicit tensor shape comments and a quick verification check.`,
          },
          {
            title: 'Frontier Lab Follow-Ups & Traps',
            prompt: `What follow-up questions do Anthropic, OpenAI, and Google DeepMind interviewers ask on "${targetTitle}" (KV-cache integration, GPU memory/bandwidth bottlenecks, numerical stability)?`,
          },
          {
            title: 'Run an AI Lab Technical Screen Mock',
            prompt: `Run an interactive AI lab technical screen mock on "${targetTitle}". Start by asking me one concrete math or coding question and wait for my answer before probing deeper, then score me at the end.`,
          },
        ]
      : [
          {
            title: '45-Min AI/ML Design Walkthrough',
            prompt: `Give me a structured 45-minute AI/ML system design walkthrough for "${targetTitle}": business goal & ML framing, offline/online metrics, data/feature pipeline, clean ASCII architecture, GPU/scale math, and evals/guardrails.`,
          },
          {
            title: 'Run a Frontier Lab Mock Interview',
            prompt: `Run an interactive Anthropic/OpenAI/DeepMind-style AI system design mock interview on "${targetTitle}". State the prompt and constraints first and wait for my clarifying questions and design one turn at a time, probing math, evals, and failure modes before scoring me at the end.`,
          },
          {
            title: 'GPU, KV-Cache & Scale Math',
            prompt: `Walk through the concrete back-of-the-envelope AI systems math for "${targetTitle}": VRAM, KV-cache sizing, QPS/H100 count, TTFT/TPOT latency budget, and cost optimization levers.`,
          },
          {
            title: 'Evals, Hallucinations & Failure Modes',
            prompt: `How do we evaluate "${targetTitle}" rigorously (offline CI evals, LLM-as-a-judge, pass@k vs pass^k, online A/B tests) and defend against real production failures (hallucinations, drift, ACL leaks, prompt injection, reward hacking)?`,
          },
        ]
    : isSystemDesign
    ? isLLDItem
      ? [
          {
            title: 'Entities, UML & Design Patterns',
            prompt: `Break down "${targetTitle}" for a 60-minute placement LLD round: core entities, class relationships, which design patterns fit naturally without over-engineering, and clean interfaces.`,
          },
          {
            title: `Interview-Ready Code${tutorLanguage !== 'neutral' ? ` (${langDisplayName})` : ''}`,
            prompt: `Write a clean, modular, interview-ready implementation for "${targetTitle}"${
              tutorLanguage !== 'neutral' ? ` in ${langDisplayName}` : ''
            } following SOLID principles, plus a short runnable driver.`,
          },
          {
            title: 'Concurrency & Edge Cases',
            prompt: `How do we make "${targetTitle}" thread-safe under high concurrency? Walk through fine-grained locking, deadlock prevention, and the trickiest edge cases interviewers probe.`,
          },
          {
            title: 'Run an LLD Mock Interview',
            prompt: `Run an interactive LLD mock interview on "${targetTitle}". Act as my placement interviewer: give me the requirements first and wait for my entities and interfaces one step at a time, probing extensibility and thread safety, then grade me when we wrap up.`,
          },
        ]
      : [
          {
            title: '45-Min Interview Walkthrough',
            prompt: `Give me a structured 45-minute placement interview walkthrough for "${targetTitle}": functional and non-functional requirements, back-of-the-envelope scale math, a clean ASCII architecture diagram, API/DB schema, and the top 3 deep dives.`,
          },
          {
            title: 'Run a Mock Interview',
            prompt: `Run an interactive placement system design mock interview on "${targetTitle}". Act as my interviewer: state the problem prompt and wait for my clarifying questions and design one turn at a time. Push back on bottlenecks and score me at the end.`,
          },
          {
            title: 'Capacity & Scale Math',
            prompt: `Walk through the back-of-the-envelope math (read/write QPS, peak traffic, 5-year storage, bandwidth, and cache RAM) for "${targetTitle}", and show which exact architecture decisions each number forces.`,
          },
          {
            title: 'Trade-Offs & DDIA Failure Modes',
            prompt: `What are the hardest trade-offs, failure modes (replication lag, hot keys, concurrency races, cache stampedes, network partitions), and interviewer follow-up traps on "${targetTitle}"?`,
          },
        ]
    : [
        {
          title: 'Help me get the idea',
          prompt: `I don't really get ${topicTitle} yet. How should I think about it before I write any code?`,
        },
        ...(currentProblem
          ? [
              {
                title: 'Give me a hint',
                prompt: `I'm stuck on ${currentProblem.title}. Can you give me a small hint? Don't show me the solution yet.`,
              },
              {
                title: 'Walk me through the solution',
                prompt: `Walk me through the best approach for ${currentProblem.title} with a small example, then show me the code${
                  tutorLanguage !== 'neutral' ? ` in ${langDisplayName}` : ''
                }.`,
              },
            ]
          : [
              {
                title: 'Show me a classic problem',
                prompt: `Pick a classic ${topicTitle} problem and walk me through it with a small example, then show me the code${
                  tutorLanguage !== 'neutral' ? ` in ${langDisplayName}` : ''
                }.`,
              },
            ]),
        {
          title: 'Where do people slip up?',
          prompt: `Where do people usually slip up with ${topicTitle}? What edge cases should I watch for?`,
        },
      ];

  const launchPromptFromGuide = (prompt: string) => {
    setTab('tutor');
    handleSendMessage(prompt);
  };

  if (typeof document === 'undefined') return null;

  return createPortal(
    <div
      className={`${styles.backdrop} ${isClosing ? styles.backdropClosing : ''}`}
      onClick={handleClose}
    >
      <div
        className={`${styles.panel} ${isClosing ? styles.panelClosing : ''} ${isFullScreen ? styles.panelFullScreen : ''}`}
        onClick={(e) => e.stopPropagation()}
        onTouchStart={handleTouchStart}
        onTouchEnd={handleTouchEnd}
        role="dialog"
        aria-modal="true"
      >
        <ErrorBoundary fallbackTitle="Pacer encountered an error" onReset={handleClose}>
        {/* Mobile Drag Indicator */}
        <div className={styles.mobileHandle} onTouchEnd={handleHeaderTouchEnd} />

        {/* Header */}
        <div className={styles.header} onTouchEnd={handleHeaderTouchEnd}>
          <div className={styles.headerTitleArea}>
            <h3 className={styles.title} title={topicTitle}>
              {topicTitle}
            </h3>
            {currentProblem && (
              <div className={styles.problemTag}>
                <span>Problem:</span> <strong>{currentProblem.title}</strong>
              </div>
            )}
          </div>

          <div className={styles.headerControls}>
            {/* Tab switch between Study Guide (when available), AI Tutor & manual notes */}
            <div className={styles.tabToggle}>
              {hasStudyGuide && (
                <button
                  className={`${styles.tabBtn} ${tab === 'guide' ? styles.tabActive : ''}`}
                  onClick={() => setTab('guide')}
                  title={
                    isMLCore
                      ? 'Study Guide & Math Notes'
                      : isAIML
                      ? 'Study Guide & Frontier Notes'
                      : 'Study Guide & DDIA Notes'
                  }
                  aria-label="Study Guide"
                >
                  <BookOpen size={14} />
                </button>
              )}
              <button
                className={`${styles.tabBtn} ${tab === 'tutor' ? styles.tabActive : ''}`}
                onClick={() => setTab('tutor')}
                title="Pacer AI Tutor"
                aria-label="Pacer AI Tutor"
              >
                <Bot size={14} />
              </button>
              <button
                className={`${styles.tabBtn} ${tab === 'notes' ? styles.tabActive : ''}`}
                onClick={() => setTab('notes')}
                title="Personal Notes"
                aria-label="Personal Notes"
              >
                <NotebookPen size={14} />
              </button>
            </div>

            {/* Clear Chat Button */}
            {tab === 'tutor' && chatMessages.length > 0 && (
              <button
                className={styles.iconBtn}
                onClick={() => {
                  if (confirmClear) {
                    clearTutorChat(effectiveChatKey);
                    setConfirmClear(false);
                  } else {
                    setConfirmClear(true);
                    setTimeout(() => setConfirmClear(false), 3000);
                  }
                }}
                title={confirmClear ? 'Click again to confirm clear' : 'Reset chat'}
              >
                <RotateCcw size={14} className={confirmClear ? styles.clearConfirmIcon : ''} />
              </button>
            )}

            {/* Fullscreen Toggle for PC/Tablet */}
            <button
              className={`${styles.iconBtn} ${styles.fullscreenBtn}`}
              onClick={() => setIsFullScreen((prev) => !prev)}
              title={isFullScreen ? 'Exit Full Screen' : 'Full Screen Focus Studio'}
              aria-label={isFullScreen ? 'Exit Full Screen' : 'Enter Full Screen'}
            >
              {isFullScreen ? <Minimize2 size={14} /> : <Maximize2 size={14} />}
            </button>

            {/* Close Button */}
            <button className={styles.closeBtn} onClick={handleClose} aria-label="Close">
              <X size={17} />
            </button>
          </div>
        </div>

        {tab === 'guide' && currentProblem?.studyNote ? (
          <div className={styles.guideContainer}>
            {referenceBadge && (
              <div className={styles.ddiaBadge}>
                <BookOpen size={12} />
                <span>{referenceBadge}</span>
              </div>
            )}
            <div className={styles.guideBody}>
              {renderFormattedContent(currentProblem.studyNote, `guide-${effectiveChatKey}`)}
            </div>
            <div className={styles.guideActions}>
              <span className={styles.starterLabel}>Practice with Pacer AI</span>
              <div className={styles.guideActionRow}>
                <button
                  type="button"
                  className={styles.starterChip}
                  onClick={() => launchPromptFromGuide(starterPrompts[0].prompt)}
                >
                  <Sparkles size={13} />
                  <span>{starterPrompts[0].title}</span>
                </button>
                <button
                  type="button"
                  className={styles.starterChip}
                  onClick={() =>
                    launchPromptFromGuide(
                      (starterPrompts.find((p) => p.title.toLowerCase().includes('mock')) || starterPrompts[1]).prompt
                    )
                  }
                >
                  <Bot size={13} />
                  <span>
                    {isMLCore
                      ? isMLCodingDrill
                        ? 'Run ML Coding Screen'
                        : 'Run ML Oral Mock'
                      : isAIML
                      ? isAICodingOrMath
                        ? 'Run AI Lab Screen Mock'
                        : 'Run Frontier Lab Mock'
                      : isLLDItem
                      ? 'Run LLD Mock Interview'
                      : 'Run Mock Interview'}
                  </span>
                </button>
              </div>
            </div>
          </div>
        ) : tab === 'tutor' ? (
          <>
            {/* Messages Thread */}
            <div className={styles.thread}>
              {chatMessages.length === 0 ? (
                <div className={styles.welcomeContainer}>
                  <div className={styles.welcomeIconWrapper}>
                    <GraduationCap size={28} />
                  </div>
                  <h4 className={styles.welcomeTitle}>Meet Pacer</h4>
                  <p className={styles.welcomeDesc}>
                    {isMLCore ? (
                      <>
                        Master <strong>{targetTitle}</strong> from first principles: derive the
                        math step-by-step, trace tensor shapes in NumPy/PyTorch, or run an
                        interactive placement & frontier-lab oral/coding mock.
                      </>
                    ) : isAIML ? (
                      <>
                        Practice <strong>{targetTitle}</strong> for placements & frontier AI labs:
                        run an Anthropic/OpenAI/Gemini mock interview, drill GPU/KV-cache math, or
                        code ML blocks from scratch.
                      </>
                    ) : isSystemDesign ? (
                      <>
                        Practice <strong>{targetTitle}</strong> like a real placement round: run a
                        mock interview, drill capacity math, or stress-test trade-offs and failure
                        modes.
                      </>
                    ) : (
                      <>
                        Ask about <strong>{topicTitle}</strong>: the idea behind it, a hint when
                        you're stuck, or why your code isn't passing. Your chat is saved.
                      </>
                    )}
                  </p>

                  <div className={styles.starterPromptGrid}>
                    <span className={styles.starterLabel}>Quick prompts:</span>
                    {starterPrompts.map((p, idx) => (
                      <button
                        key={idx}
                        className={styles.starterChip}
                        onClick={() => handleSendMessage(p.prompt)}
                      >
                        {p.title}
                      </button>
                    ))}
                  </div>
                </div>
              ) : (
                <div className={styles.messageList}>
                  {chatMessages.map((msg, idx) => {
                    const isUser = msg.role === 'user';
                    return (
                      <div
                        key={msg.id || idx}
                        className={`${styles.messageWrapper} ${
                          isUser ? styles.messageUser : styles.messageAssistant
                        }`}
                      >
                        <div className={styles.messageAvatar} title={isUser ? 'You' : 'Pacer'}>
                          {isUser ? <span>You</span> : <Sparkles size={13} />}
                        </div>
                        <div className={styles.messageBubble}>
                          {isUser ? (
                            <p className={styles.userText}>{msg.content}</p>
                          ) : (
                            renderFormattedContent(msg.content, msg.id || String(idx))
                          )}
                        </div>
                      </div>
                    );
                  })}

                  {loading && (
                    <div className={`${styles.messageWrapper} ${styles.messageAssistant}`}>
                      <div className={styles.messageAvatar} title="Pacer">
                        <Sparkles size={14} className={styles.pulsingIcon} />
                      </div>
                      <div className={styles.thinkingBubble}>
                        <div className={styles.dotsWave}>
                          <span className={styles.dot} />
                          <span className={styles.dot} />
                          <span className={styles.dot} />
                        </div>
                        <span className={styles.thinkingText}>
                          {THINKING_MESSAGES[thinkingStep]}
                        </span>
                      </div>
                    </div>
                  )}

                  {error && (
                    <div className={styles.errorBanner}>
                      <span>{error}</span>
                      <button
                        type="button"
                        className={styles.retryBtn}
                        onClick={() => handleSendMessage(undefined, true)}
                      >
                        Retry
                      </button>
                    </div>
                  )}

                  <div ref={messagesEndRef} />
                </div>
              )}
            </div>

            {/* Input Bar */}
            <div className={styles.inputArea}>
              <div className={styles.inputContainer}>
                <textarea
                  ref={textareaRef}
                  className={styles.textarea}
                  rows={1}
                  value={input}
                  onChange={handleInputChange}
                  onKeyDown={handleKeyDown}
                  placeholder={currentProblem ? `Ask about ${currentProblem.title}...` : `Ask about ${topicTitle}...`}
                />
                <button
                  className={`${styles.sendBtn} ${input.trim() && !loading ? styles.sendBtnActive : ''}`}
                  onClick={() => handleSendMessage()}
                  disabled={!input.trim() || loading}
                  aria-label="Send message"
                >
                  <Send size={15} />
                </button>
              </div>
            </div>
          </>
        ) : (
          /* Manual Notes fallback tab */
          <div className={styles.notesContainer}>
            <div className={styles.notesHeader}>
              <span className={styles.notesTitle}>
                {currentProblem ? currentProblem.title : topicTitle}
              </span>
            </div>
            <textarea
              ref={notesTextareaRef}
              className={styles.notesTextarea}
              value={note}
              onChange={(e) => setNote(noteKey, e.target.value)}
              placeholder={
                isMLCore
                  ? 'Record your own derivations, tensor shape notes, loss/gradient formulas, or mock feedback...'
                  : isAIML
                  ? 'Record your own GPU/KV-cache math, eval rubrics, architecture trade-offs, or mock feedback...'
                  : isSystemDesign
                  ? 'Record your own architecture trade-offs, capacity math, or mock interview takeaways...'
                  : 'Record your own insights, tricky edge cases, or your personal solution link...'
              }
            />
            <div className={styles.notesFooter}>
              Saved automatically to this browser.
            </div>
          </div>
        )}
        </ErrorBoundary>
      </div>
    </div>,
    document.body
  );
}
