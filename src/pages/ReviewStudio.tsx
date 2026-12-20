import { useCallback, useEffect, useMemo, useState, type CSSProperties } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import {
  ArrowLeft,
  ArrowRight,
  Bookmark,
  CheckCircle2,
  Download,
  Eye,
  Flame,
  Layers,
  Play,
  Printer,
  RotateCcw,
  Shuffle,
  Sparkles,
  Timer,
  Trophy,
  Zap,
} from 'lucide-react';
import { usePaceStore } from '../state/store';
import {
  downloadRevisionMarkdown,
  printRevisionPdf,
  type CheatSheetScope,
} from '../lib/exportCheatSheet';
import {
  buildAllFlashcardPools,
  shuffleCards,
  type DeckId,
  type FlashcardItem,
} from '../lib/flashcards';
import {
  CONFIDENCE_OPTIONS,
  formatDueLabel,
  isReviewDue,
  previewNextInterval,
} from '../lib/spacedRepetition';
import { formatCountdown } from '../lib/mockInterview';
import type { ConfidenceRating } from '../types';
import { courseIcon } from '../lib/sprites';
import { plainTitle } from '../lib/studyPlan';
import Lane from '../components/Lane';
import PixelArt from '../components/pixel/PixelArt';
import MarkdownView from '../components/MarkdownView';
import AITutorDrawer from '../components/AITutorDrawer';
import styles from './ReviewStudio.module.css';

const DECK_META: Array<{ id: DeckId; label: string }> = [
  { id: 'due', label: 'Due Today' },
  { id: 'bookmarked', label: 'Bookmarked' },
  { id: 'csfund', label: 'CS Core' },
  { id: 'behavioral', label: 'Behavioral' },
  { id: 'quant', label: 'Quant & OA' },
  { id: 'mlcore', label: 'ML & LLM' },
  { id: 'aiml', label: 'AI / ML SD' },
  { id: 'sysdesign', label: 'SysDesign' },
  { id: 'dsa', label: 'Solved DSA' },
  { id: 'all', label: 'All Guides' },
];

const SPRINT_DURATION_SEC = 300; // 5 minutes

export default function ReviewStudio() {
  const [searchParams, setSearchParams] = useSearchParams();
  const progress = usePaceStore((s) => s.progress || {});
  const bookmarks = usePaceStore((s) => s.bookmarks || {});
  const notes = usePaceStore((s) => s.notes || {});
  const reviews = usePaceStore((s) => s.reviews || {});
  const rateProblemReview = usePaceStore((s) => s.rateProblemReview);
  const toggleBookmark = usePaceStore((s) => s.toggleBookmark);

  const pools = useMemo(
    () => buildAllFlashcardPools({ progress, bookmarks, notes, reviews }),
    [progress, bookmarks, notes, reviews]
  );

  const initialDeckParam = searchParams.get('deck') as DeckId | null;
  const initialModeParam = searchParams.get('mode') === 'sprint' ? 'sprint' : 'flashcards';

  const [studioMode, setStudioMode] = useState<'flashcards' | 'sprint'>(initialModeParam);
  const [deckId, setDeckId] = useState<DeckId>(() => {
    if (initialDeckParam && DECK_META.some((d) => d.id === initialDeckParam)) {
      return initialDeckParam;
    }
    return pools.due.length > 0 ? 'due' : 'mlcore';
  });

  const [cards, setCards] = useState<FlashcardItem[]>(() => pools[deckId] || []);
  const [index, setIndex] = useState(0);
  const [flipped, setFlipped] = useState(false);
  const [sessionReviewed, setSessionReviewed] = useState(0);
  const [tutorCard, setTutorCard] = useState<FlashcardItem | null>(null);

  // 5-Minute Rapid-Fire Sprint state
  const [sprintActive, setSprintActive] = useState(false);
  const [sprintDone, setSprintDone] = useState(false);
  const [sprintRemainingSec, setSprintRemainingSec] = useState(SPRINT_DURATION_SEC);
  const [sprintAnswered, setSprintAnswered] = useState(0);
  const [sprintSolid, setSprintSolid] = useState(0);
  const [sprintStreak, setSprintStreak] = useState(0);
  const [sprintBestStreak, setSprintBestStreak] = useState(0);
  const [sprintMissed, setSprintMissed] = useState<FlashcardItem[]>([]);

  // Rebuild visible deck whenever deckId changes (not on every review rate so current session stays stable)
  const loadDeck = useCallback(
    (nextDeck: DeckId, doShuffle = false) => {
      const source = pools[nextDeck] || [];
      setCards(doShuffle ? shuffleCards(source) : source);
      setIndex(0);
      setFlipped(false);
    },
    [pools]
  );

  const handleSelectDeck = (nextDeck: DeckId) => {
    setDeckId(nextDeck);
    setSearchParams((prev) => {
      const next = new URLSearchParams(prev);
      next.set('deck', nextDeck);
      return next;
    });
    const source = pools[nextDeck] || [];
    setCards(studioMode === 'sprint' ? shuffleCards(source) : source);
    setIndex(0);
    setFlipped(false);
  };

  // Keep cards populated if initial pool was empty on first mount and user switches mode
  useEffect(() => {
    if (cards.length === 0 && (pools[deckId]?.length || 0) > 0) {
      setCards(pools[deckId]);
      setIndex(0);
      setFlipped(false);
    }
  }, [deckId, pools, cards.length]);

  // 5-Minute Sprint countdown
  useEffect(() => {
    if (!sprintActive) return;
    const timer = setInterval(() => {
      setSprintRemainingSec((prev) => {
        if (prev <= 1) {
          setSprintActive(false);
          setSprintDone(true);
          return 0;
        }
        return prev - 1;
      });
    }, 1000);
    return () => clearInterval(timer);
  }, [sprintActive]);

  const currentCard = cards[index] || null;
  const currentReview = currentCard ? reviews[currentCard.id] : undefined;

  const advanceCard = useCallback(() => {
    setFlipped(false);
    setIndex((prev) => {
      if (cards.length === 0) return 0;
      return (prev + 1) % cards.length;
    });
  }, [cards.length]);

  const goPrevCard = useCallback(() => {
    setFlipped(false);
    setIndex((prev) => {
      if (cards.length === 0) return 0;
      return (prev - 1 + cards.length) % cards.length;
    });
  }, [cards.length]);

  const handleRateCard = useCallback(
    (rating: ConfidenceRating) => {
      if (!currentCard) return;
      rateProblemReview(currentCard.id, rating);
      setSessionReviewed((n) => n + 1);

      if (studioMode === 'sprint' && sprintActive) {
        const isSolid = rating === 'good' || rating === 'easy';
        setSprintAnswered((n) => n + 1);
        if (isSolid) {
          setSprintSolid((n) => n + 1);
          setSprintStreak((s) => {
            const next = s + 1;
            setSprintBestStreak((b) => Math.max(b, next));
            return next;
          });
        } else {
          setSprintStreak(0);
          setSprintMissed((prev) =>
            prev.some((c) => c.id === currentCard.id) ? prev : [...prev, currentCard]
          );
        }
      }

      advanceCard();
    },
    [currentCard, rateProblemReview, studioMode, sprintActive, advanceCard]
  );

  const startSprint = () => {
    const source = pools[deckId].length > 0 ? pools[deckId] : pools.all;
    const effectiveDeck = pools[deckId].length > 0 ? deckId : 'all';
    setDeckId(effectiveDeck);
    setCards(shuffleCards(source));
    setIndex(0);
    setFlipped(false);
    setSprintRemainingSec(SPRINT_DURATION_SEC);
    setSprintAnswered(0);
    setSprintSolid(0);
    setSprintStreak(0);
    setSprintBestStreak(0);
    setSprintMissed([]);
    setSprintDone(false);
    setSprintActive(true);
  };

  const finishSprintEarly = () => {
    setSprintActive(false);
    setSprintDone(true);
  };

  // Keyboard shortcuts: Space to flip, 1-4 to rate, Left/Right arrows to browse
  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (tutorCard) return;
      const target = e.target as HTMLElement | null;
      if (
        target &&
        (target.tagName === 'INPUT' ||
          target.tagName === 'TEXTAREA' ||
          target.isContentEditable)
      ) {
        return;
      }
      if (studioMode === 'sprint' && !sprintActive) return;
      if (!currentCard) return;

      if (e.code === 'Space') {
        e.preventDefault();
        setFlipped((v) => !v);
      } else if (flipped && (e.key === '1' || e.key === '2' || e.key === '3' || e.key === '4')) {
        e.preventDefault();
        const map: Record<string, ConfidenceRating> = {
          '1': 'again',
          '2': 'hard',
          '3': 'good',
          '4': 'easy',
        };
        handleRateCard(map[e.key]);
      } else if (studioMode === 'flashcards' && e.key === 'ArrowRight') {
        e.preventDefault();
        advanceCard();
      } else if (studioMode === 'flashcards' && e.key === 'ArrowLeft') {
        e.preventDefault();
        goPrevCard();
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [tutorCard, studioMode, sprintActive, currentCard, flipped, handleRateCard, advanceCard, goPrevCard]);

  const accuracyPct =
    sprintAnswered > 0 ? Math.round((sprintSolid / sprintAnswered) * 100) : 0;

  return (
    <div className={styles.page}>
      <header className={styles.hero}>
        <div className={styles.heroText}>
          <span className={styles.badge}>
            <Layers size={12} />
            <span>Active Recall &amp; Spaced Repetition</span>
          </span>
          <h1 className={styles.heading}>Flashcards &amp; Rapid-Fire Quiz</h1>
          <p className={styles.sub}>
            Drill all 557 Study Guides, bookmarked notes, and due reviews using SM-2 spaced
            repetition or a 5-minute interview-morning oral sprint.
          </p>
        </div>

        <div className={styles.modeSwitch}>
          <button
            type="button"
            className={`${styles.modeBtn} ${studioMode === 'flashcards' ? styles.modeBtnActive : ''}`}
            onClick={() => {
              setStudioMode('flashcards');
              setSprintActive(false);
              setSprintDone(false);
            }}
          >
            <Layers size={14} />
            <span>Flashcards</span>
          </button>
          <button
            type="button"
            className={`${styles.modeBtn} ${studioMode === 'sprint' ? styles.modeBtnActive : ''}`}
            onClick={() => {
              setStudioMode('sprint');
              setFlipped(false);
            }}
          >
            <Zap size={14} />
            <span>5-Min Sprint</span>
          </button>
        </div>
      </header>

      {/* Deck Selector Strip */}
      <section className={styles.deckBar}>
        <div className={styles.deckChips}>
          {DECK_META.map((d) => {
            const count = pools[d.id]?.length || 0;
            const active = deckId === d.id;
            return (
              <button
                key={d.id}
                type="button"
                className={`${styles.deckChip} ${active ? styles.deckChipActive : ''}`}
                onClick={() => handleSelectDeck(d.id)}
              >
                <span>{d.label}</span>
                <span className={`${styles.deckCount} mono`}>{count}</span>
              </button>
            );
          })}
        </div>

        <button
          type="button"
          className={styles.shuffleBtn}
          onClick={() => loadDeck(deckId, true)}
          title="Shuffle current deck"
        >
          <Shuffle size={13} />
          <span>Shuffle</span>
        </button>

        <div className={styles.exportBtns}>
          <button
            type="button"
            className={styles.shuffleBtn}
            onClick={() => {
              const scope: CheatSheetScope =
                deckId === 'csfund' ||
                deckId === 'behavioral' ||
                deckId === 'quant' ||
                deckId === 'mlcore' ||
                deckId === 'aiml' ||
                deckId === 'sysdesign'
                  ? deckId
                  : deckId === 'due'
                  ? 'due_weak'
                  : 'bookmarks_notes';
              downloadRevisionMarkdown(scope, { bookmarks, notes, reviews });
            }}
            title="Download Markdown cheat sheet for this deck"
          >
            <Download size={13} />
            <span>.md</span>
          </button>
          <button
            type="button"
            className={styles.shuffleBtn}
            onClick={() => {
              const scope: CheatSheetScope =
                deckId === 'csfund' ||
                deckId === 'behavioral' ||
                deckId === 'quant' ||
                deckId === 'mlcore' ||
                deckId === 'aiml' ||
                deckId === 'sysdesign'
                  ? deckId
                  : deckId === 'due'
                  ? 'due_weak'
                  : 'bookmarks_notes';
              printRevisionPdf(scope, { bookmarks, notes, reviews });
            }}
            title="Print / Save PDF revision sheet"
          >
            <Printer size={13} />
            <span>PDF</span>
          </button>
        </div>
      </section>

      {/* 5-Minute Rapid-Fire Sprint Banner / Launcher */}
      {studioMode === 'sprint' && !sprintActive && !sprintDone && (
        <section className={styles.sprintLauncher}>
          <div className={styles.sprintLauncherIcon}>
            <Zap size={24} />
          </div>
          <h2 className={styles.sprintTitle}>5-Minute Rapid-Fire Oral Sprint</h2>
          <p className={styles.sprintDesc}>
            Speak each answer out loud in 15–30 seconds, press <kbd>Space</kbd> to verify against
            the Study Guide, and tap <kbd>1</kbd>–<kbd>4</kbd> to grade recall. Weak cards are
            automatically scheduled for tomorrow in SM-2.
          </p>
          <div className={styles.sprintMetaRow}>
            <span>
              Deck:{' '}
              <strong>
                {DECK_META.find((d) => d.id === deckId)?.label} (
                {pools[deckId].length > 0 ? pools[deckId].length : pools.all.length} cards)
              </strong>
            </span>
            <span>·</span>
            <span>Duration: <strong>05:00</strong></span>
          </div>
          <button type="button" className={styles.startSprintBtn} onClick={startSprint}>
            <Play size={15} fill="currentColor" />
            <span>Start 5-Minute Sprint</span>
          </button>
        </section>
      )}

      {/* Sprint Live HUD */}
      {studioMode === 'sprint' && sprintActive && (
        <section className={styles.sprintHud}>
          <div className={styles.sprintStat}>
            <Timer size={15} color="var(--accent)" />
            <span
              className={`${styles.sprintClock} mono ${
                sprintRemainingSec <= 60 ? styles.sprintClockWarn : ''
              }`}
            >
              {formatCountdown(sprintRemainingSec)}
            </span>
          </div>
          <div className={styles.sprintStat}>
            <CheckCircle2 size={14} color="var(--difficulty-easy)" />
            <span>
              <strong className="mono">{sprintAnswered}</strong> drilled
            </span>
          </div>
          <div className={styles.sprintStat}>
            <Flame size={14} color="var(--accent)" />
            <span>
              <strong className="mono">{sprintStreak}</strong> streak
            </span>
          </div>
          <div className={styles.sprintStat}>
            <span className="mono">{accuracyPct}% solid</span>
          </div>
          <button type="button" className={styles.finishSprintBtn} onClick={finishSprintEarly}>
            Finish Sprint
          </button>
        </section>
      )}

      {/* Sprint Completion Summary */}
      {studioMode === 'sprint' && sprintDone && (
        <section className={styles.sprintSummary}>
          <div className={styles.sprintLauncherIcon}>
            <Trophy size={24} />
          </div>
          <h2 className={styles.sprintTitle}>5-Minute Sprint Complete</h2>
          <div className={styles.summaryGrid}>
            <div className={styles.summaryStat}>
              <span className={styles.summaryVal}>{sprintAnswered}</span>
              <span className={styles.summaryLbl}>Cards Drilled</span>
            </div>
            <div className={styles.summaryStat}>
              <span className={styles.summaryVal}>
                {accuracyPct}
                <span className="pct">%</span>
              </span>
              <span className={styles.summaryLbl}>Solid Recall</span>
            </div>
            <div className={styles.summaryStat}>
              <span className={styles.summaryVal}>{sprintBestStreak}</span>
              <span className={styles.summaryLbl}>Best Streak</span>
            </div>
            <div className={styles.summaryStat}>
              <span className={styles.summaryVal}>{sprintMissed.length}</span>
              <span className={styles.summaryLbl}>Flagged for Review</span>
            </div>
          </div>

          {sprintMissed.length > 0 && (
            <div className={styles.missedBox}>
              <span className={styles.missedHeading}>
                Shaky / Missed Cards (scheduled for tomorrow in SM-2):
              </span>
              <div className={styles.missedList}>
                {sprintMissed.map((card) => (
                  <div key={card.id} className={styles.missedRow}>
                    <span className={styles.missedTitle}>{plainTitle(card.title)}</span>
                    <button
                      type="button"
                      className={styles.missedPacerBtn}
                      onClick={() => setTutorCard(card)}
                    >
                      <Sparkles size={12} />
                      <span>Drill with Pacer</span>
                    </button>
                  </div>
                ))}
              </div>
            </div>
          )}

          <div className={styles.summaryActions}>
            <button type="button" className={styles.startSprintBtn} onClick={startSprint}>
              <RotateCcw size={14} />
              <span>Run Another 5-Min Sprint</span>
            </button>
            <button
              type="button"
              className={styles.secondaryBtn}
              onClick={() => {
                setStudioMode('flashcards');
                setSprintDone(false);
              }}
            >
              Back to Flashcards
            </button>
          </div>
        </section>
      )}

      {/* Active Flashcard Stage (shown in Flashcards mode OR active Sprint) */}
      {(studioMode === 'flashcards' || sprintActive) && (
        <>
          {cards.length === 0 ? (
            <div className={styles.emptyCard}>
              <h3>
                {deckId === 'due'
                  ? 'No reviews due today!'
                  : deckId === 'bookmarked'
                  ? 'No bookmarked items yet'
                  : 'No cards in this deck yet'}
              </h3>
              <p>
                {deckId === 'due'
                  ? 'You are completely caught up on SM-2 spaced repetition. Pick CS Core, Behavioral, Quant & OA, ML & LLM, AI / ML SD, or SysDesign above to build your review queue.'
                  : 'Bookmark or solve problems across any track, or jump into the 557 built-in Study Guides above.'}
              </p>
              <button
                type="button"
                className={styles.startSprintBtn}
                onClick={() => handleSelectDeck('mlcore')}
              >
                Practice Core ML &amp; LLM Cards (110)
              </button>
            </div>
          ) : currentCard ? (
            <section className={styles.stage}>
              {/* Progress indicator */}
              <div className={styles.progressRow}>
                <span className={styles.progressText}>
                  Card <strong className="mono">{index + 1}</strong> of{' '}
                  <strong className="mono">{cards.length}</strong>
                  {sessionReviewed > 0 && (
                    <>
                      {' '}
                      · <span className={styles.reviewedBadge}>{sessionReviewed} rated</span>
                    </>
                  )}
                </span>
                <span className={styles.shortcutHint}>
                  <kbd>Space</kbd> flip · <kbd>1–4</kbd> rate
                </span>
              </div>

              <Lane percent={((index + 1) / cards.length) * 100} color={currentCard.accent} size="sm" />

              {/* Flashcard Container */}
              <div
                key={currentCard.id}
                className={styles.card}
                data-tint
                style={{ '--tint': currentCard.accent } as CSSProperties}
              >
                <div className={styles.cardTop}>
                  <div className={styles.cardMeta}>
                    <PixelArt grid={courseIcon(currentCard.trackId)} pixel={2} />
                    <span
                      className={styles.cardTrackTag}
                      style={{ color: currentCard.accent }}
                    >
                      {currentCard.trackShortLabel}
                    </span>
                    <span className={styles.cardGroupTitle}>{currentCard.groupTitle}</span>
                  </div>

                  <div className={styles.cardTopRight}>
                    {currentReview && (
                      <span
                        className={`${styles.cardDueTag} ${
                          isReviewDue(currentReview) ? styles.cardDueTagAlert : ''
                        }`}
                      >
                        {formatDueLabel(currentReview)}
                      </span>
                    )}
                    <span className={styles.cardDiffTag}>{currentCard.difficulty}</span>
                    <button
                      type="button"
                      className={`${styles.iconActionBtn} ${
                        bookmarks[currentCard.id] ? styles.iconActionActive : ''
                      }`}
                      onClick={() => toggleBookmark(currentCard.id)}
                      title="Bookmark"
                      aria-label="Bookmark"
                    >
                      <Bookmark
                        size={14}
                        fill={bookmarks[currentCard.id] ? 'currentColor' : 'none'}
                      />
                    </button>
                  </div>
                </div>

                {/* Front Prompt */}
                <div
                  className={`${styles.cardFront} ${flipped ? styles.cardFrontCompact : ''}`}
                  onClick={() => !flipped && setFlipped(true)}
                >
                  <p className={styles.promptCue}>{currentCard.promptCue}</p>
                  <h2 className={styles.cardTitle}>{plainTitle(currentCard.title)}</h2>
                  {currentCard.sourceRef && (
                    <span className={styles.sourceBadge}>{currentCard.sourceRef}</span>
                  )}

                  {!flipped && (
                    <button
                      type="button"
                      className={styles.revealBtn}
                      onClick={(e) => {
                        e.stopPropagation();
                        setFlipped(true);
                      }}
                    >
                      <Eye size={15} />
                      <span>Reveal Answer</span>
                      <kbd>Space</kbd>
                    </button>
                  )}
                </div>

                {/* Back Answer (Study Guide + SM-2 Ratings) */}
                {flipped && (
                  <div className={styles.cardBack}>
                    <div className={styles.answerBody}>
                      <MarkdownView
                        content={currentCard.answerMarkdown}
                        idPrefix={`card-${currentCard.id}`}
                      />
                    </div>

                    <div className={styles.rateSection}>
                      <span className={styles.ratePrompt}>
                        How cleanly did you recall this? (Updates SM-2 schedule)
                      </span>
                      <div className={styles.rateGrid}>
                        {CONFIDENCE_OPTIONS.map((opt) => (
                          <button
                            key={opt.rating}
                            type="button"
                            className={`${styles.rateBtn} ${styles[`rate_${opt.rating}`]}`}
                            onClick={() => handleRateCard(opt.rating)}
                          >
                            <span className={styles.rateBtnTop}>
                              <kbd>{opt.keyHint}</kbd>
                              <strong>{opt.label}</strong>
                            </span>
                            <span className={`${styles.rateInterval} mono`}>
                              {previewNextInterval(currentReview, opt.rating)}
                            </span>
                          </button>
                        ))}
                      </div>
                    </div>
                  </div>
                )}

                {/* Card Footer Utilities */}
                <div className={styles.cardFooter}>
                  <div className={styles.navArrows}>
                    <button
                      type="button"
                      className={styles.navBtn}
                      onClick={goPrevCard}
                      disabled={studioMode === 'sprint'}
                    >
                      <ArrowLeft size={14} />
                      <span>Prev</span>
                    </button>
                    <button
                      type="button"
                      className={styles.navBtn}
                      onClick={advanceCard}
                    >
                      <span>Skip</span>
                      <ArrowRight size={14} />
                    </button>
                  </div>

                  <div className={styles.cardFooterRight}>
                    <button
                      type="button"
                      className={styles.pacerBtn}
                      onClick={() => setTutorCard(currentCard)}
                    >
                      <Sparkles size={13} />
                      <span>Ask Pacer AI</span>
                    </button>
                    <Link
                      to={`/track/${currentCard.trackId}?highlight=${currentCard.id}`}
                      className={styles.openTrackLink}
                    >
                      Open in Track →
                    </Link>
                  </div>
                </div>
              </div>
            </section>
          ) : null}
        </>
      )}

      {tutorCard && (
        <AITutorDrawer
          topicKey={tutorCard.id}
          topicTitle={tutorCard.title}
          trackTitle={tutorCard.trackLabel}
          patternTip={tutorCard.patternTip}
          currentProblem={tutorCard.problem}
          mode={tutorCard.mode}
          initialTab="tutor"
          onClose={() => setTutorCard(null)}
        />
      )}
    </div>
  );
}
