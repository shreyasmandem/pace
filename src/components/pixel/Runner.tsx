import { useEffect, useRef, useState, type CSSProperties } from 'react';
import { CHEER_FRAME, FLAG, IDLE_FRAME, SKID_FRAME, SPRINT_FRAMES } from '../../lib/sprites';
import PixelArt from './PixelArt';
import styles from './pixel.module.css';

const reducedMotion = () => window.matchMedia('(prefers-reduced-motion: reduce)').matches;

/** He is 10 pixels wide. Wider poses stick out evenly on both sides. */
const BODY = 10;
const FLAG_WIDTH = 5;
/** Share of a run spent getting up to speed, and braking. */
const START = 0.2;
const BRAKE = 0.22;
/** Seconds for two strides at full speed. */
const CYCLE = 0.3;

interface Pose {
  grid: string[];
  lift: number;
}
interface Puff {
  id: number;
  at: number;
  back: boolean;
}

const STANDING: Pose = { grid: IDLE_FRAME, lift: 0 };

/** How far along a run is, from 0 to 1, at time `t` from 0 to 1: speeds up, holds, then brakes. */
function covered(t: number): number {
  const top = 1 / (1 - START / 2 - BRAKE / 2);
  if (t < START) return (top * t * t) / (2 * START);
  if (t < 1 - BRAKE) return top * (t - START / 2);
  return 1 - (top * (1 - t) * (1 - t)) / (2 * BRAKE);
}

/**
 * The Pace runner. Stands at `percent` along its container, sprints there whenever that changes and
 * cheers at the flag. Decorative: the same number is always written in text nearby.
 * `onMove` hears where he is, from 0 to 1, so something else can keep up with him.
 */
export default function Runner({
  percent,
  pixel = 3,
  flag = true,
  onMove,
}: {
  percent: number;
  pixel?: number;
  flag?: boolean;
  onMove?: (at: number) => void;
}) {
  const goal = Math.max(0, Math.min(100, percent)) / 100;
  const lane = useRef<HTMLSpanElement>(null);
  const at = useRef(0);
  const tell = useRef(onMove);
  tell.current = onMove;
  const [pose, setPose] = useState<Pose>(STANDING);
  const [back, setBack] = useState(false);
  const [puffs, setPuffs] = useState<Puff[]>([]);

  useEffect(() => {
    const move = (to: number) => {
      at.current = to;
      lane.current!.style.setProperty('--at', String(to));
      tell.current?.(to);
    };
    const from = at.current;
    const room = lane.current!.clientWidth - (BODY + (flag ? FLAG_WIDTH : 0)) * pixel;
    const distance = Math.abs(goal - from) * room;

    if (distance < 1 || reducedMotion()) {
      move(goal);
      setPose(goal === 1 ? { grid: CHEER_FRAME, lift: 0 } : STANDING);
      return;
    }

    const isBack = goal < from;
    const seconds = Math.min(3.6, Math.max(0.7, 0.6 + distance / 290));
    const topSpeed = distance / seconds / (1 - START / 2 - BRAKE / 2);
    // His feet turn over with the ground he covers: quicker as he speeds up, slower as he brakes.
    const stride = (topSpeed * CYCLE) / SPRINT_FRAMES.length;
    let start = 0;
    let shown = -1;
    let id = 0;
    let frame = 0;
    const puff = () => {
      const next = { id: performance.now() + id++, at: at.current, back: isBack };
      setPuffs((all) => [...all.slice(-9), next]);
    };

    setBack(isBack);
    frame = requestAnimationFrame(function run(now) {
      start ||= now;
      const t = Math.min(1, (now - start) / 1000 / seconds);
      const done = covered(t);
      move(from + (goal - from) * done);

      const braking = t > 1 - BRAKE * 0.75;
      const step = braking ? -2 : Math.floor((done * distance) / stride);
      if (step !== shown) {
        shown = step;
        if (braking) {
          setPose({ grid: SKID_FRAME, lift: 0 });
          puff();
        } else {
          setPose(SPRINT_FRAMES[step % SPRINT_FRAMES.length]);
          // Dust as each foot pushes off.
          if (step % 3 === 2) puff();
        }
      }
      if (t < 1) frame = requestAnimationFrame(run);
      else {
        setBack(false);
        setPose(goal === 1 ? { grid: CHEER_FRAME, lift: 0 } : STANDING);
      }
    });
    return () => cancelAnimationFrame(frame);
  }, [goal, pixel, flag]);

  const overhang = ((pose.grid[0].length - BODY) / 2) * pixel;

  return (
    <span
      ref={lane}
      className={styles.lane}
      style={{ '--px': `${pixel}px`, '--runner': `${BODY * pixel}px`, '--flag': flag ? `${FLAG_WIDTH * pixel}px` : '0px' } as CSSProperties}
      aria-hidden="true"
    >
      {flag && (
        <span className={styles.flag}>
          <PixelArt grid={FLAG} pixel={pixel} />
        </span>
      )}
      {puffs.map((p) => (
        <i
          key={p.id}
          className={styles.puff}
          data-back={p.back || undefined}
          style={{ '--at': p.at } as CSSProperties}
          onAnimationEnd={() => setPuffs((all) => all.filter((x) => x.id !== p.id))}
        />
      ))}
      <span className={styles.runner}>
        <span
          className={pose.grid === CHEER_FRAME ? styles.cheer : styles.pose}
          style={{ marginLeft: -overhang, transform: `translateY(${-pose.lift * pixel}px)${back ? ' scaleX(-1)' : ''}` }}
        >
          <PixelArt grid={pose.grid} pixel={pixel} />
        </span>
      </span>
    </span>
  );
}
