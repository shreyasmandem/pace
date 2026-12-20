import { useRef } from 'react';
import Lane from '../Lane';
import Runner from './Runner';
import styles from './pixel.module.css';

/** The runner on a progress bar, which fills in under his feet as he goes. */
export default function RunnerLane({ percent, color }: { percent: number; color?: string }) {
  const root = useRef<HTMLDivElement>(null);
  return (
    <div ref={root}>
      <div className={styles.path}>
        <Runner percent={percent} onMove={(at) => root.current?.style.setProperty('--reached', String(at))} />
      </div>
      <Lane percent={percent} color={color} size="lg" follow />
    </div>
  );
}
