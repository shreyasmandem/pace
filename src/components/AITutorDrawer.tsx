import { useCallback, useEffect, useRef, useState, type CSSProperties } from 'react';
import { createPortal } from 'react-dom';
import {
  Award,
  BookOpen,
  Check,
  Flag,
  Maximize2,
  Mic,
  MicOff,
  Minimize2,
  Pause,
  Play,
  RotateCcw,
  Send,
  Square,
  Timer,
  X,
} from 'lucide-react';
import { findProblemById } from '../data';
import { usePaceStore } from '../state/store';
import { streamGroqTutor, type TutorContext } from '../lib/groq';
import { acquireBodyScrollLock } from '../lib/bodyScrollLock';
import {
  CONFIDENCE_OPTIONS,
  formatDueLabel,
  previewNextInterval,
} from '../lib/spacedRepetition';
import {
  MOCK_PHASES,
  buildMockGradePrompt,
  buildMockStartPrompt,
  formatCountdown,
  getActivePhaseIndex,
  parseScorecardFromReply,
  type MockMode,
} from '../lib/mockInterview';
import type { PythonRunResult } from '../lib/pyodideRunner';
import type { ConfidenceRating, MockScorecard } from '../types';
import { PACER_HEAD } from '../lib/sprites';
import ErrorBoundary from './ErrorBoundary';
import MarkdownView from './MarkdownView';
import PacerBot from './pacer/PacerBot';
import { quizPrompt, usePacerMood, verdict } from './pacer/usePacerMood';
import PixelArt from './pixel/PixelArt';
import PythonScratchpad from './PythonScratchpad';
import styles from './AITutorDrawer.module.css';

export interface AITutorDrawerProps {
  topicKey: string;
  topicTitle: string;
  trackTitle?: string;
  companyName?: string;
  patternTip?: string;
  mode?: 'dsa' | 'sysdesign' | 'aiml' | 'mlcore' | 'csfund' | 'behavioral' | 'quant';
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
  initialTab?: 'guide' | 'tutor' | 'code' | 'notes';
  onClose: () => void;
}

interface BrowserSpeechRecognition {
  continuous: boolean;
  interimResults: boolean;
  lang: string;
  onresult: ((event: any) => void) | null;
  onerror: ((event: any) => void) | null;
  onend: (() => void) | null;
  start: () => void;
  stop: () => void;
}

const EMPTY_MESSAGES: any[] = [];

const GREETINGS = ['Boop.', 'Ask me something hard.', 'I run on your questions.', 'Ready when you are.', 'That tickles.', 'No question is too small.'];

export default function AITutorDrawer({
  topicKey,
  topicTitle,
  trackTitle,
  companyName,
  patternTip,
  mode,
  problems,
  currentProblem,
  initialTab,
  onClose,
}: AITutorDrawerProps) {
  const effectiveChatKey = currentProblem?.id || topicKey;
  const hasStudyGuide = Boolean(currentProblem?.studyNote);
  const referenceBadge = currentProblem?.sourceRef || currentProblem?.ddiaRef;
  const isBehavioral =
    mode === 'behavioral' ||
    Boolean(currentProblem?.id?.startsWith('beh-')) ||
    Boolean(trackTitle?.toLowerCase().includes('behavioral'));
  const isQuant =
    !isBehavioral &&
    (mode === 'quant' ||
      Boolean(currentProblem?.id?.startsWith('qnt-')) ||
      Boolean(trackTitle?.toLowerCase().includes('quant')));
  const isCSFund =
    !isBehavioral &&
    !isQuant &&
    (mode === 'csfund' ||
      Boolean(currentProblem?.id?.startsWith('cs-')) ||
      Boolean(trackTitle?.toLowerCase().includes('cs fundamentals')));
  const isMLCore =
    !isBehavioral &&
    !isQuant &&
    !isCSFund &&
    (mode === 'mlcore' ||
      Boolean(currentProblem?.id?.startsWith('ml-')) ||
      Boolean(trackTitle?.toLowerCase().includes('core ml')));
  const isAIML =
    !isBehavioral &&
    !isQuant &&
    !isCSFund &&
    !isMLCore &&
    (mode === 'aiml' ||
      Boolean(currentProblem?.id?.startsWith('ai-')) ||
      Boolean(trackTitle?.toLowerCase().includes('ai & ml')));
  const isSystemDesign =
    !isBehavioral &&
    !isQuant &&
    !isCSFund &&
    !isMLCore &&
    !isAIML &&
    (mode === 'sysdesign' ||
      Boolean(currentProblem?.id?.startsWith('sd-')) ||
      Boolean(trackTitle?.toLowerCase().includes('system design')));
  const isCSSqlItem = Boolean(currentProblem?.id && currentProblem.id.startsWith('cs-sql-'));
  const isCSDrillItem = Boolean(currentProblem?.id && currentProblem.id.startsWith('cs-drill-'));
  const isQuantSimItem = Boolean(currentProblem?.id && currentProblem.id.startsWith('qnt-sim-'));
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

  const effectiveMode: MockMode = isBehavioral
    ? 'behavioral'
    : isQuant
    ? 'quant'
    : isCSFund
    ? 'csfund'
    : isMLCore
    ? 'mlcore'
    : isAIML
    ? 'aiml'
    : isSystemDesign
    ? 'sysdesign'
    : 'dsa';

  const [tab, setTab] = useState<'guide' | 'tutor' | 'code' | 'notes'>(() => {
    if (initialTab) return initialTab;
    const existingCount = usePaceStore.getState().tutorChats?.[effectiveChatKey]?.length ?? 0;
    return hasStudyGuide && existingCount === 0 ? 'guide' : 'tutor';
  });
  const [input, setInput] = useState('');
  const [loading, setLoading] = useState(false);
  const [streamingContent, setStreamingContent] = useState('');
  const [error, setError] = useState<string | null>(null);
  const [lastFailedMessage, setLastFailedMessage] = useState<string | null>(null);
  const streamAbortRef = useRef<AbortController | null>(null);
  const [confirmClear, setConfirmClear] = useState(false);
  const [isClosing, setIsClosing] = useState(false);
  const [isFullScreen, setIsFullScreen] = useState(false);
  const [thinkingStep, setThinkingStep] = useState(0);

  // Timed Mock Interview Studio state
  const defaultMockMins = effectiveMode === 'dsa' || isMLCodingDrill ? 30 : 45;
  const [mockStudioOpen, setMockStudioOpen] = useState<boolean>(() =>
    Boolean(currentProblem?.id && /-mock-/.test(currentProblem.id))
  );
  const [mockPlannedMins, setMockPlannedMins] = useState<number>(defaultMockMins);
  const [mockElapsedSec, setMockElapsedSec] = useState<number>(0);
  const [mockRunning, setMockRunning] = useState<boolean>(false);
  const [pendingScorecard, setPendingScorecard] = useState<Omit<MockScorecard, 'id' | 'createdAt'> | null>(null);
  const [savedScorecardId, setSavedScorecardId] = useState<string | null>(null);

  // Voice-to-text (Web Speech API) state
  const speechSupported =
    typeof window !== 'undefined' &&
    Boolean((window as any).SpeechRecognition || (window as any).webkitSpeechRecognition);
  const [isListening, setIsListening] = useState(false);
  const [voiceError, setVoiceError] = useState<string | null>(null);
  const recognitionRef = useRef<BrowserSpeechRecognition | null>(null);
  const voiceBaseInputRef = useRef<string>('');

  const [greeting, setGreeting] = useState('');
  const threadRef = useRef<HTMLDivElement>(null);
  // Follows the reply down, unless you have scrolled up to read.
  const following = useRef(true);
  const textareaRef = useRef<HTMLTextAreaElement>(null);
  const notesTextareaRef = useRef<HTMLTextAreaElement>(null);
  const closingTimeoutRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  const onCloseRef = useRef(onClose);
  onCloseRef.current = onClose;

  const historyPushedRef = useRef(false);
  const stateKeyRef = useRef<string>('');
  const touchStartRef = useRef<{ x: number; y: number; isLeftEdge: boolean } | null>(null);

  const tutorLanguage = usePaceStore((s) => s.tutorLanguage || 'python');
  const review = usePaceStore((s) => (currentProblem?.id ? s.reviews?.[currentProblem.id] : undefined));
  const rateProblemReview = usePaceStore((s) => s.rateProblemReview);
  const saveMockScorecard = usePaceStore((s) => s.saveMockScorecard);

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

  const THINKING_MESSAGES = isBehavioral
    ? [
        'Pacer is checking your STARL signal & ownership…',
        'Preparing sharp Bar Raiser follow-up probes…',
        'Weighing level calibration & red flags…',
        'Writing it up…',
      ]
    : isQuant
    ? [
        'Pacer is working out the exact probability & EV…',
        'Checking symmetry, conditioning & small-n cases…',
        'Preparing a follow-up twist…',
        'Writing it up…',
      ]
    : isCSFund
    ? [
        'Pacer is tracing kernel, DB & wire mechanics…',
        'Double-checking formulas, SQL edge cases & locks…',
        'Pulling classic placement follow-up traps…',
        'Writing it up…',
      ]
    : isMLCore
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

  // Timed Mock Interview countdown ticker
  useEffect(() => {
    if (!mockRunning) return;
    const totalSec = mockPlannedMins * 60;
    const id = setInterval(() => {
      setMockElapsedSec((prev) => {
        if (prev + 1 >= totalSec) {
          setMockRunning(false);
          return totalSec;
        }
        return prev + 1;
      });
    }, 1000);
    return () => clearInterval(id);
  }, [mockRunning, mockPlannedMins]);

  // Stop voice recording cleanly on unmount or drawer close
  const stopVoice = useCallback(() => {
    try {
      recognitionRef.current?.stop();
    } catch {
      // ignore
    }
    recognitionRef.current = null;
    setIsListening(false);
  }, []);

  useEffect(() => () => {
    stopVoice();
    streamAbortRef.current?.abort();
  }, [stopVoice]);

  const toggleVoiceInput = () => {
    setVoiceError(null);
    if (isListening) {
      stopVoice();
      return;
    }
    if (!speechSupported) {
      setVoiceError('Voice input requires Chrome, Edge, or Safari with Speech Recognition.');
      return;
    }
    try {
      const SpeechRec = (window as any).SpeechRecognition || (window as any).webkitSpeechRecognition;
      const rec: BrowserSpeechRecognition = new SpeechRec();
      rec.continuous = true;
      rec.interimResults = true;
      rec.lang = 'en-US';
      voiceBaseInputRef.current = input.trim() ? `${input.trim()} ` : '';

      rec.onresult = (event: any) => {
        let transcript = '';
        for (let i = 0; i < event.results.length; i++) {
          transcript += event.results[i][0]?.transcript || '';
        }
        const combined = `${voiceBaseInputRef.current}${transcript}`;
        setInput(combined);
        if (textareaRef.current) {
          textareaRef.current.style.height = 'auto';
          textareaRef.current.style.height = `${Math.min(textareaRef.current.scrollHeight, 120)}px`;
        }
      };

      rec.onerror = (event: any) => {
        if (event?.error && event.error !== 'no-speech' && event.error !== 'aborted') {
          setVoiceError(`Mic error: ${event.error}`);
        }
        setIsListening(false);
      };

      rec.onend = () => {
        setIsListening(false);
      };

      recognitionRef.current = rec;
      rec.start();
      setIsListening(true);
    } catch {
      setVoiceError('Could not access microphone. Check browser mic permissions.');
      setIsListening(false);
    }
  };

  // Handle close action (from UI button, backdrop, Escape key, or swipe gestures)
  const handleClose = useCallback(() => {
    if (isClosing) return;
    stopVoice();
    streamAbortRef.current?.abort();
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
  }, [isClosing, stopVoice]);

  // Push history state on mobile viewports only so back swipe closes drawer instead of navigating away
  useEffect(() => {
    const isMobileViewport = typeof window !== 'undefined' && window.innerWidth <= 760;
    // A moment later, so React's double mount in development doesn't push, go back, and close the drawer.
    const pushId = setTimeout(() => {
      if (!isMobileViewport) return;
      const key = 'pacer_' + Date.now();
      stateKeyRef.current = key;
      try {
        window.history.pushState({ pacerDrawer: key }, '', window.location.href);
        historyPushedRef.current = true;
      } catch {
        // ignore
      }
    }, 0);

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
      clearTimeout(pushId);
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

    if (deltaY > 50 && deltaY > Math.abs(deltaX) * 1.2) {
      touchStartRef.current = null;
      handleClose();
      return;
    }

    if (deltaX > 50 && deltaX > Math.abs(deltaY) * 1.2) {
      touchStartRef.current = null;
      handleClose();
      return;
    }
  };

  // Reset input, errors, mock timer, and default tab whenever the active problem/topic key changes
  useEffect(() => {
    stopVoice();
    streamAbortRef.current?.abort();
    setStreamingContent('');
    setInput('');
    setError(null);
    setConfirmClear(false);
    setMockRunning(false);
    setMockElapsedSec(0);
    setPendingScorecard(null);
    setSavedScorecardId(null);
    setMockStudioOpen(Boolean(currentProblem?.id && /-mock-/.test(currentProblem.id)));
    if (initialTab) {
      setTab(initialTab);
    } else {
      const existingCount = usePaceStore.getState().tutorChats?.[effectiveChatKey]?.length ?? 0;
      setTab(hasStudyGuide && existingCount === 0 ? 'guide' : 'tutor');
    }
  }, [effectiveChatKey, hasStudyGuide, initialTab, currentProblem?.id, stopVoice]);

  // Zustand Store - safe defensive access with stable EMPTY_MESSAGES fallback
  const chatMessages = usePaceStore((s) => s.tutorChats?.[effectiveChatKey] ?? EMPTY_MESSAGES);
  const addTutorMessage = usePaceStore((s) => s.addTutorMessage);
  const clearTutorChat = usePaceStore((s) => s.clearTutorChat);

  // Manual note support (tied to current problem if present, or topicKey)
  const noteKey = effectiveChatKey;
  const note = usePaceStore((s) => (s.notes && s.notes[noteKey]) ?? '');
  const setNote = usePaceStore((s) => s.setNote);

  const { mood, finish } = usePacerMood({
    loading,
    writing: streamingContent.length > 0,
    failed: Boolean(error),
    hearing: isListening,
    typing: input.trim().length > 0,
  });
  const lastMessage = chatMessages[chatMessages.length - 1];
  const inARow = (() => {
    let n = 0;
    for (const m of [...chatMessages].reverse()) {
      if (m.role !== 'assistant') continue;
      if (verdict(m.content) !== 'right') break;
      n += 1;
    }
    return n;
  })();

  const poke = () => setGreeting((g) => GREETINGS[(GREETINGS.indexOf(g) + 1) % GREETINGS.length]);
  useEffect(() => {
    if (!greeting) return;
    const id = setTimeout(() => setGreeting(''), 2600);
    return () => clearTimeout(id);
  }, [greeting]);

  const scrollToBottom = () => {
    const el = threadRef.current;
    if (el) el.scrollTop = el.scrollHeight;
  };

  useEffect(() => {
    if (tab === 'tutor') {
      following.current = true;
      scrollToBottom();
    }
  }, [chatMessages.length, tab, effectiveChatKey]);

  useEffect(() => {
    if (loading && following.current) scrollToBottom();
  }, [loading, streamingContent]);

  useEffect(() => {
    if (tab === 'tutor') {
      textareaRef.current?.focus();
    } else if (tab === 'notes') {
      notesTextareaRef.current?.focus();
    }
  }, [tab, effectiveChatKey]);

  const targetTitle = currentProblem?.title || topicTitle;

  const tutorContext: TutorContext = {
    topicTitle,
    trackTitle,
    companyName,
    patternTip,
    problems: problems?.map((p) => ({ title: p.title, difficulty: p.difficulty })),
    currentProblem,
    preferredLanguage: tutorLanguage,
    mode: effectiveMode,
  };

  const handleSendMessage = async (
    textToSend?: string,
    isRetry = false,
    options?: { parseScorecard?: boolean }
  ) => {
    stopVoice();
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
    setStreamingContent('');

    const abortController = new AbortController();
    streamAbortRef.current = abortController;

    setLoading(true);
    try {
      const history = isRetry
        ? chatMessages
        : [...chatMessages, { role: 'user' as const, content: messageContent }];
      const assistantReply = await streamGroqTutor(tutorContext, history, messageContent, {
        signal: abortController.signal,
        onToken: (visibleText) => {
          setStreamingContent(visibleText);
        },
      });

      if (assistantReply) {
        addTutorMessage(effectiveChatKey, { role: 'assistant', content: assistantReply });
        if (!abortController.signal.aborted) finish(assistantReply);

        if (options?.parseScorecard || mockStudioOpen) {
          const parsed = parseScorecardFromReply(assistantReply, {
            topicKey: effectiveChatKey,
            title: targetTitle,
            mode: effectiveMode,
            durationSec: Math.max(60, mockElapsedSec),
            plannedMinutes: mockPlannedMins,
          });
          if (parsed) {
            setPendingScorecard(parsed);
            setSavedScorecardId(null);
          }
        }
      }
    } catch (err: any) {
      setLastFailedMessage(messageContent);
      setError(err?.message || 'Failed to connect to AI Tutor. Please try again.');
    } finally {
      if (streamAbortRef.current === abortController) {
        streamAbortRef.current = null;
      }
      setStreamingContent('');
      setLoading(false);
    }
  };

  const handleStopStreaming = () => {
    streamAbortRef.current?.abort();
  };

  const handleStartTimedMock = () => {
    setMockStudioOpen(true);
    setTab('tutor');
    setMockElapsedSec(0);
    setMockRunning(true);
    setPendingScorecard(null);
    setSavedScorecardId(null);
    if (chatMessages.length === 0) {
      handleSendMessage(buildMockStartPrompt(targetTitle, effectiveMode, mockPlannedMins));
    }
  };

  const handleEndAndGradeMock = () => {
    setMockRunning(false);
    setTab('tutor');
    handleSendMessage(buildMockGradePrompt(effectiveMode, mockElapsedSec, mockPlannedMins), false, {
      parseScorecard: true,
    });
  };

  const handleSaveScorecard = () => {
    if (!pendingScorecard) return;
    const saved = saveMockScorecard(pendingScorecard);
    setSavedScorecardId(saved.id);
  };

  const handleAskPacerReviewCode = (code: string, result: PythonRunResult | null) => {
    setTab('tutor');
    const outputSummary = result
      ? result.ok
        ? `\n\nMy Python/NumPy run PASSED in ${result.durationMs}ms.\nStdout:\n\`\`\`text\n${(result.stdout || '(none)').slice(0, 1000)}\n\`\`\``
        : `\n\nMy Python/NumPy run FAILED (${result.durationMs}ms).\nStderr:\n\`\`\`text\n${(result.stderr || 'Unknown error').slice(0, 1200)}\n\`\`\``
      : '';
    const prompt = `Review my Python implementation for "${targetTitle}". Check correctness, tensor shapes / edge cases, numerical stability, and time/space complexity. Point out exact lines to fix or optimize:\n\n\`\`\`python\n${code.slice(0, 5000)}\n\`\`\`${outputSummary}`;
    handleSendMessage(prompt);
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

  const starterPrompts = isBehavioral
    ? [
        {
          title: 'Audit My Draft STARL Story',
          prompt: `Help me build and audit a strong 2.5-minute STARL story for "${targetTitle}". Ask me 3 quick questions about my real project or internship first, then turn it into a crisp Big Tech / Bar Raiser answer with exact metrics.`,
        },
        {
          title: '5-Layer Bar Raiser Follow-Up Probes',
          prompt: `List the 5 sharpest follow-up probes a seasoned Hiring Manager or Amazon Bar Raiser will fire at me on "${targetTitle}", and show strong vs weak ways to respond.`,
        },
        {
          title: 'Strong vs Weak Signal Contrast',
          prompt: `Show a concrete Before (average candidate / L3) vs After (Top 1% Strong Hire / L4+) comparison for "${targetTitle}" and highlight the exact signals that flip the rubric.`,
        },
        {
          title: 'Run a Live HM / Bar Raiser Mock',
          prompt: `Run an interactive Behavioral / Hiring Manager mock on "${targetTitle}". Ask me ONLY ONE opening prompt first and wait for my response before probing follow-ups and scoring me on the rubric.`,
        },
      ]
    : isQuant
    ? [
        {
          title: 'Intuition + Exact Proof',
          prompt: `Give me the 1-line quant intuition (symmetry, odds form, indicator RVs, backward induction, or Martingale trick) AND the exact step-by-step derivation for "${targetTitle}".`,
        },
        {
          title: 'Hard Follow-Up Twists',
          prompt: `What 2–3 harder follow-up twists do Jane Street, Citadel, or Optiver interviewers ask after "${targetTitle}", and how do the formulas/answers change?`,
        },
        {
          title: 'Python Monte Carlo Check',
          prompt: `Write a clean 15-line Python Monte Carlo simulation to empirically verify "${targetTitle}" (and check standard error) that I can run in Pace's Code tab.`,
        },
        {
          title: 'Run a Live Quant / Market-Making Mock',
          prompt: `Run an interactive Quant / Puzzle mock interview on "${targetTitle}". Give me ONLY ONE concrete problem or Bid@Ask market-making prompt first and wait for my reasoning before hinting or scoring me.`,
        },
      ]
    : isCSFund
    ? isCSSqlItem
      ? [
          {
            title: 'Optimal SQL Query + Execution Plan',
            prompt: `Write the cleanest, bug-free PostgreSQL query for "${targetTitle}" using CTEs/window functions where appropriate, and explain the exact execution order and indexes that make it fast.`,
          },
          {
            title: 'Edge Cases & NULL / Tie Traps',
            prompt: `Walk through the exact SQL edge cases (NULL three-valued logic, ties, empty tables, duplicate names, missing calendar dates) that trip candidates up on "${targetTitle}".`,
          },
          {
            title: 'Trace on a Tiny Sample Table',
            prompt: `Create a tiny 5-row sample table and trace "${targetTitle}" step-by-step from FROM/JOIN through WHERE, GROUP BY, Window Functions, and final SELECT.`,
          },
          {
            title: 'Run a Live SQL Screen Mock',
            prompt: `Run an interactive placement / FAANG SQL screen mock on "${targetTitle}". Give me the table schemas and problem statement first, then wait for my SQL query before critiquing edge cases, indexes, and scoring me.`,
          },
        ]
      : isCSDrillItem
      ? [
          {
            title: 'Invariants & Clean Implementation',
            prompt: `Explain the exact synchronization / OS / networking invariants for "${targetTitle}" and write a clean, deadlock-free implementation with edge-case checks.`,
          },
          {
            title: 'Deadlock, Race & Bug Walkthrough',
            prompt: `What subtle concurrency bugs (spurious wakeups, lock-order inversion, lost wakeups, ABA, bitmask off-by-one) break naive implementations of "${targetTitle}"?`,
          },
          {
            title: 'Run a Systems Coding Mock',
            prompt: `Run an interactive systems / concurrency coding mock on "${targetTitle}". State the exact requirements and API contract first and wait for my approach/code one turn at a time before scoring me.`,
          },
          {
            title: 'Compare Approaches & Trade-Offs',
            prompt: `Compare the different ways to solve "${targetTitle}" (e.g. Mutex+CV vs Semaphores vs Lock-Free Atomics, or algorithmic trade-offs) and when interviewers prefer each.`,
          },
        ]
      : [
          {
            title: 'Under-the-Hood Deep Dive',
            prompt: `Explain "${targetTitle}" under the hood at a top-1% placement / FAANG systems level: exact mechanics, data structures in RAM/kernel/wire, and why real systems are built this way.`,
          },
          {
            title: 'Numerical Example & Formula Trace',
            prompt: `Give me a concrete OA / interview numerical or step-by-step state trace for "${targetTitle}" (double-checking every calculation!) so the concept is crystal clear.`,
          },
          {
            title: 'Top Interview Traps & Follow-Ups',
            prompt: `What sharp follow-up questions, trick MCQs, production debugging scenarios, and common misconceptions do interviewers probe on "${targetTitle}"?`,
          },
          {
            title: 'Run a CS Fundamentals Oral Mock',
            prompt: `Run an interactive placement / FAANG CS Fundamentals oral mock on "${targetTitle}". Ask me ONE concrete deep question first and wait for my answer before probing deeper, then give me a hiring scorecard at the end.`,
          },
        ]
    : isMLCore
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
          prompt: `I don't really get ${targetTitle} yet. How should I think about it before I write any code?`,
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
          prompt: `Where do people usually slip up with ${targetTitle}? What edge cases should I watch for?`,
        },
      ];

  const launchPromptFromGuide = (prompt: string, isMockLaunch = false) => {
    setTab('tutor');
    if (isMockLaunch) {
      setMockStudioOpen(true);
      setMockElapsedSec(0);
      setMockRunning(true);
      setPendingScorecard(null);
      setSavedScorecardId(null);
    }
    handleSendMessage(prompt);
  };

  const followUps = [
    { title: 'Make it simpler', prompt: 'Explain that again in simpler words, with one small example.' },
    { title: 'Example', prompt: `Show me one concrete example for "${targetTitle}", step by step.` },
    lastMessage && verdict(lastMessage.content)
      ? { title: 'Hint', prompt: 'Give me a small hint for your last question, without the answer.' }
      : { title: 'Quiz me', prompt: quizPrompt(`"${targetTitle}"`) },
  ];
  const companionLine = greeting && !loading
    ? greeting
    : mood === 'think' ? THINKING_MESSAGES[thinkingStep]
    : mood === 'write' ? 'Writing it up…'
    : mood === 'win' ? (inARow > 1 ? `${inARow} right in a row!` : 'You got it!')
    : mood === 'aww' ? 'So close. Try the next one.'
    : mood === 'happy' ? 'There you go.'
    : mood === 'hear' ? 'Listening…'
    : error ?? (inARow > 1 ? `${inARow} right in a row` : '');

  const mockPhases = MOCK_PHASES[effectiveMode];
  const mockTotalSec = mockPlannedMins * 60;
  const mockRemainingSec = Math.max(0, mockTotalSec - mockElapsedSec);
  const activePhaseIdx = getActivePhaseIndex(effectiveMode, mockElapsedSec, mockPlannedMins);

  if (typeof document === 'undefined') return null;

  const problemId = currentProblem?.id ?? problems?.[0]?.id;
  const accent = (problemId && findProblemById(problemId)?.accent) || 'var(--brand)';

  return createPortal(
    <div
      className={`${styles.backdrop} ${isClosing ? styles.backdropClosing : ''}`}
      data-tint
      style={{ '--tint': accent } as CSSProperties}
      onClick={handleClose}
    >
      <div
        className={`${styles.panel} ${isClosing ? styles.panelClosing : ''} ${isFullScreen ? styles.panelFullScreen : ''}`}
        onClick={(e) => e.stopPropagation()}
        onTouchStart={handleTouchStart}
        onTouchEnd={handleTouchEnd}
        role="dialog"
        aria-modal="true"
        aria-labelledby="pacer-title"
      >
        <ErrorBoundary fallbackTitle="Pacer encountered an error" onReset={handleClose}>
        {/* Mobile Drag Indicator */}
        <div className={styles.mobileHandle} onTouchEnd={handleHeaderTouchEnd} />

        {/* Header */}
        <div className={styles.header} onTouchEnd={handleHeaderTouchEnd}>
          <div className={styles.headerTop}>
            <div className={styles.headerTitleArea}>
              <h3 id="pacer-title" className={styles.title} title={targetTitle}>
                {targetTitle}
              </h3>
              {currentProblem && topicTitle !== targetTitle && <p className={styles.problemTag}>{topicTitle}</p>}
            </div>
            <button
              className={`${styles.iconBtn} ${styles.fullscreenBtn}`}
              onClick={() => setIsFullScreen((prev) => !prev)}
              title={isFullScreen ? 'Exit full screen' : 'Full screen'}
              aria-label={isFullScreen ? 'Exit full screen' : 'Full screen'}
            >
              {isFullScreen ? <Minimize2 size={16} /> : <Maximize2 size={16} />}
            </button>
            <button className={styles.iconBtn} onClick={handleClose} aria-label="Close">
              <X size={18} />
            </button>
          </div>

          <div className={styles.headerControls}>
            <div className={styles.tabToggle} role="group" aria-label="Pacer">
              {(
                [
                  ...(hasStudyGuide ? [['guide', 'Guide']] : []),
                  ['tutor', 'Chat'],
                  ['code', 'Code'],
                  ['notes', 'Notes'],
                ] as [typeof tab, string][]
              ).map(([id, label]) => (
                <button key={id} type="button" aria-pressed={tab === id} onClick={() => setTab(id)}>
                  {label}
                </button>
              ))}
            </div>

            {/* Timed Mock Mode Toggle */}
            <button
              className={`${styles.iconBtn} ${mockStudioOpen ? styles.mockToggleActive : ''}`}
              onClick={() => {
                setTab('tutor');
                setMockStudioOpen((v) => !v);
              }}
              title={mockStudioOpen ? 'Hide the mock interview timer' : 'Timed mock interview'}
              aria-label="Timed mock interview"
              aria-pressed={mockStudioOpen}
            >
              <Timer size={16} />
            </button>

            {/* Clear Chat Button */}
            {tab === 'tutor' && chatMessages.length > 0 && (
              <button
                className={styles.iconBtn}
                onClick={() => {
                  if (confirmClear) {
                    clearTutorChat(effectiveChatKey);
                    setConfirmClear(false);
                    setPendingScorecard(null);
                    setSavedScorecardId(null);
                  } else {
                    setConfirmClear(true);
                    setTimeout(() => setConfirmClear(false), 3000);
                  }
                }}
                title={confirmClear ? 'Click again to clear this chat' : 'Clear chat'}
                aria-label={confirmClear ? 'Click again to clear this chat' : 'Clear chat'}
              >
                <RotateCcw size={16} className={confirmClear ? styles.clearConfirmIcon : ''} />
              </button>
            )}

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
              <MarkdownView content={currentProblem.studyNote} idPrefix={`guide-${effectiveChatKey}`} />
            </div>

            {/* Spaced Repetition Confidence Strip right inside Study Guide */}
            {currentProblem?.id && (
              <div className={styles.guideReviewBox}>
                <div className={styles.guideReviewTop}>
                  <span className={styles.starterLabel}>How well do you know it?</span>
                  {review && (
                    <span className={styles.guideReviewMeta}>
                      Next review: <strong>{formatDueLabel(review)}</strong>
                    </span>
                  )}
                </div>
                <div className={styles.guideReviewRow}>
                  {CONFIDENCE_OPTIONS.map((opt) => (
                    <button
                      key={opt.rating}
                      type="button"
                      className={`${styles.reviewRateBtn} ${styles[`reviewRate_${opt.rating}`]} ${
                        review?.rating === opt.rating ? styles.reviewRateActive : ''
                      }`}
                      onClick={() => rateProblemReview(currentProblem.id, opt.rating as ConfidenceRating)}
                    >
                      <span>{opt.label}</span>
                      <small className="mono">{previewNextInterval(review, opt.rating)}</small>
                    </button>
                  ))}
                </div>
              </div>
            )}

            <div className={styles.guideActions}>
              <span className={styles.starterLabel}>Practise with Pacer</span>
              <div className={styles.guideActionRow}>
                <button
                  type="button"
                  className={styles.starterChip}
                  onClick={() => launchPromptFromGuide(starterPrompts[0].prompt)}
                >
                  <span>{starterPrompts[0].title}</span>
                </button>
                <button
                  type="button"
                  className={styles.starterChip}
                  onClick={() =>
                    launchPromptFromGuide(
                      (starterPrompts.find((p) => p.title.toLowerCase().includes('mock')) || starterPrompts[1]).prompt,
                      true
                    )
                  }
                >
                  <span>
                    {isBehavioral
                      ? 'Run HM / Behavioral Mock'
                      : isQuant
                      ? isQuantSimItem
                        ? 'Run Quant & Python Mock'
                        : 'Run Quant / Puzzle Mock'
                      : isCSFund
                      ? isCSSqlItem
                        ? 'Run SQL Screen Mock'
                        : isCSDrillItem
                        ? 'Run Systems Coding Mock'
                        : 'Run CS Core Oral Mock'
                      : isMLCore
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
        ) : tab === 'code' ? (
          <PythonScratchpad
            draftKey={effectiveChatKey}
            problemId={currentProblem?.id}
            title={targetTitle}
            mode={effectiveMode}
            onAskPacerReview={handleAskPacerReviewCode}
          />
        ) : tab === 'tutor' ? (
          <>
            {/* Real Timed Mock Interview Bar */}
            {mockStudioOpen && (
              <div className={styles.mockBar}>
                <div className={styles.mockTopRow}>
                  <div className={styles.mockTimerCluster}>
                    <span
                      className={`${styles.mockClock} mono ${
                        mockRemainingSec === 0
                          ? styles.mockClockDone
                          : mockRemainingSec <= 300 && mockElapsedSec > 0
                          ? styles.mockClockWarn
                          : ''
                      }`}
                    >
                      {formatCountdown(mockRemainingSec)}
                    </span>

                    {!mockRunning && mockElapsedSec === 0 && (
                      <div className={styles.mockDurPills}>
                        {[30, 45, 60].map((m) => (
                          <button
                            key={m}
                            type="button"
                            className={`${styles.mockDurBtn} ${
                              mockPlannedMins === m ? styles.mockDurBtnActive : ''
                            }`}
                            onClick={() => setMockPlannedMins(m)}
                          >
                            {m}m
                          </button>
                        ))}
                      </div>
                    )}
                  </div>

                  <div className={styles.mockControls}>
                    {!mockRunning ? (
                      <button
                        type="button"
                        className={styles.mockPrimaryBtn}
                        onClick={
                          mockElapsedSec === 0
                            ? handleStartTimedMock
                            : () => setMockRunning(true)
                        }
                      >
                        <Play size={11} fill="currentColor" />
                        <span>{mockElapsedSec === 0 ? 'Start Mock' : 'Resume'}</span>
                      </button>
                    ) : (
                      <button
                        type="button"
                        className={styles.mockSubtleBtn}
                        onClick={() => setMockRunning(false)}
                      >
                        <Pause size={11} />
                        <span>Pause</span>
                      </button>
                    )}

                    {(mockElapsedSec > 0 || chatMessages.length > 0) && (
                      <button
                        type="button"
                        className={styles.mockGradeBtn}
                        onClick={handleEndAndGradeMock}
                        disabled={loading}
                        title="Finish mock & generate rubric scorecard"
                      >
                        <Flag size={11} />
                        <span>End &amp; Grade</span>
                      </button>
                    )}

                    {mockElapsedSec > 0 && (
                      <button
                        type="button"
                        className={styles.mockResetBtn}
                        onClick={() => {
                          setMockRunning(false);
                          setMockElapsedSec(0);
                        }}
                        title="Reset countdown"
                        aria-label="Reset timer"
                      >
                        <RotateCcw size={11} />
                      </button>
                    )}
                  </div>
                </div>

                {/* Live Phase Checkpoints */}
                <div className={styles.mockPhases}>
                  {mockPhases.map((phase, idx) => {
                    const isDone = mockElapsedSec > 0 && idx < activePhaseIdx;
                    const isCurrent = mockElapsedSec > 0 && idx === activePhaseIdx;
                    return (
                      <div
                        key={phase.id}
                        className={`${styles.mockPhaseStep} ${
                          isCurrent
                            ? styles.mockPhaseActive
                            : isDone
                            ? styles.mockPhaseDone
                            : ''
                        }`}
                        title={phase.tip}
                      >
                        <span className={styles.mockPhaseNum}>{idx + 1}</span>
                        <span className={styles.mockPhaseLabel}>{phase.shortLabel}</span>
                      </div>
                    );
                  })}
                </div>

                {mockElapsedSec > 0 && (
                  <div className={styles.mockPhaseTip}>
                    Now: <strong>{mockPhases[activePhaseIdx].label}</strong> — {mockPhases[activePhaseIdx].tip}
                  </div>
                )}

                {/* Auto-detected Rubric Scorecard Save Banner */}
                {pendingScorecard && (
                  <div className={styles.scorecardBanner}>
                    <div className={styles.scorecardInfo}>
                      <Award size={14} className={styles.scorecardIcon} />
                      <span>
                        Signal: <strong>{pendingScorecard.hiringSignal}</strong> ·{' '}
                        {pendingScorecard.scores.map((s) => `${s.label.split(' ')[0]} ${s.score}/5`).join(' · ')}
                      </span>
                    </div>
                    {savedScorecardId ? (
                      <span className={styles.scorecardSaved}>
                        <Check size={12} /> Saved to Progress
                      </span>
                    ) : (
                      <button
                        type="button"
                        className={styles.scorecardSaveBtn}
                        onClick={handleSaveScorecard}
                      >
                        Save Scorecard
                      </button>
                    )}
                  </div>
                )}
              </div>
            )}

            {/* Messages Thread */}
            <div
              ref={threadRef}
              className={styles.thread}
              onScroll={(e) => {
                const el = e.currentTarget;
                following.current = el.scrollHeight - el.scrollTop - el.clientHeight < 60;
              }}
            >
              {chatMessages.length === 0 ? (
                <div className={styles.welcomeContainer}>
                  <PacerBot mood={mood} subject={effectiveMode} pixel={5} onPoke={poke} />
                  <h4 className={styles.welcomeTitle}>{greeting || 'Meet Pacer'}</h4>
                  <p className={styles.welcomeDesc}>
                    {isBehavioral ? (
                      <>
                        Sharpen <strong>{targetTitle}</strong> with a Big Tech Hiring Manager &amp;
                        Bar Raiser: audit your STARL stories, defend project trade-offs under
                        5-layer probing, or run a live behavioral/negotiation mock.
                      </>
                    ) : isQuant ? (
                      <>
                        Master <strong>{targetTitle}</strong> like a desk quant: derive exact
                        probabilities &amp; EV shortcuts, verify puzzles via Python Monte Carlo in
                        the Code tab, or run a live Jane Street / Optiver mock.
                      </>
                    ) : isCSFund ? (
                      <>
                        Master <strong>{targetTitle}</strong> under the hood: trace OS, DBMS, SQL,
                        Networking, OOP &amp; Architecture mechanics, test queries in the Code tab,
                        or run a timed placement/FAANG CS oral mock.
                      </>
                    ) : isMLCore ? (
                      <>
                        Master <strong>{targetTitle}</strong> from first principles: derive the
                        math step-by-step, trace tensor shapes in NumPy/PyTorch, or run an
                        interactive placement &amp; frontier-lab oral/coding mock.
                      </>
                    ) : isAIML ? (
                      <>
                        Practice <strong>{targetTitle}</strong> for placements &amp; frontier AI labs:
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
                        Ask about <strong>{targetTitle}</strong>: the idea behind it, a hint when
                        you're stuck, or why your code isn't passing. Your chat is saved.
                      </>
                    )}
                  </p>

                  <div className={styles.starterPromptGrid}>
                    {starterPrompts.map((p, idx) => {
                      const isMockChip = p.title.toLowerCase().includes('mock');
                      return (
                        <button
                          key={idx}
                          className={styles.starterChip}
                          onClick={() => {
                            if (isMockChip) {
                              setMockStudioOpen(true);
                              setMockElapsedSec(0);
                              setMockRunning(true);
                              setPendingScorecard(null);
                              setSavedScorecardId(null);
                            }
                            handleSendMessage(p.prompt);
                          }}
                        >
                          {p.title}
                        </button>
                      );
                    })}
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
                        {!isUser && (
                          <span className={styles.messageAvatar} role="img" aria-label="Pacer">
                            <PixelArt grid={PACER_HEAD} pixel={2} />
                          </span>
                        )}
                        <div className={styles.messageBubble}>
                          {isUser ? (
                            <p className={styles.userText}>{msg.content}</p>
                          ) : (
                            <MarkdownView content={msg.content} idPrefix={msg.id || String(idx)} />
                          )}
                        </div>
                      </div>
                    );
                  })}

                  {loading && streamingContent && (
                    <div className={`${styles.messageWrapper} ${styles.messageAssistant}`}>
                      <span className={styles.messageAvatar} role="img" aria-label="Pacer">
                        <PixelArt grid={PACER_HEAD} pixel={2} />
                      </span>
                      <div className={styles.messageBubble}>
                        <MarkdownView content={streamingContent} idPrefix="streaming" isStreaming />
                        <span className={styles.streamCursor} aria-hidden="true" />
                      </div>
                    </div>
                  )}
                </div>
              )}
            </div>

            {/* Input Bar with Voice-to-Text Mic */}
            <div className={styles.inputArea}>
              {chatMessages.length > 0 && (
                <div className={styles.companion}>
                  <PacerBot
                    mood={mood}
                    subject={effectiveMode}
                    seed={chatMessages.length >> 1}
                    written={streamingContent.length}
                    board
                    onPoke={poke}
                  />
                  <div className={styles.companionSide}>
                    <p className={styles.status} aria-live="polite">
                      {companionLine}
                    </p>
                    {!loading && !error && !mockRunning && !greeting && lastMessage?.role === 'assistant' && (
                      <div className={styles.followUps}>
                        {followUps.map((f) => (
                          <button key={f.title} type="button" onClick={() => handleSendMessage(f.prompt)}>
                            {f.title}
                          </button>
                        ))}
                      </div>
                    )}
                    {error && (
                      <button type="button" className={styles.retryBtn} onClick={() => handleSendMessage(undefined, true)}>
                        Try again
                      </button>
                    )}
                  </div>
                </div>
              )}
              {voiceError && <div className={styles.voiceNotice}>{voiceError}</div>}
              <div className={styles.inputContainer}>
                <textarea
                  ref={textareaRef}
                  className={styles.textarea}
                  rows={1}
                  value={input}
                  onChange={handleInputChange}
                  onKeyDown={handleKeyDown}
                  placeholder={
                    isListening
                      ? 'Listening… speak your answer clearly…'
                      : currentProblem
                      ? `Ask about ${currentProblem.title}...`
                      : `Ask about ${topicTitle}...`
                  }
                />
                <button
                  type="button"
                  className={`${styles.micBtn} ${isListening ? styles.micBtnListening : ''}`}
                  onClick={toggleVoiceInput}
                  title={
                    !speechSupported
                      ? 'Voice input unavailable in this browser'
                      : isListening
                      ? 'Stop voice input'
                      : 'Speak answer aloud (Web Speech API)'
                  }
                  aria-label={isListening ? 'Stop voice input' : 'Start voice input'}
                >
                  {isListening ? <MicOff size={15} /> : <Mic size={15} />}
                </button>
                {loading ? (
                  <button
                    type="button"
                    className={`${styles.sendBtn} ${styles.stopBtn}`}
                    onClick={handleStopStreaming}
                    title="Stop generating"
                    aria-label="Stop generating"
                  >
                    <Square size={13} fill="currentColor" />
                  </button>
                ) : (
                  <button
                    className={`${styles.sendBtn} ${input.trim() ? styles.sendBtnActive : ''}`}
                    onClick={() => handleSendMessage()}
                    disabled={!input.trim()}
                    aria-label="Send message"
                  >
                    <Send size={15} />
                  </button>
                )}
              </div>
            </div>
          </>
        ) : (
          /* Manual Notes fallback tab */
          <div className={styles.notesContainer}>
            <div className={styles.notesHeader}>
              Your notes
            </div>
            <textarea
              ref={notesTextareaRef}
              className={styles.notesTextarea}
              value={note}
              onChange={(e) => setNote(noteKey, e.target.value)}
              placeholder={
                isBehavioral
                  ? 'Draft your personal STARL bullets, project metrics, rejected trade-offs, or tailored company questions...'
                  : isQuant
                  ? 'Jot down key probability shortcuts, edge-case traps, mental-math tricks, or Monte Carlo notes...'
                  : isCSFund
                  ? 'Record your own OS/DBMS/CN formulas, SQL patterns, Linux debugging commands, or mock takeaways...'
                  : isMLCore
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
