import type { CSSProperties } from 'react';
import { TRACK_META } from '../../data';
import { courseIcon } from '../../lib/sprites';
import type { TrackId } from '../../types';
import PixelArt from './PixelArt';
import styles from './pixel.module.css';

/** A course's own pixel icon on a tile in its colour. */
export default function CourseIcon({ trackId, pixel = 3 }: { trackId: TrackId; pixel?: number }) {
  return (
    <span className={styles.courseIcon} data-tint style={{ '--tint': TRACK_META[trackId]?.accent, '--px': `${pixel}px` } as CSSProperties}>
      <PixelArt grid={courseIcon(trackId)} pixel={pixel} />
    </span>
  );
}
