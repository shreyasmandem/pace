import type { CSSProperties } from 'react';
import { NavLink } from 'react-router-dom';
import { CloudOff, RefreshCw, Cloud } from 'lucide-react';
import { useAuthUser, useSyncStatus } from '../hooks/useAuth';
import { CONTROL_ICONS } from '../lib/sprites';
import Avatar from './Avatar';
import PixelArt from './pixel/PixelArt';
import styles from './AccountButton.module.css';

export default function AccountButton() {
  const { user } = useAuthUser();
  const status = useSyncStatus();

  if (!user) {
    return (
      <NavLink
        to="/login"
        className={`${styles.button} ${styles.signedOut}`}
        data-tint
        style={{ '--tint': 'var(--track-blind75)' } as CSSProperties}
        aria-label="Log in or Sign up"
        title="Log in / Sign up"
      >
        <PixelArt grid={CONTROL_ICONS.login} pixel={1.5} />
      </NavLink>
    );
  }

  const StatusIcon = status === 'syncing' ? RefreshCw : status === 'offline' ? CloudOff : Cloud;
  const label =
    status === 'syncing' ? 'Syncing…' : status === 'offline' ? 'Offline — will sync' : 'Synced';

  return (
    <NavLink to="/settings" className={styles.button} aria-label={`Account — ${label}`} title={label}>
      <Avatar
        src={user.photoURL}
        name={user.displayName || user.email}
        className={styles.avatar}
        fallbackClassName={styles.initial}
      />
      <StatusIcon size={11} className={`${styles.statusIcon} ${styles[status]}`} />
    </NavLink>
  );
}
