import { useEffect, useRef } from 'react';
import styles from './pixel.module.css';

interface Palette {
  /** Top to bottom. */
  sky: string[];
  far: string;
  mid: string;
  light: string;
  stars: number;
}

const NIGHT: Palette = { sky: ['#0a0c1f', '#10153a', '#1b2158', '#2e3179', '#4a4296'], far: '#232862', mid: '#151a40', light: '#f4efd2', stars: 1 };
const DAWN: Palette = { sky: ['#16163a', '#34265f', '#6d3a74', '#b8566f', '#f09070'], far: '#5a3468', mid: '#2c1f46', light: '#ffe0a8', stars: 0.35 };
const DAY: Palette = { sky: ['#0b2342', '#103a63', '#175887', '#2a7fa8', '#58aebd'], far: '#1f5f7d', mid: '#123c50', light: '#fff3c4', stars: 0 };
const DUSK: Palette = { sky: ['#150f30', '#371d58', '#73306f', '#c04d62', '#ff9455'], far: '#5b2a5f', mid: '#2a173f', light: '#ffd27a', stars: 0.5 };

function paletteAt(hour: number): Palette {
  if (hour >= 5 && hour < 8) return DAWN;
  if (hour >= 8 && hour < 17) return DAY;
  if (hour >= 17 && hour < 20) return DUSK;
  return NIGHT;
}

/** Same numbers every time, so the scenery doesn't reshuffle between visits. */
export function random(seed: number) {
  return () => {
    seed = (seed * 1664525 + 1013904223) >>> 0;
    return seed / 2 ** 32;
  };
}

export const BAYER = [0, 8, 2, 10, 12, 4, 14, 6, 3, 11, 1, 9, 15, 7, 13, 5];

/** A ridge line built from a few sine waves, rounded to whole pixels. */
function ridge(x: number, base: number, height: number, stretch: number, phase: number): number {
  const wave = Math.sin(x / stretch + phase) * 0.55 + Math.sin(x / (stretch * 0.43) + phase * 2.3) * 0.3 + Math.sin(x / (stretch * 0.19) + phase * 4.1) * 0.15;
  return Math.round(base - ((wave + 1) / 2) * height);
}

function paintScenery(w: number, h: number, p: Palette, ground: string): HTMLCanvasElement {
  const canvas = document.createElement('canvas');
  canvas.width = w;
  canvas.height = h;
  const c = canvas.getContext('2d')!;
  const horizon = h - 6;

  // Sky: flat bands, blended with a dither pattern instead of a smooth gradient.
  for (let y = 0; y < h; y++) {
    const t = (y / horizon) * (p.sky.length - 1);
    const band = Math.min(p.sky.length - 2, Math.floor(t));
    for (let x = 0; x < w; x++) {
      const next = t - band > (BAYER[(y % 4) * 4 + (x % 4)] + 0.5) / 16;
      c.fillStyle = p.sky[Math.min(p.sky.length - 1, band + (next ? 1 : 0))];
      c.fillRect(x, y, 1, 1);
    }
  }

  // Sun or moon.
  const cx = Math.round(w * 0.9);
  const cy = Math.round(h * 0.36);
  c.fillStyle = p.light;
  for (let y = -5; y <= 5; y++) {
    for (let x = -5; x <= 5; x++) {
      if (x * x + y * y > 28) continue;
      if (p === NIGHT && (x - 3) ** 2 + (y + 2) ** 2 < 22) continue;
      c.fillRect(cx + x, cy + y, 1, 1);
    }
  }

  for (let x = 0; x < w; x++) {
    const far = ridge(x, horizon, h * 0.46, 26, 1.2);
    c.fillStyle = p.far;
    c.fillRect(x, far, 1, h - far);
    const mid = ridge(x, horizon + 1, h * 0.27, 17, 4.4);
    c.fillStyle = p.mid;
    c.fillRect(x, mid, 1, h - mid);
  }

  // Pines along the near ridge.
  const rand = random(7);
  c.fillStyle = p.mid;
  for (let x = 3; x < w; x += 4 + Math.floor(rand() * 13)) {
    const top = ridge(x, horizon + 1, h * 0.27, 17, 4.4);
    const size = 4 + Math.floor(rand() * 5);
    for (let y = 0; y < size; y++) {
      const half = Math.floor((y % 3) / 1.5 + y / 4);
      c.fillRect(x - half, top - size + y + 1, half * 2 + 1, 1);
    }
  }

  // The ground is whatever the picture sits on (--ground), so it has no bottom edge.
  for (let x = 0; x < w; x++) {
    const tuft = rand() < 0.18 ? 1 : 0;
    c.fillStyle = ground;
    c.fillRect(x, horizon - tuft, 1, h);
  }
  return canvas;
}

/** Pixel landscape behind the home page header. The sky follows the time of day. */
export default function Landscape({ pixel = 4 }: { pixel?: number }) {
  const ref = useRef<HTMLCanvasElement>(null);

  useEffect(() => {
    const canvas = ref.current!;
    const c = canvas.getContext('2d')!;
    const still = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    let scenery: HTMLCanvasElement | null = null;
    let stars: { x: number; y: number; phase: number }[] = [];
    let clouds: { x: number; y: number; w: number; speed: number }[] = [];
    let palette = NIGHT;
    let visible = true;
    let step = 0;

    const draw = () => {
      if (!scenery) return;
      const { width: w } = canvas;
      c.drawImage(scenery, 0, 0);
      for (const s of stars) {
        c.globalAlpha = 0.35 + 0.65 * Math.abs(Math.sin(s.phase + step / 9));
        c.fillStyle = '#fff';
        c.fillRect(s.x, s.y, 1, 1);
      }
      c.globalAlpha = 0.16;
      c.fillStyle = palette.light;
      for (const cloud of clouds) {
        const x = Math.round((cloud.x + step * cloud.speed) % (w + cloud.w * 2)) - cloud.w;
        c.fillRect(x, cloud.y, cloud.w, 1);
        c.fillRect(x + 3, cloud.y - 1, cloud.w - 8, 1);
        c.fillRect(x - 2, cloud.y + 1, cloud.w - 3, 1);
      }
      c.globalAlpha = 1;
    };

    const build = () => {
      const w = Math.ceil(canvas.clientWidth / pixel);
      const h = Math.ceil(canvas.clientHeight / pixel);
      if (w === 0 || h === 0) return;
      canvas.width = w;
      canvas.height = h;
      palette = paletteAt(new Date().getHours());
      const ground = getComputedStyle(canvas).getPropertyValue('--ground').trim();
      scenery = paintScenery(w, h, palette, ground);
      const rand = random(42);
      stars = Array.from({ length: Math.round((w / 5) * palette.stars) }, () => ({
        x: Math.floor(rand() * w),
        y: Math.floor(rand() * h * 0.5),
        phase: rand() * Math.PI * 2,
        // Keep the sky behind the text clear.
      })).filter((s) => s.x > w * 0.66 || s.y < 9);
      clouds = Array.from({ length: Math.max(2, Math.round(w / 70)) }, () => ({
        x: rand() * w,
        y: 3 + Math.floor(rand() * h * 0.35),
        w: 14 + Math.floor(rand() * 16),
        speed: 0.03 + rand() * 0.05,
      }));
      draw();
    };

    const resize = new ResizeObserver(build);
    resize.observe(canvas);
    const theme = new MutationObserver(build);
    theme.observe(document.documentElement, { attributes: true, attributeFilter: ['data-theme'] });
    const seen = new IntersectionObserver(([entry]) => (visible = entry.isIntersecting));
    seen.observe(canvas);
    const timer = still
      ? 0
      : window.setInterval(() => {
          if (!visible || document.hidden) return;
          step += 1;
          draw();
        }, 125);

    return () => {
      resize.disconnect();
      theme.disconnect();
      seen.disconnect();
      clearInterval(timer);
    };
  }, [pixel]);

  return <canvas ref={ref} className={styles.landscape} aria-hidden="true" />;
}
