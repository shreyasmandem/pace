// Core ML & LLM Mechanics Curriculum — Part 2 (Modules 5–8: Optimization, Vision/Seq, Transformer Mechanics, LLM Efficiency)
// All external URLs and YouTube IDs are 100% free and verified by data-pipeline/verify-mlcore-urls.mjs.

export const MLCORE_PART2 = [
  {
    id: 'ml-05-optimization-generalization',
    title: '05 · Optimization, Loss Functions & Modern Generalization Theory',
    videoUrl: 'https://www.youtube.com/watch?v=IHZwWFHWa-w',
    problems: [
      {
        id: 'ml-sgd-momentum',
        title: 'SGD, Mini-Batch Gradient Noise, Momentum & Nesterov Acceleration',
        difficulty: 'Easy',
        sourceRef: 'Distill: Why Momentum Really Works · 3Blue1Brown Ch. 2',
        links: {
          article: 'https://distill.pub/2017/momentum/',
          youtube: 'https://www.youtube.com/watch?v=IHZwWFHWa-w',
          practice: 'https://www.deep-ml.com/problems/47',
        },
        studyNote: `## Why Mini-Batch SGD + Momentum Beats Full-Batch GD
- **Ill-Conditioned Ravines**: When curvature is steep along one axis and flat along another, vanilla GD oscillates wildly across walls and crawls down the valley.
- **Momentum (\`v_t = β v_{t-1} + g_t; w ← w - η v_t\`)**: Exponential moving average of past gradients cancels opposite oscillations while accelerating consistent downhill directions by \`1 / (1 - β)\` (10× at \`β = 0.9\`)!
- **Nesterov Momentum (NAG)**: Evaluates gradient at the **lookahead position \`w - η β v_{t-1}\`**, braking smoothly before overshooting minima!
- **Implicit Regularization of Mini-Batch Noise**: Stochastic gradient noise naturally kicks parameters out of sharp brittle minima toward **flatter, better-generalizing basins**!`,
      },
      {
        id: 'ml-adaptive-adamw',
        title: 'Adaptive Optimizers: RMSProp, Adam Bias Correction & AdamW Decoupled Decay',
        difficulty: 'Medium',
        sourceRef: 'Adam (2014) · AdamW (Loshchilov & Hutter, 2017)',
        links: {
          doc: 'https://arxiv.org/abs/1711.05101',
          article: 'https://arxiv.org/abs/1412.6980',
          practice: 'https://www.deep-ml.com/problems/169',
        },
        studyNote: `## Exact AdamW Equations (Must Know Cold!)
\`\`\`text
m_t = β1 · m_{t-1} + (1 - β1) · g_t           (1st moment: momentum, β1 = 0.9)
v_t = β2 · v_{t-1} + (1 - β2) · g_t^2         (2nd moment: uncentered variance, β2 = 0.95–0.999)
m̂_t = m_t / (1 - β1^t),   v̂_t = v_t / (1 - β2^t)   (bias correction for zero init!)
w_t = w_{t-1} - η · λ · w_{t-1} - η · m̂_t / (sqrt(v̂_t) + ε)
\`\`\`
### Two Crucial Interview Questions
1. **Why is bias correction needed?** Because \`m_0 = v_0 = 0\`, at step \`t=1\` \`v_1 = 0.001 g_1^2\` is tiny unless divided by \`(1 - 0.999^1)\`!
2. **Why Adam + L2 != AdamW?** Putting \`λw\` inside \`g_t\` causes L2 decay to get **divided by \`sqrt(v̂_t)\`**, so weights with large gradients get almost NO regularization! **AdamW decouples weight decay** cleanly — standard across every modern Transformer! *(Note: in LLMs, \`β2 = 0.95\` adapts faster to spikes than \`0.999\`!)*`,
      },
      {
        id: 'ml-muon-second-order',
        title: 'Frontier Optimizers: Muon (Newton-Schulz Orthogonalization) & 2nd-Order Intuition',
        difficulty: 'Hard',
        sourceRef: 'Deep-ML #170 & #172 · Frontier LLM Optimization',
        links: {
          practice: 'https://www.deep-ml.com/problems/170',
          doc: 'https://www.deep-ml.com/problems/172',
        },
        studyNote: `## Going Beyond Elementwise Adaptive Updates (2025/2026 Frontier!)
- **Newton's Method**: Uses exact inverse Hessian \`w ← w - H^-1 g\` (quadratic convergence, zero ravine zig-zag!), **but storing & inverting \`N × N\` Hessian is \`O(N^3)\` — impossible for \`N = 10^10\`!**
- **AdamW** approximates only the *diagonal* of \`H\`.
- **Muon (MomentUm Orthogonalized by Newton-Schulz)**:
  - For 2D weight matrices (Attention & MLP projections), gradient updates are often low-rank and dominated by a few huge singular directions!
  - Muon computes momentum matrix \`M\` and **orthogonalizes it** (\`U V^T\`, forcing all singular values to ~1) efficiently in **BF16 via 5 Newton-Schulz matrix-multiply iterations** — zero SVD needed!
  - Amplifies rare important learning directions, cutting compute-to-target-loss by ~20–35% on Transformers (paired with AdamW for 1D biases/norms/embeddings)!`,
      },
      {
        id: 'ml-lr-schedules',
        title: 'Learning Rate Schedules: Warmup, Cosine Decay, WSD & Critical Batch Size',
        difficulty: 'Medium',
        sourceRef: 'Deep-ML #155 · Scaling & Optimization Dynamics',
        links: {
          practice: 'https://www.deep-ml.com/problems/155',
          doc: 'https://d2l.ai/',
        },
        studyNote: `## Controlling Step Sizes Across Training
1. **Linear Warmup (First 1–5% of steps)**: At step 0, Adam's \`v_t\` variance estimates are noisy and random weights produce huge outlier gradients → ramping \`lr: 0 → lr_max\` prevents early divergence & attention collapse!
2. **Cosine Annealing**: Decays smoothly from \`lr_max\` down to \`0.1 × lr_max\` — big steps explore basins early, small steps settle cleanly into deep valleys!
3. **WSD (Warmup → Stable → Decay)**: Modern frontier favorite! Keeps LR constant at plateau indefinitely so you can branch off a short rapid **Cooldown/Decay** phase (annealing on high-quality math/code data!) at **any** token horizon without knowing total tokens upfront!
4. **Batch Size Scaling**: Doubling batch size cuts gradient variance by 2× (linear/sqrt LR scaling works ONLY up to the **Critical Batch Size \`B_crit\`**; past \`B_crit\`, larger batches waste FLOPs with diminishing returns!).`,
      },
      {
        id: 'ml-loss-functions-deep',
        title: 'Deep Loss Taxonomy: Cross-Entropy, Focal, Huber & InfoNCE Contrastive',
        difficulty: 'Medium',
        sourceRef: 'Lilian Weng Contrastive · Deep-ML Losses',
        links: {
          article: 'https://lilianweng.github.io/posts/2021-05-31-contrastive/',
          practice: 'https://www.deep-ml.com/problems/192',
        },
        studyNote: `## Matching Loss Functions to Geometry & Noise
- **MSE vs MAE vs Huber (\`δ\`)**: MSE = Gaussian noise (sensitive to outliers); MAE = Laplace noise (median, non-differentiable at 0); **Huber** blends smooth quadratic MSE near 0 with outlier-proof linear MAE beyond \`|e| > δ\`!
- **Focal Loss**: \`-(1 - p_t)^γ log(p_t)\` (typically \`γ = 2\`). Multiplies easy well-classified background negatives (\`p_t = 0.99 → (0.01)^2 = 0.0001\`) by near-zero so gradients focus exclusively on hard misclassified examples!
- **InfoNCE / NT-Xent Contrastive Loss**:
  \`L = -log( exp(sim(q, k^+) / τ) / Σ_j exp(sim(q, k_j) / τ) )\`
  - **Temperature \`τ\`** (e.g., \`0.05–0.07\`): Controls hardness! Small \`τ\` puts huge gradient weight on the **hardest negatives**; too small causes collapse if false negatives exist!`,
      },
      {
        id: 'ml-double-descent',
        title: 'Modern Generalization: Classical U-Curve vs Deep Double Descent',
        difficulty: 'Hard',
        sourceRef: 'Deep Double Descent (OpenAI, 2019) · Welch Labs',
        links: {
          doc: 'https://arxiv.org/abs/1912.02292',
          youtube: 'https://www.youtube.com/watch?v=z64a7USuGX0',
        },
        studyNote: `## Why 100-Billion-Parameter Models Don't Overfit Horribly!
- **Classical Regime**: As capacity increases, test error goes down then spikes up as model fits noise.
- **Interpolation Threshold (\`Params ≈ Effective Data\`)**: Test error **PEAKS sharply** right where the model has barely enough capacity to memorize 100% of training data (forced to contort wildly to hit every noisy label!).
- **Modern Over-Parameterized Regime (\`Params >> Data\`)**: Past the threshold, infinitely many solutions achieve 0 train loss — and **SGD's implicit bias** selects the **smoothest, minimum-norm interpolating solution**, causing test error to **drop a SECOND time** below the classical minimum!
- **Interview Insight**: Explains both **model-wise** AND **epoch-wise** double descent (and why early stopping matters most right at the interpolation threshold!).`,
      },
      {
        id: 'ml-grokking-scaling',
        title: 'Grokking, Neural Scaling Laws & μP (Maximal Update Parameterization)',
        difficulty: 'Hard',
        sourceRef: 'Grokking (OpenAI, 2022) · Chinchilla · Lilian Weng Scaling Laws',
        links: {
          doc: 'https://arxiv.org/abs/2201.02177',
          article: 'https://lilianweng.github.io/posts/2026-06-24-scaling-laws/',
          youtube: 'https://www.youtube.com/watch?v=IHikLL8ULa4',
        },
        studyNote: `## Surprising Phase Transitions & Transferring Hyperparameters to 100B Scale
- **Grokking**: On algorithmic tasks (e.g., modular addition), a Transformer first **memorizes** training pairs (100% train, 0% val), then after 10×–100× more steps under **weight decay**, suddenly snaps to **100% validation accuracy**! *Mechanism*: Weight decay penalizes high-norm memorization circuits until a simpler, lower-norm generalizing Fourier/algorithmic circuit wins!
- **Chinchilla Scaling Law**: \`L(N, D) = E + A / N^α + B / D^β\` (\`E ≈ 1.69\` = irreducible entropy of natural language!).
- **μP (Maximal Update Parameterization)**: Under standard parameterization, optimal LR shrinks unpredictably as model width grows (too expensive to sweep at 70B!). **μP** scales per-layer init & LR precisely with width \`1/width\` so the exact optimal LR tuned on a **40M proxy model transfers zero-shot to a 100B run**!`,
      },
    ],
  },
  {
    id: 'ml-06-vision-sequence-repr',
    title: '06 · CNNs, Sequence Models & Representation Learning',
    videoUrl: 'https://www.youtube.com/watch?v=YCzL96nL7j0',
    problems: [
      {
        id: 'ml-cnn-mechanics',
        title: 'CNN Mechanics: Output Shape Formula, Receptive Fields & Depthwise Convolutions',
        difficulty: 'Easy',
        sourceRef: 'Deep Learning Book Ch. 9 · Deep-ML #41',
        links: {
          youtube: 'https://www.youtube.com/watch?v=QzY57FaENXg',
          practice: 'https://www.deep-ml.com/problems/41',
          doc: 'https://d2l.ai/',
        },
        studyNote: `## Exact Convolution Shape & Parameter Formulas
- **Output Spatial Size**: \`H_out = floor((H_in + 2P - K) / S) + 1\` (with dilation \`D\`: replace \`K\` with \`D(K-1) + 1\`).
- **Parameters per Conv2D Layer**: \`(K_h × K_w × C_in + 1) × C_out\` — completely **independent of image resolution \`H × W\`** thanks to **weight sharing** (translation equivariance + local inductive bias)!
- **Why Two \`3×3\` Convs Beat One \`5×5\` Conv (VGG Insight)**: Same \`5×5\` effective receptive field, **28% fewer parameters** (\`18 C^2\` vs \`25 C^2\`), and an extra non-linearity!
- **Depthwise Separable Conv (MobileNet)**: Splits spatial \`3×3\` per-channel conv + pointwise \`1×1\` channel mixing → **8×–9× fewer FLOPs!**`,
      },
      {
        id: 'ml-resnet-vit',
        title: 'Vision Architectures: ResNet Inductive Bias vs Vision Transformer (ViT)',
        difficulty: 'Medium',
        sourceRef: 'ResNet (2015) · ViT (Dosovitskiy et al., 2020)',
        links: {
          youtube: 'https://www.youtube.com/watch?v=TrdevFK_am4',
          doc: 'https://arxiv.org/abs/2010.11929',
        },
        studyNote: `## Inductive Bias vs Data Scaling Trade-Off
- **CNNs (ResNet)**: Hard-coded **locality & translation equivariance** → data-efficient on small/medium datasets (<1M images), limited global receptive field in early layers.
- **Vision Transformer (ViT)**: Slices image \`(H, W, 3)\` into \`N = (H/P)(W/P)\` patches (e.g. \`16×16\`), applies 1 linear patch projection (= Conv2D with \`kernel=stride=16\`!), adds learned 2D/RoPE positional embeddings + optional \`[CLS]\` token, and runs pure global self-attention!
  - **Weak inductive bias**: Underperforms ResNet on small ImageNet-1K without strong augmentation/pretraining, **but crushes CNNs when scaled to 100M+ image-text pairs (CLIP/SigLIP)** and unifies seamlessly with LLMs!`,
      },
      {
        id: 'ml-rnn-bptt',
        title: 'Recurrent Neural Networks (RNNs) & BPTT Vanishing Gradient Math',
        difficulty: 'Easy',
        sourceRef: 'Deep Learning Book Ch. 10 · Deep-ML #54',
        links: {
          doc: 'https://www.deeplearningbook.org/',
          practice: 'https://www.deep-ml.com/problems/54',
        },
        studyNote: `## Why Vanilla RNNs Cannot Remember Long Context
Recurrence: \`h_t = tanh(W_hh h_{t-1} + W_xh x_t + b)\`.
- **BPTT (Backpropagation Through Time)**: Gradient from step \`T\` back to step \`1\` multiplies the **exact same matrix \`W_hh\` \`(T - 1)\` times**:
  \`∂h_T / ∂h_1 = Π_{t=2..T} diag(1 - h_t^2) · W_hh\`
- If largest singular value \`σ_max(W_hh) < 1\` → **vanishes exponentially** (forgets anything >15 tokens ago!).
- If \`σ_max(W_hh) > 1\` → **explodes exponentially** (fixed only partially by gradient clipping!).
- **Secondary Fatal Flaw**: Strictly **sequential** across time \`T\` — cannot parallelize training across GPUs like Transformers!`,
      },
      {
        id: 'ml-lstm-gru',
        title: 'Gated Sequence Models: LSTM Cell-State Highway vs GRU',
        difficulty: 'Medium',
        sourceRef: 'Chris Olah: Understanding LSTMs · StatQuest LSTM',
        links: {
          article: 'https://colah.github.io/posts/2015-08-Understanding-LSTMs/',
          youtube: 'https://www.youtube.com/watch?v=YCzL96nL7j0',
          practice: 'https://www.deep-ml.com/problems/59',
        },
        studyNote: `## How LSTM Fixed Vanishing Gradients Before Transformers
Introduces an **additive Cell State \`c_t\`** (the temporal equivalent of a ResNet skip connection!) controlled by 3 sigmoid gates:
\`\`\`text
Forget Gate: f_t = σ(W_f [h_{t-1}, x_t])    (what fraction of old memory to keep)
Input Gate:  i_t = σ(W_i [h_{t-1}, x_t])    (what new candidate c̃_t to write)
Cell Update: c_t = f_t ⊙ c_{t-1} + i_t ⊙ tanh(W_c [h_{t-1}, x_t])
Output Gate: o_t = σ(W_o [h_{t-1}, x_t]);   h_t = o_t ⊙ tanh(c_t)
\`\`\`
- Because \`∂c_t / ∂c_{t-1} = f_t\` (no repeated \`W_hh\` matrix multiplication!), setting \`f_t ≈ 1\` preserves gradients over hundreds of steps!
- **GRU**: Merges cell & hidden state into 1 vector with only **2 gates (Reset & Update)** → ~25% fewer params, comparable accuracy! Still sequential (\`O(T)\`), which is why Transformers took over!`,
      },
      {
        id: 'ml-seq2seq-bahdanau',
        title: 'Seq2Seq Bottleneck & Bahdanau (Additive) vs Luong (Multiplicative) Attention',
        difficulty: 'Medium',
        sourceRef: 'Bahdanau et al. (2014) · Dive into Deep Learning',
        links: {
          doc: 'https://arxiv.org/abs/1409.0473',
          article: 'https://d2l.ai/',
        },
        studyNote: `## The Exact Motivation That Invented Modern Attention
- **Early Seq2Seq Flaw**: Encoder squeezed an entire 100-word sentence into **ONE fixed-size vector \`h_T\`** → translation quality collapsed on long sentences!
- **Bahdanau Attention (2014)**: Let the decoder peek directly at **ALL encoder hidden states \`{h_1, ..., h_T}\`** at every output step via learned alignment weights!
  - **Additive (Bahdanau)**: \`e_ij = v^T tanh(W_s s_{i-1} + W_h h_j)\`.
  - **Multiplicative / Dot-Product (Luong → Vaswani Transformer)**: \`e_ij = s_i^T W h_j\` — runs as a single blazing-fast GPU matrix multiply!
- **Next Leap (2017)**: Vaswani et al. noticed if attention connects every token to every other token directly in \`O(1)\` path length, **you can delete the RNN completely!**`,
      },
      {
        id: 'ml-word2vec-tfidf',
        title: 'From TF-IDF to Distributed Embeddings: Word2Vec & Negative Sampling',
        difficulty: 'Easy',
        sourceRef: 'Word2Vec (Mikolov, 2013) · Jay Alammar · StatQuest',
        links: {
          article: 'https://jalammar.github.io/illustrated-word2vec/',
          youtube: 'https://www.youtube.com/watch?v=viZrOnJclY0',
          doc: 'https://arxiv.org/abs/1301.3781',
        },
        studyNote: `## Why Dense Embeddings Replaced Sparse Bag-of-Words
- **TF-IDF / BM25**: Sparse \`V\`-dimensional vector weighting local frequency × inverse document rarity \`log(N / df)\`. Orthogonal vectors (\`"car"\` and \`"automobile"\` have 0 dot product!), yet still unbeatable for exact keyword matching!
- **Word2Vec (Distributional Hypothesis: "Words in similar contexts share meaning")**:
  - **Skip-Gram**: Predict surrounding context words from center word (better for rare words!). **CBOW**: Predict center from context average.
  - **Negative Sampling Breakthrough**: Computing full softmax over \`V = 100,000\` words every step is way too slow → turn it into **binary logistic regression** contrasting 1 true neighbor pair against \`K = 5..20\` randomly sampled negative words (\`∝ freq^0.75\`)!
- **Static vs Contextual Limitation**: Word2Vec assigns ONE vector to \`"bank"\` (river vs finance); Transformers compute **dynamic context-dependent vectors**!`,
      },
      {
        id: 'ml-contrastive-clip',
        title: 'Self-Supervised & Contrastive Learning: BERT MLM vs SimCLR vs CLIP',
        difficulty: 'Medium',
        sourceRef: 'CLIP (2021) · Umar Jamil BERT & CLIP · Lilian Weng',
        links: {
          youtube: 'https://www.youtube.com/watch?v=90mGPxR2GgY',
          article: 'https://lilianweng.github.io/posts/2021-05-31-contrastive/',
          doc: 'https://arxiv.org/abs/2103.00020',
        },
        studyNote: `## Learning World-Class Representations Without Manual Labels
1. **Masked Language Modeling (BERT — Bidirectional Encoder)**: Mask 15% of tokens and predict them using **both left & right context** → produces rich bidirectional embeddings for classification, NER, and rerankers (cannot autoregressively generate fluently!).
2. **Causal LM (GPT/LLaMA/Claude — Autoregressive Decoder)**: Predict next token left-to-right → **100% of tokens contribute gradient every step** (vs 15% in BERT!) AND unifies all tasks as generation!
3. **Contrastive Learning (SimCLR / CLIP / Sentence-BERT)**: Pull positive pairs (2 augmented views of an image, or \`(image, caption)\`) together and push \`B - 1\` in-batch negatives apart using symmetric InfoNCE loss — **larger batch size \`B\` = harder negatives = sharper representations!**`,
      },
    ],
  },
  {
    id: 'ml-07-transformer-mechanics',
    title: '07 · Transformer Mechanics: Line-by-Line Math & Tensor Shapes',
    videoUrl: 'https://www.youtube.com/watch?v=bCz4OMemCcA',
    problems: [
      {
        id: 'ml-tokenization-mechanics',
        title: 'Tokenization Mechanics: BPE, WordPiece, Unigram & Embedding Weight Tying',
        difficulty: 'Easy',
        sourceRef: 'Karpathy minbpe · Stanford CS336 Lecture 1',
        links: {
          youtube: 'https://www.youtube.com/watch?v=zduSFxRajkE',
          github: 'https://github.com/karpathy/minbpe',
          doc: 'https://www.youtube.com/watch?v=SQ3fZ1sAqXI',
        },
        studyNote: `## Under the Hood of LLM Tokenizers & Embeddings
- **BPE (Byte-Pair Encoding — GPT/LLaMA/Claude)**: Bottom-up greedy frequency merging starting from 256 raw UTF-8 bytes → guarantees zero \`<UNK>\` on any Unicode/emoji/code byte!
- **WordPiece (BERT)**: Merges pair maximizing likelihood ratio \`count(ab) / (count(a) · count(b))\`.
- **Unigram LM (SentencePiece / T5)**: Top-down — starts with huge vocab and prunes tokens causing smallest corpus likelihood drop.
- **Embedding Matrix & Weight Tying**:
  - Input lookup \`E ∈ R^{V × d}\` maps token ID → vector; Output LM-head \`W_out ∈ R^{d × V}\` projects final hidden state to vocab logits.
  - **Weight Tying (\`W_out = E^T\`)**: Cuts params drastically in small models (e.g. GPT-2 124M saves 38M params!); frontier 70B+ models often **untie** \`E\` and \`W_out\` for extra expressivity since \`V·d\` is a tiny fraction of total params!`,
      },
      {
        id: 'ml-scaled-attention-math',
        title: 'Scaled Dot-Product Attention: Variance Proof, Masking & Softmax Jacobian',
        difficulty: 'Medium',
        sourceRef: 'Attention Is All You Need · 3Blue1Brown Ch. 6 · Umar Jamil',
        links: {
          youtube: 'https://www.youtube.com/watch?v=eMlx5fFNoYc',
          doc: 'https://arxiv.org/abs/1706.03762',
          article: 'https://jalammar.github.io/illustrated-transformer/',
        },
        studyNote: `## Exact Derivation Interviewers Ask on the Whiteboard
$$\\text{Attention}(Q, K, V) = \\text{softmax}\\!\\left(\\frac{QK^\\top}{\\sqrt{d_k}} + M_{\\text{causal}}\\right) V$$

\`\`\`mermaid
flowchart LR
  Q["Q: (B, H, T_q, d_k)"] --> Dot["MatMul QK^T / sqrt(d_k)"]
  K["K: (B, H, T_k, d_k)"] --> Dot
  Dot --> Mask["+ Causal Mask M"]
  Mask --> SM["Softmax (dim=-1)"]
  SM --> Out["MatMul A · V -> (B, H, T_q, d_v)"]
  V["V: (B, H, T_k, d_v)"] --> Out
\`\`\`
1. **Exact Variance Proof for $1 / \\sqrt{d_k}$**:
   Assume $q_i, k_i$ are i.i.d. with mean $0$ and variance $1$:
   $$\\mathrm{Var}(q \\cdot k) = \\sum_{i=1}^{d_k} \\mathrm{Var}(q_i k_i) = \\sum_{i=1}^{d_k} \\mathbb{E}[q_i^2]\\mathbb{E}[k_i^2] = d_k$$
   Standard deviation grows as $\\sqrt{d_k}$ → unscaled dot products hit \`±30\`, pushing softmax to near one-hot where **softmax Jacobian $\\mathrm{diag}(a) - aa^\\top \\approx 0$** (dead gradients!). Dividing by $\\sqrt{d_k}$ restores unit variance!
2. **Softmax Backward Pass (Classic Coding Follow-Up!)**:
   Given upstream $dA$, $dS_i = A_i \\cdot \\left(dA_i - \\sum_j A_j dA_j\\right)$ — clean 1-line vectorized formula!`,
      },
      {
        id: 'ml-mha-tensor-flow',
        title: 'Multi-Head Attention Tensor Flow: Shapes, Subspace Rank & Output Mixing',
        difficulty: 'Medium',
        sourceRef: 'Umar Jamil Transformer From Scratch · Illustrated Transformer',
        links: {
          youtube: 'https://www.youtube.com/watch?v=ISNdQcPhsts',
          article: 'https://jalammar.github.io/illustrated-transformer/',
          practice: 'https://www.deep-ml.com/problems/94',
        },
        studyNote: `## Trace Every Single Tensor Dimension!
Input \`X: (B, T, D)\`, \`H\` heads, \`d_k = D / H\`:
\`\`\`text
1. Fused QKV Projection:  X @ W_qkv         → (B, T, 3D) → split into Q, K, V each (B, T, D)
2. Split Heads & Permute: view(B, T, H, d_k).transpose(1, 2) → (B, H, T, d_k)
3. Batched Attention:     softmax(Q @ K^T / sqrt(d_k)) @ V   → (B, H, T, d_k)
4. Concat Heads:          transpose(1, 2).contiguous().view(B, T, D)
5. Output Mixing:         concat @ W_O                       → (B, T, D)
\`\`\`
### Why \`W_O\` Is Mandatory (Even Though Shapes Already Match!)
Without \`W_O\`, heads would stay siloed in separate \`d_k\` slices — \`W_O\` linearly **mixes information across all \`H\` heads** and projects each head's low-rank result back into the shared residual stream!
**Parameter Count per MHA Layer** (no biases): \`4 × D^2\` (\`W_Q, W_K, W_V, W_O\`)!`,
      },
      {
        id: 'ml-causal-masking',
        title: 'Causal Masking, Teacher Forcing, Exposure Bias & Encoder vs Decoder',
        difficulty: 'Easy',
        sourceRef: 'Illustrated GPT-2 · Karpathy GPT From Scratch',
        links: {
          article: 'https://jalammar.github.io/illustrated-gpt2/',
          youtube: 'https://www.youtube.com/watch?v=kCc8FmEb1nY',
          practice: 'https://www.deep-ml.com/problems/107',
        },
        studyNote: `## How Autoregressive Training Parallelizes Over All \`T\` Tokens
- **Training (Teacher Forcing)**: Feed ground-truth sequence \`[t_0, t_1, ..., t_{T-1}]\`, apply upper-triangular \`-∞\` mask so position \`i\` only attends to \`0..i\`, and compute cross-entropy against shifted targets \`[t_1, t_2, ..., t_T]\` **all in ONE parallel forward pass!**
- **Exposure Bias**: During training, the model always sees clean ground-truth prefix tokens; during inference, it conditions on its **own sampled tokens** — one early slip can snowball! (Mitigated by RL / on-policy post-training!).
- **Why Decoder-Only Won Over Encoder-Decoder (T5) & Encoder-Only (BERT)**: Simpler uniform scaling, 100% token gradient density, seamless KV-cache prefix reuse, and handles classification/translation/coding/chat all via unified prompting!`,
      },
      {
        id: 'ml-positional-rope',
        title: 'Positional Encodings: Sinusoidal, ALiBi & Exact RoPE 2D Rotation Math',
        difficulty: 'Hard',
        sourceRef: 'RoFormer (Su et al., 2021) · LLaMA Architecture',
        links: {
          doc: 'https://arxiv.org/abs/2104.09864',
          youtube: 'https://www.youtube.com/watch?v=Mn_9W1nCFLo',
          practice: 'https://www.deep-ml.com/problems/85',
        },
        studyNote: `## Why Self-Attention Is Permutation-Equivariant — And How RoPE Solves It
Without positional info, attention treats \`"dog bites man"\` and \`"man bites dog"\` as identical sets!
1. **Absolute Sinusoidal / Learned**: Added to input embeddings (\`x + p_m\`). Struggles to extrapolate beyond max training length \`L_train\`.
2. **ALiBi**: Adds linear negative slope penalty \`-m_h · |i - j|\` straight to attention logits — simple & strong length extrapolation, slightly weaker long-range sharp recall.
3. **RoPE (Rotary Position Embedding — Industry Standard!)**:
   - Pairs adjacent features \`(x_{2i}, x_{2i+1})\` of **\`Q\` and \`K\` ONLY** (NOT \`V\`!) and rotates pair \`i\` at position \`m\` by angle \`m · θ_i\`, where \`θ_i = base^(-2i / d_k)\`!
   - **Exact Relative Property**: \`(R_m q)^T (R_n k) = q^T R_m^T R_n k = q^T R_{n - m} k\` — dot product depends **EXACTLY on relative offset \`(n - m)\`!**
   - Low indices rotate fast (local syntax); high indices rotate slow (long-distance structure)!`,
      },
      {
        id: 'ml-gqa-mla-math',
        title: 'Attention Variants: MHA vs MQA vs GQA vs DeepSeek MLA Math',
        difficulty: 'Hard',
        sourceRef: 'GQA (2023) · DeepSeek-V3 MLA (2024)',
        links: {
          doc: 'https://arxiv.org/abs/2305.13245',
          article: 'https://arxiv.org/abs/2412.19437',
          youtube: 'https://www.youtube.com/watch?v=oM4VmoabDAI',
        },
        studyNote: `## Comparing KV-Cache Footprints Across Frontier Architectures
| Variant | KV Heads | KV Cache Size Ratio | Quality vs MHA | Used In |
|---|---|---|---|---|
| **MHA** | \`H\` (= \`H_q\`) | \`1.0×\` (baseline) | Baseline | GPT-3, LLaMA 1 |
| **MQA** | \`1\` | \`1/H\` (e.g., 64× smaller!) | Slight degradation | PaLM, Falcon |
| **GQA** | \`G\` (e.g., \`8\`) | \`G/H\` (e.g., **8× smaller!**) | Virtually identical! | LLaMA 3, Qwen, Mistral, Gemma |
| **MLA (DeepSeek)** | Low-rank latent \`c_KV\` (\`d_c ≈ 512\`) + decoupled RoPE \`k_R\` | **~15×–20× smaller!** | **Matches/beats MHA!** | DeepSeek-V2 / V3 / R1 |

### The Algebraic Absorption Trick in MLA
Because \`q^T (W_{UK} c_KV) = (q^T W_{UK}) c_KV\`, DeepSeek absorbs the up-projection \`W_{UK}\` directly into \`W_Q\` at inference time — never materializing full multi-head \`K\` or \`V\` matrices in HBM! *(Separate small decoupled RoPE vector handles position so RoPE doesn't block matrix absorption!)*`,
      },
      {
        id: 'ml-prenorm-ffn-memory',
        title: 'Pre-Norm vs Post-Norm, Residual Stream & FFN as Key-Value Memory',
        difficulty: 'Medium',
        sourceRef: '3Blue1Brown Ch. 7 · Transformer Circuits · Geva et al.',
        links: {
          youtube: 'https://www.youtube.com/watch?v=9-Jl0dxWQs8',
          article: 'https://transformer-circuits.pub/2021/framework/index.html',
          practice: 'https://www.deep-ml.com/problems/178',
        },
        studyNote: `## What Attention and FFN Actually Do Inside a Transformer!
- **Attention** = **Information Routing** (*moves information BETWEEN token positions*).
- **FFN / MLP** (\`~2/3\` of all model parameters!) = **Knowledge Storage & Computation** (*processes information WITHIN each token independently!*).
  - Mechanistic view (Geva et al. / 3Blue1Brown Ch. 7): First matrix \`W_up\` matches input patterns (**Keys**), activation gates matches, and \`W_down\` writes factual associations (**Values**) back into the residual stream (*"Michael Jordan" → "basketball"*!).
- **Pre-Norm (\`x + Sublayer(Norm(x))\`) vs Post-Norm (\`Norm(x + Sublayer(x))\`)**:
  - Post-Norm forces gradients through LayerNorm on every skip path → unstable without careful warmup!
  - Pre-Norm keeps a **pure unscaled identity highway** from layer 0 to layer \`L\` → trains stably at 100+ layers (requires 1 final Norm before the LM-head!).`,
      },
      {
        id: 'ml-kv-cache-mechanics',
        title: 'KV-Cache Mechanics: Exact Tensor Shapes, FLOPs Savings & Memory Math',
        difficulty: 'Medium',
        sourceRef: 'LLaMA KV-Cache Walkthrough · Google Scaling Book',
        links: {
          youtube: 'https://www.youtube.com/watch?v=Mn_9W1nCFLo',
          article: 'https://jax-ml.github.io/scaling-book/inference/',
        },
        studyNote: `## Why Generation Without KV-Cache Is \`O(T^3)\` — And How Caching Fixes It!
Generating token \`t\` ONLY requires the single new query vector \`q_t (B, H, 1, d_k)\` attending against ALL prior keys \`K_{1..t}\` and values \`V_{1..t}\`!
- **Without KV-Cache**: Recomputes \`K, V\` for all \`1..t-1\` previous tokens at EVERY decode step → \`O(T^2)\` wasted projections and \`O(T^3)\` total attention work!
- **With KV-Cache**:
  1. **Prefill** (prompt length \`P\`): Compute \`K, V\` for all \`P\` tokens in parallel; save into cache \`(B, H_kv, P, d_k)\`.
  2. **Decode step \`t\`**: Feed ONLY **1 new token** \`(B, 1, D)\`, compute \`q_t, k_t, v_t\`, append \`k_t, v_t\` to cache, run \`softmax(q_t @ K_cache^T / sqrt(d_k)) @ V_cache\`!
- **Exact Formula**: \`KV_bytes = 2 × n_layers × n_kv_heads × d_head × seq_len × batch × bytes_per_elem\`.
  - **Example (8B LLaMA-3: 32L, 8 KV heads, d=128, BF16)**: \`2 × 32 × 8 × 128 × 2 = 131 KB / token\` → **16.4 GB for 128K context!**`,
      },
      {
        id: 'ml-long-context-mechanics',
        title: 'Context Extrapolation Mechanics: RoPE Base Scaling, YaRN & Sliding Window',
        difficulty: 'Hard',
        sourceRef: 'RoPE / YaRN · Mixtral Sliding Window Attention',
        links: {
          youtube: 'https://www.youtube.com/watch?v=UiX8K-xBUpE',
          doc: 'https://arxiv.org/abs/2104.09864',
        },
        studyNote: `## Why Models Fail Beyond Training Length — And Exact Mathematical Fixes
1. **Position Interpolation (PI)**: Scales position index \`m → m · (L_train / L_target)\` linearly — squeezes all dimensions equally, blurring high-frequency local token precision!
2. **NTK-Aware & YaRN Scaling**: Increases RoPE base \`θ\` (e.g., \`10,000 → 500,000\`), keeping **high-frequency local dimensions untouched** while interpolating **low-frequency global dimensions** + small attention temperature rescale \`sqrt(t)\`!
3. **Sliding Window Attention (SWA — Mistral / Gemma 2)**: Each token attends ONLY to the last \`W = 4,096\` tokens → **bounded \`O(W)\` KV-cache!** Across \`L\` stacked layers, effective receptive field still grows to \`L × W\` (e.g., \`32 × 4K = 128K\`!) — best paired with periodic 1-in-4 full global attention layers!`,
      },
    ],
  },
  {
    id: 'ml-08-llm-efficiency-mechanics',
    title: '08 · LLM Decoding, Quantization, LoRA, FlashAttention & MoE Mechanics',
    videoUrl: 'https://www.youtube.com/watch?v=zy8ChVd_oTM',
    problems: [
      {
        id: 'ml-decoding-sampling-math',
        title: 'Decoding & Sampling Math: Greedy, Beam Search, Temperature, Top-K, Top-P & Min-P',
        difficulty: 'Easy',
        sourceRef: 'Chip Huyen: Sampling · HuggingFace LLM Course',
        links: {
          article: 'https://huyenchip.com/2024/01/16/sampling.html',
          doc: 'https://huggingface.co/learn/llm-course/chapter1/1',
        },
        studyNote: `## Turning Raw Logits \`z ∈ R^V\` Into Output Tokens
- **Temperature \`T\`**: \`P_i = exp(z_i / T) / Σ exp(z_j / T)\`.
  - \`T → 0\`: Sharpens into Greedy \`argmax\`. \`T = 1\`: Raw model distribution. \`T > 1\`: Flattens distribution (higher entropy/creativity, higher hallucination risk!).
- **Beam Search (Width \`B\`)**: Tracks top-\`B\` highest cumulative log-probability sequences (\`Σ log P(t_i)\`, with length normalization \`/ len^α\` so shorter sequences aren't unfairly favored!). Great for translation/ASR, **causes dull repetition in open-ended chat!**
- **Nucleus Sampling (Top-P)**: Sort probs descending, take smallest prefix summing \`≥ p\`, renormalize.
- **Min-P**: Keep tokens with \`P_i ≥ min_p · max(P)\` — stays crisp when model is 95% confident, stays diverse when 10 tokens tie at 8%!`,
      },
      {
        id: 'ml-perplexity-bits',
        title: 'Language Modeling Metrics: Cross-Entropy, Perplexity & Bits-Per-Byte (BPB)',
        difficulty: 'Easy',
        sourceRef: 'Information Theory for LMs · Karpathy GPT-2',
        links: {
          youtube: 'https://www.youtube.com/watch?v=6ArSys5qHAU',
          article: 'https://colah.github.io/posts/2015-09-Visual-Information/',
        },
        studyNote: `## Exact Relationship Between Loss and Perplexity
\`\`\`text
Perplexity (PPL) = exp( -(1/T) Σ log P(x_t | x_<t) ) = exp( CrossEntropyLoss )
\`\`\`
- **Intuition**: PPL = \`10\` means on average the model is as uncertain as choosing uniformly among **10 equally likely next tokens**! Random guessing over \`V = 50,000\` gives \`PPL = 50,000\`!
- **Crucial Frontier Gotcha (Never Compare Raw Perplexity Across Different Tokenizers!)**:
  - A character-level tokenizer has way lower per-token PPL (predicting \`"e"\` after \`"th"\` is easy!) than a 128K BPE tokenizer — even if the BPE model is 10× smarter!
  - **Fair Tokenizer-Agnostic Metric**: **Bits Per Byte (BPB)** = \`(Total_NLL_in_bits) / Total_UTF8_Bytes\`!`,
      },
      {
        id: 'ml-flash-attention-math',
        title: 'FlashAttention Math: Online Safe Softmax Recurrence & IO Complexity',
        difficulty: 'Hard',
        sourceRef: 'FlashAttention-2 (Dao, 2023) · Umar Jamil Triton Derivation',
        links: {
          youtube: 'https://www.youtube.com/watch?v=zy8ChVd_oTM',
          doc: 'https://arxiv.org/abs/2307.08691',
        },
        studyNote: `## Exact Online Softmax Recurrence (How FlashAttention Avoids \`O(N^2)\` HBM!)
Suppose block 1 gave running max \`m_1\`, denominator \`l_1\`, unnormalized output \`O_1\`. Now tile 2 arrives with scores \`S_2\` and values \`V_2\`:
\`\`\`text
m_new = max(m_1, rowmax(S_2))
l_new = exp(m_1 - m_new) · l_1  +  rowsum( exp(S_2 - m_new) )
O_new = exp(m_1 - m_new) · O_1  +  exp(S_2 - m_new) @ V_2
(At very end of all K,V tiles: O_final = O_new / l_new!)
\`\`\`
- **Why It's Exact (Zero Approximation!)**: Rescaling previous partial sums by \`exp(m_old - m_new)\` corrects all prior exponentials mathematically identically to computing global softmax in one pass!
- **HBM IO Complexity**: Standard attention = \`O(N d + N^2)\` HBM accesses; FlashAttention = **\`O(N^2 d^2 / M_SRAM)\`** — up to **10× fewer slow HBM trips!**`,
      },
      {
        id: 'ml-mixed-precision-fp8',
        title: 'Floating-Point Formats (FP32 / FP16 / BF16 / FP8) & Master Weights Math',
        difficulty: 'Hard',
        sourceRef: 'Deep-ML #160 · DeepSeek-V3 FP8 · Google Scaling Book',
        links: {
          practice: 'https://www.deep-ml.com/problems/160',
          article: 'https://jax-ml.github.io/scaling-book/training/',
          doc: 'https://arxiv.org/abs/2412.19437',
        },
        studyNote: `## Bit Anatomy of ML Floating-Point Formats
| Format | Sign | Exponent (Range) | Mantissa (Precision) | Max Value | Key Property |
|---|---|---|---|---|---|
| **FP32** | 1 | 8 bits | 23 bits | \`3.4 × 10^38\` | Optimizer master weights & accumulations |
| **FP16** | 1 | **5 bits** | 10 bits | \`65,504\` | Overflows/underflows easily → **needs dynamic Loss Scaling!** |
| **BF16** | 1 | **8 bits** | 7 bits | \`3.4 × 10^38\` | Same range as FP32 → drop-in stable training! |
| **FP8 E4M3** | 1 | 4 bits | 3 bits | \`448\` | Forward/weights (more precision, needs block scaling!) |
| **FP8 E5M2** | 1 | 5 bits | 2 bits | \`57,344\` | Gradients (wider dynamic range!) |

### Why FP32 Master Weights Are Still Required During BF16 Training
BF16's 7-bit mantissa has relative precision \`~0.8%\`. When \`lr · grad ≈ 1e-4 · w\`, adding it to a BF16 weight **rounds straight back to \`w\` (zero learning!)** — so AdamW updates an **FP32 master copy** and casts down to BF16 for fast Tensor Core matmuls!`,
      },
      {
        id: 'ml-lora-qlora-math',
        title: 'LoRA & QLoRA Math: Low-Rank Hypothesis, Initialization, Scaling & NF4',
        difficulty: 'Medium',
        sourceRef: 'LoRA (2021) · QLoRA (2023) · Umar Jamil',
        links: {
          youtube: 'https://www.youtube.com/watch?v=PXWYUTMt-AU',
          doc: 'https://arxiv.org/abs/2106.09685',
          article: 'https://arxiv.org/abs/2305.14314',
        },
        studyNote: `## Exact Math of Low-Rank Adaptation
Weight update \`W = W_0 + (α / r) · B · A\`, where \`W_0 ∈ R^{d×k}\` is frozen, \`A ∈ R^{r×k}\`, \`B ∈ R^{d×r}\`.
1. **Why \`A ~ N(0, σ^2)\` and \`B = 0\` (and NOT both zero!)?**
   - \`B = 0\` guarantees \`ΔW = 0\` at step 0 (preserves pretrained model cleanly!).
   - If BOTH \`A = 0\` and \`B = 0\`, \`∂L/∂A = B^T · ... = 0\` AND \`∂L/∂B = ... · A^T = 0\` → **saddle point, zero gradient forever!** Having \`A ≠ 0\` gives non-zero gradient to \`B\` on step 1, which then gives non-zero gradient to \`A\` on step 2!
2. **Why \`α / r\` scaling?** Keeps update magnitude roughly invariant when tuning rank \`r\`.
3. **QLoRA NF4 (NormalFloat-4)**: Neural weights follow a zero-mean Gaussian — NF4 spaces its 16 quantization bins at **equal probability quantiles** of \`N(0, 1)\` (information-theoretically optimal 4-bit bins!) + Double Quantization quantizes the quantization constants themselves!`,
      },
      {
        id: 'ml-quantization-math',
        title: 'Quantization Math: Affine vs Symmetric, Calibration, Outliers & AWQ/GPTQ',
        difficulty: 'Hard',
        sourceRef: 'Umar Jamil Quantization · AWQ / GPTQ',
        links: {
          youtube: 'https://www.youtube.com/watch?v=0VdNflU08yA',
          article: 'https://lilianweng.github.io/posts/2023-01-10-inference-optimization/',
        },
        studyNote: `## Exact Mapping Between FP16 and INT8/INT4
- **Symmetric Quantization** (centered around 0): \`q = clip(round(x / s), -127, 127)\`, \`s = max(|x|) / 127\`. Fast (zero-point = 0, no extra cross-terms in matmul!).
- **Asymmetric / Affine**: \`q = clip(round(x / s) + z, 0, 255)\` — better dynamic range for skewed post-ReLU activations.
- **Granularity**: Per-tensor (crude) → Per-channel → **Per-Group (e.g., 128 weights per scale factor)** — slashes error dramatically!
- **Why Outliers Break Naive INT8/INT4**: Emergent huge activation channels (\`|x| > 50\`) blow up scale \`s\`, crushing 99.9% of normal weights into 1–2 bits!
  - **SmoothQuant**: Migrates scale mathematically \`(X · diag(s)^-1)(diag(s) · W)\` from spiky activations into smooth weights!
  - **AWQ**: Scales up the ~1% salient weight channels (identified by activation magnitudes) before INT4 rounding!
  - **GPTQ**: Uses approximate inverse Hessian (Optimal Brain Quantization) to compensate remaining unquantized weights for rounding error!`,
      },
      {
        id: 'ml-sparse-moe-math',
        title: 'Sparse MoE Mechanics: Router Softmax, Auxiliary Balance Loss & Shared Experts',
        difficulty: 'Hard',
        sourceRef: 'Mixtral (2024) · DeepSeekMoE · Deep-ML #125',
        links: {
          youtube: 'https://www.youtube.com/watch?v=UiX8K-xBUpE',
          doc: 'https://arxiv.org/abs/2401.04088',
          practice: 'https://www.deep-ml.com/problems/125',
        },
        studyNote: `## Exact Sparse MoE Forward & Balancing Math
Given token \`x ∈ R^D\`, \`E\` experts, select top-\`K\`:
\`\`\`text
g(x) = TopK_Softmax( x · W_router )        [only K entries non-zero!]
y    = Σ_{i ∈ TopK} g_i(x) · Expert_i(x)   (+ SharedExpert(x) in DeepSeekMoE!)
\`\`\`
- **Auxiliary Load-Balancing Loss (Why It's Differentiable!)**:
  \`L_aux = α · E · Σ_{i=1..E} ( f_i · P_i )\`
  - \`f_i\` = fraction of tokens dispatched to expert \`i\` (non-differentiable indicator).
  - \`P_i\` = average router probability assigned to expert \`i\` (**differentiable!**).
  - Minimized strictly when \`f_i = P_i = 1/E\` (uniform load across all \`E\` experts)!
- **DeepSeek-V3 Upgrade (Aux-Loss-Free Balancing)**: Adds a dynamic bias \`b_i\` *only* to the Top-K selection score (increasing \`b_i\` for underloaded experts, decreasing for overloaded) — zero interference with cross-entropy gradients!`,
      },
      {
        id: 'ml-ssm-mamba-math',
        title: 'State Space Models (S4 / Mamba): Discretization & Selective Parallel Scan',
        difficulty: 'Hard',
        sourceRef: 'Umar Jamil Mamba & S4 · Gu & Dao (2023)',
        links: {
          youtube: 'https://www.youtube.com/watch?v=8Q_tqwpTpVU',
          article: 'https://www.youtube.com/watch?v=iUfUFKQLGBQ',
        },
        studyNote: `## Linear Recurrence With Parallel Training Speed!
- **Continuous Linear State Space**: \`h'(t) = A h(t) + B x(t)\`, \`y(t) = C h(t)\`.
- **Zero-Order Hold (ZOH) Discretization** (step size \`Δ\`):
  \`Ā = exp(Δ A)\`, \`B̄ = (Δ A)^-1 (exp(Δ A) - I) · Δ B\` → discrete recurrence \`h_t = Ā h_{t-1} + B̄ x_t\`!
- **Why Mamba Beat Earlier S4 (Selectivity!)**:
  - S4 kept \`Δ, B, C\` fixed (LTI → couldn't dynamically ignore filler tokens or copy specific keys!).
  - **Mamba** makes \`Δ_t, B_t, C_t\` **input-dependent linear projections of \`x_t\`** (acting like dynamic LSTM input/forget gates!), losing FFT convolution trick — **recovered via Hardware-Aware Associative Parallel Scan in SRAM** in \`O(L)\` time and \`O(1)\` inference state!`,
      },
    ],
  },
];
