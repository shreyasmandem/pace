import { memo } from 'react';

const COLOURS: Record<string, string> = {
  a: 'var(--accent)',
  l: 'color-mix(in srgb, var(--accent) 55%, #fff)',
  d: 'color-mix(in srgb, var(--accent) 45%, #15161c)',
  w: '#fff',
  k: '#15161c',
  h: '#6b4330',
  s: '#f3bd92',
  p: '#5266b8',
  t: '#7fd4ff',
  c: '#c48d63',
  q: '#37468a',
  g: '#a9b0bf',
};

/** Draws text-based pixel art (see lib/sprites) in the current accent colour. */
function PixelArt({ grid, pixel = 3, className }: { grid: string[]; pixel?: number; className?: string }) {
  const width = grid[0].length;
  const rects = [];
  for (let y = 0; y < grid.length; y++) {
    for (let x = 0; x < width; ) {
      const c = grid[y][x];
      let run = 1;
      while (x + run < width && grid[y][x + run] === c) run++;
      if (COLOURS[c]) rects.push(<rect key={`${x},${y}`} x={x} y={y} width={run} height={1} style={{ fill: COLOURS[c] }} />);
      x += run;
    }
  }
  return (
    <svg
      className={className}
      width={width * pixel}
      height={grid.length * pixel}
      viewBox={`0 0 ${width} ${grid.length}`}
      shapeRendering="crispEdges"
      aria-hidden="true"
    >
      {rects}
    </svg>
  );
}

export default memo(PixelArt);
