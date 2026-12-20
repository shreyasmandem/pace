import type { CSSProperties } from 'react';
import styles from './SolveBurst.module.css';

/** Where each pixel lands. */
const PIXELS = [[0, -26], [20, -20], [28, 2], [18, 18], [-2, 24], [-19, 17], [-24, -3], [-16, -21]];

/** Pixels that fly off a checkbox when something is ticked. Put it inside the (positioned) checkbox. */
export function SolveBurst() {
  return (
    <span className={styles.burst} aria-hidden="true">
      {PIXELS.map(([x, y]) => (
        <span key={`${x},${y}`} style={{ '--x': `${x}px`, '--y': `${y}px` } as CSSProperties} />
      ))}
    </span>
  );
}

/** The wash of colour that crosses the row at the same moment. Put it inside the (positioned) row. */
export function SolveSweep() {
  return <span className={styles.sweep} aria-hidden="true" />;
}
