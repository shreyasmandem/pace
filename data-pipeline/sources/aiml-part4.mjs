// AI & ML System Design Curriculum — Part 4 (Modules 12–14: Coding Drills, 12 Flagship Case Studies, Frontier Lab Prep & Mocks)
// All external URLs and YouTube IDs are live-verified by data-pipeline/verify-aiml-urls.mjs.

export const AIML_PART4 = [
  {
    id: 'ai-12-hands-on-coding',
    title: '12 · Hands-On ML & Transformer Coding-From-Scratch Drills',
    videoUrl: 'https://www.youtube.com/watch?v=kCc8FmEb1nY',
    problems: [
      {
        id: 'ai-code-softmax-ce',
        title: 'Code: Numerically Stable Softmax & Log-Softmax (Log-Sum-Exp Trick)',
        difficulty: 'Practice',
        sourceRef: 'Deep-ML #23 & #39 · Numerical Stability in Deep Learning',
        links: {
          practice: 'https://www.deep-ml.com/problems/23',
          doc: 'https://www.deep-ml.com/problems/39',
          youtube: 'https://www.youtube.com/watch?v=GlYgs6v2YfU',
        },
        studyNote: `## Classic AI Lab Coding Warm-Up (OpenAI / Anthropic / DeepMind!)
Naive \`exp(x) / sum(exp(x))\` **overflows to \`NaN\`** as soon as any logit exceeds ~88 (FP32) or ~11 (FP16)!
- **Log-Sum-Exp Stability Trick**: Subtract \`m = max(x)\` along the softmax axis first:
  \`softmax(x_i) = exp(x_i - m) / sum(exp(x_j - m))\`
  \`log_softmax(x_i) = (x_i - m) - log(sum(exp(x_j - m)))\`
- **Why \`log_softmax\` + NLL Beats \`log(softmax(x))\`**: Avoids catastrophic underflow when probabilities approach \`0\` (\`log(0) = -inf\`)!
- Practice implementing both vectorized in NumPy/PyTorch with \`keepdims=True\` and verify the backward Jacobian cleanly!`,
      },
      {
        id: 'ai-code-self-attention',
        title: 'Code: Scaled Dot-Product Self-Attention & Causal Masking From Scratch',
        difficulty: 'Practice',
        sourceRef: 'Deep-ML #53 & #107 · Karpathy nanoGPT',
        links: {
          practice: 'https://www.deep-ml.com/problems/53',
          doc: 'https://www.deep-ml.com/problems/107',
          youtube: 'https://www.youtube.com/watch?v=kCc8FmEb1nY',
        },
        studyNote: `## The #1 Most-Asked Live ML Coding Interview Question!
Be able to write Causal Scaled Dot-Product Attention blindfolded in <5 minutes in pure PyTorch/NumPy:
\`\`\`python
# Q, K, V: (B, T, d_k)
scores = (Q @ K.transpose(-2, -1)) / math.sqrt(Q.size(-1))
mask = torch.triu(torch.ones(T, T, device=Q.device, dtype=torch.bool), diagonal=1)
scores = scores.masked_fill(mask, float('-inf'))
attn = torch.softmax(scores, dim=-1)
out = attn @ V
\`\`\`
### Common Interview Follow-Ups
1. Add **Padding Mask** (mask out \`<PAD>\` keys — watch out for all-\`-inf\` rows producing \`NaN\`!).
2. Add **KV-Cache** support: during decode (\`T_q = 1\`), concatenate new \`K, V\` onto cached \`past_k, past_v\` (shape \`(B, T_past + 1, d_k)\`) and skip the causal mask!`,
      },
      {
        id: 'ai-code-mha',
        title: 'Code: Multi-Head Attention (MHA) & Grouped-Query Attention (GQA)',
        difficulty: 'Practice',
        sourceRef: 'Deep-ML #94 · Umar Jamil LLaMA 2 From Scratch',
        links: {
          practice: 'https://www.deep-ml.com/problems/94',
          youtube: 'https://www.youtube.com/watch?v=oM4VmoabDAI',
          github: 'https://github.com/rasbt/LLMs-from-scratch',
        },
        studyNote: `## Mastering Tensor Reshaping Without Bugs
- **Single-Projection Trick**: Project \`x (B, T, D)\` via \`W_q, W_k, W_v\`, then reshape + transpose:
  \`(B, T, H, d_k) → transpose(1, 2) → (B, H, T, d_k)\`.
- **Upgrading MHA → GQA (Follow-Up at Frontier Labs!)**:
  - \`Q\` has \`H_q\` heads (\`(B, H_q, T, d_k)\`); \`K, V\` have \`H_kv\` heads (\`(B, H_kv, T, d_k)\`), where \`group = H_q // H_kv\`.
  - Repeat KV heads (\`repeat_interleave(group, dim=1)\` or reshape \`Q\` to \`(B, H_kv, group, T, d_k)\` with zero memory copy!) before dot product!
- Merge heads back cleanly: \`out.transpose(1, 2).contiguous().view(B, T, D)\` followed by \`W_o\`!`,
      },
      {
        id: 'ai-code-pos-swiglu',
        title: 'Code: Positional Encoding / RoPE, SwiGLU & Transformer FFN Block',
        difficulty: 'Practice',
        sourceRef: 'Deep-ML #85, #156 & #178 · Modern Transformer Blocks',
        links: {
          practice: 'https://www.deep-ml.com/problems/156',
          doc: 'https://www.deep-ml.com/problems/178',
          article: 'https://www.deep-ml.com/problems/85',
        },
        studyNote: `## Coding the Modern Pre-Norm Decoder Block
Combine the exact components inside LLaMA 3 / Qwen / Gemma:
1. **RMSNorm**: \`x * torch.rsqrt(x.pow(2).mean(-1, keepdim=True) + eps) * weight\`.
2. **RoPE**: Split even/odd (or halves) of \`q, k\`, apply 2D rotation \`(x1*cos - x2*sin, x1*sin + x2*cos)\` with inverse frequencies \`theta^(-2i/d)\`.
3. **SwiGLU FFN**: \`W_down(F.silu(W_gate(x)) * W_up(x))\`.
4. **Pre-Norm Residual Wiring**:
   \`x = x + attn(norm1(x))\`
   \`x = x + ffn(norm2(x))\`.`,
      },
      {
        id: 'ai-code-sparse-moe',
        title: 'Code: Sparse Mixture of Experts (MoE) Top-K Router & Dispatch',
        difficulty: 'Practice',
        sourceRef: 'Deep-ML #125 · Mixtral / DeepSeekMoE',
        links: {
          practice: 'https://www.deep-ml.com/problems/125',
          youtube: 'https://www.youtube.com/watch?v=UiX8K-xBUpE',
        },
        studyNote: `## Implementing Top-K Sparse MoE Routing Cleanly
1. Router logits: \`logits = gate(x)\` of shape \`(B*T, E)\`.
2. Pick top-\`K\` experts per token: \`topk_vals, topk_idx = torch.topk(logits, K, dim=-1)\`.
3. Normalize routing weights **only across the selected top-K** (\`weights = softmax(topk_vals, dim=-1)\`).
4. Dispatch each token's hidden state to its assigned experts, weight outputs by \`weights\`, and scatter-add back!
- **Bonus Follow-Up**: Add auxiliary **Load-Balancing Loss** (\`E · sum(f_i · P_i)\`, where \`f_i\` = fraction of tokens routed to expert \`i\` and \`P_i\` = mean router probability for expert \`i\`)!`,
      },
      {
        id: 'ai-code-adamw-muon',
        title: 'Code: AdamW & Muon Optimizer Steps + Cosine Annealing LR Scheduler',
        difficulty: 'Practice',
        sourceRef: 'Deep-ML #169, #170 & #155 · Modern Optimizers',
        links: {
          practice: 'https://www.deep-ml.com/problems/169',
          doc: 'https://www.deep-ml.com/problems/170',
          article: 'https://www.deep-ml.com/problems/155',
        },
        studyNote: `## Why Interviewers Test AdamW vs L2-Regularized Adam
- **AdamW** applies weight decay **directly to parameters** (\`w = w - lr * wd * w\`) *separately* from adaptive gradient scaling (\`m_hat / (sqrt(v_hat) + eps)\`)!
- Crucial detail: Don't forget **bias correction** (\`m_hat = m / (1 - beta1^t)\`, \`v_hat = v / (1 - beta2^t)\`) for early steps, and **never apply weight decay** to 1D biases or RMSNorm/LayerNorm gains!
- **Bonus (Deep-ML #170)**: Try implementing **Muon** (Newton-Schulz orthogonalized matrix updates) — huge bonus signal at frontier labs!`,
      },
      {
        id: 'ai-code-mixed-checkpoint',
        title: 'Code: Mixed Precision Training & Activation (Gradient) Checkpointing',
        difficulty: 'Practice',
        sourceRef: 'Deep-ML #160 & #188 · Systems ML Coding',
        links: {
          practice: 'https://www.deep-ml.com/problems/160',
          doc: 'https://www.deep-ml.com/problems/188',
        },
        studyNote: `## Hands-On GPU Memory Engineering Drills
1. **Mixed Precision (Deep-ML #160)**: Forward/backward matmuls in low precision (FP16/BF16), keep **FP32 Master Weights** for tiny optimizer updates (which would underflow/round to 0 in FP16!), and apply dynamic **Loss Scaling** when using FP16 (unneeded for BF16!).
2. **Gradient Checkpointing (Deep-ML #188)**: Discard intermediate activations during forward pass and re-run the forward function inside the backward hook — watch memory drop from \`O(L)\` to \`O(sqrt(L))\` layers!`,
      },
      {
        id: 'ai-code-bpe-gpt',
        title: 'Code: Build a Byte-Level BPE Tokenizer & Mini-GPT Loop (Karpathy Drills)',
        difficulty: 'Practice',
        sourceRef: 'Karpathy minbpe & nanoGPT · Stanford CS336 Assignment 1',
        links: {
          github: 'https://github.com/karpathy/minbpe',
          youtube: 'https://www.youtube.com/watch?v=zduSFxRajkE',
          doc: 'https://github.com/stanford-cs336/assignment1-basics',
        },
        studyNote: `## Two Weekend Projects That Beat 100 Passive Videos!
1. **Byte-Level BPE Tokenizer (~80 lines Python)**:
   - Encode UTF-8 text to integer bytes \`0..255\`.
   - Loop \`num_merges\` times: count adjacent pair frequencies, merge top pair into new token ID \`256 + i\`, store merge table.
   - Implement \`encode()\` (apply earliest learned merge first — NOT most frequent!) and \`decode()\`.
2. **Mini-GPT Training & Generation (~200 lines PyTorch)**:
   - Train a 4-layer causal Transformer on Tiny Shakespeare, verify initial random loss matches \`-ln(1/V)\`, add KV-cache generation, and watch generation speed jump 5×!`,
      },
      {
        id: 'ai-code-reinforce-bandits',
        title: 'Code: Policy Gradient (REINFORCE) & Multi-Armed Bandits (UCB / ε-Greedy)',
        difficulty: 'Practice',
        sourceRef: 'Deep-ML #122, #158 & #162 · RL & Exploration Coding',
        links: {
          practice: 'https://www.deep-ml.com/problems/122',
          doc: 'https://www.deep-ml.com/problems/162',
          article: 'https://www.deep-ml.com/problems/158',
        },
        studyNote: `## The Mathematical Core Behind GRPO, PPO & Exploration Recs
- **REINFORCE Policy Gradient**: \`loss = -mean( log_prob(a_t | s_t) * (G_t - baseline) )\`.
  - Subtracting a **baseline** (group mean reward in GRPO, or Critic \`V(s)\` in PPO!) leaves expected gradient **unbiased** while slashing variance dramatically!
- **Multi-Armed Bandits (UCB & ε-Greedy)**: Practice writing clean online arm selection and incremental reward mean updates (\`Q_new = Q_old + (r - Q_old) / n\`)!`,
      },
      {
        id: 'ai-code-metrics-kl',
        title: 'Code: ML Evaluation Metrics (PR/F1/ROUGE) & KL Divergence From Scratch',
        difficulty: 'Practice',
        sourceRef: 'Deep-ML #77, #152 & #56 · Metrics & Alignment Math',
        links: {
          practice: 'https://www.deep-ml.com/problems/77',
          doc: 'https://www.deep-ml.com/problems/56',
          article: 'https://www.deep-ml.com/problems/152',
        },
        studyNote: `## Coding the Metrics You Cite in System Design
- **Confusion Matrix → Precision, Recall, F1**: Guard against \`0/0\` division cleanly!
- **KL Divergence**: \`KL(P || Q) = sum( P(x) * log(P(x) / Q(x)) )\`.
  - **Asymmetry Matters in RLHF**: **Forward KL** \`KL(P_data || P_model)\` is *mode-covering* (never assigns 0 prob where data exists); **Reverse KL** \`KL(π_θ || π_ref)\` used in RLHF is *mode-seeking* (focuses sharply on high-reward safe modes)!
- **ROUGE-L**: Longest Common Subsequence F1 between candidate & reference summaries.`,
      },
      {
        id: 'ai-code-kmeans-knn',
        title: 'Code: K-Means Clustering & K-Nearest Neighbors (Vector Index Core)',
        difficulty: 'Practice',
        sourceRef: 'Deep-ML #17 & #173 · Foundations of IVF & ANN Search',
        links: {
          practice: 'https://www.deep-ml.com/problems/17',
          doc: 'https://www.deep-ml.com/problems/173',
        },
        studyNote: `## Coding the Building Blocks of Vector Databases (IVF & PQ)
- **K-Means**: Literally builds the coarse Voronoi cells inside **IVF (Inverted File)** vector indexes and sub-vector codebooks inside **Product Quantization (PQ)**! Watch out for empty clusters and use **K-Means++** initialization!
- **Vectorized Cosine / L2 KNN**: Compute full pairwise distance matrix via broadcasting / \`||a - b||^2 = ||a||^2 + ||b||^2 - 2 a·b\` — zero Python loops!`,
      },
    ],
  },
  {
    id: 'ai-13-case-studies-classic-llm',
    title: '13 · Flagship AI & ML System Design Case Studies (Top 12)',
    videoUrl: 'https://www.youtube.com/watch?v=bSvTVREwSNw',
    problems: [
      {
        id: 'ai-case-chatgpt',
        title: 'Design ChatGPT / Claude / Gemini (End-to-End Frontier Chat at 100M+ DAU)',
        difficulty: 'Hard',
        sourceRef: 'Hello Interview · ByteByteGo · Frontier Inference & Streaming',
        links: {
          youtube: 'https://www.youtube.com/watch?v=bSvTVREwSNw',
          article: 'https://www.hellointerview.com/learn/system-design/problem-breakdowns/chatgpt',
          doc: 'https://www.youtube.com/watch?v=KDLfKu1Pgag',
        },
        studyNote: `## Architecture Blueprint: Frontier AI Chat Platform (100M DAU, ~20K Peak QPS)
\`\`\`text
Client ◀═SSE Token Stream═▶ Edge Gateway (Auth, TPM Rate Limit, Input Guardrail)
                                 │
                                 ▼
                       Conversation Service (Postgres/Cassandra History + Context Compaction + Memory)
                                 │
                                 ▼
                   Prefix-Aware Router (Sticky hash on system+prefix → high KV hit rate!)
                                 │
                ┌────────────────┴────────────────┐
                ▼                                 ▼
     Prefill GPU Cluster (Compute-opt) ──RDMA──▶ Decode GPU Cluster (vLLM PagedAttn, FP8, Cont. Batching)
                                                      │
                                      Async Tool Sandbox (Code/Search) + Streaming Output Safety
\`\`\`
### 5 Killer Deep Dives
1. **Multi-Turn Prefix Caching**: Every new user turn resends turns \`1..k-1\`! Sticky-routing the conversation to the GPU node holding its warm **Radix/Paged KV-cache blocks** turns 10-turn prefill from 2s → <100 ms!
2. **Disaggregated Prefill/Decode**: Isolates massive 100K-token PDF uploads from ruining streaming TPOT smoothness for normal chat users!
3. **Extended Thinking + Tool Loops**: Stream structured SSE events (\`thinking_delta\`, \`tool_use\`, \`text_delta\`) with interrupt/cancel propagation straight to the vLLM worker so aborted requests free GPU slots immediately!
4. **Tiered Models & Graceful Degradation**: Under traffic surges, shed free-tier traffic smoothly onto smaller distilled models while protecting paid enterprise SLOs!`,
      },
      {
        id: 'ai-case-perplexity',
        title: 'Design Perplexity / AI Answer Engine (Live Search + Hybrid RAG + Inline Citations)',
        difficulty: 'Hard',
        sourceRef: 'Anthropic Contextual Retrieval · Search + RAG Synthesis',
        links: {
          article: 'https://www.anthropic.com/engineering/contextual-retrieval',
          doc: 'https://www.hellointerview.com/learn/system-design/problem-breakdowns/web-crawler',
        },
        studyNote: `## Architecture Blueprint: Real-Time AI Answer Engine (TTFT < 1.2s!)
\`\`\`text
Query ─▶ Fast Intent Router & Query Decomposer (Small 8B model, <80 ms!)
            ├─▶ Parallel Web Search API / Fresh Crawl Index + News/Finance Verticals (~250 ms)
            ├─▶ Live Page Fetcher & Boilerplate Cleaner (parallel HTTP + cached parsed chunks)
            ├─▶ Hybrid Scoring (BM25 + Dense + Fast Cross-Encoder Rerank → Top-8 passages, ~80 ms)
            └─▶ Frontier Synthesis LLM (streams answer with inline [1][2] citations + Claim Grounding!)
\`\`\`
### Key Interview Deep Dives
- **Latency Budgeting**: You only have ~1.2s until first streamed token! Run **query classification, semantic cache check, and fresh web search in parallel**, and cap per-page live fetch timeout at 300 ms (falling back to cached snippets!).
- **Temporal Freshness**: Detect time-sensitive queries (*"today's match score"*, *"latest stock price"*) → bypass semantic cache and boost freshness weight in reranker!
- **Citation Faithfulness**: Post-check or constrain citations to actual retrieved source indices so the model never invents dead URLs or attributes Claim A to Source B!`,
      },
      {
        id: 'ai-case-copilot-coding',
        title: 'Design GitHub Copilot / Cursor / Claude Code (Autocomplete + Repo Indexing + Edits)',
        difficulty: 'Hard',
        sourceRef: 'Anthropic Claude Code · FIM & Speculative Edit Serving',
        links: {
          article: 'https://www.anthropic.com/engineering/claude-code-best-practices',
          doc: 'https://arxiv.org/abs/2211.17192',
        },
        studyNote: `## Two Completely Different Subsystems Under One IDE!
### 1. Inline Tab Autocomplete (Ultra-Low Latency: <150–250 ms!)
- **Model**: Small specialized **FIM (Fill-in-the-Middle)** model (\`<PRE> prefix <SUF> suffix <MID>\`, 3B–14B quantized FP8/INT4)!
- **Context Assembly (Client-Side in <10 ms!)**: Open tabs, recently edited symbols, AST/LSP imports + Jaccard-similar snippets from neighbor files.
- **Latency Tricks**: **Client-side debouncing** (75 ms) + aggressive **prefix caching** + **cancel stale in-flight requests** on every keystroke!

### 2. Agentic Multi-File Chat & Code Editing (High Intelligence!)
- **Repo Indexing**: Incremental Merkle-tree file hashing (sync ONLY changed files!) → AST-aware Tree-sitter chunking (never split a function mid-body!) + Ripgrep/LSP symbol search.
- **Fast Apply / Speculative Decoding**: When editing a 500-line file, 95% of lines are unchanged — **n-gram speculative decoding against the original file** achieves **~5×–10× token throughput** (1,000+ tok/s)!
- **Verification**: Run linter, type-checker, and unit tests in an isolated container sandbox!`,
      },
      {
        id: 'ai-case-enterprise-rag',
        title: 'Design an Enterprise Knowledge Assistant (Strict ACLs + Multi-Tenant RAG + Sync)',
        difficulty: 'Medium',
        sourceRef: 'Enterprise RAG Architecture · Filtered Vector Search & CDC',
        links: {
          article: 'https://www.anthropic.com/engineering/contextual-retrieval',
          doc: 'https://www.hellointerview.com/learn/system-design/deep-dives/vector-databases',
        },
        studyNote: `## Why Enterprise RAG Fails in Interviews If You Forget Permissions (ACLs)!
An intern asking *"What is the CEO's salary?"* MUST NEVER retrieve HR payroll docs even via vector similarity or semantic cache!

### 4 Enterprise Requirements & Exact Solutions
1. **Document-Level Permission Enforcement (Zero Leakage!)**:
   - Store \`allowed_principals\` (user/group IDs synced from Okta/Google Drive/Slack) as metadata on every chunk!
   - **Pre-/Inline-Filter inside Vector + BM25 Search** using the caller's live group bitmap — NEVER filter *after* LLM generation and **never share semantic caches across users with different ACLs!**
2. **Real-Time Incremental Connectors (Freshness)**:
   - Listen to webhooks / CDC changes from Drive, Notion, Slack, Jira → re-chunk, re-embed, and upsert/delete changed docs within minutes (not weekly full re-indexes!).
3. **Tenant Isolation**: Separate namespace/partition per enterprise tenant for GDPR "right to be forgotten" deletion and noisy-neighbor isolation.
4. **Auditability**: Log every retrieved doc ID + user ACL check + inline citations for SOC2 compliance!`,
      },
      {
        id: 'ai-case-customer-agent',
        title: 'Design an Autonomous Customer Support Agent (Tools, Policy & Escalation)',
        difficulty: 'Medium',
        sourceRef: 'Anthropic Building Effective Agents · Production Agent Evals',
        links: {
          article: 'https://www.anthropic.com/engineering/building-effective-agents',
          doc: 'https://www.anthropic.com/engineering/writing-tools-for-agents',
        },
        studyNote: `## Architecture Blueprint: High-Reliability Support Agent (Zero Unauthorized Refunds!)
- **Hybrid Control Architecture**:
  - **Deterministic Policy Engine (Code!)** enforces hard guardrails: refund cap \`<= $50\` auto-approved, \`> $50\` triggers HITL escalation; caller identity verified via auth token (never trust user claiming *"I am user #42"* in chat!).
  - **Agent Loop** uses clean Poka-Yoke tools (\`get_order_status\`, \`check_return_eligibility\`, \`issue_refund(order_id, idempotency_key)\`, \`search_policy_kb\`, \`escalate_to_human(summary)\`).
- **Evaluation & Rollout**:
  - Measure **\`pass^3\` reliability** on synthetic customer personas (angry, ambiguous, prompt-injection attackers!) before live rollout!
  - Start in **Copilot Mode** (drafting replies for human agents to click Approve/Edit — builds massive labeled preference data!) before graduating high-confidence intents to full autonomy!
- **Online Metrics**: Autonomous Resolution Rate, CSAT, Escalation Rate, Policy Violation Rate (must be **<0.05%**!).`,
      },
      {
        id: 'ai-case-llm-serving-platform',
        title: 'Design a Multi-Tenant LLM Inference API (OpenAI / Anthropic API Architecture)',
        difficulty: 'Hard',
        sourceRef: 'vLLM · Google Scaling Book · Frontier Inference Infra',
        links: {
          article: 'https://jax-ml.github.io/scaling-book/inference/',
          doc: 'https://docs.vllm.ai/en/latest/',
          github: 'https://github.com/vllm-project/vllm',
        },
        studyNote: `## Architecture Blueprint: Global Multi-Tenant Model API (100B+ Tokens/Day)
\`\`\`text
API Clients ─▶ Global Anycast Edge ─▶ Regional Control Plane (Auth, Org Quotas, RPM/TPM Token Bucket)
                                            │
                                            ▼
                         Prefix-Cache-Aware Scheduler (Consistent Hash on Prompt Prefix + Load Bound)
                                            │
              ┌─────────────────────────────┴─────────────────────────────┐
              ▼                                                           ▼
   Prefill GPU Pool (TP=8 H100s, FP8, Chunked Prefill)  ══RDMA/InfiniBand══▶  Decode GPU Pool (Large Batch, PagedAttn)
              │                                                           │
              └─────────────────▶ Tiered KV Cache Offload (GPU HBM → Host CPU DRAM → NVMe)
                                                                          │
                                  Async Billing/Usage Metering (Kafka → ClickHouse) + Batch API Spillover Pool
\`\`\`
### 4 Staff-Level Deep Dives
1. **Fairness & Noisy-Neighbor Isolation**: Weighted fair queueing per tenant + priority tiers (Realtime API > Free Tier > 24h Batch API filling idle GPU troughs!).
2. **Tiered KV-Cache Offloading**: When GPU HBM fills, evict cold prompt-cache blocks to **Host CPU RAM / NVMe** instead of recomputing 100K-token prefill from scratch!
3. **Zero-Downtime Model Weight Rollouts**: Blue/green GPU pools + pre-staged Safetensors on local NVMe RAID for <30s cold-start loading.
4. **Accurate Token Billing**: Stream token counts to Kafka with idempotent \`request_id\` so client disconnects mid-stream still bill accurately!`,
      },
      {
        id: 'ai-case-content-moderation',
        title: 'Design Harmful Content Moderation System (Multimodal + Active Learning + HITL)',
        difficulty: 'Medium',
        sourceRef: 'Hello Interview ML · Trust & Safety Systems',
        links: {
          youtube: 'https://www.youtube.com/watch?v=9KUC_nHydZg',
          article: 'https://www.hellointerview.com/learn/ml-system-design/problem-breakdowns/harmful-content',
        },
        studyNote: `## Architecture Blueprint: Content Moderation at Social Scale (500M Posts/Day)
- **Why One Model Isn't Enough**: Needs separate calibrated risk scores across policy categories (CSAM, violence, hate speech, spam, scams) using **Multi-Label Classification** (independent sigmoids, NOT mutually exclusive softmax!).
- **Tiered Latency & Cost Funnel**:
  1. **Instant Hash Match (<5 ms)**: Perceptual Hash (**PDQ / PhotoDNA**) catches known viral harmful media immediately at zero GPU cost!
  2. **Multimodal Fusion Classifier (<50 ms)**: Early/late fusion of Text encoder + Image/Video keyframe ViT + OCR text-in-image + Author reputation/account age features!
  3. **Three Decision Bands**:
     - \`score > T_high\` (ultra-high precision): **Auto-Remove immediately**.
     - \`T_low <= score <= T_high\` (uncertain): **Route to Human Review Queue**, prioritized by **\`score × predicted_virality_views\`** (review posts going viral FIRST!).
     - \`score < T_low\`: Publish normally + re-score if user reports spike!
- **Adversarial Adaptation**: Bad actors mutate spelling/crops constantly → continuous **Active Learning** from human appeals & user reports!`,
      },
      {
        id: 'ai-case-bot-fraud',
        title: 'Design Real-Time Bot & Fraud Detection System (Streaming Features + Graph Signals)',
        difficulty: 'Medium',
        sourceRef: 'Hello Interview ML · Real-Time Fraud & Risk ML',
        links: {
          youtube: 'https://www.youtube.com/watch?v=wI4L11EoW3I',
          article: 'https://www.hellointerview.com/learn/ml-system-design/problem-breakdowns/bot-detection',
        },
        studyNote: `## Architecture Blueprint: Real-Time Risk / Fraud Scoring (<50 ms SLA!)
- **Extreme Class Imbalance**: ~0.1% fraudulent transactions; **asymmetric cost** (missing $5,000 fraud hurts far more than showing 1 extra 2FA challenge, while blocking real users kills conversion!).
- **High-Signal Feature Families**:
  1. **Streaming Velocity Features (Kafka + Flink → Redis)**: \`tx_count_last_5m\`, \`distinct_cards_per_device_1h\`, \`failed_otps_10m\`.
  2. **Behavioral & Device Signals**: Mouse/typing cadence, TLS fingerprint, impossible geo-travel speed (\`5000 km in 10 min\`).
  3. **Graph / Entity-Linkage Features (GNN / Connected Components)**: Shared IP, device fingerprint, or bank account linked to previously banned fraudsters!
- **Modeling & Serving**:
  - **Deterministic Rules Engine** (instant block on stolen cards / velocity breaches) + **GBDT (LightGBM/XGBoost)** for sub-10ms calibrated risk probability + **Step-Up Friction** (\`low → allow\`, \`mid → OTP/3DS\`, \`high → block + review\`)!
- **Delayed Label Handling**: Chargebacks arrive 30–60 days later → pair fast proxy labels (manual review, account takeover reports) with delayed chargeback windows!`,
      },
      {
        id: 'ai-case-semantic-search',
        title: 'Design E-Commerce / Social Semantic Search (Query Understanding + LTR)',
        difficulty: 'Medium',
        sourceRef: 'Eugene Yan Search & Discovery · Learning-to-Rank',
        links: {
          article: 'https://eugeneyan.com/writing/system-design-for-discovery/',
          youtube: 'https://www.youtube.com/watch?v=l38XL9914fs',
        },
        studyNote: `## Architecture Blueprint: Production Search Engine (<100 ms!)
1. **Query Understanding (<15 ms)**:
   - Spell correction, query normalization, **Intent & Entity Extraction** (*"nike running shoes under 5000"* → \`brand=Nike, category=Running Shoes, price<=5000\`), and query expansion for tail queries.
2. **Hybrid Multi-Channel Retrieval (<25 ms)**:
   - **BM25 Inverted Index (Elasticsearch/Vespa)** for exact brand/SKU/filter matches + **Two-Tower Dense Semantic Retrieval** for long/conversational queries (*"gift for coffee lover"*) → Top 1,000 candidates.
3. **Learning-to-Rank (LTR — LambdaMART / Neural Cross-Encoder, <40 ms)**:
   - Combines query-product text relevance, image CLIP match, **personalized user affinity**, conversion rate, shipping speed, rating, and **Position Bias correction**!
   - Loss: **Pairwise / Listwise (LambdaRank)** optimizing **NDCG@10** directly!
4. **Business Re-Ranking**: Sponsored ad slots, out-of-stock demotion, brand diversity, and zero-result fallback relaxation!`,
      },
      {
        id: 'ai-case-eval-platform',
        title: 'Design an Internal Frontier Model Evaluation & Red-Teaming Platform',
        difficulty: 'Hard',
        sourceRef: 'OpenAI Evals · Anthropic Agent Evals · Frontier Lab Infra',
        links: {
          article: 'https://www.anthropic.com/engineering/demystifying-evals-for-ai-agents',
          github: 'https://github.com/openai/evals',
        },
        studyNote: `## A Favorite Anthropic / OpenAI / DeepMind Systems Interview Question!
**Prompt**: *"Design the internal platform that runs 200+ benchmarks & agent evals across every new training checkpoint automatically before release."*

### Core Architecture
1. **Eval Registry & Versioned Datasets**: Immutable, cryptographically hashed benchmark suites (Coding, Math, Safety, Multi-Turn Agents) with **canary strings & strict access controls** to prevent accidental training-set contamination!
2. **Distributed Execution Orchestrator**:
   - Fans out 50,000 prompts across idle inference GPUs (vLLM batch pools) AND thousands of ephemeral **isolated code/browser sandboxes** (Firecracker/Kubernetes) for SWE-bench / tool-use grading!
   - Supports **\`k\` repeated trials** per task (\`pass@k\` & \`pass^k\`) with deterministic seed tracking and **cached checkpoint reuse** so unchanged tasks aren't re-run!
3. **Pluggable Grading Pipeline**: Deterministic verifiers (unit tests, regex, math equivalence) + versioned calibrated LLM judges + human side-by-side Elo arenas!
4. **Statistical Dashboard & Release Gates**: Confidence intervals (paired bootstrap significance tests!), slice breakdowns (language, difficulty, latency/token efficiency), and automated **Release Blocker** alerts on safety/regression drops!`,
      },
      {
        id: 'ai-case-image-gen-service',
        title: 'Design a Scalable Text-to-Image / Video Generation Service (Midjourney / Imagen)',
        difficulty: 'Medium',
        sourceRef: 'Latent Diffusion Serving · Async GPU Queue Architecture',
        links: {
          youtube: 'https://www.youtube.com/watch?v=ZBKpAp_6TGI',
          article: 'https://www.hellointerview.com/learn/system-design/patterns/long-running-tasks',
        },
        studyNote: `## Architecture Blueprint: Async GPU Media Generation
Generating 4 high-res images takes **2–10 seconds** (and video takes **30–120 seconds**) — NEVER block synchronous HTTP threads!
\`\`\`text
Client ─▶ API Server (Auth, Prompt Safety Check, Credits Reserve) ─▶ Job DB (QUEUED) + Kafka/SQS Priority Queue
                                                                          │
                                                                          ▼
                                      GPU Worker Pool (Distilled DiT + TensorRT/FP8 + Prompt Rewrite)
                                           ├─▶ Stream Progress / Low-Res Previews (SSE/WebSocket)
                                           ├─▶ Post-Gen Safety Classifier + Watermark (SynthID/C2PA)
                                           └─▶ Upload to S3 ─▶ CDN URL ─▶ Mark Job COMPLETED + Deduct Credits
\`\`\`
### Key Deep Dives
- **Priority Tiers & Dynamic Batching**: Paid users get dedicated fast-lane queues; group same-resolution requests into dynamic batches on H100s!
- **Prompt Enhancement & Style LoRAs**: Automatically expand terse prompts + hot-swap lightweight style LoRA weights per request without reloading base weights!
- **Idempotent Credit Billing**: Reserve credits on submit, finalize on success, **auto-refund** on safety block or worker crash!`,
      },
      {
        id: 'ai-case-realtime-voice-ai',
        title: 'Design a Real-Time Voice AI Assistant (<300ms Latency, WebRTC & Barge-In)',
        difficulty: 'Hard',
        sourceRef: 'Real-Time Multimodal Streaming · WebRTC + Streaming Pipeline',
        links: {
          article: 'https://huyenchip.com/2023/10/10/multimodal.html',
          doc: 'https://www.hellointerview.com/learn/system-design/patterns/realtime-updates',
        },
        studyNote: `## Architecture Blueprint: Sub-300ms Voice AI (ChatGPT Voice / Gemini Live)
\`\`\`text
User Mic ◀═WebRTC (Opus UDP)═▶ Edge Media Server (LiveKit / SFU, nearest PoP!)
                                      │
          ┌───────────────────────────┴───────────────────────────┐
          ▼ (Cascaded Path)                                       ▼ (Native Speech-to-Speech)
  VAD + Streaming ASR (~80ms) ─▶ Fast LLM TTFT (~120ms)    Single Multimodal Audio-In/Audio-Out GPU
          ─▶ Sentence Chunker ─▶ Streaming TTS (~90ms)            (~220ms end-to-end!)
\`\`\`
### 4 Hard Engineering Problems
1. **End-to-End Latency Budget (<350 ms)**: Co-locate Media SFU, ASR, LLM, and TTS inside the **same regional datacenter** (eliminating cross-region RTT!) and stream phrase-by-phrase (never wait for full LLM response before starting TTS!).
2. **Barge-In (User Interruption)**: Client/Edge VAD detects user speech → sends instant \`INTERRUPT\` control frame → flushes audio jitter buffer, cancels active LLM decode & TTS stream, and trims unspoken assistant text from conversation history so memory stays accurate!
3. **Echo Cancellation & Turn-Taking**: Use acoustic AEC + semantic turn-end classifier so natural pauses (*"Hmm let me think..."*) don't trigger premature bot responses!
4. **Async Tool Calls While Speaking**: Emit natural filler acknowledgment (*"Let me check your booking..."*) while running slow DB/API tool calls in parallel!`,
      },
    ],
  },
  {
    id: 'ai-14-frontier-mocks',
    title: '14 · Frontier AI Lab Loops (Anthropic / OpenAI / Gemini) & Timed Mocks',
    videoUrl: 'https://www.youtube.com/watch?v=7xTGNNLPyMI',
    problems: [
      {
        id: 'ai-lab-loop-guide',
        title: 'Inside Frontier AI Lab Interviews (Anthropic, OpenAI, DeepMind, Meta GenAI)',
        difficulty: 'Easy',
        sourceRef: 'Interview Loop Playbook · Placement & Frontier AI Roles',
        links: {
          article: 'https://huyenchip.com/2025/01/16/ai-engineering-pitfalls.html',
          github: 'https://github.com/chiphuyen/aie-book',
          doc: 'https://github.com/stanford-cs336/spring2025-lectures',
        },
        studyNote: `## What Each Frontier Lab Actually Evaluates (Know Your Target!)
| Round Type | What They Test | How to Stand Out |
|---|---|---|
| **Practical Coding / Systems** | Clean Python/C++/PyTorch under pressure (multi-threaded crawler, KV cache, attention, BPE, streaming parser, debugging concurrency!) | Test edge cases live, write clean modular code, know async/locks & numerical stability |
| **ML / LLM Fundamentals** | Attention math, backprop, RoPE/GQA/MoE, LoRA vs Full FT, RLHF/DPO/GRPO, bias-variance, calibration | Derive from **first principles** (don't just drop buzzwords — explain *why* \`sqrt(d_k)\` or KL penalty exists!) |
| **AI / ML System Design** | E2E architecture: RAG, Agents, RecSys, LLM Serving (vLLM, KV-cache math, prefix caching, evals, safety!) | Do crisp **VRAM / QPS / latency math**, separate offline vs online evals, design for failure modes & guardrails |
| **Research / Debugging Deep Dive** | Diagnose why a training run diverged or why an agent fails in prod | Hypothesis-driven debugging: inspect data first, check gradients/norms, isolate retrieval vs model! |

### Placement-Specific Tip (New Grad / SDE-ML / Applied AI)
Pair **1 strong deployed project** (with real evals, latency measurements, and ablation numbers!) with rock-solid fundamentals from Modules 01–13 — most campus candidates only know API wrapper demos and fail the moment an interviewer asks about KV-cache memory, hybrid search recall, or eval methodology!`,
      },
      {
        id: 'ai-debugging-ml',
        title: 'ML & LLM Production Debugging Playbook: Loss Spikes, Silent Decay & Latency',
        difficulty: 'Medium',
        sourceRef: 'Karpathy Recipe for Training Neural Nets · Production Debugging',
        links: {
          youtube: 'https://www.youtube.com/watch?v=P6sfmUTpUmc',
          article: 'https://huyenchip.com/2022/02/07/data-distribution-shifts-and-monitoring.html',
        },
        studyNote: `## Systematic Debugging Checklists Interviewers Love!
### Scenario A — Training Loss Won't Drop or Explodes to NaN
1. **Sanity-check step 0 loss**: For classification over \`V\` classes, initial loss MUST be \`≈ ln(V)\`! If not, initialization or target labels/masking (\`-100\`) are buggy!
2. **Overfit 1 tiny batch first**: If your model cannot drive loss to ~0 on 8 examples, there's a code bug (detached grad, wrong reshape/transpose, missing \`zero_grad()\`, wrong softmax dim!).
3. **NaN / Loss Spike**: Check for unclipped gradients, bad/corrupt data batch, FP16 overflow (switch to BF16!), missing \`eps\` in RMSNorm/log, or LR too high without warmup!

### Scenario B — Live RAG / RecSys Quality Suddenly Drops (Zero Code Deploys!)
1. Check **upstream data/feature pipeline** first (null spike, schema rename, stale connector sync, broken embedding version mismatch!).
2. Slice metrics by **query type, user segment, country, and device** — global averages hide catastrophic failures on one slice!
3. Inspect **20 raw failed traces** manually before touching prompts or weights!`,
      },
      {
        id: 'ai-mock-1-placement',
        title: 'Timed Mock Drill 1 (Placement / FAANG ML): Design YouTube Recs + Feature Store',
        difficulty: 'Practice',
        sourceRef: 'Pacer AI Interactive Mock · FAANG ML System Design Bar',
        links: {
          article: 'https://www.hellointerview.com/learn/ml-system-design/problem-breakdowns/video-recommendations',
        },
        studyNote: `## Timed 45-Minute FAANG ML Placement Mock (Launch in Pacer AI!)
**Prompt**: *"Design the Home Feed Video Recommendation System for a platform with 500M DAU and 100M videos."*

### Self-Check Rubric
- **Framing & Metrics (10 min)**: Did you avoid raw clicks (clickbait) and define multi-task objectives (Watch Time + Completion + Likes − Dismisses) plus NDCG@K offline & Guardrails online?
- **Data & Features (10 min)**: Did you cover **Feature Store (Feast/Redis)** to prevent training-serving skew, streaming session features via Kafka+Flink, temporal splits, and **Position Bias**?
- **Architecture (15 min)**: Two-Tower Retrieval (InfoNCE + Log-Q correction + HNSW) → Multi-Task MMoE Ranker → Diversity/Freshness Re-Ranker!
- **Cold Start & A/B Testing (10 min)**: Multimodal CLIP embeddings for new videos + exploration bandits + SRM check!
- Click **Run Mock Interview** below to have Pacer interview you turn-by-turn and score you!`,
      },
      {
        id: 'ai-mock-2-applied-ai',
        title: 'Timed Mock Drill 2 (Applied AI): Design Perplexity / Enterprise RAG + Evals',
        difficulty: 'Practice',
        sourceRef: 'Pacer AI Interactive Mock · Applied AI Engineering Bar',
        links: {
          article: 'https://www.anthropic.com/engineering/contextual-retrieval',
        },
        studyNote: `## Timed 45-Minute Applied AI Mock (Perplexity / Enterprise AI Bar!)
**Prompt**: *"Design an Enterprise AI Search & Answer Engine over 50M internal docs (Slack, Drive, Jira, PDFs) with strict per-user permissions, citations, and <1.5s TTFT."*

### Probing Follow-Ups to Nail
1. How do you guarantee **zero unauthorized document leakage** in BOTH vector search and caching?
2. How do you fix broken PDF tables, exact error-code search, and chunks missing document context? (Layout parser + **BM25 + Dense + RRF + Reranker** + **Contextual Retrieval**!)
3. How do you **evaluate** retrieval Recall@K separately from answer faithfulness and hallucination rate in CI before shipping prompt/model updates?
- Click **Run Mock Interview** below to practice live with Pacer AI!`,
      },
      {
        id: 'ai-mock-3-anthropic',
        title: 'Timed Mock Drill 3 (Anthropic / Agents): Design a Coding Agent + Safety & Eval Harness',
        difficulty: 'Practice',
        sourceRef: 'Pacer AI Interactive Mock · Anthropic Agent & Safety Bar',
        links: {
          article: 'https://www.anthropic.com/engineering/building-effective-agents',
        },
        studyNote: `## Timed 45-Minute Anthropic-Style Agent Engineering Mock!
**Prompt**: *"Design an autonomous repository-scale Coding Agent (like Claude Code / SWE-Agent) that fixes GitHub issues, runs tests, and opens PRs safely for 100K developers."*

### Probing Follow-Ups to Nail
1. **Tool & Harness Design**: Why targeted search/edit tools + ripgrep/LSP beat full-file rewrites; how you handle context rot & prompt caching over 40-turn trajectories!
2. **Sandbox & Security**: Defending against **indirect prompt injection** hidden inside a malicious GitHub issue or dependency README (Firecracker microVM, no egress, least-privilege tokens, HITL PR approval)!
3. **Evals & Reliability**: Designing isolated SWE-bench style evaluation environments, grading final state vs rigid tool paths, tracking **\`pass@k\` vs \`pass^k\`**, and preventing reward hacking (agent deleting failing tests)!
- Click **Run Mock Interview** below and ask Pacer to grill you like an Anthropic staff engineer!`,
      },
      {
        id: 'ai-mock-4-openai-deepmind',
        title: 'Timed Mock Drill 4 (OpenAI / DeepMind Infra): Design 100M-DAU LLM Inference Cluster',
        difficulty: 'Practice',
        sourceRef: 'Pacer AI Interactive Mock · OpenAI / DeepMind Systems Bar',
        links: {
          article: 'https://jax-ml.github.io/scaling-book/inference/',
        },
        studyNote: `## Timed 45-Minute OpenAI / DeepMind Inference Systems Mock!
**Prompt**: *"Design the multi-tenant GPU inference serving system for a 70B frontier model serving 10K peak QPS with TTFT < 400ms and TPOT < 35ms."*

### Probing Follow-Ups to Nail
1. **First-Principles Math**: Compute weights VRAM (BF16 vs FP8), **KV-cache bytes/token** (with GQA), single-H100 bandwidth ceiling, and exact H100 count needed!
2. **Core Engine**: Explain **PagedAttention (vLLM)**, **Continuous Batching**, **Prefix Caching** (+ prefix-aware load balancing!), **Chunked Prefill**, and **Prefill-Decode Disaggregation** over RDMA!
3. **Latency & Cost Optimization**: Speculative decoding trade-offs at low vs high batch sizes, FP8 KV-cache quant, multi-tenant TPM rate limiting, and GPU cold-start autoscaling!
- Click **Run Mock Interview** below to run a live Staff-level GPU systems drill with Pacer AI!`,
      },
    ],
  },
];
