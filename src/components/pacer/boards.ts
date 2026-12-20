/**
 * What Pacer works out on its board while it thinks: a small moving picture that suits the subject.
 * All of it is drawn in art pixels inside BOARD_W by BOARD_H.
 */
export const BOARD_W = 42;
export const BOARD_H = 18;

export type Subject = 'dsa' | 'sysdesign' | 'aiml' | 'mlcore' | 'csfund' | 'behavioral' | 'quant';

export interface Ink {
  main: string;
  light: string;
  dark: string;
  dim: string;
  mid: string;
}

type Draw = (c: CanvasRenderingContext2D, t: number, ink: Ink, seed: number) => void;

const dot = (c: CanvasRenderingContext2D, colour: string, x: number, y: number, w = 1, h = 1) => {
  c.fillStyle = colour;
  c.fillRect(Math.round(x), Math.round(y), w, h);
};

/** The same seed always gives the same numbers, so a drawing holds still between frames. */
const noise = (n: number) => {
  const x = Math.sin(n * 127.1 + 11.7) * 43758.5453;
  return x - Math.floor(x);
};

const FLOOR = BOARD_H - 2;

interface SortStep {
  bars: number[];
  a: number;
  b: number;
}
const sorts = new Map<number, SortStep[]>();
function sortSteps(seed: number): SortStep[] {
  const known = sorts.get(seed);
  if (known) return known;
  const bars = [3, 5, 6, 7, 8, 9, 11, 12, 14].sort((x, y) => noise(x * 3 + seed) - noise(y * 3 + seed));
  const steps: SortStep[] = [{ bars: [...bars], a: -1, b: -1 }];
  for (let i = 1; i < bars.length; i++) {
    for (let j = i; j > 0; j--) {
      steps.push({ bars: [...bars], a: j - 1, b: j });
      if (bars[j - 1] <= bars[j]) break;
      [bars[j - 1], bars[j]] = [bars[j], bars[j - 1]];
      steps.push({ bars: [...bars], a: j - 1, b: j });
    }
  }
  if (sorts.size > 20) sorts.clear();
  sorts.set(seed, steps);
  return steps;
}

const sort: Draw = (c, t, ink, seed) => {
  const round = Math.floor(t / 400);
  const steps = sortSteps(seed + round);
  const n = Math.floor((t % 400) / 5);
  const step = steps[Math.min(n, steps.length - 1)];
  const sorted = n >= steps.length;
  step.bars.forEach((bar, i) => {
    const swept = sorted && n - steps.length >= i;
    const colour = swept ? ink.light : i === step.a || i === step.b ? ink.main : ink.mid;
    dot(c, colour, 4 + i * 4, FLOOR - bar, 3, bar);
  });
};

const search: Draw = (c, t, ink, seed) => {
  const n = 12;
  // Each of these takes three or four looks to find.
  const target = [10, 1, 7, 4, 9, 3][(seed + Math.floor(t / 150)) % 6];
  let [lo, hi] = [0, n - 1];
  let mid = Math.floor((lo + hi) / 2);
  for (let k = Math.floor((t % 150) / 22); k > 0 && mid !== target; k--) {
    if (mid < target) lo = mid + 1;
    else hi = mid - 1;
    mid = Math.floor((lo + hi) / 2);
  }
  const found = mid === target;
  for (let i = 0; i < n; i++) {
    const inside = i >= lo && i <= hi;
    const bar = 3 + i;
    dot(c, i === mid ? (found && t % 10 < 5 ? ink.light : ink.main) : inside ? ink.mid : ink.dim, 3 + i * 3, FLOOR - bar, 2, bar);
  }
};

const NODES = [
  [20, 2], [11, 7], [29, 7], [6, 12], [15, 12], [25, 12], [34, 12],
] as const;
const tree: Draw = (c, t, ink, seed) => {
  // Breadth first on one question, depth first on the next.
  const order = seed % 2 ? [0, 1, 2, 3, 4, 5, 6] : [0, 1, 3, 4, 2, 5, 6];
  const reached = Math.floor((t % 130) / 11);
  NODES.forEach(([x, y], i) => {
    if (i === 0) return;
    const [px, py] = NODES[Math.floor((i - 1) / 2)];
    const on = order.indexOf(i) < reached;
    for (let k = 1; k < 6; k++) dot(c, on ? ink.dark : ink.dim, px + 1 + ((x - px) * k) / 6, py + 2 + ((y - py - 1) * k) / 6);
  });
  NODES.forEach(([x, y], i) => {
    const at = order.indexOf(i);
    dot(c, at === reached - 1 ? ink.light : at < reached ? ink.main : ink.mid, x, y, 3, 3);
  });
};

const network: Draw = (c, t, ink) => {
  const servers = [2, 7, 12];
  dot(c, ink.mid, 2, 6, 6, 5);
  dot(c, ink.dim, 3, 7, 4, 3);
  dot(c, ink.main, 17, 6, 4, 5);
  servers.forEach((y, i) => {
    const busy = Math.floor(t / 26 + 2) % 3 === i && t % 26 < 12;
    dot(c, busy ? ink.light : ink.mid, 33, y, 6, 4);
    dot(c, busy ? ink.main : ink.dim, 34, y + 1);
  });
  for (let k = 0; k < 3; k++) {
    const p = ((t + k * 26) % 78) / 78;
    const y = servers[Math.floor((t + k * 26) / 78 + k) % 3] + 1;
    if (p < 0.4) dot(c, ink.light, 8 + (p / 0.4) * 8, 8, 2, 1);
    else dot(c, ink.light, 21 + ((p - 0.4) / 0.6) * 11, 8 + ((p - 0.4) / 0.6) * (y - 8), 2, 1);
  }
};

const curve: Draw = (c, t, ink, seed) => {
  dot(c, ink.dim, 3, 2, 1, 14);
  dot(c, ink.dim, 3, FLOOR, 36, 1);
  const upTo = Math.min(34, Math.floor((t % 130) / 3));
  for (let x = 0; x <= upTo; x++) {
    const y = 3 + 11 * (1 - Math.exp(-x / 9)) + (noise(x + seed) - 0.5) * 3 * Math.exp(-x / 14);
    dot(c, x === upTo ? ink.light : ink.main, 5 + x, y, x === upTo ? 2 : 1, x === upTo ? 2 : 1);
  }
};

const chances: Draw = (c, t, ink, seed) => {
  const each = 5;
  const landed = Math.floor((t % 260) / each);
  const tall = new Array(9).fill(0);
  const column = (i: number) => {
    let side = 0;
    for (let k = 0; k < 8; k++) side += noise(i * 8 + k + seed) < 0.5 ? 0 : 1;
    return side;
  };
  for (let i = 0; i < landed; i++) tall[column(i)] = Math.min(13, tall[column(i)] + 1);
  tall.forEach((n, i) => {
    dot(c, ink.dim, 3 + i * 4, FLOOR, 3, 1);
    if (n > 0) dot(c, ink.main, 3 + i * 4, FLOOR - n, 3, n);
  });
  dot(c, ink.light, 4 + column(landed) * 4, 1 + ((t % each) / each) * (FLOOR - 2 - tall[column(landed)]), 1, 2);
};

const processes: Draw = (c, t, ink, seed) => {
  // Round robin: the one at the front gets a turn, then goes to the back.
  const each = 22;
  const turn = Math.floor(t / each);
  const slide = Math.min(1, (t % each) / 6);
  dot(c, ink.mid, 31, 3, 9, 12);
  dot(c, '#0b0c10', 32, 4, 7, 10);
  for (let k = 0; k < 5; k++) {
    const id = (turn + k) % 5;
    const size = 4 + Math.floor(noise(id + seed) * 6);
    if (k === 0) {
      const left = Math.max(1, Math.round(size * (1 - (t % each) / each)));
      dot(c, ink.main, 34, 13 - left, 3, left);
    } else {
      dot(c, k === 1 ? ink.light : ink.mid, 25 - (k - 1) * 6 - 6 * (1 - slide), FLOOR - size, 4, size);
    }
  }
};

/** Lines of writing. `written` is how much there is so far, in art pixels. */
export const writing = (c: CanvasRenderingContext2D, t: number, ink: Ink, written: number) => {
  const lines: { w: number; indent: number }[] = [];
  let left = written;
  for (let i = 0; left > 0; i++) {
    const indent = i % 4 === 1 || i % 4 === 2 ? 4 : 0;
    const full = 16 + Math.floor(noise(i) * 18) - indent;
    lines.push({ w: Math.min(full, Math.ceil(left)), indent });
    left -= full;
  }
  const shown = lines.slice(-5);
  shown.forEach((line, i) => {
    const last = i === shown.length - 1;
    dot(c, last ? ink.main : ink.mid, 4 + line.indent, 2 + i * 3, line.w, 2);
    if (last && t % 14 < 8) dot(c, ink.light, 5 + line.indent + line.w, 2 + i * 3, 1, 2);
  });
  if (shown.length === 0 && t % 14 < 8) dot(c, ink.light, 4, 2, 1, 2);
};

const draft: Draw = (c, t, ink) => writing(c, t, ink, (t % 260) / 1.6);

const TICK = [
  [14, 8], [15, 9], [16, 10], [17, 11], [18, 12], [19, 11], [20, 10], [21, 9], [22, 8], [23, 7], [24, 6], [25, 5], [26, 4],
] as const;
export const tick = (c: CanvasRenderingContext2D, t: number, ink: Ink) => {
  TICK.slice(0, Math.floor(t * 1.2)).forEach(([x, y]) => dot(c, ink.main, x, y, 3, 2));
  if (t > 12) {
    for (let i = 0; i < 8; i++) {
      const r = 4 + ((t - 12) % 40) / 3;
      const a = (i / 8) * Math.PI * 2;
      const [x, y] = [21 + Math.cos(a) * r * 1.5, 8 + Math.sin(a) * r * 0.8];
      if (x > 1 && x < BOARD_W - 2 && y > 1 && y < BOARD_H - 2 && r < 14) dot(c, ink.light, x, y);
    }
  }
};

export const snow = (c: CanvasRenderingContext2D, t: number, ink: Ink) => {
  for (let i = 0; i < 90; i++) {
    const n = i + Math.floor(t / 3) * 91;
    dot(c, noise(n) < 0.3 ? ink.mid : ink.dim, 2 + noise(n * 1.7) * (BOARD_W - 5), 1 + noise(n * 2.3) * (BOARD_H - 3), 2, 1);
  }
};

const PICTURES: Record<Subject, Draw[]> = {
  dsa: [sort, tree, search],
  sysdesign: [network],
  aiml: [curve, network],
  mlcore: [curve],
  csfund: [processes, tree],
  behavioral: [draft],
  quant: [chances],
};

export function thinking(c: CanvasRenderingContext2D, subject: Subject, t: number, ink: Ink, seed: number): void {
  const options = PICTURES[subject];
  options[seed % options.length](c, t, ink, seed);
}
