// Core ML & LLM Mechanics Curriculum — Part 4 (Modules 12–14: 24 Hands-On Coding Drills, Cheatsheet, Tensor Math & 4 Timed Mocks)
// All external URLs and YouTube IDs are 100% free and verified by data-pipeline/verify-mlcore-urls.mjs.

export const MLCORE_PART4 = [
  {
    id: 'ml-12-practice-classical',
    title: '12 · Hands-On Practice I: Math & Classical ML From Scratch (Deep-ML)',
    videoUrl: 'https://www.youtube.com/watch?v=rLOyrWV8gmA',
    problems: [
      {
        id: 'ml-drill-eigen-svd',
        title: 'Code: Eigenvalues, Covariance Matrix & 2×2 SVD From Scratch',
        difficulty: 'Practice',
        sourceRef: 'Deep-ML #6, #10 & #12 · Linear Algebra Coding',
        links: {
          practice: 'https://www.deep-ml.com/problems/6',
          doc: 'https://www.deep-ml.com/problems/10',
          article: 'https://www.deep-ml.com/problems/12',
        },
        studyNote: `## Hands-On Drill: Spectral Linear Algebra Without Black-Box Wrappers
- **Covariance Matrix (#10)**: Subtract per-feature mean \`X_c = X - mean(X)\`, compute \`(1 / (n - 1)) X_c^T X_c\` (watch \`n - 1\` Bessel correction vs \`n\`!).
- **2×2 Eigenvalues (#6)**: Solve characteristic quadratic \`λ^2 - trace(A)·λ + det(A) = 0\` cleanly!
- **SVD (#12)**: Compute eigenvectors \`V\` of \`A^T A\`, singular values \`σ_i = sqrt(λ_i)\`, and \`u_i = A v_i / σ_i\`!`,
      },
      {
        id: 'ml-drill-linreg',
        title: 'Code: Linear Regression (Normal Equation & Gradient Descent)',
        difficulty: 'Practice',
        sourceRef: 'Deep-ML #14 & #15 · Classical Supervised Coding',
        links: {
          practice: 'https://www.deep-ml.com/problems/14',
          doc: 'https://www.deep-ml.com/problems/15',
          github: 'https://github.com/eriklindernoren/ML-From-Scratch',
        },
        studyNote: `## Hands-On Drill: OLS Closed-Form vs Vectorized GD
- **Normal Equation (#14)**: \`theta = np.linalg.inv(X.T @ X) @ X.T @ y\` (in production use \`np.linalg.solve\` or \`lstsq\` for numerical stability — never invert explicitly!).
- **Gradient Descent (#15)**: Vectorized update \`theta -= lr * (1/m) * (X.T @ (X @ theta - y))\`; verify loss decreases monotonically on every iteration!`,
      },
      {
        id: 'ml-drill-ridge-lasso',
        title: 'Code: Ridge (L2) Loss & Lasso (L1) via Iterative Soft-Thresholding (ISTA)',
        difficulty: 'Practice',
        sourceRef: 'Deep-ML #43 & #50 · Regularization Coding',
        links: {
          practice: 'https://www.deep-ml.com/problems/43',
          doc: 'https://www.deep-ml.com/problems/50',
        },
        studyNote: `## Hands-On Drill: Non-Smooth L1 Optimization
- **Ridge (#43)**: \`L = mean((y - Xw)^2) + alpha * sum(w^2)\` (smooth everywhere!).
- **Lasso via ISTA (#50)**: Because \`|w|\` isn't differentiable at \`0\`, take a standard MSE gradient step \`z = w - lr * grad_mse\`, then apply the **Proximal Soft-Thresholding Operator**:
  \`w_new = sign(z) * max(|z| - lr * alpha, 0)\` — watch small weights snap cleanly to **exact \`0.0\`**!`,
      },
      {
        id: 'ml-drill-logreg',
        title: 'Code: Logistic Regression With Numerically Stable Sigmoid & GD',
        difficulty: 'Practice',
        sourceRef: 'Deep-ML #106 & #22 · Classification Coding',
        links: {
          practice: 'https://www.deep-ml.com/problems/106',
          doc: 'https://www.deep-ml.com/problems/22',
        },
        studyNote: `## Hands-On Drill: Logistic Regression From Scratch
- **Stable Sigmoid**: Clip \`z\` or branch on \`z >= 0\` (\`1/(1+exp(-z))\`) vs \`z < 0\` (\`exp(z)/(1+exp(z))\`) so \`exp(1000)\` never overflows!
- **Loss**: Clip probabilities \`p = np.clip(p, 1e-15, 1 - 1e-15)\` before \`log(p)\`.
- **Gradient**: \`grad = (1/m) * X.T @ (p - y)\` — clean 1-line vectorized update!`,
      },
      {
        id: 'ml-drill-decision-tree',
        title: 'Code: Decision Tree Learning (Entropy & Information Gain Splitting)',
        difficulty: 'Practice',
        sourceRef: 'Deep-ML #20 · Recursive Tree Induction',
        links: {
          practice: 'https://www.deep-ml.com/problems/20',
          github: 'https://github.com/eriklindernoren/ML-From-Scratch',
        },
        studyNote: `## Hands-On Drill: Implement ID3 / CART Splitting Recursively
1. Base cases: all labels pure → return majority label; no features left or \`depth == max_depth\` → return majority label.
2. For each candidate feature/threshold split, compute weighted child entropy \`Σ (n_c / n) H(y_c)\` and pick the split maximizing **Information Gain**.
3. Recurse cleanly on each partition!`,
      },
      {
        id: 'ml-drill-adaboost',
        title: 'Code: AdaBoost Weighted Weak-Learner Boosting Fit',
        difficulty: 'Practice',
        sourceRef: 'Deep-ML #38 · Boosting Mechanics Coding',
        links: {
          practice: 'https://www.deep-ml.com/problems/38',
          github: 'https://github.com/trekhleb/homemade-machine-learning',
        },
        studyNote: `## Hands-On Drill: How Boosting Reweights Hard Examples
1. Initialize sample weights uniformly \`w_i = 1/n\`.
2. Fit decision stump minimizing weighted error \`err = Σ_{y_i ≠ ŷ_i} w_i\`.
3. Compute learner weight \`α = 0.5 * ln((1 - err) / (err + 1e-10))\` (watch \`err > 0.5\` polarity flip!).
4. Up-weight misclassified samples \`w_i ← w_i * exp(-α · y_i · ŷ_i)\` and re-normalize \`w /= sum(w)\`!`,
      },
      {
        id: 'ml-drill-svm',
        title: 'Code: Pegasos Kernel Support Vector Machine (SVM)',
        difficulty: 'Practice',
        sourceRef: 'Deep-ML #21 · Kernel SVM Coding',
        links: {
          practice: 'https://www.deep-ml.com/problems/21',
          doc: 'https://www.deep-ml.com/problems/45',
        },
        studyNote: `## Hands-On Drill: Primal Subgradient Kernel SVM
- Uses stochastic subgradient updates directly on the kernelized margin objective with step size \`η_t = 1 / (λ · t)\`!
- Checks margin violation \`y_i · (1/(λt)) Σ_j α_j y_j K(x_j, x_i) < 1\`; increments support-vector counter \`α_i += 1\` only on margin violations — builds deep intuition for dual coefficients and RBF kernels!`,
      },
      {
        id: 'ml-drill-pca',
        title: 'Code: Principal Component Analysis (PCA) From Scratch',
        difficulty: 'Practice',
        sourceRef: 'Deep-ML #19 · Dimensionality Reduction Coding',
        links: {
          practice: 'https://www.deep-ml.com/problems/19',
          youtube: 'https://www.youtube.com/watch?v=FgakZw6K1QQ',
        },
        studyNote: `## Hands-On Drill: 5-Line Standardize → Cov → Eig → Project Pipeline
1. Standardize \`X_std = (X - mean) / std\` (handle zero-std columns safely!).
2. Compute covariance matrix \`cov = np.cov(X_std, rowvar=False)\`.
3. \`vals, vecs = np.linalg.eigh(cov)\` (guaranteed real eigenvalues for symmetric \`cov\`!).
4. Sort descending by \`vals\`, take top \`k\` eigenvectors \`V_k\`, return \`X_std @ V_k\`!`,
      },
      {
        id: 'ml-drill-kmeans-knn',
        title: 'Code: K-Means Clustering & K-Nearest Neighbors (Vectorized)',
        difficulty: 'Practice',
        sourceRef: 'Deep-ML #17 & #173 · Distance-Based ML Coding',
        links: {
          practice: 'https://www.deep-ml.com/problems/17',
          doc: 'https://www.deep-ml.com/problems/173',
        },
        studyNote: `## Hands-On Drill: Clean Zero-Loop NumPy Distance Computation
- Compute pairwise squared Euclidean distances via broadcasting \`((X[:, None, :] - C[None, :, :]) ** 2).sum(axis=-1)\`!
- **K-Means**: Guard against empty clusters cleanly and stop early when centroids shift \`< tol\`.
- **KNN**: Use \`np.argpartition\` (\`O(n)\`) instead of full sort (\`O(n log n)\`) when \`k << n\`!`,
      },
      {
        id: 'ml-drill-naive-bayes',
        title: 'Code: Bernoulli / Gaussian Naive Bayes Classifier',
        difficulty: 'Practice',
        sourceRef: 'Deep-ML #140 · Generative Probabilistic Classifier',
        links: {
          practice: 'https://www.deep-ml.com/problems/140',
          youtube: 'https://www.youtube.com/watch?v=O2L2Uv9pdDA',
        },
        studyNote: `## Hands-On Drill: Log-Space Bayes Rule With Laplace Smoothing
- Compute class log-priors \`log P(y=c)\` and Laplace-smoothed feature likelihoods \`(count(x_j=1, c) + α) / (count(c) + 2α)\`.
- Sum log-probabilities across features (never multiply raw probabilities!) and return \`argmax_c\`!`,
      },
      {
        id: 'ml-drill-cv-metrics',
        title: 'Code: K-Fold Cross-Validation, Classification Metrics & TF-IDF',
        difficulty: 'Practice',
        sourceRef: 'Deep-ML #18, #77 & #60 · Evaluation & NLP Basics',
        links: {
          practice: 'https://www.deep-ml.com/problems/18',
          doc: 'https://www.deep-ml.com/problems/77',
          article: 'https://www.deep-ml.com/problems/60',
        },
        studyNote: `## Hands-On Drill: Evaluation Infrastructure From Scratch
- **K-Fold CV (#18)**: Handle \`n % k != 0\` remainders cleanly (distribute remainder across first \`n % k\` folds, shuffle with deterministic seed!).
- **Metrics (#77)**: Implement Accuracy, Precision, Recall, F1, Specificity from TP/FP/TN/FN with zero-division guards.
- **TF-IDF (#60)**: Smooth IDF \`log((1 + N) / (1 + df)) + 1\` + L2 row normalization!`,
      },
      {
        id: 'ml-drill-kl-entropy',
        title: 'Code: KL Divergence & Label-Smoothed Multi-Class Cross-Entropy',
        difficulty: 'Practice',
        sourceRef: 'Deep-ML #56, #136 & #194 · Information Theory Coding',
        links: {
          practice: 'https://www.deep-ml.com/problems/56',
          doc: 'https://www.deep-ml.com/problems/136',
          article: 'https://www.deep-ml.com/problems/194',
        },
        studyNote: `## Hands-On Drill: Closed-Form Gaussian KL & Label Smoothing
- **1D Gaussian KL (#56)**: \`log(σ_2/σ_1) + (σ_1^2 + (μ_1 - μ_2)^2) / (2 σ_2^2) - 0.5\` (exact formula used inside every VAE!).
- **Label-Smoothed Cross-Entropy (#194)**: Blend \`(1 - ε) * NLL(true_class) + ε * mean(-log_probs)\` — numerically stable via \`log_softmax\`!`,
      },
    ],
  },
  {
    id: 'ml-13-practice-dl-llm',
    title: '13 · Hands-On Practice II: Deep Learning, Transformers & RL From Scratch',
    videoUrl: 'https://www.youtube.com/watch?v=ISNdQcPhsts',
    problems: [
      {
        id: 'ml-drill-autograd-neuron',
        title: 'Code: Basic Autograd Engine & Single Neuron Backpropagation',
        difficulty: 'Practice',
        sourceRef: 'Deep-ML #25 & #26 · Karpathy Micrograd',
        links: {
          practice: 'https://www.deep-ml.com/problems/26',
          doc: 'https://www.deep-ml.com/problems/25',
          github: 'https://github.com/karpathy/micrograd',
        },
        studyNote: `## Hands-On Drill: Build a Scalar Reverse-Mode Autograd Engine!
1. Each \`Value\` stores \`data\`, \`grad = 0.0\`, \`_prev\` children, and \`_backward\` closure.
2. On \`loss.backward()\`, run **DFS topological sort** of the DAG, set \`loss.grad = 1.0\`, and call \`v._backward()\` in **reverse topological order**!
3. Always use \`+=\` (not \`=\`) when accumulating gradients so diamond/shared nodes sum properly!`,
      },
      {
        id: 'ml-drill-dense-conv2d',
        title: 'Code: Custom Dense Layer & 2D Convolution Forward Pass',
        difficulty: 'Practice',
        sourceRef: 'Deep-ML #40 & #41 · Core Neural Layers',
        links: {
          practice: 'https://www.deep-ml.com/problems/40',
          doc: 'https://www.deep-ml.com/problems/41',
        },
        studyNote: `## Hands-On Drill: Clean Forward & Backward Layer Interfaces
- **Dense Layer (#40)**: Forward \`Y = X @ W + b\`; Backward \`dW = X.T @ dY\`, \`db = dY.sum(axis=0)\`, \`dX = dY @ W.T\`.
- **Conv2D (#41)**: Pad input symmetrically with zeros, slide \`(K_h, K_w)\` window by \`stride\`, compute exact output dimensions \`(H + 2P - K) // S + 1\`!`,
      },
      {
        id: 'ml-drill-norm-dropout',
        title: 'Code: Batch Normalization (BCHW) & Inverted Dropout Layer',
        difficulty: 'Practice',
        sourceRef: 'Deep-ML #115 & #151 · Normalization & Regularization',
        links: {
          practice: 'https://www.deep-ml.com/problems/115',
          doc: 'https://www.deep-ml.com/problems/151',
        },
        studyNote: `## Hands-On Drill: Exact Axis Reductions & Train/Eval Parity
- **BatchNorm BCHW (#115)**: Reduce mean & variance over axes **\`(0, 2, 3)\`** with \`keepdims=True\` (one stat per channel \`C\`!), normalize \`(x - mean) / sqrt(var + eps)\`, then apply learnable \`gamma * x_hat + beta\`!
- **Inverted Dropout (#151)**: In train mode, mask \`(rand > p) / (1 - p)\`; in eval mode, return \`x\` untouched!`,
      },
      {
        id: 'ml-drill-softmax-ce',
        title: 'Code: Numerically Stable Softmax & Log-Softmax (Log-Sum-Exp)',
        difficulty: 'Practice',
        sourceRef: 'Deep-ML #23 & #39 · Essential Numerical Stability',
        links: {
          practice: 'https://www.deep-ml.com/problems/23',
          doc: 'https://www.deep-ml.com/problems/39',
        },
        studyNote: `## Hands-On Drill: Zero-Overflow Log-Sum-Exp
- Shift logits by \`m = np.max(x, axis=-1, keepdims=True)\` before \`np.exp(x - m)\`!
- **Log-Softmax**: \`(x - m) - np.log(np.sum(np.exp(x - m), axis=-1, keepdims=True))\` — never do \`log(softmax(x))\`!`,
      },
      {
        id: 'ml-drill-lstm',
        title: 'Code: Long Short-Term Memory (LSTM) Cell From Scratch',
        difficulty: 'Practice',
        sourceRef: 'Deep-ML #59 · Chris Olah LSTMs',
        links: {
          practice: 'https://www.deep-ml.com/problems/59',
          article: 'https://colah.github.io/posts/2015-08-Understanding-LSTMs/',
        },
        studyNote: `## Hands-On Drill: Implement All 4 Gates Cleanly
Concatenate \`concat = [h_prev, x_t]\` once, compute \`f, i, o = sigmoid(...)\`, \`c_tilde = tanh(...)\`, update \`c_t = f * c_prev + i * c_tilde\`, \`h_t = o * tanh(c_t)\` across all timesteps \`t = 0..T-1\`!`,
      },
      {
        id: 'ml-drill-self-masked-attn',
        title: 'Code: Scaled Dot-Product Self-Attention & Causal Masked Attention',
        difficulty: 'Practice',
        sourceRef: 'Deep-ML #53 & #107 · Karpathy nanoGPT',
        links: {
          practice: 'https://www.deep-ml.com/problems/53',
          doc: 'https://www.deep-ml.com/problems/107',
          github: 'https://github.com/karpathy/nanoGPT',
        },
        studyNote: `## Hands-On Drill: Core Transformer Building Block
1. Compute \`scores = (Q @ K.T) / sqrt(d_k)\`.
2. Add causal upper-triangular mask (\`np.triu(np.full((T, T), -np.inf), k=1)\`) BEFORE softmax!
3. Apply row-wise stable softmax and multiply by \`V\`! Practice adding a KV-cache parameter next!`,
      },
      {
        id: 'ml-drill-mha-pos',
        title: 'Code: Multi-Head Attention & Positional Encoding / RoPE',
        difficulty: 'Practice',
        sourceRef: 'Deep-ML #94 & #85 · LLMs From Scratch',
        links: {
          practice: 'https://www.deep-ml.com/problems/94',
          doc: 'https://www.deep-ml.com/problems/85',
          github: 'https://github.com/rasbt/LLMs-from-scratch',
        },
        studyNote: `## Hands-On Drill: Multi-Head Tensor Splits & Position Injection
- Split \`(B, T, D) → (B, H, T, d_k)\`, run batched attention per head, transpose back to \`(B, T, D)\`, project with \`W_O\`!
- Bonus extension: Replace sinusoidal positional encoding with **RoPE 2D pair rotation** on \`Q, K\` and upgrade MHA to **GQA**!`,
      },
      {
        id: 'ml-drill-swiglu-ffn',
        title: 'Code: SwiGLU Activation & Pre-Norm Transformer FFN Block',
        difficulty: 'Practice',
        sourceRef: 'Deep-ML #156 & #178 · Modern LLaMA Block',
        links: {
          practice: 'https://www.deep-ml.com/problems/156',
          doc: 'https://www.deep-ml.com/problems/178',
        },
        studyNote: `## Hands-On Drill: Code the Exact Modern LLM FFN
- **SwiGLU (#156)**: \`SiLU(x @ W_gate) * (x @ W_up)\` where \`SiLU(z) = z * sigmoid(z)\`, then project down \`@ W_down\`.
- **Transformer FFN Block (#178)**: Wire \`LayerNorm/RMSNorm → Linear → Activation → Dropout → Linear + Residual\` cleanly!`,
      },
      {
        id: 'ml-drill-sparse-moe',
        title: 'Code: Sparse Mixture of Experts (MoE) Top-K Router & Dispatch',
        difficulty: 'Practice',
        sourceRef: 'Deep-ML #125 · Mixtral / DeepSeekMoE',
        links: {
          practice: 'https://www.deep-ml.com/problems/125',
          youtube: 'https://www.youtube.com/watch?v=UiX8K-xBUpE',
        },
        studyNote: `## Hands-On Drill: Top-K Gating & Expert Combining
Compute router logits \`x @ W_g\`, pick Top-\`K\` indices & softmax-normalized gate weights per token, route tokens ONLY through their selected \`K\` expert MLPs, and accumulate weighted outputs!`,
      },
      {
        id: 'ml-drill-adamw-muon',
        title: 'Code: AdamW, Muon (Newton-Schulz) & Cosine Annealing LR Scheduler',
        difficulty: 'Practice',
        sourceRef: 'Deep-ML #169, #170 & #155 · Modern Optimizers',
        links: {
          practice: 'https://www.deep-ml.com/problems/169',
          doc: 'https://www.deep-ml.com/problems/170',
          article: 'https://www.deep-ml.com/problems/155',
        },
        studyNote: `## Hands-On Drill: Implement Frontier Optimizers Step-by-Step
- **AdamW (#169)**: Update \`m, v\`, apply bias correction \`1 - beta^t\`, apply **decoupled** \`w -= lr * wd * w\` AND adaptive step \`lr * m_hat / (sqrt(v_hat) + eps)\`.
- **Muon (#170)**: Orthogonalize 2D momentum matrix via iterative Newton-Schulz polynomial \`X ← aX + b(X X^T)X + c(X X^T)^2 X\`!`,
      },
      {
        id: 'ml-drill-mixed-ckpt',
        title: 'Code: Mixed Precision Training & Activation (Gradient) Checkpointing',
        difficulty: 'Practice',
        sourceRef: 'Deep-ML #160 & #188 · GPU Training Mechanics',
        links: {
          practice: 'https://www.deep-ml.com/problems/160',
          doc: 'https://www.deep-ml.com/problems/188',
        },
        studyNote: `## Hands-On Drill: Memory-Efficient Training Primitives
- **Mixed Precision (#160)**: Keep FP32 master weights, cast to FP16/BF16 for forward/backward, scale loss up before backward and unscale before gradient clipping & FP32 step!
- **Gradient Checkpointing (#188)**: Save only checkpoint boundary tensors during forward and recompute segment intermediates on demand during backward!`,
      },
      {
        id: 'ml-drill-bellman-reinforce',
        title: 'Code: Bellman Value Iteration, REINFORCE Policy Gradient & UCB Bandits',
        difficulty: 'Practice',
        sourceRef: 'Deep-ML #157, #122 & #162 · RL Foundations Coding',
        links: {
          practice: 'https://www.deep-ml.com/problems/157',
          doc: 'https://www.deep-ml.com/problems/122',
          article: 'https://www.deep-ml.com/problems/162',
        },
        studyNote: `## Hands-On Drill: Value-Based, Policy-Based & Bandit RL
- **Value Iteration (#157)**: Repeatedly apply Bellman backup \`V(s) ← max_a Σ P(s'|s,a)[R + γ V(s')]\` until max delta \`< θ\`.
- **REINFORCE (#122)**: Compute discounted returns \`G_t\` backward from \`T-1 → 0\`, subtract baseline, update policy params along \`∇ log π(a_t|s_t) * A_t\`!`,
      },
    ],
  },
  {
    id: 'ml-14-oral-coding-mocks',
    title: '14 · Rapid-Fire Derivations, Tensor Math & Frontier Lab Mocks',
    videoUrl: 'https://www.youtube.com/watch?v=7xTGNNLPyMI',
    problems: [
      {
        id: 'ml-interview-cheatsheet',
        title: '50 Rapid-Fire ML & LLM Mechanics Questions (Placement to Frontier Labs)',
        difficulty: 'Easy',
        sourceRef: 'CS229 + Karpathy + Frontier Lab Oral Screening Compendium',
        links: {
          github: 'https://github.com/khangich/machine-learning-interview',
          doc: 'https://github.com/alirezadir/Machine-Learning-Interviews',
        },
        studyNote: `## High-Frequency Oral Questions — Test Yourself Before Clicking Pacer!
1. **Why divide attention by \`sqrt(d_k)\`?** (Exact variance proof + softmax Jacobian saturation!)
2. **Why does L1 induce sparsity while L2 doesn't?** (Diamond corners + constant subgradient \`±λ\`!)
3. **Why does Logistic Regression use Cross-Entropy instead of MSE?** (Convexity + vanishing \`σ'(z)\`!)
4. **Why does AdamW beat Adam + L2?** (L2 inside \`g_t\` gets divided by \`sqrt(v̂_t)\`!)
5. **Why can't you use BatchNorm easily in LLMs?** (Variable lengths, small micro-batches, train/eval mismatch!)
6. **Why initialize LoRA \`A ~ N(0, σ^2)\` and \`B = 0\` (not both 0)?** (\`ΔW=0\` at init + avoids \`0\`-gradient saddle!)
7. **Why does FlashAttention stay mathematically exact in \`O(N)\` memory?** (SRAM block tiling + Online Safe Softmax rescaling!)
8. **Why is BF16 preferred over FP16 for LLM training?** (8-bit exponent = FP32 range → no loss scaling!)
9. **How does DPO cancel the intractable partition function \`Z(x)\`?** (Subtracting \`r(x, y_w) - r(x, y_l)\` cancels \`β log Z(x)\`!)
10. **How does GRPO eliminate PPO's Critic network?** (Group-relative normalized rewards across \`G\` rollouts per prompt!)`,
      },
      {
        id: 'ml-tensor-shape-drills',
        title: 'Tensor Shape, Parameter Count & FLOP Counting Drills (LLaMA / MoE / ViT)',
        difficulty: 'Medium',
        sourceRef: 'Google DeepMind Scaling Book · Stanford CS336',
        links: {
          article: 'https://jax-ml.github.io/scaling-book/transformers/',
          github: 'https://github.com/stanford-cs336/spring2025-lectures',
        },
        studyNote: `## Exact Parameter & FLOP Counting Formulas (Zero Guessing!)
For a modern Transformer (\`L\` layers, hidden \`D\`, FFN \`D_ff = (8/3)D\` for SwiGLU or \`4D\` for GELU, vocab \`V\`):
- **MHA Attention params per layer**: \`4 D^2\` (with GQA \`g\` groups: \`(2 + 2/g) D^2\`!).
- **SwiGLU FFN params per layer** (3 matrices: \`W_gate, W_up, W_down\`): \`3 · D · D_ff ≈ 8 D^2\`!
- **Total per Transformer layer**: **\`≈ 12 D^2\`**! (Add \`2 · V · D\` for untied input/output embeddings!).
  - *Quick check (LLaMA-3 8B: \`L=32, D=4096\`)*: \`32 × 12 × 4096^2 ≈ 6.4B\` + untied 128K vocab (\`2 × 128K × 4096 ≈ 1.05B\`) ≈ **~7.5–8B!**
- **FLOPs per token**: Forward ≈ \`2 N\` (every multiply-add on \`N\` params = 2 FLOPs!), Backward ≈ \`4 N\` (wrt activations \`2N\` + wrt weights \`2N\`), **Total training = \`6 N\` FLOPs/token!** (+ attention quadratic \`2 · L · T · D\` at very long \`T\`!).`,
      },
      {
        id: 'ml-mock-1-classical',
        title: 'Timed Mock 1 (Placement / SWE-ML): Classical ML, XGBoost & Math Oral',
        difficulty: 'Practice',
        sourceRef: 'Pacer AI Interactive Oral Examiner · Campus & FAANG ML Bar',
        links: {
          doc: 'https://cs229.stanford.edu/main_notes.pdf',
        },
        studyNote: `## Timed 30-Minute Classical ML & Statistics Oral Mock
Click **Run ML Oral Mock** in Pacer AI to be grilled live on:
- Bias-Variance decomposition & diagnosing train/val learning curves.
- Deriving OLS Normal Equation, Logistic Regression BCE gradient, and L1 vs L2 MAP equivalence.
- Random Forest variance reduction formula vs XGBoost 2nd-order Newton leaf weights.
- Handling 0.1% class imbalance (PR-AUC vs ROC-AUC, threshold tuning, calibration, Group K-Fold)!`,
      },
      {
        id: 'ml-mock-2-dl-backprop',
        title: 'Timed Mock 2 (FAANG ML): Backprop, Norm/AdamW & Live Attention Coding',
        difficulty: 'Practice',
        sourceRef: 'Pacer AI Interactive Technical Screen · Deep Learning Bar',
        links: {
          practice: 'https://www.deep-ml.com/problems/94',
        },
        studyNote: `## Timed 45-Minute Deep Learning Theory + Live Coding Screen
Click **Run ML Oral Mock** in Pacer AI to practice:
- **Part 1 (Oral, 15 min)**: Derive matrix backprop for \`Y = XW\`, explain Xavier vs He init, BatchNorm vs LayerNorm vs RMSNorm, AdamW vs Adam+L2, and Karpathy's 1-batch overfit debugging checklist.
- **Part 2 (Live Code, 30 min)**: Code numerically stable Causal Multi-Head Attention (and upgrade to GQA + KV-Cache) in clean PyTorch with explicit shape annotations!`,
      },
      {
        id: 'ml-mock-3-transformer-llm',
        title: 'Timed Mock 3 (OpenAI / Gemini): RoPE, FlashAttention, MoE & KV-Cache Math',
        difficulty: 'Practice',
        sourceRef: 'Pacer AI Interactive Frontier Screen · OpenAI / DeepMind Bar',
        links: {
          article: 'https://jax-ml.github.io/scaling-book/transformers/',
        },
        studyNote: `## Timed 45-Minute Frontier LLM Mechanics Screen
Click **Run ML Oral Mock** in Pacer AI to face staff-level follow-ups on:
- Proving RoPE's exact relative position property and explaining YaRN long-context scaling.
- Computing exact parameter count, BF16 weights, AdamW training VRAM, and GQA vs DeepSeek MLA KV-cache bytes for a 70B model!
- Deriving FlashAttention's Online Safe Softmax recurrence and Sparse MoE differentiable load-balancing loss!`,
      },
      {
        id: 'ml-mock-4-rl-alignment',
        title: 'Timed Mock 4 (Anthropic / Research): RLHF, PPO vs DPO vs GRPO & Mech Interp',
        difficulty: 'Practice',
        sourceRef: 'Pacer AI Interactive Research Screen · Anthropic / Frontier Alignment Bar',
        links: {
          article: 'https://transformer-circuits.pub/2022/in-context-learning-and-induction-heads/index.html',
        },
        studyNote: `## Timed 45-Minute Alignment, RL & Interpretability Screen
Click **Run ML Oral Mock** in Pacer AI to defend first-principles derivations on:
- Proving why subtracting a baseline in REINFORCE is unbiased and explaining PPO's pessimistic clipped objective.
- Deriving DPO's closed-form \`Z(x)\` cancellation vs GRPO's Critic-free group-normalized verifiable rewards (RLVR) and reward hacking defenses!
- Explaining Induction Heads, Superposition, Sparse Autoencoder (SAE) dictionary learning, and Activation Patching!`,
      },
    ],
  },
];
