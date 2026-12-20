import { useEffect, useRef, type CSSProperties } from 'react';
import { CHEER_FRAME, CRY_FRAMES, IDLE_FRAME, RUN_FRAMES } from '../../lib/sprites';
import { ordinal, points, type RaceMetric, type Racer } from '../../lib/race';
import { paintScenery, paletteAt } from '../pixel/Landscape';
import styles from './race.module.css';

/* Everything below is in art pixels. One art pixel is PX screen pixels. */
const PX = 3;
const SKY = 34;
const STAND = 12;
const LANE = 16;
const TOP = SKY + STAND;
const BODY = 10;

const READY_MS = 900;
const RUN_MS = 3600;

const ME_COLOUR = '#ffc533';
const SHIRTS = ['#56c2ff', '#ff7ac6', '#59d499', '#b79bff', '#ff8a4c', '#3fdcc8', '#ff8080', '#b4e64c'];
const HAIR = ['#6b4330', '#2b211c', '#c98b3a', '#8a3b2a', '#4a4f73'];
const CROWD = ['#56c2ff', '#ff7ac6', '#59d499', '#b79bff', '#ff8a4c', '#ffd166', '#ff8080', '#f4f4f3'];
const TEAR = '#7fd4ff';

const CRY_LINES = ['Nooo!', 'Not fair!', 'I was first!', 'My shoelace!', 'Wait for me!', 'Rematch!', '*sniff*', 'I need a nap'];
const AHEAD_LINES = ['Too slow!', 'Catch me!', 'Keep up!', 'Nice view back there?', 'Still here!'];
const LEVEL_LINES = ['After you', 'Race you?', 'Neck and neck'];
const MY_LINES = ['Coming through!', 'Watch this', 'One more solve'];
const SLEEPY_LINES = ['zzz', 'five more minutes', 'is it Monday?'];

type Mood = 'ready' | 'run' | 'cry' | 'stand' | 'cheer' | 'sleep';

interface Runner {
  racer: Racer;
  x: number;
  mood: Mood;
  /** Ticks left in a hop. */
  hop: number;
  puddle: number;
  line: number;
  colour: string;
  hair: string;
}

interface Bit {
  x: number;
  y: number;
  vx: number;
  vy: number;
  floor: number;
  colour: string;
  life: number;
}

const hash = (text: string) => [...text].reduce((h, c) => (h * 31 + c.charCodeAt(0)) >>> 0, 7);
const pick = <T,>(list: T[], n: number) => list[n % list.length];

function mix(hex: string, other: string, share: number): string {
  const read = (c: string) => [1, 3, 5].map((i) => parseInt(c.slice(i, i + 2), 16));
  const b = read(other);
  return `rgb(${read(hex).map((v, i) => Math.round(v * share + b[i] * (1 - share))).join(',')})`;
}

const sprites = new Map<string, HTMLCanvasElement>();
function sprite(grid: string[], colour: string, hair: string): HTMLCanvasElement {
  const key = `${grid.join('')}${colour}${hair}`;
  const cached = sprites.get(key);
  if (cached) return cached;
  const colours: Record<string, string> = {
    a: colour,
    l: mix(colour, '#ffffff', 0.55),
    d: mix(colour, '#15161c', 0.45),
    w: '#ffffff',
    k: '#15161c',
    h: hair,
    s: '#f3bd92',
    p: '#5266b8',
    t: TEAR,
  };
  const canvas = document.createElement('canvas');
  canvas.width = grid[0].length;
  canvas.height = grid.length;
  const c = canvas.getContext('2d')!;
  grid.forEach((row, y) =>
    [...row].forEach((ch, x) => {
      if (!colours[ch]) return;
      c.fillStyle = colours[ch];
      c.fillRect(x, y, 1, 1);
    })
  );
  sprites.set(key, canvas);
  return canvas;
}

/** People who end up behind you sprint off early, then get caught. You build up. */
function pace(side: Racer['side'], u: number): number {
  if (side === 'behind') return Math.min(1, u / 0.45) ** 0.8;
  if (side === 'ahead') return 1 - (1 - u) ** 1.8;
  return u * u * (3 - 2 * u);
}

/**
 * The race itself: a canvas for the picture, and one real button per lane on top of it that
 * carries the name and score and lets you poke that runner.
 */
export default function RaceTrack({ racers, metric }: { racers: Racer[]; metric: RaceMetric }) {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const callRef = useRef<HTMLSpanElement>(null);
  const bubbles = useRef<Record<string, HTMLSpanElement | null>>({});
  const poke = useRef<(id: string) => void>(() => {});

  useEffect(() => {
    const canvas = canvasRef.current!;
    const box = canvas.parentElement!;
    const c = canvas.getContext('2d')!;
    const still = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    const asleep = racers.every((r) => r.score === 0);
    const height = TOP + racers.length * LANE + 2;

    let width = 0;
    let gutter = 0;
    let scenery: HTMLCanvasElement | null = null;
    let bits: Bit[] = [];
    let cheer = 0;
    let tick = 0;
    let clock = 0;
    let settled = false;
    let raf = 0;
    let before = 0;
    const hides: Record<string, number> = {};

    const taken = new Set<string>();
    const shirt = (id: string) => {
      let n = hash(id);
      while (taken.has(pick(SHIRTS, n))) n += 1;
      taken.add(pick(SHIRTS, n));
      return pick(SHIRTS, n);
    };
    const runners: Runner[] = racers.map((racer, i) => ({
      racer,
      x: 0,
      mood: asleep ? 'sleep' : 'ready',
      hop: 0,
      puddle: 0,
      line: i * 3 + Math.floor(Math.random() * 7),
      colour: racer.side === 'me' ? ME_COLOUR : shirt(racer.id),
      hair: racer.side === 'me' ? HAIR[0] : pick(HAIR, hash(racer.id) >> 3),
    }));
    const me = runners.find((r) => r.racer.side === 'me')!;
    const stretch = () => width - gutter - BODY - 8;
    const left = (r: Runner) => Math.round(gutter + r.x * stretch());
    const floorOf = (i: number) => TOP + (i + 1) * LANE - 1;

    const say = (r: Runner, text: string, ms = 1700) => {
      const el = bubbles.current[r.racer.id];
      if (!el) return;
      const x = left(r);
      const toTheRight = x - gutter < stretch() * 0.55;
      el.textContent = text;
      el.style.left = toTheRight ? `${(x + BODY + 2) * PX}px` : 'auto';
      el.style.right = toTheRight ? 'auto' : `${(width - x + 2) * PX}px`;
      el.dataset.on = 'true';
      clearTimeout(hides[r.racer.id]);
      hides[r.racer.id] = window.setTimeout(() => delete el.dataset.on, ms);
    };

    const speak = (r: Runner) => {
      const lines =
        r.mood === 'sleep' ? SLEEPY_LINES
        : r.racer.side === 'me' ? MY_LINES
        : r.racer.side === 'behind' ? CRY_LINES
        : r.racer.side === 'ahead' ? AHEAD_LINES
        : LEVEL_LINES;
      say(r, pick(lines, r.line++));
    };

    const splash = (r: Runner, n: number, power: number) => {
      const floor = floorOf(runners.indexOf(r));
      for (let i = 0; i < n; i++) {
        const dir = i % 2 ? 1 : -1;
        bits.push({
          x: left(r) + (dir > 0 ? 8 : 1),
          y: floor - 7,
          vx: dir * (0.25 + Math.random() * power),
          vy: -0.5 - Math.random() * power,
          floor,
          colour: Math.random() < 0.3 ? '#ffffff' : TEAR,
          life: 60,
        });
      }
    };

    const breakDown = (r: Runner) => {
      if (r.mood === 'cry') return;
      r.mood = 'cry';
      r.puddle = 3;
      cheer = 1;
      speak(r);
      if (!still) splash(r, 10, 0.9);
    };

    const settle = () => {
      settled = true;
      for (const r of runners) {
        r.x = r.racer.at;
        if (asleep) continue;
        if (r.racer.side === 'behind') breakDown(r);
        else r.mood = 'stand';
      }
      const won = !asleep && !runners.some((r) => r.racer.side === 'ahead') && runners.some((r) => r.racer.side === 'behind');
      if (!won) return;
      me.mood = 'cheer';
      cheer = 1;
      if (still) return;
      for (let i = 0; i < 90; i++) {
        bits.push({
          x: Math.random() * width,
          y: -Math.random() * 40,
          vx: (Math.random() - 0.5) * 0.4,
          vy: 0.3 + Math.random() * 0.5,
          floor: height + 4,
          colour: pick(CROWD, i),
          life: 260,
        });
      }
    };

    const step = () => {
      tick += 1;
      const u = Math.max(0, Math.min(1, (clock - READY_MS) / RUN_MS));
      if (!settled && !asleep && clock >= READY_MS) {
        for (const r of runners) {
          if (r.mood === 'ready') r.mood = 'run';
          if (r.mood === 'run') r.x = r.racer.at * pace(r.racer.side, u);
        }
        for (const r of runners) {
          if (r.racer.side === 'behind' && r.mood === 'run' && u > 0.12 && me.x > r.x) {
            breakDown(r);
            me.hop = 8;
          }
        }
        if (u >= 1) settle();
      } else if (asleep && !settled) {
        settle();
      }

      const call = callRef.current;
      if (call) {
        const text = asleep || clock > READY_MS + 500 ? '' : clock < READY_MS ? 'Ready' : 'Go!';
        if (call.textContent !== text) call.textContent = text;
      }

      cheer = Math.max(0, cheer - 0.012);
      runners.forEach((r, i) => {
        if (r.hop > 0) r.hop -= 1;
        if (r.mood === 'cry') {
          // Crying comes in waves, or it is just noise.
          if ((tick + r.line * 17) % 90 < 46 && tick % 3 === 0) splash(r, 2, 0.6);
          r.puddle = Math.min(19, r.puddle + 0.02);
        }
        if (r.mood === 'run' && tick % 5 === 0) {
          bits.push({ x: left(r), y: floorOf(i) - 1, vx: -0.3, vy: -0.25, floor: floorOf(i), colour: '#d8a08c', life: 12 });
        }
        if (r.mood === 'sleep' && (tick + i * 23) % 70 === 0) {
          bits.push({ x: left(r) + 9, y: floorOf(i) - 11, vx: 0.12, vy: -0.16, floor: 999, colour: 'z', life: 46 });
        }
      });
      for (const b of bits) {
        b.x += b.vx;
        b.y += b.vy;
        if (b.colour !== 'z' && b.life < 200) b.vy += 0.05;
        b.life -= 1;
      }
      bits = bits.filter((b) => b.life > 0 && b.y < b.floor).slice(-400);

      if (settled && tick % 95 === 0) speak(runners[Math.floor(Math.random() * runners.length)]);
    };

    const draw = () => {
      if (!scenery) return;
      c.drawImage(scenery, 0, 0);

      // The stand, full of people who jump when someone is overtaken.
      c.fillStyle = '#20223a';
      c.fillRect(0, SKY, width, STAND);
      for (let row = 0; row < 2; row++) {
        for (let x = row * 3 - 2, n = row * 50; x < width; x += 6, n++) {
          const seed = (n * 7919) % 101;
          const up = !still && (tick + seed) % 24 < 8 && seed / 101 < 0.12 + cheer ? 2 : 0;
          const y = SKY + 1 + row * 4 - up;
          c.fillStyle = '#f3bd92';
          c.fillRect(x, y, 3, 3);
          c.fillStyle = pick(HAIR, seed);
          c.fillRect(x, y, 3, 1);
          c.fillStyle = pick(CROWD, seed);
          c.fillRect(x - 1, y + 3, 5, 5);
          if (up) {
            c.fillRect(x - 2, y, 1, 4);
            c.fillRect(x + 4, y, 1, 4);
          }
        }
      }
      c.fillStyle = '#f4f4f3';
      c.fillRect(0, TOP - 2, width, 2);

      // The track.
      runners.forEach((r, i) => {
        const y = TOP + i * LANE;
        c.fillStyle = r.racer.side === 'me' ? '#8f3f2f' : i % 2 ? '#6b2c26' : '#73302a';
        c.fillRect(0, y, width, LANE);
        c.fillStyle = 'rgba(0,0,0,0.28)';
        c.fillRect(0, y, gutter - 3, LANE);
        c.fillStyle = 'rgba(255,255,255,0.3)';
        c.fillRect(gutter - 3, y + LANE - 1, width, 1);
      });
      c.fillStyle = '#f4f4f3';
      c.fillRect(gutter - 3, TOP, 1, height - TOP);
      for (let y = TOP; y < height; y += 2) {
        for (let k = 0; k < 3; k++) {
          c.fillStyle = (y / 2 + k) % 2 ? '#15161c' : '#f4f4f3';
          c.fillRect(width - 6 + k * 2, y, 2, 2);
        }
      }

      runners.forEach((r, i) => {
        const floor = floorOf(i);
        const x = left(r);
        if (r.puddle > 0) {
          const half = Math.round(r.puddle / 2);
          c.fillStyle = '#3f8fc4';
          c.fillRect(x + 5 - half, floor - 1, half * 2, 1);
          c.fillStyle = TEAR;
          c.fillRect(x + 6 - half, floor - 2, Math.max(0, half * 2 - 2), 1);
        }
        c.fillStyle = 'rgba(0,0,0,0.3)';
        if (!r.puddle) c.fillRect(x + 1, floor - 1, 8, 1);

        const beat = Math.floor(tick / 3);
        const grid =
          r.mood === 'run' ? RUN_FRAMES[(beat + i) % RUN_FRAMES.length]
          : r.mood === 'cry' ? CRY_FRAMES[Math.floor(tick / 9 + i) % 2]
          : r.mood === 'cheer' || r.hop > 0 ? CHEER_FRAME
          : IDLE_FRAME;
        const bounce = r.mood === 'cheer' ? (Math.floor(tick / 6) % 2) * 2 : 0;
        const breath = r.mood === 'stand' && Math.floor(tick / 20 + i) % 2 ? 1 : 0;
        const y = floor - 1 - grid.length - Math.round(Math.sin((r.hop / 8) * Math.PI) * 3) - bounce + breath;
        const image = sprite(grid, r.colour, r.hair);
        // Anyone in front turns round to look at you.
        if (settled && r.racer.side === 'ahead' && r.hop === 0) {
          c.save();
          c.translate(x + BODY, y);
          c.scale(-1, 1);
          c.drawImage(image, 0, 0);
          c.restore();
        } else {
          c.drawImage(image, x, y);
        }
      });

      for (const b of bits) {
        const x = Math.round(b.x);
        const y = Math.round(b.y);
        if (b.colour === 'z') {
          c.fillStyle = '#f4f4f3';
          c.fillRect(x, y, 3, 1);
          c.fillRect(x + 1, y + 1, 1, 1);
          c.fillRect(x, y + 2, 3, 1);
        } else {
          // Keep the names dry.
          if (x < gutter - 2 && y > TOP) continue;
          c.fillStyle = b.colour;
          c.fillRect(x, y, 1, 1);
        }
      }
    };

    const build = () => {
      const next = Math.ceil(box.clientWidth / PX);
      if (!next || next === width) return;
      width = next;
      gutter = Math.ceil(parseFloat(getComputedStyle(box).getPropertyValue('--gutter')) / PX) + 4;
      canvas.width = width;
      canvas.height = height;
      scenery = paintScenery(width, SKY + 4, paletteAt(new Date().getHours()), '#1f4a33');
      draw();
    };
    build();
    const resize = new ResizeObserver(build);
    resize.observe(box);

    poke.current = (id) => {
      const r = runners.find((x) => x.racer.id === id);
      if (!r || (!settled && !asleep)) return;
      speak(r);
      if (still) return;
      if (r.mood === 'cry') {
        splash(r, 26, 1.1);
        r.puddle = Math.min(19, r.puddle + 4);
        cheer = Math.max(cheer, 0.5);
      } else {
        r.hop = 8;
      }
    };

    if (still) {
      settle();
      draw();
    } else {
      const frame = (now: number) => {
        raf = requestAnimationFrame(frame);
        if (!before) before = now;
        if (now - before < 32) return;
        clock += Math.min(100, now - before);
        before = now;
        step();
        draw();
      };
      raf = requestAnimationFrame(frame);
    }

    const shown = bubbles.current;
    return () => {
      cancelAnimationFrame(raf);
      resize.disconnect();
      Object.values(hides).forEach(clearTimeout);
      Object.values(shown).forEach((el) => el && delete el.dataset.on);
    };
  }, [racers]);

  return (
    <div className={styles.track} style={{ height: (TOP + racers.length * LANE + 2) * PX } as CSSProperties}>
      <canvas ref={canvasRef} className={styles.canvas} aria-hidden="true" />
      <span ref={callRef} className={styles.call} aria-hidden="true" />
      <ol className={styles.lanes} style={{ top: TOP * PX }}>
        {racers.map((r) => (
          <li key={r.id} style={{ height: LANE * PX }}>
            <button type="button" className={`${styles.lane} ${r.side === 'me' ? styles.laneMe : ''}`} onClick={() => poke.current(r.id)}>
              <span className={styles.place}>{ordinal(r.rank)}</span>
              <span className={styles.who}>
                <span className={styles.name}>{r.name}</span>
                <span className={styles.score}>{points(metric, r.score)}</span>
              </span>
              <span ref={(el) => void (bubbles.current[r.id] = el)} className={styles.bubble} aria-hidden="true" />
            </button>
          </li>
        ))}
      </ol>
    </div>
  );
}
