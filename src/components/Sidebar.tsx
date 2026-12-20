import { useEffect, useState, type CSSProperties } from 'react';
import { useDayKey } from '../lib/useDayKey';
import { NavLink, useLocation } from 'react-router-dom';
import { TRACK_META } from '../data';
import { useTrackStats, useVisibleTracks } from '../hooks/useTrackStats';
import { usePaceStore, currentStreak } from '../state/store';
import { useRaceCard } from '../state/race';
import { getDueReviewIds } from '../lib/spacedRepetition';
import { useToday } from '../hooks/useStudyPlan';
import { useSidebar } from '../hooks/useSidebar';
import { CONTROL_ICONS, FLAME, MENU_ICONS, courseIcon } from '../lib/sprites';
import type { TrackId } from '../types';
import Lane from './Lane';
import PixelArt from './pixel/PixelArt';
import ThemeToggle from './ThemeToggle';
import AccountButton from './AccountButton';
import TrackEnrollModal from './TrackEnrollModal';
import styles from './Sidebar.module.css';
import { wholePercent } from '../lib/progress';

function TrackIcon({ id }: { id: TrackId }) {
  return (
    <span className={styles.trackIcon} data-tint style={{ '--tint': TRACK_META[id].accent } as CSSProperties}>
      <PixelArt grid={courseIcon(id)} pixel={2} />
    </span>
  );
}

const MENU_TINTS: Record<keyof typeof MENU_ICONS, string> = {
  plan: 'var(--track-aiml)',
  review: 'var(--track-nc250)',
  companies: 'var(--track-blind75)',
  stats: 'var(--track-nc150)',
  admin: 'var(--track-behavioral)',
};

function MenuIcon({ id }: { id: keyof typeof MENU_ICONS }) {
  return (
    <i className={styles.menuIcon}>
      <PixelArt grid={MENU_ICONS[id]} pixel={2} />
    </i>
  );
}

const menuTint = (id: keyof typeof MENU_ICONS) => ({ '--tint': MENU_TINTS[id] }) as CSSProperties;

export default function Sidebar({ onOpenSearch }: { onOpenSearch: () => void }) {
  const [enrollModalOpen, setEnrollModalOpen] = useState(false);
  const location = useLocation();
  const stats = useTrackStats();
  const solveLog = usePaceStore((s) => s.solveLog);
  const reviews = usePaceStore((s) => s.reviews || {});
  const { open, reviewIds } = useToday();
  const leftToday = open.length + reviewIds.length;
  const dueReviewCount = getDueReviewIds(reviews).length;
  const {
    isAdmin,
    visibleTrackOrder: TRACK_ORDER,
    visibleRegisteredTracks: registeredTracks,
  } = useVisibleTracks();
  useDayKey(); // re-render at midnight so streaks/today-state never go stale
  const streak = currentStreak(solveLog);

  const { isDesktop, isCollapsed, toggleSidebar } = useSidebar();

  // Keyboard shortcut Ctrl+B or Cmd+B to toggle sidebar on desktop (ignore when typing in inputs)
  useEffect(() => {
    if (!isDesktop) return;
    function onKeyDown(e: KeyboardEvent) {
      const target = e.target as HTMLElement | null;
      if (
        target &&
        (target.tagName === 'INPUT' ||
          target.tagName === 'TEXTAREA' ||
          target.isContentEditable)
      ) {
        return;
      }
      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === 'b') {
        e.preventDefault();
        toggleSidebar();
      }
    }
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [toggleSidebar, isDesktop]);

  const isCompanyActive = location.pathname.startsWith('/compan');
  const isAdminActive = location.pathname.startsWith('/admin');

  return (
    <aside
      className={`${styles.sidebar} ${isCollapsed ? styles.collapsed : ''}`}
      aria-label="Main Navigation"
    >
      {/* Brand Header */}
      <div className={styles.brandRow}>
        <NavLink
          to="/"
          className={styles.brand}
          title={isCollapsed ? 'Pace Dashboard' : undefined}
        >
          <img src="/pace-mark.png" alt="Pace" className={styles.mark} />
          {!isCollapsed && (
            <span className={styles.brandText}>
              <span className={styles.wordmark}>PACE</span>
              <span className={styles.version}>V2.0</span>
            </span>
          )}
        </NavLink>

        {isDesktop && !isCollapsed && (
          <button
            type="button"
            className={styles.toggleCollapseBtn}
            data-tint
            style={{ '--tint': 'var(--text-tertiary)' } as CSSProperties}
            onClick={toggleSidebar}
            title="Minimize sidebar (Ctrl+B)"
            aria-label="Minimize sidebar"
          >
            <PixelArt grid={CONTROL_ICONS.close} pixel={2} />
          </button>
        )}

        {isDesktop && isCollapsed && (
          <button
            type="button"
            className={styles.toggleExpandBtn}
            data-tint
            style={{ '--tint': 'var(--text-tertiary)' } as CSSProperties}
            onClick={toggleSidebar}
            title="Expand sidebar (Ctrl+B)"
            aria-label="Expand sidebar"
          >
            <PixelArt grid={CONTROL_ICONS.open} pixel={2} />
          </button>
        )}
      </div>

      {/* Search Bar */}
      <button
        type="button"
        className={styles.searchTrigger}
        onClick={onOpenSearch}
        title={isCollapsed ? 'Search problems (⌘K)' : undefined}
      >
        <i className={styles.menuIcon} data-tint style={{ '--tint': 'var(--brand)' } as CSSProperties}>
          <PixelArt grid={CONTROL_ICONS.search} pixel={2} />
        </i>
        {!isCollapsed && (
          <>
            <span>Search problems</span>
            <kbd className={styles.kbd}>⌘K</kbd>
          </>
        )}
      </button>

      {/* Main Nav */}
      <nav className={styles.nav}>
        <NavLink
          to="/planner"
          data-tint
          style={menuTint('plan')}
          className={({ isActive }) => `${styles.utilityLink} ${isActive ? styles.active : ''}`}
          title={isCollapsed ? 'My plan' : undefined}
        >
          <MenuIcon id="plan" />
          {!isCollapsed && (
            <>
              <span>My plan</span>
              {leftToday > 0 && (
                <span className={styles.navBadge} title={`${leftToday} left today`}>
                  {leftToday}
                </span>
              )}
            </>
          )}
        </NavLink>

        <NavLink
          to="/review"
          data-tint
          style={menuTint('review')}
          className={({ isActive }) => `${styles.utilityLink} ${isActive ? styles.active : ''}`}
          title={isCollapsed ? 'Flashcards & Review' : undefined}
        >
          <MenuIcon id="review" />
          {!isCollapsed && (
            <>
              <span>Flashcards &amp; Review</span>
              {dueReviewCount > 0 && <span className={styles.navBadge}>{dueReviewCount}</span>}
            </>
          )}
        </NavLink>

        <NavLink
          to="/companies"
          data-tint
          style={menuTint('companies')}
          className={`${styles.utilityLink} ${isCompanyActive ? styles.active : ''}`}
          title={isCollapsed ? 'Company DSA (500+)' : undefined}
        >
          <MenuIcon id="companies" />
          {!isCollapsed && (
            <>
              <span>Company DSA</span>
              <span className={styles.navBadge}>500+</span>
            </>
          )}
        </NavLink>

        <NavLink
          to="/stats"
          data-tint
          style={menuTint('stats')}
          className={({ isActive }) => `${styles.utilityLink} ${isActive ? styles.active : ''}`}
          title={isCollapsed ? 'Progress & streaks' : undefined}
        >
          <MenuIcon id="stats" />
          {!isCollapsed && <span>Progress &amp; streaks</span>}
        </NavLink>
      </nav>

      {/* Enrolled Tracks */}
      <div className={styles.tracks}>
        {!isCollapsed && <span className={styles.tracksHeading}>Enrolled Tracks</span>}

        {registeredTracks.length === 0 ? (
          !isCollapsed ? (
            <div className={styles.noTracksBox}>
              <span>No tracks enrolled.</span>
              <button
                type="button"
                className={styles.registerTrackLink}
                onClick={() => setEnrollModalOpen(true)}
              >
                + Register tracks →
              </button>
            </div>
          ) : (
            <button
              type="button"
              className={styles.collapsedAddTrack}
              onClick={() => setEnrollModalOpen(true)}
              title="Register tracks"
            >
              +
            </button>
          )
        ) : (
          <ul className={styles.trackList}>
            {registeredTracks.map((id) => {
              const meta = TRACK_META[id];
              const stat = stats[id];
              if (!meta || !stat) return null;
              const titleTooltip = `${meta.label}: ${wholePercent(stat.percent)}% done, ${stat.solved} of ${stat.total} solved`;

              if (isCollapsed) {
                return (
                  <li key={id}>
                    <NavLink
                      to={`/track/${id}`}
                      className={({ isActive }) =>
                        `${styles.collapsedTrackTile} ${isActive ? styles.active : ''}`
                      }
                      title={titleTooltip}
                    >
                      <TrackIcon id={id} />
                    </NavLink>
                  </li>
                );
              }

              return (
                <li key={id}>
                  <NavLink
                    to={`/track/${id}`}
                    className={({ isActive }) => `${styles.trackRow} ${isActive ? styles.active : ''}`}
                    title={titleTooltip}
                  >
                    <TrackIcon id={id} />
                    <span className={styles.trackBody}>
                      <span className={styles.trackTop}>
                        <span className={styles.trackName}>{meta.shortLabel}</span>
                        <span className={`${styles.trackFraction} mono`}>
                          {stat.solved}/{stat.total}
                        </span>
                      </span>
                      <Lane percent={stat.percent} color={meta.accent} size="sm" />
                    </span>
                  </NavLink>
                </li>
              );
            })}

            {!isCollapsed && registeredTracks.length < TRACK_ORDER.length && (
              <li>
                <button
                  type="button"
                  className={styles.exploreTracksLink}
                  onClick={() => setEnrollModalOpen(true)}
                >
                  <span>+ Explore more tracks</span>
                </button>
              </li>
            )}
          </ul>
        )}
      </div>

      {/* Footer */}
      <div className={styles.footer}>
        {/* Admin Section (Strictly PC + Shreyas Mandem only, subtle & docked above streak/settings) */}
        {isDesktop && isAdmin && (
          <div className={styles.adminSection}>
            <NavLink
              to="/admin"
              data-tint
              style={menuTint('admin')}
              className={({ isActive }) =>
                `${styles.utilityLink} ${styles.adminLink} ${isActive ? styles.active : ''}`
              }
              title={isCollapsed ? 'Admin Panel' : undefined}
            >
              <MenuIcon id="admin" />
              {!isCollapsed && <span>Admin Panel</span>}
            </NavLink>
          </div>
        )}

        <div className={styles.footerRow}>
          <button
            type="button"
            className={`${styles.streak} ${streak > 0 ? styles.streakLit : ''}`}
            data-tint
            style={{ '--tint': streak > 0 ? 'var(--track-a2z)' : 'var(--text-tertiary)' } as CSSProperties}
            onClick={() => useRaceCard.getState().setOpen(true)}
            aria-haspopup="dialog"
            aria-label={`${streak} day streak. See who you are beating.`}
            title="See who you're beating"
          >
            <i key={streak} className={styles.flame}>
              <PixelArt grid={FLAME} pixel={2} />
            </i>
            {!isCollapsed && (
              <span>
                <span className="numeric">{streak}</span> day{streak === 1 ? '' : 's'}
              </span>
            )}
          </button>

          <div className={styles.footerActions}>
            <ThemeToggle />
            <NavLink
              to="/settings"
              className={styles.iconButton}
              data-tint
              style={{ '--tint': 'var(--text-secondary)' } as CSSProperties}
              aria-label="Settings"
              title={isCollapsed ? 'Settings' : undefined}
            >
              <PixelArt grid={CONTROL_ICONS.settings} pixel={1.5} />
            </NavLink>
            <AccountButton />
          </div>
        </div>
      </div>

      <TrackEnrollModal
        isOpen={enrollModalOpen}
        onClose={() => setEnrollModalOpen(false)}
      />
    </aside>
  );
}
