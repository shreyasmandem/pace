import { useEffect, useRef } from 'react';
import { CHEER_FRAME, CRY_FRAMES, IDLE_FRAME, RUN_FRAMES } from '../../lib/sprites';
import { ordinal, points, type RaceMetric, type Racer } from '../../lib/race';
import { BAYER, random } from '../pixel/Landscape';
import styles from './race.module.css';

/* Everything below is in art pixels. One art pixel is PX screen pixels. */
const PX = 3;
const HEIGHT = 126;
const SUMMIT = 27;
const BODY = 10;
const TALL = 12;
/** Least height between two climbers, so their names never touch. */
const GAP = 15;

const READY_MS = 500;
const CLIMB_MS = 4400;

/* Greys for the mountain and everyone on it. The only colour is you and the light in the tent. */
const ROCK = '#14161c';
const ROCK_LIT = '#1c1f27';
const CRACK = '#0f1015';
const SNOW = ['#b9bfca', '#7d8492', '#3b404b'];
const YOU = '#ffc533';
const PALE = '#dfe3ea';
const TEAR = '#9fc0d2';
const RIVAL_COLOURS = ['#9aa2b1', '#7a8291', '#b4bac5', '#8b8794'];

const MY_PAINT: Record<string, string> = {
  a: YOU, l: '#ffe29a', d: '#8a6a1d', w: '#ffffff', k: '#15161c', h: '#6b4330', s: '#f3bd92', p: '#4d5878', t: TEAR,
};
const rivalPaint = (colour: string): Record<string, string> => ({
  a: colour, l: PALE, d: '#565d6b', w: PALE, k: '#15161c', h: '#3d424e', s: '#c9ced7', p: '#4b515e', t: TEAR,
});

const PASSED_LINES = ['Nooo!', 'Not fair!', 'Wait for me!', 'My legs!', 'Is there a lift?', '*sniff*', 'Rematch!', 'I need a nap'];
const AHEAD_LINES = ['Nice view up here!', 'Too slow!', 'Catch me!', 'Still climbing?', 'Mind the gap!'];
const LEVEL_LINES = ['After you', 'Race you up?', 'Cold, isn’t it'];
const MY_LINES = ['Coming through!', 'Nearly there', 'One more solve'];
const SLEEPY_LINES = ['zzz', 'five more minutes', 'is it Monday?'];

type Mood = 'ready' | 'climb' | 'cry' | 'stand' | 'cheer' | 'sleep';

interface Climber {
  racer: Racer;
  /** Left edge and feet. */
  x: number;
  y: number;
  campX: number;
  campY: number;
  mood: Mood;
  hop: number;
  line: number;
  paint: Record<string, string>;
}

interface Bit {
  x: number;
  y: number;
  vx: number;
  vy: number;
  fall: number;
  colour: string;
  life: number;
  /** Who a snowball is flying at. */
  hits?: Climber;
}

const pick = <T,>(list: T[], n: number) => list[n % list.length];

const sprites = new Map<string, HTMLCanvasElement>();
function sprite(grid: string[], paint: Record<string, string>): HTMLCanvasElement {
  const key = grid.join('') + paint.a;
  const cached = sprites.get(key);
  if (cached) return cached;
  const canvas = document.createElement('canvas');
  canvas.width = grid[0].length;
  canvas.height = grid.length;
  const c = canvas.getContext('2d')!;
  grid.forEach((row, y) =>
    [...row].forEach((ch, x) => {
      if (!paint[ch]) return;
      c.fillStyle = paint[ch];
      c.fillRect(x, y, 1, 1);
    })
  );
  sprites.set(key, canvas);
  return canvas;
}

/** Top of the rock for every column: up the left side with a ledge at each camp, then down the right. */
function shapeMountain(width: number, summitX: number, ground: number, camps: { x: number; y: number }[]): number[] {
  const rand = random(11);
  const corners = [{ x: -4, y: ground + 4 }];
  for (const camp of [...camps].sort((a, b) => a.x - b.x)) corners.push({ x: camp.x, y: camp.y }, { x: camp.x + BODY, y: camp.y });
  if (!camps.some((camp) => camp.y === SUMMIT)) corners.push({ x: summitX, y: SUMMIT }, { x: summitX + BODY, y: SUMMIT });
  const right = summitX + BODY;
  corners.push({ x: right + 7, y: SUMMIT + 13 }, { x: right + 20, y: SUMMIT + 22 }, { x: right + 34, y: SUMMIT + 41 }, { x: right + 60, y: SUMMIT + 52 }, { x: right + 130, y: ground });

  const top: number[] = [];
  for (let x = 0, k = 0; x < width; x++) {
    while (k < corners.length - 2 && x >= corners[k + 1].x) k += 1;
    const [a, b] = [corners[k], corners[k + 1]];
    const run = Math.max(1, b.x - a.x);
    const t = Math.min(1, Math.max(0, (x - a.x) / run));
    // A long stretch steepens as it rises and has shoulders in it. A short one has no room for that.
    const rising = b.y < a.y;
    const bend = rising ? t ** (1 + Math.min(0.45, run / 300)) : t;
    const shoulders = a.y === b.y ? 0 : Math.sin(t * Math.PI) * Math.sin(x / 8.5) * Math.min(3.4, run / 22);
    const rough = a.y === b.y ? 0 : (rand() - 0.5) * 2.2;
    top.push(Math.round(a.y + (b.y - a.y) * bend + shoulders + rough));
  }
  return top;
}

function paintMountain(width: number, top: number[], summitX: number, ground: number): HTMLCanvasElement {
  const canvas = document.createElement('canvas');
  canvas.width = width;
  canvas.height = HEIGHT;
  const c = canvas.getContext('2d')!;
  const rand = random(5);
  const sky = ['#08090c', '#0b0c10', '#0f1116', '#14161c'];

  for (let y = 0; y < HEIGHT; y++) {
    const t = (y / ground) * (sky.length - 1);
    const band = Math.min(sky.length - 2, Math.floor(t));
    for (let x = 0; x < width; x++) {
      const next = t - band > (BAYER[(y % 4) * 4 + (x % 4)] + 0.5) / 16;
      c.fillStyle = sky[Math.min(sky.length - 1, band + (next ? 1 : 0))];
      c.fillRect(x, y, 1, 1);
    }
  }
  for (let i = 0; i < width / 5; i++) {
    c.fillStyle = rand() < 0.25 ? '#5d6370' : '#2d313a';
    c.fillRect(Math.floor(rand() * width), Math.floor(rand() * ground * 0.6), 1, 1);
  }

  // The rest of the range, a long way off.
  for (let x = 0; x < width; x++) {
    const far = Math.round(ground - 24 - Math.abs(((x * 0.9) % 46) - 23) * 0.7 - Math.sin(x / 7) * 2);
    c.fillStyle = '#181b22';
    c.fillRect(x, far, 1, HEIGHT - far);
    c.fillStyle = '#2b2f39';
    if (far < ground - 34) c.fillRect(x, far, 1, 2);
  }

  for (let x = 0; x < width; x++) {
    // A crooked spine runs down from the summit: the left face is in shadow, the right catches light.
    for (let y = top[x]; y < HEIGHT; y++) {
      const down = y - SUMMIT;
      const spine = summitX + 5 + Math.round(Math.sin(down / 8) * 4 + down * 0.16);
      c.fillStyle = x > spine ? ROCK_LIT : ROCK;
      c.fillRect(x, y, 1, 1);
    }
    const high = Math.max(0, (ground - top[x]) / (ground - SUMMIT));
    const depth = 1 + high * high * 13 * (0.5 + 0.5 * Math.abs(Math.sin(x * 0.55) + Math.sin(x * 0.21) * 0.6));
    for (let d = 0; d < depth; d++) {
      const t = d / depth;
      const dither = (BAYER[((top[x] + d) % 4) * 4 + (x % 4)] + 0.5) / 16;
      if (t > 0.45 && t - 0.45 > dither * 0.7) continue;
      c.fillStyle = d === 0 ? SNOW[high > 0.35 ? 0 : 1] : t < 0.4 ? SNOW[1] : SNOW[2];
      c.fillRect(x, top[x] + d, 1, 1);
    }
  }

  // Cracks and ledges, so the face isn't a flat shape.
  for (let i = 0; i < width / 4; i++) {
    const x = Math.floor(rand() * width);
    const y = top[x] + 10 + Math.floor(rand() * 60);
    if (y > ground - 3) continue;
    const snowy = rand() < 0.35;
    c.fillStyle = snowy ? SNOW[2] : CRACK;
    for (let k = 0, n = 3 + Math.floor(rand() * 5); k < n; k++) c.fillRect(x + k, y + (snowy ? 0 : k), 1, 1);
  }

  c.fillStyle = '#0c0d11';
  c.fillRect(0, ground, width, HEIGHT);
  c.fillStyle = '#4a505c';
  c.fillRect(0, ground, width, 1);
  for (let x = 0; x < width; x++) {
    if (rand() > 0.3) continue;
    c.fillStyle = '#2a2e36';
    c.fillRect(x, ground + 1, 1, 1);
  }

  // Base camp.
  const tent = width - 20;
  for (let y = 0; y < 8; y++) {
    c.fillStyle = '#3a3f4a';
    c.fillRect(tent + 7 - y, ground - 8 + y, y * 2 + 1, 1);
    c.fillStyle = '#2a2e37';
    c.fillRect(tent + 7, ground - 8 + y, y + 1, 1);
  }
  c.fillStyle = '#c58a2c';
  for (let y = 3; y < 8; y++) c.fillRect(tent + 7 - Math.floor((y - 2) / 2), ground - 8 + y, Math.floor((y - 2) / 2) * 2 + 1, 1);
  return canvas;
}

/** The others are quick to their camps. You keep a steady pace and go past them one by one. */
function pace(side: Racer['side'], u: number): number {
  if (side === 'me') return u * u * (3 - 2 * u);
  return Math.min(1, u / (side === 'ahead' ? 0.6 : 0.34)) ** 0.9;
}

/**
 * The climb: a canvas for the mountain, and one real button per climber on top of it that carries
 * the name and score and lets you poke them. Whoever leads has the summit; anyone on nothing is
 * still at base camp.
 */
export default function Climb({ racers, metric }: { racers: Racer[]; metric: RaceMetric }) {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const tags = useRef<Record<string, HTMLButtonElement | null>>({});
  const bubbles = useRef<Record<string, HTMLSpanElement | null>>({});
  const poke = useRef<(id: string) => void>(() => {});

  useEffect(() => {
    const canvas = canvasRef.current!;
    const box = canvas.parentElement!;
    const c = canvas.getContext('2d')!;
    const still = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    const asleep = racers.every((r) => r.score === 0);
    const atBase = racers.filter((r) => r.score === 0);
    const ground = HEIGHT - (atBase.length > 0 ? 15 : 5);

    let width = 0;
    let summitX = 0;
    let top: number[] = [];
    let mountain: HTMLCanvasElement | null = null;
    let bits: Bit[] = [];
    let flakes: { x: number; y: number; speed: number }[] = [];
    let tick = 0;
    let clock = 0;
    let settled = false;
    let raf = 0;
    let before = 0;
    const hides: Record<string, number> = {};

    const climbers: Climber[] = racers.map((racer, i) => ({
      racer,
      x: 0,
      y: ground,
      campX: 0,
      campY: ground,
      mood: asleep ? 'sleep' : 'ready',
      hop: 0,
      line: i * 3 + Math.floor(Math.random() * 7),
      paint: racer.side === 'me' ? MY_PAINT : rivalPaint(pick(RIVAL_COLOURS, i)),
    }));
    const me = climbers.find((r) => r.racer.side === 'me')!;
    const leader = climbers.find((r) => r.racer.score > 0);
    const isBase = (r: Climber) => r.racer.score === 0;

    const surface = (x: number) => Math.min(ground, top[Math.max(0, Math.min(width - 1, Math.round(x + BODY / 2)))]);

    /** Gives each climber a place on the route, and puts their name beside it. */
    const layOut = () => {
      const up = climbers.filter((r) => !isBase(r)).sort((a, b) => b.racer.at - a.racer.at);
      const lowest = ground - (atBase.length > 0 ? 17 : 3);
      const low = Math.min(...up.map((r) => r.racer.at), 0);
      const high = up[0]?.racer.at ?? 1;
      up.forEach((r, i) => {
        const share = high === low ? 1 : (r.racer.at - low) / (high - low);
        const y = Math.round(SUMMIT + (1 - share) * (lowest - SUMMIT));
        r.campY = i === 0 ? SUMMIT : Math.max(y, up[i - 1].campY + GAP);
      });
      for (let i = up.length - 1; i > 0; i--) {
        const most = i === up.length - 1 ? lowest : up[i + 1].campY - GAP;
        up[i].campY = Math.min(up[i].campY, most);
      }
      const start = Math.min(48, Math.round(width * 0.29));
      summitX = Math.round(width * (width < 160 ? 0.8 : 0.66));
      for (const r of up) r.campX = Math.round(summitX - ((r.campY - SUMMIT) / (lowest - SUMMIT)) * (summitX - start));

      const base = climbers.filter(isBase);
      const room = Math.min(38, Math.floor((width - (width < 160 ? 2 : 24)) / Math.max(1, base.length)));
      base.forEach((r, i) => (r.campX = Math.round(2 + room * i + (room - BODY) / 2)));

      for (const r of climbers) {
        const tag = tags.current[r.racer.id];
        if (!tag) continue;
        if (isBase(r)) {
          tag.style.left = `${(r.campX + BODY / 2 - room / 2) * PX}px`;
          tag.style.top = `${(ground - TALL - 1) * PX}px`;
          tag.style.width = `${room * PX}px`;
        } else {
          tag.style.right = `calc(100% - ${(r.campX + BODY + 1) * PX}px)`;
          tag.style.top = `${(r.campY - TALL - 1) * PX}px`;
          tag.style.maxWidth = `${(r.campX + BODY) * PX}px`;
        }
      }
    };

    const arrive = (r: Climber) => {
      const tag = tags.current[r.racer.id];
      if (tag) tag.dataset.here = 'true';
    };

    const say = (r: Climber, text: string, ms = 1900) => {
      const el = bubbles.current[r.racer.id];
      if (!el) return;
      el.textContent = text;
      const wide = el.offsetWidth / PX;
      // At base camp there is someone next door, so it goes overhead.
      const beside = !isBase(r) && r.x + BODY + 2 + wide < width;
      const over = isBase(r) ? r.x + BODY / 2 - wide / 2 : r.x + BODY - wide;
      el.style.left = `${(beside ? r.x + BODY + 2 : Math.max(1, Math.min(width - wide - 1, over))) * PX}px`;
      el.style.top = `${(r.y - TALL - (beside ? 1 : 9)) * PX}px`;
      el.dataset.on = 'true';
      clearTimeout(hides[r.racer.id]);
      hides[r.racer.id] = window.setTimeout(() => delete el.dataset.on, ms);
    };

    const speak = (r: Climber) => {
      const lines =
        r.mood === 'sleep' ? SLEEPY_LINES
        : r.racer.side === 'me' ? MY_LINES
        : r.racer.side === 'behind' ? PASSED_LINES
        : r.racer.side === 'ahead' ? AHEAD_LINES
        : LEVEL_LINES;
      say(r, pick(lines, r.line++));
    };

    const weep = (r: Climber, n: number) => {
      for (let i = 0; i < n; i++) {
        const dir = i % 2 ? 1 : -1;
        bits.push({ x: r.x + (dir > 0 ? 8 : 1), y: r.y - 7, vx: dir * (0.15 + Math.random() * 0.4), vy: -0.3 - Math.random() * 0.5, fall: 0.05, colour: TEAR, life: 26 });
      }
    };

    const puff = (x: number, y: number, n: number) => {
      for (let i = 0; i < n; i++) {
        bits.push({ x, y, vx: (Math.random() - 0.5) * 1.1, vy: -Math.random() * 0.8, fall: 0.05, colour: PALE, life: 18 });
      }
    };

    const throwSnowball = (from: Climber) => {
      const flight = 32;
      const fall = 0.05;
      const [x, y] = [from.x + 2, from.y - 8];
      bits.push({ x, y, vx: (me.x + 5 - x) / flight, vy: (me.y - 8 - y) / flight - (fall * flight) / 2, fall, colour: PALE, life: flight, hits: me });
    };

    const breakDown = (r: Climber) => {
      if (r.mood === 'cry') return;
      r.mood = 'cry';
      speak(r);
      if (!still) weep(r, 6);
    };

    const settle = () => {
      settled = true;
      for (const r of climbers) {
        r.x = r.campX;
        r.y = r.campY;
        arrive(r);
        if (asleep) continue;
        if (r.racer.side === 'behind') breakDown(r);
        else r.mood = 'stand';
      }
      if (leader !== me) return;
      me.mood = 'cheer';
      if (!still) puff(me.x + 5, me.y, 24);
    };

    const step = () => {
      tick += 1;
      const u = Math.max(0, Math.min(1, (clock - READY_MS) / CLIMB_MS));
      if (asleep) {
        if (!settled) settle();
      } else if (!settled && clock >= READY_MS) {
        for (const r of climbers) {
          if (isBase(r)) {
            arrive(r);
            if (r.mood === 'ready') r.mood = 'stand';
          } else if (r.mood === 'ready' || r.mood === 'climb') {
            const share = pace(r.racer.side, u);
            r.mood = share < 1 ? 'climb' : 'stand';
            r.x = share * r.campX;
            r.y = share < 1 ? r.y + (surface(r.x) - r.y) * 0.45 : r.campY;
            if (share === 1) arrive(r);
          }
        }
        for (const r of climbers) {
          if (r.racer.side !== 'behind' || r.mood !== 'stand' || me.x <= r.x + 3 || u < 0.1) continue;
          breakDown(r);
          me.hop = 8;
        }
        if (u >= 1) settle();
      }

      climbers.forEach((r, i) => {
        if (r.hop > 0) r.hop -= 1;
        // A sob now and then, not a fountain.
        if (r.mood === 'cry' && (tick + r.line * 31) % 120 < 24 && tick % 6 === 0) weep(r, 2);
        if (r.mood === 'climb' && tick % 6 === i % 6) puff(r.x + 3, r.y - 1, 1);
        if (r.mood === 'sleep' && (tick + i * 23) % 80 === 0) {
          bits.push({ x: r.x + 9, y: r.y - 13, vx: 0.1, vy: -0.15, fall: 0, colour: 'z', life: 46 });
        }
      });
      // Wind off the summit.
      if (tick % 4 === 0) {
        bits.push({ x: summitX + BODY, y: SUMMIT + Math.random() * 3, vx: 0.5 + Math.random() * 0.5, vy: -0.08, fall: 0.002, colour: SNOW[2], life: 40 });
      }
      for (const b of bits) {
        b.x += b.vx;
        b.y += b.vy;
        b.vy += b.fall;
        b.life -= 1;
        if (b.hits && b.life === 0) {
          puff(b.x, b.y, 12);
          b.hits.hop = 8;
        }
      }
      bits = bits.filter((b) => b.life > 0).slice(-300);
      for (const f of flakes) {
        f.x -= f.speed * 0.5;
        f.y += f.speed;
        if (f.y > HEIGHT) f.y = 0;
        if (f.x < 0) f.x += width;
      }

      if (settled && tick % 190 === 0) {
        const r = climbers[Math.floor(Math.random() * climbers.length)];
        speak(r);
        if (r.racer.side === 'ahead') throwSnowball(r);
      }
    };

    const draw = () => {
      if (!mountain) return;
      c.drawImage(mountain, 0, 0);

      // The route: grey ahead of you, lit where you have been.
      if (!asleep) {
        for (let x = 1; x < summitX + 4; x += 4) {
          c.fillStyle = !isBase(me) && x < me.x + 4 ? YOU : '#565d6a';
          c.fillRect(x, Math.min(ground, top[x]), 2, 1);
        }
      }

      const mine = leader === me && me.mood === 'cheer';
      const wave = Math.floor(tick / 7) % 2;
      const pole = summitX + BODY + 1;
      c.fillStyle = '#8b929f';
      c.fillRect(pole, SUMMIT - 13, 1, 16);
      c.fillStyle = mine ? YOU : '#8b929f';
      c.fillRect(pole + 1, SUMMIT - 13, 4, 4);
      c.fillRect(pole + 5, SUMMIT - 13 + wave, 3, 4);

      // You last, so nobody stands in front of you.
      for (const r of [...climbers].sort((a, b) => Number(a === me) - Number(b === me))) {
        const i = climbers.indexOf(r);
        const grid =
          r.mood === 'climb' ? RUN_FRAMES[(Math.floor(tick / 4) + i) % RUN_FRAMES.length]
          : r.mood === 'cry' ? CRY_FRAMES[Math.floor(tick / 12 + i) % 2]
          : r.mood === 'cheer' || r.hop > 0 ? CHEER_FRAME
          : IDLE_FRAME;
        const bounce = r.mood === 'cheer' ? (Math.floor(tick / 8) % 2) * 2 : 0;
        const x = Math.round(r.x);
        const y = Math.round(r.y) - grid.length - Math.round(Math.sin((r.hop / 8) * Math.PI) * 3) - bounce;
        const image = sprite(grid, r.paint);
        // Anyone above turns round to look down at you.
        if (settled && r.racer.side === 'ahead' && r.hop === 0) {
          c.save();
          c.translate(x + BODY, y);
          c.scale(-1, 1);
          c.drawImage(image, 0, 0);
          c.restore();
        } else {
          c.drawImage(image, x, y);
        }
      }

      for (const b of bits) {
        const x = Math.round(b.x);
        const y = Math.round(b.y);
        c.fillStyle = b.colour === 'z' ? PALE : b.colour;
        if (b.colour === 'z') {
          c.fillRect(x, y, 3, 1);
          c.fillRect(x + 1, y + 1, 1, 1);
          c.fillRect(x, y + 2, 3, 1);
        } else {
          c.fillRect(x, y, b.hits ? 2 : 1, b.hits ? 2 : 1);
        }
      }
      c.fillStyle = 'rgba(223, 227, 234, 0.28)';
      for (const f of flakes) c.fillRect(Math.round(f.x), Math.round(f.y), 1, 1);
    };

    const build = () => {
      const next = Math.ceil(box.clientWidth / PX);
      if (!next || next === width) return;
      width = next;
      canvas.width = width;
      canvas.height = HEIGHT;
      layOut();
      top = shapeMountain(width, summitX, ground, climbers.filter((r) => !isBase(r)).map((r) => ({ x: r.campX, y: r.campY })));
      mountain = paintMountain(width, top, summitX, ground);
      const rand = random(3);
      flakes = Array.from({ length: Math.round(width / 6) }, () => ({ x: rand() * width, y: rand() * HEIGHT, speed: 0.12 + rand() * 0.22 }));
      for (const r of climbers) {
        if (!settled && !isBase(r)) continue;
        r.x = r.campX;
        r.y = r.campY;
      }
      draw();
    };
    build();
    const resize = new ResizeObserver(build);
    resize.observe(box);

    poke.current = (id) => {
      const r = climbers.find((x) => x.racer.id === id);
      if (!r || !settled) return;
      speak(r);
      if (still) return;
      if (r.mood === 'cry') weep(r, 16);
      else if (r.racer.side === 'ahead') throwSnowball(r);
      else r.hop = 8;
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
    const named = tags.current;
    return () => {
      cancelAnimationFrame(raf);
      resize.disconnect();
      Object.values(hides).forEach(clearTimeout);
      Object.values(shown).forEach((el) => el && delete el.dataset.on);
      Object.values(named).forEach((el) => {
        if (!el) return;
        delete el.dataset.here;
        el.removeAttribute('style');
      });
    };
  }, [racers]);

  return (
    <div className={styles.mountain} style={{ height: HEIGHT * PX }}>
      <canvas ref={canvasRef} className={styles.canvas} aria-hidden="true" />
      <ol className={styles.climbers}>
        {racers.map((r) => (
          <li key={r.id}>
            <button
              ref={(el) => void (tags.current[r.id] = el)}
              type="button"
              className={`${styles.climber} ${r.score === 0 ? styles.atBase : ''} ${r.side === 'me' ? styles.me : ''}`}
              onClick={() => poke.current(r.id)}
            >
              <span className={styles.name}>{r.name}</span>
              <span className={styles.score}>
                {r.score > 0 && `${ordinal(r.rank)}, `}
                {points(metric, r.score)}
              </span>
            </button>
            <span ref={(el) => void (bubbles.current[r.id] = el)} className={styles.bubble} aria-hidden="true" />
          </li>
        ))}
      </ol>
    </div>
  );
}
