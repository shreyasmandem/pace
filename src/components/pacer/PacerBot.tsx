import { useEffect, useLayoutEffect, useRef } from 'react';
import { BOARD_H, BOARD_W, snow, thinking, tick as tickMark, writing, type Ink, type Subject } from './boards';
import { PACER_BODY } from '../../lib/sprites';
import styles from './pacer.module.css';

/**
 * idle: looks around. listen: you are typing. hear: the mic is on. think and write: answering.
 * happy: done. win: you got a question right. aww: you didn't. oops: something broke.
 */
export type Mood = 'idle' | 'listen' | 'hear' | 'think' | 'write' | 'happy' | 'win' | 'aww' | 'oops';

/* In art pixels. */
const BODY_W = 14;
const BODY_H = 17;
const ROOM_X = 6;
const ROOM_TOP = 6;
const HEIGHT = ROOM_TOP + BODY_H + 2;
const ALONE_W = BODY_W + ROOM_X * 2;
const GAP = 1;
const TICK_MS = 40;
/** Nobody has touched anything for a while. */
const DOZE_TICKS = 1100;

const SCREEN = '#0b0c10';

interface Bit {
  x: number;
  y: number;
  vx: number;
  vy: number;
  fall: number;
  life: number;
  colour: string;
}

function readInk(canvas: HTMLCanvasElement): Ink {
  const probe = document.createElement('canvas').getContext('2d', { willReadFrequently: true })!;
  probe.fillStyle = getComputedStyle(canvas).color;
  probe.fillRect(0, 0, 1, 1);
  const main = [...probe.getImageData(0, 0, 1, 1).data].slice(0, 3);
  const mix = (other: number[], share: number) => `rgb(${main.map((v, i) => Math.round(v * share + other[i] * (1 - share))).join(',')})`;
  return {
    main: mix(main, 1),
    light: mix([255, 255, 255], 0.45),
    dark: mix([21, 22, 28], 0.5),
    mid: mix([64, 68, 80], 0.16),
    dim: mix([30, 32, 39], 0.08),
  };
}

/** Pacer, the robot. With `board`, it works things out beside itself while it answers. */
export default function PacerBot({
  mood,
  subject = 'dsa',
  seed = 0,
  written = 0,
  pixel = 3,
  board = false,
  onPoke,
}: {
  mood: Mood;
  subject?: Subject;
  /** Changes which picture it works on. */
  seed?: number;
  /** Characters in the answer so far. */
  written?: number;
  pixel?: number;
  board?: boolean;
  onPoke?: () => void;
}) {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const now = useRef({ mood, subject, seed, written, since: 0, hop: 0 });
  const wake = useRef<() => void>(() => {});
  const redraw = useRef<() => void>(() => {});
  const boardUp = board && ['think', 'write', 'happy', 'win', 'oops'].includes(mood);
  const width = ALONE_W + (boardUp ? GAP + BOARD_W : 0);

  if (now.current.mood !== mood) now.current.since = -1;
  Object.assign(now.current, { mood, subject, seed, written });

  useEffect(() => {
    const canvas = canvasRef.current!;
    const c = canvas.getContext('2d')!;
    const still = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    let ink = readInk(canvas);
    let tick = 0;
    let last = 0;
    let quiet = 0;
    let raf = 0;
    let shown = 0;
    let before = 0;
    let bits: Bit[] = [];
    const look = { x: 0, y: 0 };
    const pointer = { x: 0, y: 0, seen: false };

    const put = (colour: string, x: number, y: number, w = 1, h = 1) => {
      c.fillStyle = colour;
      c.fillRect(Math.round(x), Math.round(y), w, h);
    };

    const throwBits = (n: number, colours: string[], power: number) => {
      for (let i = 0; i < n; i++) {
        bits.push({
          x: ROOM_X + BODY_W / 2,
          y: ROOM_TOP + 4,
          vx: (Math.random() - 0.5) * power,
          vy: -0.3 - Math.random() * power * 0.5,
          fall: 0.05,
          life: 20 + Math.random() * 26,
          colour: colours[i % colours.length],
        });
      }
    };

    const face = (x: number, y: number, m: Mood | 'doze', t: number) => {
      const eye = ink.light;
      // The screen is 10 by 5, from (2, 4).
      const dx = Math.round(look.x);
      const dy = Math.round(look.y);
      const [l, r, top] = [x + 4 + dx, x + 8 + dx, y + 5 + dy];
      const blink = m !== 'hear' && tick % 94 < 4;
      if (m === 'happy' || m === 'win') {
        for (const e of [x + 3, x + 8]) {
          put(eye, e, y + 6);
          put(eye, e + 1, y + 5);
          put(eye, e + 2, y + 6);
        }
        put(eye, x + 6, y + 8, 2, 1);
      } else if (m === 'oops') {
        for (const e of [x + 3, x + 8]) {
          put(eye, e, y + 5);
          put(eye, e + 2, y + 5);
          put(eye, e + 1, y + 6);
          put(eye, e, y + 7);
          put(eye, e + 2, y + 7);
        }
      } else if (m === 'doze') {
        put(eye, x + 3, y + 7, 3, 1);
        put(eye, x + 8, y + 7, 3, 1);
      } else if (blink) {
        put(eye, l, top + 1, 2, 1);
        put(eye, r, top + 1, 2, 1);
      } else if (m === 'aww') {
        put(eye, l, top, 2, 2);
        put(eye, r, top, 2, 2);
        put(ink.dark, l, top);
        put(ink.dark, r + 1, top);
      } else if (m === 'write') {
        // Reading back along the line.
        const along = Math.floor(t / 5) % 4;
        put(eye, x + 3 + along, y + 6, 2, 2);
        put(eye, x + 7 + along, y + 6, 2, 2);
      } else {
        const tall = m === 'hear' ? 3 : 2;
        put(eye, l, top, 2, tall);
        put(eye, r, top, 2, tall);
      }
    };

    const draw = () => {
      const { mood: current, written: chars } = now.current;
      const t = tick - now.current.since;
      const dozing = current === 'idle' && quiet > DOZE_TICKS;
      const m: Mood | 'doze' = dozing ? 'doze' : current;
      c.clearRect(0, 0, canvas.width, canvas.height);

      const floor = ROOM_TOP + BODY_H;
      const beat = Math.floor(t / 5) % 2;
      const party = m === 'happy' || m === 'win';
      const hop = now.current.hop > 0 ? Math.round(Math.sin((now.current.hop / 9) * Math.PI) * 4) : party && t < 46 ? Math.abs(Math.round(Math.sin(t / 3.4) * 3)) : 0;
      const shake = m === 'oops' && t < 22 ? (t % 4 < 2 ? 1 : -1) : 0;
      const breath = !still && (m === 'idle' || m === 'doze') && Math.floor(tick / (dozing ? 26 : 16)) % 2 ? 1 : 0;
      const x = ROOM_X + shake;
      const y = floor - BODY_H - hop;

      put('rgba(0,0,0,0.28)', x + 2 + hop / 2, floor, 10 - hop, 1);

      // Behind the robot, so nothing covers its face.
      for (const b of bits) put(b.colour, b.x, b.y);

      const paint: Record<string, string> = { a: ink.main, l: ink.light, d: ink.dark, k: SCREEN };
      PACER_BODY.forEach((row, ry) => {
        // Legs stay put while the rest breathes.
        const drop = ry < 15 ? breath : 0;
        for (let rx = 0; rx < row.length; rx++) {
          const colour = paint[row[rx]];
          if (colour) put(colour, x + rx, y + ry + drop);
        }
      });
      const top = y + breath;

      // Bulb on the antenna, and the light on its chest.
      const working = m === 'think' || m === 'write';
      const lit = m === 'hear' ? t % 10 < 6 : working ? t % 12 < 7 : party;
      put(lit ? '#ffffff' : ink.light, x + 6, top, 2, 1);
      const chest = m === 'oops' ? '#ff6363' : working ? [ink.light, ink.main, ink.dark][Math.floor(t / 4) % 3] : ink.light;
      put(chest, x + 6, top + 12, 2, 1);

      // Arms.
      const arm = (side: 0 | 1, up: number) => {
        const ax = side ? x + 12 : x;
        if (up === 0) {
          put(ink.main, ax, top + 11, 2, 3);
          put(ink.light, ax, top + 14, 2, 1);
        } else {
          const out = side ? x + 15 : x - 3;
          put(ink.main, side ? x + 12 : x - 3, top + 11, 5, 2);
          put(ink.main, out, top + 11 - up, 2, up);
          put(ink.light, out, top + 10 - up, 2, 1);
        }
      };
      if (party) {
        arm(0, 5 + beat);
        arm(1, 6 - beat);
      } else if (m === 'think') {
        // Pointing at the board.
        arm(0, 0);
        put(ink.main, x + 12, top + 11, 4, 2);
        put(ink.light, x + 16, top + 11 - beat, 2, 2);
      } else if (m === 'hear') {
        arm(0, 0);
        arm(1, 5);
        // Sound coming in on the other side.
        for (let i = 1; i <= 2; i++) if (Math.floor(t / 6) % 3 >= i) put(ink.main, x - 1 - i * 2, top + 7 - i, 1, i * 2);
      } else if (m === 'idle' && (t < 60 && t > 6)) {
        arm(0, 0);
        arm(1, 5 + beat);
      } else if (m !== 'write') {
        arm(0, 0);
        arm(1, 0);
      }

      if (m === 'write') {
        put(ink.main, x, top + 11, 2, 2 + beat);
        put(ink.main, x + 12, top + 11, 2, 3 - beat);
        put('#3a3f4a', x - 2, floor - 3, 18, 3);
        for (let i = 0; i < 8; i++) {
          const pressed = (Math.floor(t / 2) * 5) % 8 === i;
          put(pressed ? ink.light : '#15161c', x - 1 + i * 2, floor - 2, 1, 1);
        }
        put(ink.light, x + 1 + beat * 2, floor - 4 + beat, 2, 1);
        put(ink.light, x + 11 - beat, floor - 3 - beat, 2, 1);
      }

      face(x, top, m, t);

      if (dozing) {
        for (let i = 0; i < 2; i++) {
          const p = ((tick + i * 34) % 68) / 68;
          const [zx, zy] = [x + 14 + p * 4, y - p * 5 + 1];
          put(ink.light, zx, zy, 3, 1);
          put(ink.light, zx + 1, zy + 1);
          put(ink.light, zx, zy + 2, 3, 1);
        }
      }

      if (canvas.width <= ALONE_W) return;
      // The board drops open.
      const open = still ? 1 : Math.min(1, (shown + 1) / 7);
      const bx = ALONE_W + GAP;
      const by = floor - BOARD_H - 2;
      const high = Math.max(2, Math.round(BOARD_H * open));
      put('#3a3f4a', bx + 6, floor - 2, 2, 2);
      put('#3a3f4a', bx + BOARD_W - 8, floor - 2, 2, 2);
      put('#3a3f4a', bx - 1, by - 1, BOARD_W, high + 2);
      put(SCREEN, bx, by, BOARD_W - 2, high);
      if (open < 1) return;
      c.save();
      c.beginPath();
      c.rect(bx, by, BOARD_W - 2, BOARD_H);
      c.clip();
      c.translate(bx - 1, by);
      if (m === 'think') thinking(c, now.current.subject, still ? 60 : t, ink, now.current.seed);
      else if (m === 'write') writing(c, t, ink, (last += (chars / 5 - last) * 0.2));
      else if (party) tickMark(c, still ? 12 : t, ink);
      else if (m === 'oops') snow(c, t, ink);
      c.restore();
    };

    redraw.current = draw;

    const step = () => {
      tick += 1;
      quiet += 1;
      const { mood: m } = now.current;
      if (now.current.since < 0) {
        now.current.since = tick;
        quiet = 0;
        if (m === 'think') last = 0;
        if (m === 'happy') throwBits(8, [ink.light, ink.main], 1.1);
        if (m === 'win') throwBits(46, [ink.light, ink.main, '#ffffff', '#ffd166', '#59d499', '#56c2ff'], 2.1);
        if (m === 'oops') throwBits(14, ['#ffd166', '#ffffff'], 1.6);
      }
      const t = tick - now.current.since;
      if (now.current.hop > 0) now.current.hop -= 1;
      if (tick % 25 === 0) ink = readInk(canvas);
      if (m === 'oops' && t < 90 && t % 9 === 0) {
        bits.push({ x: ROOM_X + 5 + Math.random() * 4, y: ROOM_TOP, vx: (Math.random() - 0.5) * 0.15, vy: -0.2, fall: 0, life: 26, colour: '#7d828e' });
      }

      // Eyes: on the board, on what you type, or on the pointer.
      let [tx, ty] = [0, 0];
      if (m === 'think') [tx, ty] = [1, t % 70 < 20 ? -1 : 0];
      else if (m === 'listen') [tx, ty] = [Math.sin(tick / 12) > 0 ? 1 : 0, 1];
      else if (m === 'aww') [tx, ty] = [0, 1];
      else if (pointer.seen) {
        const box = canvas.getBoundingClientRect();
        tx = Math.max(-1, Math.min(1, (pointer.x - box.left - (ROOM_X + 7) * pixel) / 90));
        ty = Math.max(-1, Math.min(1, (pointer.y - box.top - (ROOM_TOP + 6) * pixel) / 70));
      } else [tx, ty] = [Math.round(Math.sin(tick / 44)), 0];
      look.x += (tx - look.x) * 0.35;
      look.y += (ty - look.y) * 0.35;

      for (const b of bits) {
        b.x += b.vx;
        b.y += b.vy;
        b.vy += b.fall;
        b.life -= 1;
      }
      bits = bits.filter((b) => b.life > 0);
      shown = canvas.width > ALONE_W ? shown + 1 : 0;
    };

    wake.current = () => {
      quiet = 0;
      now.current.hop = 9;
    };
    const onMove = (e: PointerEvent) => {
      if (e.pointerType === 'mouse') Object.assign(pointer, { x: e.clientX, y: e.clientY, seen: true });
      quiet = 0;
    };

    if (still) {
      const paintOnce = () => {
        now.current.since = tick - 12;
        last = now.current.written / 5;
        ink = readInk(canvas);
        draw();
      };
      paintOnce();
      const id = window.setInterval(paintOnce, 400);
      return () => clearInterval(id);
    }

    window.addEventListener('pointermove', onMove, { passive: true });
    const frame = (time: number) => {
      raf = requestAnimationFrame(frame);
      if (time - before < TICK_MS - 4) return;
      before = time;
      step();
      draw();
    };
    raf = requestAnimationFrame(frame);
    return () => {
      cancelAnimationFrame(raf);
      window.removeEventListener('pointermove', onMove);
    };
  }, [pixel]);

  // Changing a canvas's size empties it, so fill it again before anyone sees.
  useLayoutEffect(() => redraw.current(), [width]);

  const picture = (
    <canvas ref={canvasRef} className={styles.bot} width={width} height={HEIGHT} style={{ width: width * pixel, height: HEIGHT * pixel }} aria-hidden="true" />
  );
  if (!onPoke) return picture;
  return (
    <button
      type="button"
      className={styles.poke}
      aria-label="Say hi to Pacer"
      onClick={() => {
        wake.current();
        onPoke();
      }}
    >
      {picture}
    </button>
  );
}
