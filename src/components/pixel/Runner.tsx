import { useEffect, useRef, useState } from 'react';
import { CHEER_FRAME, FLAG, IDLE_FRAME, RUN_FRAMES } from '../../lib/sprites';
import PixelArt from './PixelArt';
import styles from './pixel.module.css';

const RUN_MS = 1400;
const reducedMotion = () => window.matchMedia('(prefers-reduced-motion: reduce)').matches;

/**
 * The Pace runner. Stands at `percent` along its container, sprints whenever that moves forward
 * and cheers at the flag. Decorative: the same number is always written in text nearby.
 */
export default function Runner({ percent, pixel = 3, flag = true }: { percent: number; pixel?: number; flag?: boolean }) {
  const clamped = Math.max(0, Math.min(100, percent));
  const [shown, setShown] = useState(() => (reducedMotion() ? clamped : 0));
  const [frame, setFrame] = useState<number | null>(null);
  const last = useRef(shown);

  useEffect(() => {
    const moved = clamped !== last.current;
    last.current = clamped;
    setShown(clamped);
    if (!moved || reducedMotion()) return;
    let n = 0;
    const tick = setInterval(() => setFrame(n++ % RUN_FRAMES.length), 90);
    const stop = setTimeout(() => {
      clearInterval(tick);
      setFrame(null);
    }, RUN_MS);
    return () => {
      clearInterval(tick);
      clearTimeout(stop);
      setFrame(null);
    };
  }, [clamped]);

  const pose = frame !== null ? RUN_FRAMES[frame] : clamped >= 100 ? CHEER_FRAME : IDLE_FRAME;

  return (
    <span className={styles.lane} style={{ '--runner': `${10 * pixel}px`, '--flag': flag ? `${5 * pixel}px` : '0px' } as React.CSSProperties} aria-hidden="true">
      {flag && (
        <span className={styles.flag}>
          <PixelArt grid={FLAG} pixel={pixel} />
        </span>
      )}
      <span className={styles.runner} style={{ '--at': shown / 100 } as React.CSSProperties}>
        <PixelArt grid={pose} pixel={pixel} />
      </span>
    </span>
  );
}
