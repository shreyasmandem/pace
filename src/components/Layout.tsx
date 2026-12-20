import { Suspense, lazy, useEffect, useLayoutEffect, useState } from 'react';
import { Link, Outlet, useLocation, useNavigationType } from 'react-router-dom';
import { Info, AlertTriangle, CheckCircle, X } from 'lucide-react';
import Sidebar from './Sidebar';
import MobileNav from './MobileNav';
import SearchPalette from './SearchPalette';
import Celebrations from './Celebrations';
import { usePaceStore } from '../state/store';
import { useRaceCard } from '../state/race';
import { useDailyPlanFill } from '../hooks/useStudyPlan';
import { useIsDesktop } from '../hooks/useIsDesktop';
import { subscribeBroadcast, type BroadcastAnnouncement } from '../lib/admin';
import styles from './Layout.module.css';

const RaceCard = lazy(() => import('./race/RaceCard'));

export default function Layout() {
  const [searchOpen, setSearchOpen] = useState(false);
  const raceOpen = useRaceCard((s) => s.open);
  const location = useLocation();
  const navigationType = useNavigationType();
  useDailyPlanFill();

  // A new page starts at the top. Going back keeps the place you left.
  useLayoutEffect(() => {
    if (navigationType !== 'POP') window.scrollTo(0, 0);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [location.pathname]);

  const sidebarCollapsed = usePaceStore((s) => s.sidebarCollapsed);
  const isDesktop = useIsDesktop(1080);

  const [broadcast, setBroadcast] = useState<BroadcastAnnouncement | null>(null);
  const [dismissedBroadcastId, setDismissedBroadcastId] = useState<string | null>(() => {
    try {
      return sessionStorage.getItem('pace_dismissed_broadcast');
    } catch {
      return null;
    }
  });

  const [moderationNotice, setModerationNotice] = useState<{ type: 'deleted' | 'suspended'; message: string } | null>(() => {
    try {
      if (sessionStorage.getItem('pace_account_suspended_notice') === 'true') {
        return {
          type: 'suspended',
          message: 'Your account has been suspended by an administrator. Access to cloud synchronization and leaderboard has been disabled.',
        };
      }
      if (sessionStorage.getItem('pace_account_deleted_notice') === 'true') {
        return {
          type: 'deleted',
          message: 'Your account was deleted by an administrator. You must sign up with Google again to create a new account.',
        };
      }
    } catch {
      // ignore
    }
    return null;
  });

  useEffect(() => {
    function onAccountStatus(e: any) {
      const status = e?.detail?.status;
      if (status === 'suspended') {
        setModerationNotice({
          type: 'suspended',
          message: 'Your account has been suspended by an administrator. Access to cloud synchronization and leaderboard has been disabled.',
        });
      } else if (status === 'deleted') {
        setModerationNotice({
          type: 'deleted',
          message: 'Your account was deleted by an administrator. You must sign up with Google again to create a new account.',
        });
      }
    }
    window.addEventListener('pace-account-status', onAccountStatus);
    return () => window.removeEventListener('pace-account-status', onAccountStatus);
  }, []);

  const handleDismissModerationNotice = () => {
    setModerationNotice(null);
    try {
      sessionStorage.removeItem('pace_account_suspended_notice');
      sessionStorage.removeItem('pace_account_deleted_notice');
    } catch {
      // ignore
    }
  };

  // Listen to live broadcast announcement
  useEffect(() => {
    return subscribeBroadcast((announcement) => {
      setBroadcast(announcement);
    });
  }, []);

  // Close search palette whenever the route changes
  useEffect(() => {
    setSearchOpen(false);
  }, [location.pathname]);

  useEffect(() => {
    function onKeyDown(e: KeyboardEvent) {
      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === 'k') {
        e.preventDefault();
        setSearchOpen((prev) => !prev);
      }
    }
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, []);

  const handleDismissBroadcast = () => {
    if (broadcast) {
      const id = `${broadcast.updatedAt}_${broadcast.message.slice(0, 10)}`;
      setDismissedBroadcastId(id);
      try {
        sessionStorage.setItem('pace_dismissed_broadcast', id);
      } catch {
        // ignore
      }
    }
  };

  const isCollapsed = isDesktop && sidebarCollapsed;
  const currentBroadcastId = broadcast ? `${broadcast.updatedAt}_${broadcast.message.slice(0, 10)}` : null;
  const showBroadcast = broadcast && broadcast.active && broadcast.message && currentBroadcastId !== dismissedBroadcastId;

  return (
    <div className={styles.shell}>
      <Sidebar onOpenSearch={() => setSearchOpen(true)} />
      <main className={`${styles.main} ${isCollapsed ? styles.mainCollapsed : ''}`}>
        {showBroadcast && (
          <div
            className={`${styles.broadcastBanner} ${
              broadcast.type === 'warning'
                ? styles.broadcastWarning
                : broadcast.type === 'alert'
                ? styles.broadcastAlert
                : broadcast.type === 'success'
                ? styles.broadcastSuccess
                : styles.broadcastInfo
            }`}
          >
            <div className={styles.broadcastContent}>
              {broadcast.type === 'warning' ? (
                <AlertTriangle size={15} />
              ) : broadcast.type === 'alert' ? (
                <AlertTriangle size={15} />
              ) : broadcast.type === 'success' ? (
                <CheckCircle size={15} />
              ) : (
                <Info size={15} />
              )}
              <span>{broadcast.message}</span>
              {broadcast.link &&
                (broadcast.link.startsWith('/') && !broadcast.link.startsWith('//') ? (
                  <Link to={broadcast.link} className={styles.broadcastLink}>
                    {broadcast.linkText || 'Learn more →'}
                  </Link>
                ) : /^https?:\/\//i.test(broadcast.link) ? (
                  <a
                    href={broadcast.link}
                    target="_blank"
                    rel="noopener noreferrer"
                    className={styles.broadcastLink}
                  >
                    {broadcast.linkText || 'Learn more →'}
                  </a>
                ) : null)}
            </div>
            <button
              type="button"
              className={styles.broadcastCloseBtn}
              onClick={handleDismissBroadcast}
              aria-label="Dismiss banner"
            >
              <X size={15} />
            </button>
          </div>
        )}

        {moderationNotice && (
          <div className={`${styles.broadcastBanner} ${styles.broadcastAlert}`}>
            <div className={styles.broadcastContent}>
              <AlertTriangle size={15} />
              <span>{moderationNotice.message}</span>
            </div>
            <button
              type="button"
              className={styles.broadcastCloseBtn}
              onClick={handleDismissModerationNotice}
              aria-label="Dismiss notice"
            >
              <X size={15} />
            </button>
          </div>
        )}

        <div key={location.pathname} className={styles.pageTransition}>
          <Outlet />
        </div>
      </main>
      <MobileNav onOpenSearch={() => setSearchOpen(true)} />
      {searchOpen && <SearchPalette onClose={() => setSearchOpen(false)} />}
      {raceOpen && (
        <Suspense fallback={null}>
          <RaceCard />
        </Suspense>
      )}
      <Celebrations />
    </div>
  );
}
