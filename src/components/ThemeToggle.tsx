import type { CSSProperties } from 'react';
import { usePaceStore } from '../state/store';
import { useResolvedTheme } from '../hooks/useTheme';
import { CONTROL_ICONS } from '../lib/sprites';
import PixelArt from './pixel/PixelArt';
import styles from './Sidebar.module.css';

export default function ThemeToggle() {
  const setTheme = usePaceStore((s) => s.setTheme);
  const resolved = useResolvedTheme();

  return (
    <button
      className={styles.iconButton}
      data-tint
      style={{ '--tint': resolved === 'dark' ? 'var(--track-aiml)' : 'var(--track-nc250)' } as CSSProperties}
      onClick={() => setTheme(resolved === 'dark' ? 'light' : 'dark')}
      aria-label={resolved === 'dark' ? 'Switch to light theme' : 'Switch to dark theme'}
    >
      <PixelArt grid={resolved === 'dark' ? CONTROL_ICONS.sun : CONTROL_ICONS.moon} pixel={1.5} />
    </button>
  );
}
