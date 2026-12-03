import { useCallback, useEffect, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import {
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
  problems?: Array<{ id: string; title: string; difficulty: string }>;
  currentProblem?: {
    id: string;
    title: string;
    difficulty?: string;
    acceptance?: string;
    topics?: string[];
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
  problems,
  currentProblem,
  onClose,
}: AITutorDrawerProps) {
  const [tab, setTab] = useState<'tutor' | 'notes'>('tutor');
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

  const THINKING_MESSAGES = [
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

  // Effective chat and note key (tied to current problem if present, or topicKey)
  const effectiveChatKey = currentProblem?.id || topicKey;

  // Reset input and errors whenever the active problem/topic key changes
  useEffect(() => {
    setInput('');
    setError(null);
    setConfirmClear(false);
  }, [effectiveChatKey]);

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
    scrollToBottom(false);
  }, [chatMessages.length, tab, effectiveChatKey]);

  useEffect(() => {
    if (loading) {
      scrollToBottom(true);
    }
  }, [loading, thinkingStep]);

  useEffect(() => {
    if (tab === 'tutor') {
      textareaRef.current?.focus();
    } else {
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

  // Inline formatting helper
  const renderInlineMarkdown = (text: string) => {
    const lines = text.split(/\r?\n/);
    return lines.map((line, lIdx) => {
      // Headers
      if (line.startsWith('### ')) {
        return <h4 key={lIdx} className={styles.h4}>{formatBoldAndCode(line.slice(4))}</h4>;
      }
      if (line.startsWith('## ')) {
        return <h3 key={lIdx} className={styles.h3}>{formatBoldAndCode(line.slice(3))}</h3>;
      }
      if (line.startsWith('# ')) {
        return <h2 key={lIdx} className={styles.h2}>{formatBoldAndCode(line.slice(2))}</h2>;
      }
      // List items
      if (line.startsWith('- ') || line.startsWith('* ')) {
        return (
          <div key={lIdx} className={styles.listItem}>
            <span aria-hidden="true">• </span>
            {formatBoldAndCode(line.slice(2))}
          </div>
        );
      }
      const numMatch = line.match(/^(\d+\.)\s+(.*)$/);
      if (numMatch) {
        return (
          <div key={lIdx} className={styles.numberedItem}>
            <span className={styles.bold}>{numMatch[1]} </span>
            {formatBoldAndCode(numMatch[2])}
          </div>
        );
      }
      if (!line.trim()) {
        return <div key={lIdx} className={styles.spacer} />;
      }
      return <p key={lIdx} className={styles.paragraph}>{formatBoldAndCode(line)}</p>;
    });
  };

  const formatBoldAndCode = (str: string) => {
    const segments = str.split(/(`[^`]+`|\*\*[^*]+\*\*)/g);
    return segments.map((seg, i) => {
      if (seg.startsWith('`') && seg.endsWith('`')) {
        return <code key={i} className={styles.inlineCode}>{seg.slice(1, -1)}</code>;
      }
      if (seg.startsWith('**') && seg.endsWith('**')) {
        return <strong key={i} className={styles.bold}>{seg.slice(2, -2)}</strong>;
      }
      return seg;
    });
  };

  const starterPrompts = [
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
            {/* Tab switch between AI Tutor & manual notes */}
            <div className={styles.tabToggle}>
              <button
                className={`${styles.tabBtn} ${tab === 'tutor' ? styles.tabActive : ''}`}
                onClick={() => setTab('tutor')}
                title="Pacer AI Tutor"
              >
                <Bot size={14} />
              </button>
              <button
                className={`${styles.tabBtn} ${tab === 'notes' ? styles.tabActive : ''}`}
                onClick={() => setTab('notes')}
                title="Personal Notes"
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

        {tab === 'tutor' ? (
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
                    Ask about <strong>{topicTitle}</strong>: the idea behind it, a hint when
                    you're stuck, or why your code isn't passing. Your chat is saved.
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
              placeholder="Record your own insights, tricky edge cases, or your personal solution link..."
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
