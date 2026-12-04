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
};

export function getStarterCode(
  problemId: string | undefined,
  title: string,
  mode: 'dsa' | 'sysdesign' | 'aiml' | 'mlcore'
): string {
  if (problemId && PROBLEM_TEMPLATES[problemId]) {
    return PROBLEM_TEMPLATES[problemId];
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
