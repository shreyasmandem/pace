import type { CSSProperties } from 'react';
import { CROWN, MEDAL, TROPHY } from '../../lib/sprites';
import PixelArt from './PixelArt';

const METALS = ['var(--gold)', 'var(--silver)', 'var(--bronze)'];

/** Crown for first, silver and bronze medals for second and third, a trophy for everyone else. */
export default function RankArt({ rank, pixel = 2 }: { rank?: number | null; pixel?: number }) {
  const metal = rank ? METALS[rank - 1] : undefined;
  return (
    <span data-tint style={{ '--tint': metal ?? 'var(--brand)', display: 'inline-flex' } as CSSProperties}>
      <PixelArt grid={rank === 1 ? CROWN : metal ? MEDAL : TROPHY} pixel={pixel} />
    </span>
  );
}
