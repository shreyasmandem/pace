// Tailored Python / NumPy starter templates with sanity checks for Pace's in-browser Pyodide scratchpad.

const PROBLEM_TEMPLATES: Record<string, string> = {
  'ml-drill-softmax-ce': `import numpy as np

def stable_softmax(logits: np.ndarray, axis: int = -1) -> np.ndarray:
    """Numerically stable softmax: subtract max along axis before exp."""
    shifted = logits - np.max(logits, axis=axis, keepdims=True)
    exp_x = np.exp(shifted)
    return exp_x / np.sum(exp_x, axis=axis, keepdims=True)

def cross_entropy_loss(logits: np.ndarray, targets: np.ndarray) -> float:
    """Log-sum-exp cross-entropy for logits (B, C) and integer targets (B,)."""
    # TODO: Implement using log-sum-exp (avoid log(0)!)
    shifted = logits - np.max(logits, axis=-1, keepdims=True)
    log_probs = shifted - np.log(np.sum(np.exp(shifted), axis=-1, keepdims=True))
    return float(-np.mean(log_probs[np.arange(len(targets)), targets]))

# --- Sanity Tests (overflow resistance + exact sums) ---
huge_logits = np.array([[1000.0, 1001.0, 1002.0], [-500.0, -501.0, -499.0]])
probs = stable_softmax(huge_logits)
print("Softmax shape:", probs.shape)
print("Row sums:", probs.sum(axis=-1))
assert np.allclose(probs.sum(axis=-1), 1.0)
assert np.all(np.isfinite(probs))

loss = cross_entropy_loss(huge_logits, np.array([2, 2]))
print(f"Cross-entropy loss: {loss:.6f}")
assert np.isfinite(loss) and loss > 0
print("All checks passed!")
`,

  'ml-drill-self-masked-attn': `import numpy as np

def causal_self_attention(Q: np.ndarray, K: np.ndarray, V: np.ndarray) -> tuple[np.ndarray, np.ndarray]:
    """
    Scaled dot-product attention with causal lower-triangular mask.
    Q, K, V: shape (B, T, d_k)
    Returns: output (B, T, d_k), attn_weights (B, T, T)
    """
    B, T, d_k = Q.shape
    scores = (Q @ np.swapaxes(K, -2, -1)) / np.sqrt(d_k)  # (B, T, T)

    # Mask future positions j > i with -inf before softmax
    causal_mask = np.triu(np.ones((T, T), dtype=bool), k=1)
    scores = np.where(causal_mask[None, :, :], -1e9, scores)

    # Numerically stable softmax
    scores = scores - np.max(scores, axis=-1, keepdims=True)
    weights = np.exp(scores)
    weights = weights / np.sum(weights, axis=-1, keepdims=True)
    out = weights @ V  # (B, T, d_k)
    return out, weights

# --- Sanity Tests ---
rng = np.random.default_rng(42)
Q = rng.standard_normal((2, 4, 8))
K = rng.standard_normal((2, 4, 8))
V = rng.standard_normal((2, 4, 8))

out, w = causal_self_attention(Q, K, V)
print("Output shape:", out.shape, "| Weights shape:", w.shape)
print("Batch 0 causal weights:\\n", np.round(w[0], 3))
assert out.shape == (2, 4, 8)
assert np.allclose(w.sum(axis=-1), 1.0)
assert np.allclose(np.triu(w[0], k=1), 0.0, atol=1e-6)
print("Causal attention checks passed!")
`,

  'ml-drill-mha-pos': `import numpy as np

def apply_rope(x: np.ndarray) -> np.ndarray:
    """
    Apply Rotary Position Embeddings (RoPE) to x of shape (B, H, T, d_head).
    d_head must be even.
    """
    B, H, T, d = x.shape
    assert d % 2 == 0
    pos = np.arange(T)[:, None]                              # (T, 1)
    freqs = 1.0 / (10000.0 ** (np.arange(0, d, 2) / d))      # (d/2,)
    angles = pos * freqs[None, :]                            # (T, d/2)
    cos_a, sin_a = np.cos(angles), np.sin(angles)

    x_even = x[..., 0::2]                                    # (B, H, T, d/2)
    x_odd = x[..., 1::2]                                     # (B, H, T, d/2)

    out = np.empty_like(x)
    out[..., 0::2] = x_even * cos_a - x_odd * sin_a
    out[..., 1::2] = x_even * sin_a + x_odd * cos_a
    return out

# --- Verify relative-position inner product invariance ---
rng = np.random.default_rng(0)
q = rng.standard_normal((1, 2, 6, 8))
k = rng.standard_normal((1, 2, 6, 8))
# Repeat identical vector at positions 1,2 and 4,5 (same delta = 1)
q[:, :, 4, :] = q[:, :, 1, :]
k[:, :, 5, :] = k[:, :, 2, :]

qr, kr = apply_rope(q), apply_rope(k)
dot_1_2 = np.dot(qr[0, 0, 1], kr[0, 0, 2])
dot_4_5 = np.dot(qr[0, 0, 4], kr[0, 0, 5])
print(f"q[1]·k[2] = {dot_1_2:.6f} | q[4]·k[5] = {dot_4_5:.6f}")
assert np.isclose(dot_1_2, dot_4_5)
print("RoPE relative-distance invariance verified!")
`,

  'ml-drill-norm-dropout': `import numpy as np

def rms_norm(x: np.ndarray, gamma: np.ndarray, eps: float = 1e-6) -> np.ndarray:
    """RMSNorm across last feature dim: x / sqrt(mean(x^2) + eps) * gamma."""
    rms = np.sqrt(np.mean(x ** 2, axis=-1, keepdims=True) + eps)
    return (x / rms) * gamma

def layer_norm(x: np.ndarray, gamma: np.ndarray, beta: np.ndarray, eps: float = 1e-5) -> np.ndarray:
    """LayerNorm across last feature dim."""
    mean = np.mean(x, axis=-1, keepdims=True)
    var = np.var(x, axis=-1, keepdims=True)
    return ((x - mean) / np.sqrt(var + eps)) * gamma + beta

rng = np.random.default_rng(7)
x = rng.normal(loc=5.0, scale=3.0, size=(2, 4, 16))
gamma, beta = np.ones(16), np.zeros(16)

ln_out = layer_norm(x, gamma, beta)
rms_out = rms_norm(x, gamma)
print("LayerNorm mean (~0):", np.round(ln_out.mean(axis=-1), 5))
print("LayerNorm std  (~1):", np.round(ln_out.std(axis=-1), 4))
print("RMSNorm   rms  (~1):", np.round(np.sqrt(np.mean(rms_out ** 2, axis=-1)), 4))
assert np.allclose(ln_out.mean(axis=-1), 0.0, atol=1e-5)
assert np.allclose(np.sqrt(np.mean(rms_out ** 2, axis=-1)), 1.0, atol=1e-4)
print("Normalization checks passed!")
`,

  'ml-drill-eigen-svd': `import numpy as np

def covariance_matrix(X: np.ndarray) -> np.ndarray:
    """Unbiased sample covariance (ddof=1) for X of shape (N, D)."""
    Xc = X - np.mean(X, axis=0, keepdims=True)
    return (Xc.T @ Xc) / (X.shape[0] - 1)

def pca_via_svd(X: np.ndarray, k: int) -> tuple[np.ndarray, np.ndarray]:
    """Project X (N, D) onto top-k principal components via SVD."""
    Xc = X - np.mean(X, axis=0, keepdims=True)
    _, S, Vt = np.linalg.svd(Xc, full_matrices=False)
    components = Vt[:k]                # (k, D)
    projected = Xc @ components.T      # (N, k)
    explained = (S ** 2) / np.sum(S ** 2)
    return projected, explained[:k]

rng = np.random.default_rng(1)
X = rng.normal(size=(100, 4)) @ np.array([[3, 0, 0, 0], [2, 1, 0, 0], [0, 0, 0.2, 0], [0, 0, 0, 0.1]])
cov = covariance_matrix(X)
assert np.allclose(cov, np.cov(X, rowvar=False))
Z, var_ratio = pca_via_svd(X, k=2)
print("Projected shape:", Z.shape, "| Top-2 explained variance:", np.round(var_ratio, 4))
print("All SVD/Covariance checks passed!")
`,

  'ml-drill-linreg': `import numpy as np

def fit_ols(X: np.ndarray, y: np.ndarray) -> np.ndarray:
    """Closed-form Normal Equation via pseudoinverse: w = pinv(X) @ y."""
    return np.linalg.pinv(X) @ y

def fit_gd(X: np.ndarray, y: np.ndarray, lr: float = 0.1, steps: int = 1000) -> np.ndarray:
    """Batch gradient descent minimizing (1/2n) ||Xw - y||^2."""
    n, d = X.shape
    w = np.zeros(d)
    for _ in range(steps):
        grad = (X.T @ (X @ w - y)) / n
        w -= lr * grad
    return w

rng = np.random.default_rng(42)
X = np.hstack([np.ones((200, 1)), rng.normal(size=(200, 3))])
true_w = np.array([1.5, -2.0, 0.75, 3.2])
y = X @ true_w + rng.normal(scale=0.05, size=200)

w_ols = fit_ols(X, y)
w_gd = fit_gd(X, y)
print("OLS weights:", np.round(w_ols, 4))
print("GD  weights:", np.round(w_gd, 4))
assert np.allclose(w_ols, w_gd, atol=1e-3)
print("OLS & GD match!")
`,

  'ml-drill-adamw-muon': `import numpy as np

def adamw_step(
    w: np.ndarray,
    g: np.ndarray,
    m: np.ndarray,
    v: np.ndarray,
    t: int,
    lr: float = 1e-2,
    beta1: float = 0.9,
    beta2: float = 0.999,
    eps: float = 1e-8,
    weight_decay: float = 0.01,
):
    """Single AdamW update (decoupled weight decay applied directly to w)."""
    m = beta1 * m + (1.0 - beta1) * g
    v = beta2 * v + (1.0 - beta2) * (g ** 2)
    m_hat = m / (1.0 - beta1 ** t)
    v_hat = v / (1.0 - beta2 ** t)
    w = w * (1.0 - lr * weight_decay) - lr * m_hat / (np.sqrt(v_hat) + eps)
    return w, m, v

# Minimize f(w) = ||w - target||^2
w = np.array([5.0, -3.0])
target = np.array([1.0, 2.0])
m, v = np.zeros_like(w), np.zeros_like(w)
for t in range(1, 401):
    g = 2.0 * (w - target)
    w, m, v = adamw_step(w, g, m, v, t, lr=0.05, weight_decay=0.0)
print("Optimized w:", np.round(w, 4), "| target:", target)
assert np.allclose(w, target, atol=1e-2)
print("AdamW converged cleanly!")
`,

  'ml-drill-swiglu-ffn': `import numpy as np

def silu(x: np.ndarray) -> np.ndarray:
    return x / (1.0 + np.exp(-x))

def swiglu_ffn(x: np.ndarray, W_gate: np.ndarray, W_up: np.ndarray, W_down: np.ndarray) -> np.ndarray:
    """SwiGLU FFN: (SiLU(x @ W_gate) * (x @ W_up)) @ W_down."""
    gated = silu(x @ W_gate) * (x @ W_up)   # (B, T, d_ff)
    return gated @ W_down                   # (B, T, d_model)

rng = np.random.default_rng(3)
B, T, d_model, d_ff = 2, 5, 16, 44  # ~ (8/3) * d_model rounded
x = rng.standard_normal((B, T, d_model))
Wg = rng.standard_normal((d_model, d_ff)) * (1.0 / np.sqrt(d_model))
Wu = rng.standard_normal((d_model, d_ff)) * (1.0 / np.sqrt(d_model))
Wd = rng.standard_normal((d_ff, d_model)) * (1.0 / np.sqrt(d_ff))

out = swiglu_ffn(x, Wg, Wu, Wd)
print("SwiGLU output shape:", out.shape, "| std:", round(float(out.std()), 4))
assert out.shape == (B, T, d_model)
print("SwiGLU checks passed!")
`,
  'cs-drill-blocking-queue': `# Your task: fill in enqueue and dequeue, then press Run.
#
# A browser can't start real Python threads, so this lab simulates them.
# Each "thread" is a generator, and only one line is different from real code:
#     yield self.not_full      means      self.not_full.wait()
# The scheduler switches threads at random, like an OS would.
from collections import deque
import random

class Condition:
    def __init__(self):
        self.waiting, self.woken = deque(), []
    def notify(self):                       # wakes one waiting thread, if any
        if self.waiting:
            self.woken.append(self.waiting.popleft())

class BoundedBlockingQueue:
    def __init__(self, capacity: int):
        self.cap = capacity
        self.buf = deque()
        self.not_full = Condition()
        self.not_empty = Condition()

    def enqueue(self, item):
        # TODO: wait while the queue is full, add the item, wake a consumer
        raise NotImplementedError("enqueue")
        yield self.not_full

    def dequeue(self):
        # TODO: wait while the queue is empty, take the oldest item,
        #       wake a producer, return the item
        raise NotImplementedError("dequeue")
        yield self.not_empty

# ---------------------------- tests ----------------------------
def producer(q, name, n):
    for i in range(n):
        yield from q.enqueue((name, i))
        assert len(q.buf) <= q.cap, "the queue grew past its capacity"
        yield None                          # the OS may switch threads here

def consumer(q, n, out):
    for _ in range(n):
        item = yield from q.dequeue()
        out.append(item)
        yield None

def run(q, threads):
    ready = list(threads)
    conds = (q.not_full, q.not_empty)
    while ready or any(c.waiting for c in conds):
        assert ready, "deadlock: every thread is waiting and nobody will wake them"
        t = ready.pop(random.randrange(len(ready)))
        try:
            cond = next(t)
            (ready if cond is None else cond.waiting).append(t)
        except StopIteration:
            pass
        for c in conds:
            ready += c.woken
            c.woken.clear()

def test():
    for seed in range(300):
        random.seed(seed)
        q, out = BoundedBlockingQueue(random.choice([1, 2, 3])), []
        run(q, [producer(q, p, 6) for p in "ABC"] + [consumer(q, 6, out) for _ in range(3)])
        assert len(out) == 18, f"expected 18 items, got {len(out)}"
        for p in "ABC":
            got = [i for name, i in out if name == p]
            assert got == sorted(got), "items came out in the wrong order"

try:
    test()
    print("All 300 random schedules passed. Now explain why \`if\` would fail where \`while\` works.")
except NotImplementedError as e:
    print(f"Not written yet: {e}(). Fill in the TODO and run again.")
except IndexError:
    print("Failed: a thread took from an empty queue. Was the condition checked again after waking up?")
except AssertionError as e:
    print("Failed:", e)
`,
  'cs-drill-scheduler-paging': `from collections import deque

def simulate_fifo_vs_lru(refs: list[int], frames: int) -> tuple[int, int]:
    """Verify Belady's Anomaly on FIFO vs monotonicity on LRU."""
    fifo_q, fifo_set, fifo_faults = deque(), set(), 0
    for p in refs:
        if p not in fifo_set:
            fifo_faults += 1
            if len(fifo_q) == frames:
                fifo_set.remove(fifo_q.popleft())
            fifo_q.append(p)
            fifo_set.add(p)

    lru, lru_faults = [], 0
    for p in refs:
        if p in lru:
            lru.remove(p)
            lru.append(p)
        else:
            lru_faults += 1
            if len(lru) == frames:
                lru.pop(0)
            lru.append(p)
    return fifo_faults, lru_faults

refs = [1, 2, 3, 4, 1, 2, 5, 1, 2, 3, 4, 5]
for f in (3, 4):
    ff, lf = simulate_fifo_vs_lru(refs, f)
    print(f"Frames={f}: FIFO faults={ff}, LRU faults={lf}")
`,
  'cs-drill-bankers': `def bankers_safe_sequence(
    avail: list[int], max_need: list[list[int]], alloc: list[list[int]]
) -> list[int] | None:
    """Returns a safe process execution sequence, or None if state is unsafe."""
    n, m = len(alloc), len(avail)
    need = [[max_need[i][j] - alloc[i][j] for j in range(m)] for i in range(n)]
    work = avail[:]
    done = [False] * n
    seq: list[int] = []
    for _ in range(n):
        progressed = False
        for i in range(n):
            if not done[i] and all(need[i][j] <= work[j] for j in range(m)):
                for j in range(m):
                    work[j] += alloc[i][j]
                done[i] = True
                seq.append(i)
                progressed = True
                break
        if not progressed:
            return None
    return seq

avail = [3, 3, 2]
max_m = [[7,5,3],[3,2,2],[9,0,2],[2,2,2],[4,3,3]]
alloc = [[0,1,0],[2,0,0],[3,0,2],[2,1,1],[0,0,2]]
print("Safe sequence:", bankers_safe_sequence(avail, max_m, alloc))
`,
  'cs-drill-cidr-http': `def cidr_info(cidr: str) -> dict[str, object]:
    ip_str, prefix_str = cidr.split("/")
    prefix = int(prefix_str)
    ip_int = 0
    for oct_s in ip_str.split("."):
        ip_int = (ip_int << 8) | int(oct_s)
    mask = (0xFFFFFFFF << (32 - prefix)) & 0xFFFFFFFF if prefix > 0 else 0
    net = ip_int & mask
    bcast = net | (~mask & 0xFFFFFFFF)
    to_ip = lambda x: ".".join(str((x >> s) & 255) for s in (24, 16, 8, 0))
    return {
        "network": to_ip(net),
        "broadcast": to_ip(bcast),
        "mask": to_ip(mask),
        "usable_hosts": max(0, (1 << (32 - prefix)) - 2),
    }

print("192.168.10.75/26 ->", cidr_info("192.168.10.75/26"))
`,

  // Quant & Probability Monte Carlo Interactive Labs
  'qnt-sim-100-prisoners': `import random, math

# Interactive Monte Carlo Lab: 100 Prisoners Loop-Following Strategy
# Exact analytical survival probability = 1 - sum_{L=51}^{100} (1/L) ≈ 1 - ln(2) ≈ 0.3118

def run_trial(n: int = 100, max_opens: int = 50) -> bool:
    boxes = list(range(n))
    random.shuffle(boxes)
    for prisoner in range(n):
        cur = prisoner
        found = False
        for _ in range(max_opens):
            val = boxes[cur]
            if val == prisoner:
                found = True
                break
            cur = val
        if not found:
            return False
    return True

N = 5000
wins = sum(run_trial(100, 50) for _ in range(N))
exact = 1.0 - sum(1.0 / L for L in range(51, 101))
print(f"Loop Strategy ({N} trials): {wins / N:.4f}")
print(f"Exact Formula (1 - H_100 + H_50): {exact:.4f}  (1 - ln 2 = {1 - math.log(2):.4f})")
`,

  'qnt-sim-markov-hth': `import random, statistics

# Interactive Monte Carlo Lab: Pattern Waiting Times, Penney's Game & Kelly Criterion

def flips_until(pattern: str, trials: int = 10000) -> float:
    total = 0
    k = len(pattern)
    for _ in range(trials):
        buf = ""
        steps = 0
        while not buf.endswith(pattern):
            buf = (buf + ("H" if random.random() < 0.5 else "T"))[-k:]
            steps += 1
        total += steps
    return total / trials

for pat, exact in [("HH", 6), ("HT", 4), ("HHH", 14), ("HTH", 10), ("HTT", 8)]:
    print(f"E[flips to {pat:>3}] = {flips_until(pat, 5000):.2f}  (exact = {exact})")

# Kelly Criterion: 60% even-money coin -> f* = 2p - 1 = 0.20
def median_terminal_wealth(f: float, p: float = 0.6, rounds: int = 150, paths: int = 2000) -> float:
    finals = []
    for _ in range(paths):
        w = 1.0
        for _ in range(rounds):
            w *= (1.0 + f) if random.random() < p else (1.0 - f)
        finals.append(w)
    return statistics.median(finals)

print("\nKelly Criterion Median Wealth after 150 bets (p=0.60, f*=0.20):")
for label, f in [("Half-Kelly (0.10)", 0.10), ("Full Kelly (0.20)", 0.20), ("Overbet 2f* (0.40)", 0.40), ("Ruin (0.50)", 0.50)]:
    print(f"  {label:<20}: {median_terminal_wealth(f):.2f}x")
`,

  'qnt-oa-python-montecarlo': `import random

# Monte Carlo Sandbox: Verify Broken Stick (0.25) & Monty Hall Switching (0.6667)
N = 50_000

# 1. Broken Stick forms a triangle iff all 3 pieces < 0.5
tri_wins = 0
for _ in range(N):
    x, y = sorted((random.random(), random.random()))
    if x < 0.5 and (y - x) < 0.5 and (1.0 - y) < 0.5:
        tri_wins += 1
print(f"Broken Stick P(triangle): {tri_wins / N:.4f}  (exact = 0.2500)")

# 2. Monty Hall: Switch vs Stay
switch_wins = 0
for _ in range(N):
    car = random.randint(0, 2)
    pick = random.randint(0, 2)
    # Switching wins iff initial pick was NOT the car
    if pick != car:
        switch_wins += 1
print(f"Monty Hall P(switch win): {switch_wins / N:.4f}  (exact = 0.6667)")
`,
};

export function getStarterCode(
  problemId: string | undefined,
  title: string,
  mode: 'dsa' | 'sysdesign' | 'aiml' | 'mlcore' | 'csfund' | 'behavioral' | 'quant'
): string {
  if (problemId && PROBLEM_TEMPLATES[problemId]) {
    return PROBLEM_TEMPLATES[problemId];
  }

  if (mode === 'csfund' && (problemId?.startsWith('cs-sql-') || title.toLowerCase().includes('sql'))) {
    return `import sqlite3

# Live In-Browser SQLite3 Playground for: ${title}
conn = sqlite3.connect(":memory:")
cur = conn.cursor()

cur.executescript("""
CREATE TABLE Department (id INT PRIMARY KEY, name TEXT);
CREATE TABLE Employee (id INT PRIMARY KEY, name TEXT, salary INT, departmentId INT, managerId INT);

INSERT INTO Department VALUES (1, 'Engineering'), (2, 'Sales');
INSERT INTO Employee VALUES
  (1, 'Alice', 140000, 1, NULL),
  (2, 'Bob',   125000, 1, 1),
  (3, 'Carol', 125000, 1, 1),
  (4, 'Dave',  110000, 1, 2),
  (5, 'Eve',   105000, 2, NULL),
  (6, 'Frank',  95000, 2, 5);
""")

query = """
WITH ranked AS (
  SELECT d.name AS dept, e.name AS emp, e.salary,
         DENSE_RANK() OVER (PARTITION BY e.departmentId ORDER BY e.salary DESC) AS rnk
  FROM Employee e
  JOIN Department d ON e.departmentId = d.id
)
SELECT dept, emp, salary, rnk FROM ranked WHERE rnk <= 2;
"""

for row in cur.execute(query):
    print(row)
`;
  }

  if (mode === 'quant') {
    return `import random, math

# Quant & Probability Monte Carlo Scratchpad: ${title}
# Verify any probability, expected value, or Markov chain puzzle in 10 lines!

def simulate_dice_reroll(trials: int = 50_000) -> float:
    total = 0
    for _ in range(trials):
        r1 = random.randint(1, 6)
        total += r1 if r1 >= 4 else random.randint(1, 6)
    return total / trials

print(f"1-Reroll Fair Die EV: {simulate_dice_reroll():.4f} (exact = 4.2500)")
`;
  }

  if (mode === 'behavioral') {
    return `# Behavioral / Offer Comp Modeling Scratchpad: ${title}
# Compare offers across 4-year RSU vesting schedules (Year-1 cash vs annualized TC)

def compare_offer(name: str, base: float, bonus_pct: float, signon: float, rsu_4yr: float, vest=(0.25, 0.25, 0.25, 0.25)):
    y1 = base * (1 + bonus_pct) + signon + rsu_4yr * vest[0]
    avg = base * (1 + bonus_pct) + (signon + rsu_4yr) / 4
    print(f"{name:<14} | Year-1 TC: \${y1:,.0f} | 4-Yr Avg TC: \${avg:,.0f}")

compare_offer("Offer A", 150_000, 0.15, 25_000, 200_000, (0.25, 0.25, 0.25, 0.25))
compare_offer("Offer B", 145_000, 0.10, 40_000, 260_000, (0.05, 0.15, 0.40, 0.40))
`;
  }

  if (mode === 'csfund') {
    return `# CS Fundamentals Python 3 Scratchpad: ${title}
# Prototype OS algorithms, page-table / TLB EAT math, CIDR subnetting, or SQLite3 queries!

def effective_access_time(hit_rate: float, tlb_ns: float, mem_ns: float, levels: int = 1) -> float:
    return hit_rate * (tlb_ns + mem_ns) + (1.0 - hit_rate) * (tlb_ns + (levels + 1) * mem_ns)

print("1-level TLB EAT (90% hit):", effective_access_time(0.9, 10, 100, levels=1), "ns")
print("4-level x86-64 EAT (99% hit):", effective_access_time(0.99, 1, 100, levels=4), "ns")
`;
  }

  if (mode === 'mlcore' || mode === 'aiml') {
    return `import numpy as np

# Scratchpad: ${title}
# NumPy is preloaded in-browser via Pyodide WebAssembly!

rng = np.random.default_rng(42)
X = rng.standard_normal((4, 8))  # (B, D)

# Write your from-scratch implementation or math verification below:
print("Input shape:", X.shape)
print("Row norms:", np.round(np.linalg.norm(X, axis=-1), 4))
`;
  }

  if (mode === 'sysdesign') {
    return `# Scratchpad: ${title}
# Prototype data structures, capacity math, or LLD classes in Python 3!

class SolutionDesign:
    def __init__(self) -> None:
        self.store: dict[str, object] = {}

    def put(self, key: str, value: object) -> None:
        self.store[key] = value

    def get(self, key: str) -> object | None:
        return self.store.get(key)


if __name__ == "__main__":
    svc = SolutionDesign()
    svc.put("demo", 42)
    print("Smoke check:", svc.get("demo"))
`;
  }

  return `# Scratchpad: ${title}
from collections import Counter, defaultdict, deque
import heapq

def solve(nums: list[int]):
    # Write your Python 3 solution here
    return len(nums)

if __name__ == "__main__":
    sample = [2, 7, 11, 15]
    print("Output:", solve(sample))
`;
}
