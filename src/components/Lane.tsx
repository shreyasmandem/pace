import styles from './Lane.module.css';

interface LaneProps {
  percent: number;
  color?: string;
  size?: 'sm' | 'md' | 'lg';
  /** Goes where --reached says (see RunnerLane) instead of gliding there by itself. */
  follow?: boolean;
}

export default function Lane({ percent, color, size = 'md', follow = false }: LaneProps) {
  const clamped = Math.max(0, Math.min(100, percent));
  const showHead = size !== 'sm' && clamped > 0 && clamped < 100;
  return (
    <div
      className={`${styles.lane} ${styles[size]} ${follow ? styles.follow : ''}`}
      role="progressbar"
      aria-valuenow={Math.round(clamped)}
      aria-valuemin={0}
      aria-valuemax={100}
    >
      <div
        className={styles.fill}
        style={{ transform: follow ? 'scaleX(var(--reached, 0))' : `scaleX(${clamped / 100})`, background: color ?? 'var(--accent)' }}
      />
      {showHead && (
        <div className={styles.headTrack} style={{ transform: follow ? 'translateX(calc((var(--reached, 0) - 1) * 100%))' : `translateX(${clamped - 100}%)` }}>
          <span key={Math.round(clamped * 10)} className={styles.head} />
        </div>
      )}
    </div>
  );
}
