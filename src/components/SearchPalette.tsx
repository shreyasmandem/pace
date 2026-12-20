import { useEffect, useMemo, useRef, useState, type CSSProperties, type ReactNode } from 'react';
import { useNavigate } from 'react-router-dom';
import { BarChart3, Building2, Calendar, Check, CornerDownLeft, Home, Layers, Search, Settings, X } from 'lucide-react';
import { COMPANIES, TRACK_META, getTrack } from '../data';
import { useTrackStats, useVisibleTracks } from '../hooks/useTrackStats';
import { courseIcon } from '../lib/sprites';
import { plainTitle } from '../lib/studyPlan';
import { usePaceStore } from '../state/store';
import type { TrackId } from '../types';
import PixelArt from './pixel/PixelArt';
import styles from './SearchPalette.module.css';

interface Hit {
  key: string;
  section: string;
  title: string;
  detail: ReactNode;
  icon: ReactNode;
  to: string;
}

const PAGES = [
  { title: 'Home', to: '/', icon: Home, detail: 'Today and your courses' },
  { title: 'My plan', to: '/planner', icon: Calendar, detail: 'Daily list and roadmap' },
  { title: 'Flashcards & Review', to: '/review', icon: Layers, detail: 'Due cards and 5-minute sprint' },
  { title: 'Company DSA', to: '/companies', icon: Building2, detail: 'Questions by company' },
  { title: 'Progress & streaks', to: '/stats', icon: BarChart3, detail: 'Heatmap, badges, leaderboard' },
  { title: 'Settings', to: '/settings', icon: Settings, detail: 'Courses, backup, appearance' },
];

function TrackIcon({ id }: { id: TrackId }) {
  return (
    <span data-tint style={{ '--tint': TRACK_META[id]?.accent, lineHeight: 0 } as CSSProperties}>
      <PixelArt grid={courseIcon(id)} pixel={1.5} />
    </span>
  );
}

export default function SearchPalette({ onClose }: { onClose: () => void }) {
  const [query, setQuery] = useState('');
  const [activeIndex, setActiveIndex] = useState(0);
  const inputRef = useRef<HTMLInputElement>(null);
  const resultRefs = useRef<(HTMLButtonElement | null)[]>([]);
  const navigate = useNavigate();
  const progress = usePaceStore((s) => s.progress);
  const stats = useTrackStats();
  const { visibleRegisteredTracks: registeredTracks } = useVisibleTracks();

  useEffect(() => {
    inputRef.current?.focus();
    const handleEsc = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', handleEsc);
    return () => window.removeEventListener('keydown', handleEsc);
  }, [onClose]);

  const problems = useMemo(
    () =>
      registeredTracks.flatMap((trackId) =>
        getTrack(trackId).groups.flatMap((group) => group.problems.map((p) => ({ id: p.id, title: plainTitle(p.title), trackId })))
      ),
    [registeredTracks]
  );

  const results = useMemo<Hit[]>(() => {
    const q = query.trim().toLowerCase();
    const matches = (text: string) => text.toLowerCase().includes(q);

    const courses: Hit[] = registeredTracks
      .filter((id) => matches(TRACK_META[id].label) || matches(TRACK_META[id].shortLabel))
      .map((id) => ({
        key: `track-${id}`,
        section: 'Courses',
        title: TRACK_META[id].label,
        detail: `${stats[id]?.solved ?? 0}/${stats[id]?.total ?? 0}`,
        icon: <TrackIcon id={id} />,
        to: `/track/${id}`,
      }));
    const pages: Hit[] = PAGES.filter((p) => matches(p.title)).map((p) => ({
      key: `page-${p.to}`,
      section: 'Go to',
      title: p.title,
      detail: p.detail,
      icon: <p.icon size={16} />,
      to: p.to,
    }));
    if (!q) return [...courses, ...pages];

    const companies: Hit[] = COMPANIES.filter((c) => matches(c.name) || c.id.includes(q))
      .slice(0, 5)
      .map((c) => ({
        key: `company-${c.id}`,
        section: 'Companies',
        title: c.name,
        detail: `${c.total} problems`,
        icon: <Building2 size={16} />,
        to: `/company/${c.id}`,
      }));
    const found: Hit[] = problems
      .filter((p) => matches(p.title))
      .slice(0, 35)
      .map((p) => ({
        key: `${p.trackId}-${p.id}`,
        section: 'Problems',
        title: p.title,
        detail: (
          <>
            {progress[p.id] && <Check size={13} className={styles.solved} aria-label="Solved" />}
            {TRACK_META[p.trackId]?.shortLabel || p.trackId}
          </>
        ),
        icon: <TrackIcon id={p.trackId} />,
        to: `/track/${p.trackId}?highlight=${encodeURIComponent(p.id)}`,
      }));
    return [...courses, ...pages, ...companies, ...found];
  }, [query, registeredTracks, stats, problems, progress]);

  useEffect(() => setActiveIndex(0), [query]);

  useEffect(() => {
    resultRefs.current[activeIndex]?.scrollIntoView({ block: 'nearest' });
  }, [activeIndex]);

  function go(hit: Hit) {
    navigate(hit.to);
    onClose();
  }

  function onKeyDown(e: React.KeyboardEvent) {
    if (e.key === 'ArrowDown') {
      e.preventDefault();
      if (results.length > 0) setActiveIndex((i) => Math.min(i + 1, results.length - 1));
    }
    if (e.key === 'ArrowUp') {
      e.preventDefault();
      setActiveIndex((i) => Math.max(i - 1, 0));
    }
    if (e.key === 'Enter' && results[activeIndex]) go(results[activeIndex]);
  }

  return (
    <div className={styles.backdrop} onClick={onClose}>
      <div className={styles.panel} onClick={(e) => e.stopPropagation()} role="dialog" aria-modal="true" aria-label="Search">
        <div className={styles.inputRow}>
          <Search size={18} className={styles.searchIcon} />
          <input
            ref={inputRef}
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            onKeyDown={onKeyDown}
            placeholder={
              registeredTracks.length === 0
                ? 'Search companies (register for a track to search problems)...'
                : 'Search across registered tracks & companies...'
            }
            className={styles.input}
          />
          <button className={styles.closeButton} onClick={onClose} aria-label="Close search">
            <X size={16} />
          </button>
        </div>
        <ul className={styles.results}>
          {results.length === 0 && (
            <li className={styles.empty}>
              No matches for "{query}".
              {registeredTracks.length === 0 && ' (No tracks currently enrolled)'}
            </li>
          )}
          {results.map((hit, i) => (
            <li key={hit.key}>
              {hit.section !== results[i - 1]?.section && <span className={styles.section}>{hit.section}</span>}
              <button
                ref={(el) => {
                  resultRefs.current[i] = el;
                }}
                className={`${styles.result} ${i === activeIndex ? styles.resultActive : ''}`}
                onClick={() => go(hit)}
                onMouseMove={() => setActiveIndex(i)}
              >
                <span className={styles.resultIcon}>{hit.icon}</span>
                <span className={styles.resultTitle}>{hit.title}</span>
                <span className={styles.resultDetail}>{hit.detail}</span>
              </button>
            </li>
          ))}
        </ul>
        <div className={styles.footer} aria-hidden="true">
          <span>
            <kbd>↑</kbd>
            <kbd>↓</kbd> Move
          </span>
          <span>
            <kbd>
              <CornerDownLeft size={11} />
            </kbd>{' '}
            Open
          </span>
          <span>
            <kbd>esc</kbd> Close
          </span>
        </div>
      </div>
    </div>
  );
}
