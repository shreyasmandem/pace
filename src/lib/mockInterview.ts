import type { HiringSignal, MockScorecard } from '../types';

export type MockMode = 'dsa' | 'sysdesign' | 'aiml' | 'mlcore' | 'csfund' | 'behavioral' | 'quant';

export interface MockPhase {
  id: string;
  label: string;
  shortLabel: string;
  /** Fraction of total duration where this phase starts (0..1) */
  startFrac: number;
  /** Fraction of total duration where this phase ends (0..1) */
  endFrac: number;
  tip: string;
}

export const MOCK_PHASES: Record<MockMode, MockPhase[]> = {
  sysdesign: [
    { id: 'clarify', label: 'Clarify & Scope', shortLabel: 'Clarify', startFrac: 0, endFrac: 0.14, tip: 'Functional/non-functional reqs, QPS & latency targets' },
    { id: 'design', label: 'Core HLD & APIs', shortLabel: 'Core HLD', startFrac: 0.14, endFrac: 0.45, tip: 'API contract, schema, end-to-end data flow, rough math' },
    { id: 'deep', label: 'Scale & Deep Dives', shortLabel: 'Deep Dives', startFrac: 0.45, endFrac: 0.78, tip: 'Sharding, caching, consistency, concurrency bottlenecks' },
    { id: 'edge', label: 'Failure Modes', shortLabel: 'Failures', startFrac: 0.78, endFrac: 1, tip: 'Hot keys, failover, replication lag, observability' },
  ],
  aiml: [
    { id: 'frame', label: 'Frame & Metrics', shortLabel: 'Metrics', startFrac: 0, endFrac: 0.15, tip: 'ML objective, offline vs online metrics, guardrails' },
    { id: 'data', label: 'Data & Modeling', shortLabel: 'Data/Model', startFrac: 0.15, endFrac: 0.45, tip: 'Pipeline, leakage/bias, baseline -> frontier architecture' },
    { id: 'serve', label: 'Serving & GPU Math', shortLabel: 'GPU/Scale', startFrac: 0.45, endFrac: 0.78, tip: 'VRAM, KV-cache, TTFT/TPOT, batching, caching' },
    { id: 'evals', label: 'Evals & Safety', shortLabel: 'Evals', startFrac: 0.78, endFrac: 1, tip: 'CI evals, LLM judges, pass^k, drift & guardrails' },
  ],
  mlcore: [
    { id: 'intuition', label: 'Intuition & Setup', shortLabel: 'Intuition', startFrac: 0, endFrac: 0.18, tip: 'State assumptions, inputs/outputs, objective clearly' },
    { id: 'math', label: 'First-Principles Math', shortLabel: 'Derivation', startFrac: 0.18, endFrac: 0.52, tip: 'Derive gradients/equations step-by-step, check signs' },
    { id: 'code', label: 'Shapes & Code', shortLabel: 'Shapes/Code', startFrac: 0.52, endFrac: 0.82, tip: 'Vectorized NumPy/PyTorch with explicit tensor shapes' },
    { id: 'traps', label: 'Stability & Traps', shortLabel: 'Edge Cases', startFrac: 0.82, endFrac: 1, tip: 'Overflow/underflow, broadcasting, complexity, failure modes' },
  ],
  csfund: [
    { id: 'os', label: 'OS & Concurrency', shortLabel: 'OS/Locks', startFrac: 0, endFrac: 0.25, tip: 'Processes/threads, virtual memory/TLB, deadlocks & atomics' },
    { id: 'dbms', label: 'DBMS & Live SQL', shortLabel: 'DBMS/SQL', startFrac: 0.25, endFrac: 0.55, tip: 'Normalization, B+ trees, MVCC/ACID, window functions & joins' },
    { id: 'cn', label: 'Networks & Security', shortLabel: 'Net/Sec', startFrac: 0.55, endFrac: 0.8, tip: 'TCP lifecycle, CIDR, DNS, HTTP/3, TLS 1.3 & OWASP' },
    { id: 'arch', label: 'OOP, Arch & Debug', shortLabel: 'OOP/Linux', startFrac: 0.8, endFrac: 1, tip: 'vtables, GC/GIL, CPU caches, Linux debugging & edge traps' },
  ],
  behavioral: [
    { id: 'pitch', label: 'Pitch & Framing', shortLabel: 'Pitch', startFrac: 0, endFrac: 0.15, tip: '60-90s intro, role motivation, crisp headline framing' },
    { id: 'starl', label: 'STARL & Probing', shortLabel: 'STARL', startFrac: 0.15, endFrac: 0.55, tip: '"I" ownership, 3 numbered actions, hard metrics, 5-layer follow-ups' },
    { id: 'deep', label: 'Trade-Offs & Conflict', shortLabel: 'Deep Dive', startFrac: 0.55, endFrac: 0.85, tip: 'Rejected alternatives, 10x bottlenecks, data-led conflict & failure guardrails' },
    { id: 'reverse', label: 'Reflection & Q&A', shortLabel: 'Reverse Q&A', startFrac: 0.85, endFrac: 1, tip: 'Hindsight upgrades & sharp questions for the hiring manager' },
  ],
  quant: [
    { id: 'prob', label: 'Probability & Bayes', shortLabel: 'Prob/Bayes', startFrac: 0, endFrac: 0.25, tip: 'Symmetry, Bayes in odds form, indicator RVs & conditioning traps' },
    { id: 'ev', label: 'EV, Markov & Stopping', shortLabel: 'EV/Markov', startFrac: 0.25, endFrac: 0.55, tip: 'State conditioning, backward induction, option value & Martingales' },
    { id: 'puzzles', label: 'Puzzles & Game Theory', shortLabel: 'Puzzles', startFrac: 0.55, endFrac: 0.8, tip: 'Information bounds, invariants, Nash equilibrium & auctions' },
    { id: 'market', label: 'Market Making / Speed', shortLabel: 'Markets', startFrac: 0.8, endFrac: 1, tip: 'Tight Bid@Ask quotes, adverse selection, inventory skew & Kelly sizing' },
  ],
  dsa: [
    { id: 'clarify', label: 'Clarify & Examples', shortLabel: 'Clarify', startFrac: 0, endFrac: 0.15, tip: 'Constraints, edge inputs, expected return shape' },
    { id: 'approach', label: 'Approach & Big-O', shortLabel: 'Approach', startFrac: 0.15, endFrac: 0.4, tip: 'Brute force -> bottleneck -> optimal complexity' },
    { id: 'code', label: 'Clean Code', shortLabel: 'Code', startFrac: 0.4, endFrac: 0.8, tip: 'Idiomatic implementation, clean invariants' },
    { id: 'verify', label: 'Dry Run & Tests', shortLabel: 'Dry Run', startFrac: 0.8, endFrac: 1, tip: 'Trace tricky cases: empty, 1 elem, dups, extremes' },
  ],
};

export const RUBRIC_DIMENSIONS: Record<MockMode, string[]> = {
  sysdesign: ['Requirements & Math', 'Architecture Depth', 'Scaling & Failure Modes', 'Communication'],
  aiml: ['Problem Framing & Metrics', 'Modeling & Architecture', 'GPU & Serving Math', 'Evals & Safety'],
  mlcore: ['Mathematical Rigor', 'Tensor & Code Fluency', 'Debugging & Intuition', 'Frontier Depth'],
  csfund: ['OS & Concurrency', 'DBMS & SQL Fluency', 'Networking & Security', 'Architecture & Debugging'],
  behavioral: ['Ownership & Impact', 'Structure (STARL/CFAS)', 'Technical & Trade-Off Depth', 'Self-Awareness & Comms'],
  quant: ['Probabilistic Intuition', 'Mathematical Rigor', 'Edge Cases & Calibration', 'Speed & Communication'],
  dsa: ['Problem Solving', 'Code Quality', 'Complexity Analysis', 'Edge Cases & Testing'],
};

export function getActivePhaseIndex(mode: MockMode, elapsedSec: number, plannedMinutes: number): number {
  const totalSec = Math.max(60, plannedMinutes * 60);
  const frac = Math.min(0.999, Math.max(0, elapsedSec / totalSec));
  const phases = MOCK_PHASES[mode];
  const idx = phases.findIndex((p) => frac >= p.startFrac && frac < p.endFrac);
  return idx >= 0 ? idx : phases.length - 1;
}

export function formatCountdown(remainingSec: number): string {
  const clamped = Math.max(0, Math.floor(remainingSec));
  const mins = Math.floor(clamped / 60);
  const secs = clamped % 60;
  return `${String(mins).padStart(2, '0')}:${String(secs).padStart(2, '0')}`;
}

export function buildMockStartPrompt(title: string, mode: MockMode, plannedMinutes: number): string {
  if (mode === 'behavioral') {
    return `Start a timed ${plannedMinutes}-minute Behavioral / Hiring Manager mock interview on "${title}". Ask me ONLY ONE sharp opening prompt (STARL story, Project Deep-Dive probe, Google GCA hypothetical, or Negotiation call depending on the topic) and wait for my response before asking realistic follow-up probes. Do not coach yet—stay in interviewer character until time is up.`;
  }
  if (mode === 'quant') {
    return `Start a timed ${plannedMinutes}-minute Quant / Probability / Puzzle mock interview on "${title}". Give me ONLY ONE concrete opening prompt (probability puzzle, EV/Markov problem, brainteaser, or live Bid@Ask market-making prompt) and wait for my reasoning before probing follow-up twists. Do not reveal the answer yet.`;
  }
  if (mode === 'csfund') {
    return `Start a timed ${plannedMinutes}-minute CS Fundamentals placement/systems mock interview on "${title}". Ask me ONLY ONE sharp opening question (OS, DBMS/SQL, Networking, OOP, or Linux debugging) and wait for my answer before probing follow-up traps. Do not reveal the answer yet.`;
  }
  if (mode === 'mlcore') {
    return `Start a timed ${plannedMinutes}-minute Core ML & LLM technical mock interview on "${title}". Give me ONLY ONE concrete opening prompt (derivation, tensor-shape debugging, or from-scratch coding requirement) and wait for my response before probing deeper. Do not reveal the solution yet.`;
  }
  if (mode === 'aiml') {
    return `Start a timed ${plannedMinutes}-minute frontier AI/ML system design mock interview on "${title}". Give me ONLY the problem statement and initial constraints first, then wait for my clarifying questions and design one turn at a time.`;
  }
  if (mode === 'sysdesign') {
    return `Start a timed ${plannedMinutes}-minute placement system design mock interview on "${title}". Give me ONLY the problem statement and initial scope constraints first, then wait for my clarifying questions and architecture one turn at a time.`;
  }
  return `Start a timed ${plannedMinutes}-minute coding interview mock on "${title}". Give me the problem constraints cleanly and wait for my clarifying questions and brute-force/optimal approach before asking me to code.`;
}

export function buildMockGradePrompt(mode: MockMode, elapsedSec: number, plannedMinutes: number): string {
  const dims = RUBRIC_DIMENSIONS[mode];
  const minsUsed = Math.max(1, Math.round(elapsedSec / 60));
  return `Time's up (${minsUsed} of ${plannedMinutes} minutes used). End the mock interview now and give me an honest hiring scorecard based ONLY on what I answered in this conversation.

Include these exact lines at the top of your reply so Pace can log my scorecard:
Hiring Signal: <one of: Strong Hire | Hire | Lean Hire | Lean No Hire | No Hire>
${dims.map((d) => `- ${d}: <1-5>/5`).join('\n')}

Then give 2 concrete strengths and 2–3 exact fixes I should nail before my next round.`;
}

const VALID_SIGNALS: HiringSignal[] = [
  'Strong Hire',
  'Hire',
  'Lean Hire',
  'Lean No Hire',
  'No Hire',
];

export function parseScorecardFromReply(
  reply: string,
  meta: {
    topicKey: string;
    title: string;
    mode: MockMode;
    durationSec: number;
    plannedMinutes: number;
  }
): Omit<MockScorecard, 'id' | 'createdAt'> | null {
  if (!reply || reply.trim().length < 20) return null;

  let hiringSignal: HiringSignal | null = null;
  const signalMatch = reply.match(/hiring\s+signal\s*[:\-–]\s*\*{0,2}(strong hire|lean no hire|lean hire|no hire|hire)\*{0,2}/i);
  if (signalMatch) {
    const raw = signalMatch[1].toLowerCase().trim();
    hiringSignal = VALID_SIGNALS.find((s) => s.toLowerCase() === raw) ?? null;
  } else {
    // Fallback scan for any explicit signal phrase in first 600 chars
    const head = reply.slice(0, 600);
    for (const s of VALID_SIGNALS) {
      if (new RegExp(`\\b${s}\\b`, 'i').test(head)) {
        hiringSignal = s;
        break;
      }
    }
  }

  const dims = RUBRIC_DIMENSIONS[meta.mode];
  const scores: Array<{ label: string; score: number }> = [];
  for (const label of dims) {
    const escaped = label.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
    const re = new RegExp(`${escaped}[^\\n0-9]{0,20}([1-5])(?:\\s*/\\s*5)?`, 'i');
    const m = reply.match(re);
    if (m) {
      scores.push({ label, score: Math.min(5, Math.max(1, Number(m[1]))) });
    }
  }

  if (!hiringSignal && scores.length === 0) return null;

  // Build concise summary (first non-rubric substantive sentence/paragraph)
  const cleanLines = reply
    .split('\n')
    .map((l) => l.replace(/[*`#]/g, '').trim())
    .filter(
      (l) =>
        l.length > 20 &&
        !/^hiring\s+signal/i.test(l) &&
        !/\/5\b/.test(l)
    );
  const summary = (cleanLines[0] || reply.replace(/\s+/g, ' ')).slice(0, 220);

  return {
    topicKey: meta.topicKey,
    title: meta.title,
    mode: meta.mode,
    durationSec: meta.durationSec,
    plannedMinutes: meta.plannedMinutes,
    hiringSignal: hiringSignal || 'Lean Hire',
    scores:
      scores.length > 0
        ? scores
        : dims.map((label) => ({ label, score: 3 })),
    summary,
  };
}
