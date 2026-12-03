// AI & ML System Design Curriculum — Part 1 (Modules 1–4: Framework, Data/Features, Classical/RecSys, Transformers)
// All external URLs and YouTube IDs are live-verified by data-pipeline/verify-aiml-urls.mjs.

export const AIML_PART1 = [
  {
    id: 'ai-01-ml-framework',
    title: '01 · ML & AI System Design Interview Framework',
    videoUrl: 'https://www.youtube.com/watch?v=7xTGNNLPyMI',
    problems: [
      {
        id: 'ai-interview-framework',
        title: 'The 6-Step ML & AI System Design Interview Framework',
        difficulty: 'Easy',
        sourceRef: 'Designing ML Systems (Chip Huyen) Ch. 1 · Hello Interview ML',
        links: {
          article: 'https://www.hellointerview.com/learn/ml-system-design/in-a-hurry/delivery',
          github: 'https://github.com/chiphuyen/machine-learning-systems-design',
          doc: 'https://developers.google.com/machine-learning/guides/rules-of-ml',
        },
        studyNote: `## The 45-Minute ML / AI System Design Playbook
Unlike backend HLD, ML/AI interviews grade **problem framing, metric alignment, data/feedback loops, evals, and serving trade-offs** just as heavily as infrastructure boxes:

1. **Clarify Product Goal & Constraints (5 min)**:
   - Define the **business objective** (revenue, retention, resolution rate, safety) and constraints (latency budget e.g. \`p99 < 150ms\` or \`TTFT < 400ms\`, privacy, freshness, cost per query).
2. **ML / AI Problem Framing (5 min)**:
   - Translate the product goal into an ML task (retrieval + ranking? binary classification? RAG + tool-calling agent? structured extraction?) and name the **inputs, outputs, and training objective / loss function**.
3. **Metrics — Offline & Online (5 min)**:
   - Tie **offline evals** (NDCG@K, PR-AUC, pass@k, faithfulness) directly to **online business metrics** (CTR, watch time, CSAT) AND **guardrail metrics** (latency, hallucination rate, unsubscribe/abuse rate).
4. **Data, Features & Evals Pipeline (10 min)**:
   - Where do labels come from (implicit clicks vs human annotation vs verifiable tests)? How do you avoid data leakage, selection bias, and training-serving skew?
5. **Model / Architecture & Serving (10 min)**:
   - Start with a **simple baseline** (heuristic / BM25 / GBDT / off-the-shelf frontier API) before proposing complex multi-stage towers, fine-tuning, or custom GPU clusters!
6. **Deep Dives & Failure Modes (10 min)**:
   - Cold start, drift, feedback loops, hallucination mitigation, GPU/KV-cache bottlenecks, and A/B rollout / shadow testing.`,
      },
      {
        id: 'ai-framing-objectives',
        title: 'Problem Framing: Classification, Ranking, Retrieval vs Generation & Losses',
        difficulty: 'Easy',
        sourceRef: 'Designing ML Systems Ch. 6 · Stanford CS229',
        links: {
          youtube: 'https://www.youtube.com/watch?v=GlYgs6v2YfU',
          article: 'https://www.hellointerview.com/learn/ml-system-design/in-a-hurry/introduction',
          github: 'https://github.com/khangich/machine-learning-interview',
        },
        studyNote: `## Mapping Business Problems to ML Tasks & Loss Functions
| Task | Output | Canonical Loss | When to Choose |
|---|---|---|---|
| **Binary Classification** | Probability \`p ∈ [0,1]\` | Binary Cross-Entropy (Log Loss) | Fraud, spam, ads CTR, toxic content |
| **Multi-Label** | Independent probs per tag | Sum of BCE (Sigmoid per class) | Video tags, multi-category moderation (NOT Softmax!) |
| **Pointwise / Pairwise / Listwise Ranking** | Relevance score / order | BCE / BPR / LambdaMART / InfoNCE | Feeds, search results, RAG reranking |
| **Bi-Encoder Retrieval** | Dense embedding vector | **InfoNCE / Contrastive Loss** (in-batch negatives) | Fast candidate retrieval over 100M+ items |
| **Autoregressive Generation** | Next-token distribution | Causal Next-Token Cross-Entropy | Chat, code, summarization, tool calls |

### Multi-Task Learning (MTL) in Production
Real feeds optimize **competing objectives** (e.g., Click + Watch Time + Share − Report):
- Train one shared backbone with separate prediction heads (or **MMoE** to prevent negative task transfer) and combine at serving via a tunable linear/multiplicative formula: \`Score = w1·P(click) + w2·E[watch_time] - w3·P(hide)\`.`,
      },
      {
        id: 'ai-metrics-offline-online',
        title: 'Offline vs Online Metrics: PR-AUC, NDCG@K, Calibration & Guardrails',
        difficulty: 'Easy',
        sourceRef: 'Designing ML Systems Ch. 6 & Ch. 9 · Hello Interview ML',
        links: {
          article: 'https://www.hellointerview.com/learn/ml-system-design/core-concepts/evaluation',
          doc: 'https://eugeneyan.com/writing/evals/',
          github: 'https://github.com/chiphuyen/machine-learning-systems-design',
        },
        studyNote: `## Choosing the Right Metric (Never Default to Accuracy!)
- **Severe Class Imbalance (Fraud 0.1%, Abuse, Ads CTR 1%)**:
  - **Accuracy is useless** (predicting all 0s gets 99.9% accuracy!).
  - **PR-AUC > ROC-AUC** because ROC-AUC looks artificially high when True Negatives dominate (\`FPR = FP / (FP + TN)\` stays tiny!).
- **Retrieval & Ranking**:
  - **Recall@K**: Did the right doc/item survive into the top-K candidates? (Critical for RAG & two-tower retrieval!)
  - **MRR (Mean Reciprocal Rank)**: Best when there is **1** right answer (FAQ search, navigational query).
  - **NDCG@K**: Best for graded relevance (\`0..3\`) where top positions matter logarithmically more (\`1 / log2(rank + 1)\`).
- **Probability Calibration (ECE / Log Loss)**: Essential for **Ads Auction Bidding** (\`eCPM = P(click) × Bid\`) and risk thresholds — ranking order alone isn't enough if predicted probabilities are uncalibrated!
- **Online vs Offline Gap**: Offline metrics measure past logged data; **always** specify online North Star + Guardrails (latency, p99, revenue, user hides, safety violation rate).`,
      },
      {
        id: 'ai-gpu-memory-math',
        title: 'Frontier AI Back-of-the-Envelope Math: VRAM, FLOPs & KV-Cache Sizing',
        difficulty: 'Medium',
        sourceRef: 'Google DeepMind Scaling Book · Stanford CS336',
        links: {
          youtube: 'https://www.youtube.com/watch?v=MUWAbpg1xLo',
          article: 'https://jax-ml.github.io/scaling-book/inference/',
          doc: 'https://jax-ml.github.io/scaling-book/transformers/',
        },
        studyNote: `## Memorize These 5 Formulas for Anthropic / OpenAI / DeepMind Loops!
1. **Model Weights VRAM**:
   \`Weights_GB ≈ Params_B × Bytes_per_param\`
   - 70B model in **BF16 (2 B)** = **140 GB** (needs ≥2× H100 80GB!). In **INT4 (0.5 B)** = **35 GB** (fits on 1× H100!).
2. **Full Training Memory (AdamW + Mixed Precision — ~16–18 bytes/param)**:
   - BF16 weights (2 B) + BF16 grads (2 B) + FP32 master weights (4 B) + Adam \`m, v\` states (8 B) = **16 bytes/param** + activations!
   - 70B full training weights+opt alone = **1.12 TB VRAM** (≥16× H100s with FSDP/ZeRO-3!).
3. **Training Compute (Kaplan/Chinchilla)**:
   \`Total_FLOPs ≈ 6 × N_params × D_tokens\` (forward = \`2N\`, backward = \`4N\`).
4. **KV-Cache Size per Token (With GQA!)**:
   \`KV_bytes/token = 2 (K & V) × n_layers × n_kv_heads × d_head × bytes_per_elem\`
   - Example (LLaMA-3 70B: 80 layers, 8 KV heads, \`d_head=128\`, BF16=2B):
     \`2 × 80 × 8 × 128 × 2 = 327 KB / token\` → **3.3 GB per 10K-token request!**
5. **Hardware Anchor (1× NVIDIA H100 SXM 80GB)**:
   - Compute: **~989 TFLOPS** (BF16 Tensor Core), HBM3 Bandwidth: **3.35 TB/s**.
   - **Decode ceiling (batch=1, 70B BF16)**: Must read 140 GB weights per token → max \`3350 / 140 ≈ 24 tok/s\` (memory-bandwidth bound!).`,
      },
      {
        id: 'ai-baselines-iteration',
        title: 'Rules of ML: Strong Baselines, Ablations & When NOT to Use an LLM',
        difficulty: 'Easy',
        sourceRef: 'Google Rules of ML · AI Engineering (Chip Huyen) Ch. 1',
        links: {
          article: 'https://developers.google.com/machine-learning/guides/rules-of-ml',
          doc: 'https://eugeneyan.com/writing/first-rule-of-ml/',
          github: 'https://github.com/chiphuyen/aie-book',
        },
        studyNote: `## Senior Signal: Start Simple, Prove Complexity Earns Its Keep
- **Rule #1 (Google ML)**: *"Don't be afraid to launch a product without machine learning."* Start with a clean heuristic (popularity, recency, BM25, regex/rules) to build your logging, eval pipeline, and serving infra first!
- **Iteration Ladder for Classic ML**:
  \`Heuristic → Logistic Regression / GBDT (fast, interpretable, crushes tabular!) → Neural Two-Tower / Deep Ranking → Multi-Task / Real-Time Features\`.
- **Iteration Ladder for GenAI / LLM Apps**:
  \`Prompt Engineering + Examples + Eval Set → Prompt Caching + Hybrid RAG → Structured Tools / Workflows → Small Distilled/Fine-Tuned Model (latency/cost) → Autonomous Agents\`.
- **When NOT to Use an LLM**:
  - Deterministic rules, strict sub-10ms tabular scoring (use GBDT!), exact math/SQL aggregations (let the LLM call a calculator/SQL tool instead of guessing!), or high-volume binary classification where a distilled DeBERTa / ModernBERT is **100× cheaper and 50× faster**!`,
      },
      {
        id: 'ai-tradeoffs-playbook',
        title: 'AI/ML System Trade-Offs: RAG vs Fine-Tuning, Batch vs Real-Time, Latency vs Quality',
        difficulty: 'Medium',
        sourceRef: 'AI Engineering (Chip Huyen) · Applied ML (Eugene Yan)',
        links: {
          article: 'https://huyenchip.com/2025/01/16/ai-engineering-pitfalls.html',
          doc: 'https://eugeneyan.com/writing/llm-patterns/',
          github: 'https://github.com/EugeneYan/applied-ml',
        },
        studyNote: `## The 6 Trade-Offs Every AI/ML Interviewer Probes
1. **RAG vs Fine-Tuning vs Long Context**:
   - **RAG**: Fresh/changing knowledge, private per-user ACLs, auditable citations (facts live *outside* weights).
   - **Fine-Tuning (SFT/LoRA/RL)**: Changing **behavior, style, domain jargon, latency/cost** (distilling Frontier → 8B model) or strict structured output reliability.
   - **Long Context + Prompt Caching**: Small-to-medium corpus (<200K tokens) needing holistic cross-document reasoning without chunk fragmentation!
2. **Batch Precomputation vs Real-Time Online Inference**:
   - Precompute nightly in Spark/DB → sub-millisecond Redis lookup, zero GPU tail risk, but stale to live session clicks!
   - Online real-time inference → captures live intent, requires GPU scaling, latency budgets, and feature stores.
3. **Frontier Model vs Small Specialized Model**:
   - Route 80% of simple queries to a fast small model (or classifier) and escalate only the hard 20% to a frontier reasoning model (**Model Cascading / Routing**)!
4. **Precision vs Recall**: High-recall + human review for fraud/medical screening; high-precision for auto-banning users (false positives destroy trust!).`,
      },
    ],
  },
  {
    id: 'ai-02-data-features',
    title: '02 · Data Pipelines, Feature Engineering & Feature Stores',
    videoUrl: 'https://www.youtube.com/watch?v=xE7OcI-zmj8',
    problems: [
      {
        id: 'ai-data-centric-quality',
        title: 'Data-Centric AI: Pretraining Data Curation, Deduplication & Synthetic Data',
        difficulty: 'Easy',
        sourceRef: 'Stanford CS336 · FineWeb / LLaMA 3 Data Pipeline',
        links: {
          youtube: 'https://www.youtube.com/watch?v=J9gfTLthGVI',
          article: 'https://lilianweng.github.io/posts/2024-02-05-human-data-quality/',
          github: 'https://github.com/stanford-cs336/spring2025-lectures',
        },
        studyNote: `## Data Quality Beats Model Tweaks at Frontier Scale!
Every frontier lab (Anthropic, OpenAI, DeepMind, Meta) treats data curation as their primary moat:
\`\`\`text
Raw Web Crawl (CommonCrawl, 100+ TB)
  ─▶ URL & Boilerplate Filtering (Trafilatura) ─▶ Language ID (FastText)
  ─▶ Heuristic & Perplexity Quality Filters ─▶ PII & Toxicity Scrubbing
  ─▶ Exact + Fuzzy Deduplication (MinHash + LSH)
  ─▶ Model-Based Educational Classifier (FineWeb-Edu) ─▶ Domain Mixture Annealing!
\`\`\`
### Why Deduplication Is Non-Negotiable
- Duplicate web templates cause **memorization** (regurgitating verbatim PII/copyright!), waste FLOPs, and trigger **double-descent / training instability**!
- **Exact Dedup**: Suffix arrays or SHA-256 on paragraphs.
- **Fuzzy Dedup**: **MinHash + Locality-Sensitive Hashing (LSH)** finds near-duplicate documents (\`Jaccard > 0.8\`) in linear time across billions of pages!
- **Mid-Training / Annealing**: In the final 5–10% of pretraining tokens, upsample ultra-high-quality math, code, and reasoning data as learning rate decays to zero — massive benchmark jump!`,
      },
      {
        id: 'ai-labeling-imbalance',
        title: 'Labeling Pipelines, Class Imbalance & Hard Negative Mining',
        difficulty: 'Easy',
        sourceRef: 'Designing ML Systems Ch. 4: Training Data',
        links: {
          article: 'https://www.hellointerview.com/learn/ml-system-design/core-concepts/feature-engineering',
          doc: 'https://lilianweng.github.io/posts/2024-02-05-human-data-quality/',
        },
        studyNote: `## Getting High-Signal Labels Without Going Broke
- **Implicit Feedback** (clicks, watch >30s, purchases): Free & massive, **but noisy** (clickbait ≠ satisfaction, missing click ≠ dislike!). Combine with **dwell time** and **explicit negative signals** (hide, report, skip <2s).
- **Human Annotation**: Write crystal-clear rubrics, measure **Inter-Annotator Agreement (Cohen's Kappa / Krippendorff's Alpha)**, run gold-standard QA audits, and use **Active Learning** (label only the high-uncertainty or high-impact slices!).
- **Handling Severe Class Imbalance (0.1% positives)**:
  - **Downsample negatives** during training for speed + **re-calibrate predicted probabilities** afterward: \`p_cal = p / (p + (1-p)/w)\`! *(Never evaluate on balanced test data — test set must reflect real production distribution!)*
  - **Focal Loss** down-weights easy negatives so gradients focus on hard boundary examples.
- **Hard Negative Mining (Crucial for Retrieval & Embeddings!)**: Random negatives are way too easy (distinguishing "pizza" from "quantum physics"). Mine **hard negatives** (high BM25/embedding similarity that the user skipped) — careful to filter out **false negatives**!`,
      },
      {
        id: 'ai-feature-engineering',
        title: 'Feature Engineering, Embeddings, Feature Crosses & Leakage Prevention',
        difficulty: 'Easy',
        sourceRef: 'Designing ML Systems Ch. 5 · Hello Interview ML',
        links: {
          article: 'https://www.hellointerview.com/learn/ml-system-design/core-concepts/feature-engineering',
          doc: 'https://developers.google.com/machine-learning/crash-course',
        },
        studyNote: `## High-Yield Feature Transformations
- **Continuous**: Log-transform heavy-tailed counts (\`log(1 + views)\`), Z-score/quantile scaling, bucketization (helps linear/neural nets learn non-linear thresholds).
- **High-Cardinality Categoricals** (\`user_id\`, \`item_id\`, 100M values): Never one-hot encode! Use **learned embedding tables** (or **Hashing Trick** for OOV/streaming IDs with bounded memory).
- **Cyclical Time**: Encode hour-of-day as \`(sin(2πh/24), cos(2πh/24))\` so 23:00 is close to 00:00.
- **Feature Crosses**: \`user_city × item_category\` captures non-linear interaction directly (automated at scale by **DCNv2**).

### Data Leakage: The #1 Silent Killer of Offline Models
1. **Fit scalers/imputers/target-encoders ONLY on training split**, never on full dataset!
2. **Future Leakage**: Joining a user's *current* \`lifetime_orders\` to a historical 2025 training event leaks future purchases! Always use **Point-in-Time (Time-Travel) Joins**!
3. **Group Leakage**: Splitting a user's sessions randomly across train & test lets the model memorize the user instead of generalizing.`,
      },
      {
        id: 'ai-feature-stores',
        title: 'Feature Stores (Feast / Tecton): Eliminating Training-Serving Skew',
        difficulty: 'Medium',
        sourceRef: 'Designing ML Systems Ch. 5 · Chip Huyen Feature Platforms',
        links: {
          article: 'https://huyenchip.com/2023/01/08/self-serve-feature-platforms.html',
          doc: 'https://docs.feast.dev/',
        },
        studyNote: `## Why Feature Stores Exist in Production ML
Without a Feature Store, Data Scientists compute \`user_clicks_7d\` in offline Python/SQL while Backend Engineers re-implement it in Java/Go for serving → subtle bugs create **Training-Serving Skew** (great offline AUC, broken live predictions!).

### Dual-Store Architecture
\`\`\`text
Feature Definitions (Single Codebase / Registry)
    ├──▶ Offline Store (Parquet / Snowflake / BigQuery) ──▶ Point-in-Time Training Datasets
    └──▶ Online Store  (Redis / DynamoDB, <5ms lookup)  ──▶ Real-Time Model Inference Server
\`\`\`
### 3 Feature Freshness Tiers
1. **Batch Features** (updated hourly/daily via Spark/Airflow): User 30-day average spend, historical item CTR.
2. **Streaming Features** (updated in seconds via Kafka + Flink): \`clicks_in_last_10_minutes\`, \`failed_logins_last_5_min\` (huge lift for fraud & live recs!).
3. **On-Demand / Request-Time Features** (computed at inference time): \`distance_to_restaurant(user_lat, item_lat)\`, \`query_length\`, \`is_weekend\`.`,
      },
      {
        id: 'ai-streaming-features',
        title: 'Real-Time Streaming ML & Point-in-Time Joins (Kafka + Flink + Redis)',
        difficulty: 'Medium',
        sourceRef: 'DDIA Ch. 11 · Chip Huyen Real-Time ML',
        links: {
          article: 'https://huyenchip.com/2022/08/03/stream-processing-for-data-scientists.html',
          doc: 'https://huyenchip.com/2022/01/02/real-time-machine-learning-challenges-and-solutions.html',
        },
        studyNote: `## Bridging Distributed Systems (DDIA Ch. 11) with Real-Time ML
Why real-time features matter: On TikTok or Uber Fraud, **what the user clicked 20 seconds ago** is 10× more predictive than what they liked last month!

### End-to-End Real-Time ML Loop
1. User events (clicks, views, payments) publish to **Kafka** partitioned by \`user_id\`.
2. **Apache Flink** maintains stateful sliding windows (5-min, 1-hr aggregations) using **Event Time + Watermarks** (DDIA Ch. 11) and upserts latest values into **Redis Online Feature Store**.
3. **Log-and-Wait Pattern (Zero Skew!)**: At inference time, log the **exact feature vector served to the model** directly to Kafka → S3! When the delayed label arrives (e.g., user completes purchase 15 min later or chargeback arrives 30 days later), join the label onto the logged feature snapshot by \`prediction_id\`!
4. Eliminates complex historical backfill drift completely!`,
      },
      {
        id: 'ai-data-splits-bias',
        title: 'Temporal Splits, Position Bias, Selection Bias & Feedback Loops',
        difficulty: 'Medium',
        sourceRef: 'Designing ML Systems Ch. 4 & Ch. 8 · Hello Interview ML',
        links: {
          article: 'https://www.hellointerview.com/learn/ml-system-design/core-concepts/generalization',
          doc: 'https://eugeneyan.com/writing/system-design-for-discovery/',
        },
        studyNote: `## Production ML Traps That Distinguish Senior Candidates
1. **Always Use Temporal Splits** (Train on Weeks 1–3, Validate Week 4, Test Week 5) — random k-fold splits leak future trends into past predictions!
2. **Position Bias**: Users click Result #1 way more than Result #10 even if #10 is better!
   - *Fix*: Pass \`display_position\` as an explicit feature to a **separate shallow bias tower** during training (Inverse Propensity Scoring / Position-Bias Tower), and set \`position = 0\` (or drop bias tower) at inference time!
3. **Selection / Exposure Bias**: You only observe click labels on items your *previous* model decided to show!
   - *Fix*: Reserve 1–5% exploration traffic (epsilon-greedy / randomized logging) to score unseen tail items.
4. **Degenerate Feedback Loops**: Popular items get shown → get clicked → get ranked even higher → echo chamber! Mitigate with diversity re-ranking (MMR / DPP) and exploration bandits.`,
      },
      {
        id: 'ai-drift-monitoring',
        title: 'Distribution Shift (Covariate, Label, Concept Drift) & Continual Retraining',
        difficulty: 'Medium',
        sourceRef: 'Designing ML Systems Ch. 8: Data Distribution Shifts & Monitoring',
        links: {
          article: 'https://huyenchip.com/2022/02/07/data-distribution-shifts-and-monitoring.html',
          doc: 'https://www.hellointerview.com/learn/ml-system-design/core-concepts/generalization',
        },
        studyNote: `## The 3 Types of Distribution Shift (Know the Exact Definitions!)
1. **Covariate Shift** (\`P(X)\` changes, \`P(Y|X)\` stays same): Input demographics/queries shift (e.g., launching in a new country or holiday traffic surge).
2. **Label Shift** (\`P(Y)\` changes, \`P(X|Y)\` stays same): Base rate spikes (e.g., sudden fraud ring attack pushes fraud rate from 0.1% → 3%).
3. **Concept Drift** (\`P(Y|X)\` changes!): The true meaning of the relationship shifts (e.g., COVID changed travel demand overnight; new slang/memes change toxicity!).

### Production Monitoring Stack
- **Input/Feature Monitoring**: Schema validation (null spikes, NaNs, silent upstream column rename!), PSI (Population Stability Index), and KS-test / embedding centroid drift.
- **Prediction Monitoring**: Track mean predicted probability & score histogram (catches silent failures **before** delayed ground-truth labels arrive!).
- **Retraining Strategy**: Scheduled cadence (daily/hourly warm-start fine-tuning) + automated shadow evaluation gate before promoting new weights to production!`,
      },
    ],
  },
  {
    id: 'ai-03-classical-recsys',
    title: '03 · Core ML, Retrieval & Ranking Systems (FAANG Classics)',
    videoUrl: 'https://www.youtube.com/watch?v=GncgOIiMII8',
    problems: [
      {
        id: 'ai-two-stage-funnel',
        title: 'Multi-Stage Funnel: Candidate Retrieval → Ranking → Re-Ranking',
        difficulty: 'Easy',
        sourceRef: 'Eugene Yan: System Design for Discovery · YouTube DNN Paper',
        links: {
          youtube: 'https://www.youtube.com/watch?v=GncgOIiMII8',
          article: 'https://eugeneyan.com/writing/system-design-for-discovery/',
          doc: 'https://static.googleusercontent.com/media/research.google.com/en//pubs/archive/45530.pdf',
        },
        studyNote: `## The Universal Architecture for Search, Feeds, Ads & Recs
You **cannot** run a heavy neural ranker over 100 million items in 100 ms! Split into a 4-stage funnel balancing recall and precision:
\`\`\`text
100M Items
  ─▶ 1. Candidate Retrieval (Multiple Generators: Two-Tower ANN, Collaborative, Trending, Followed)
        → ~1,000 candidates in ~15 ms (Optimize: Recall@K!)
  ─▶ 2. Lightweight Pre-Ranking (Optional, fast dot-product / small MLP)
        → ~200 candidates in ~10 ms
  ─▶ 3. Heavy Multi-Task Ranker (Rich user×item cross features, sequence history, MMoE / DCNv2)
        → Scores all 200 in ~30 ms (Optimize: NDCG / calibrated P(click, watch, like)!)
  ─▶ 4. Re-Ranking & Business Rules (Diversity MMR, freshness boost, creator dedup, ad/policy filters)
        → Final Top 20 in ~5 ms!
\`\`\`
**Interview Gold**: Always include **multiple complementary retrieval sources** (personalized two-tower + lexical/BM25 + popularity/freshness) so cold-start & breaking items never get starved!`,
      },
      {
        id: 'ai-embeddings-contrastive',
        title: 'Embeddings, InfoNCE Contrastive Loss & Two-Tower Retrieval Models',
        difficulty: 'Medium',
        sourceRef: 'Hello Interview ML · YouTube Two-Tower Retrieval',
        links: {
          youtube: 'https://www.youtube.com/watch?v=zColCgWc3NY',
          article: 'https://www.hellointerview.com/learn/ml-system-design/core-concepts/embeddings',
          doc: 'https://lilianweng.github.io/posts/2021-05-31-contrastive/',
        },
        studyNote: `## How Two-Tower Models Retrieve From 100M Items in 10ms
- **User/Query Tower** \`f(u) → R^d\` and **Item/Doc Tower** \`g(v) → R^d\` encode user and item **independently**!
- Because the two towers never interact until the final dot product \`<f(u), g(v)>\`:
  - **All 100M item embeddings are precomputed offline** and indexed in a Vector DB (HNSW/IVF-PQ)!
  - At request time, compute ONLY the user embedding once (1 forward pass, ~3 ms) and run an ANN lookup!
- **Training with In-Batch Negatives (InfoNCE / Softmax Loss)**:
  - In a batch of \`B = 4096\` positive \`(user_i, item_i)\` pairs, every other \`item_j\` in the batch acts as a free negative!
  - **Crucial Gotcha (Sampling Bias)**: Popular items appear way more often as in-batch negatives and get over-penalized → apply **Log-Q Correction** (\`logit_ij - log(P(item_j))\`)!
- **Limitation**: No early user×item feature cross interactions — that's why the **Heavy Ranker** sits immediately after Two-Tower Retrieval!`,
      },
      {
        id: 'ai-vector-ann-hnsw',
        title: 'Vector Databases & ANN Search: IVF, Product Quantization (PQ) & HNSW',
        difficulty: 'Medium',
        sourceRef: 'Hello Interview · FAISS / HNSW Internals',
        links: {
          youtube: 'https://www.youtube.com/watch?v=Fq73E8DQprc',
          article: 'https://www.hellointerview.com/learn/system-design/deep-dives/vector-databases',
          doc: 'https://www.youtube.com/watch?v=t7vH_qlL-zM',
        },
        studyNote: `## Exact k-NN vs Approximate Nearest Neighbors (ANN)
Exact cosine scan over 100M × 1536-dim FP32 vectors = **614 GB RAM** and seconds per query! ANN algorithms hit **95–99% recall in <10 ms**:

1. **HNSW (Hierarchical Navigable Small World)** *(Default Industry Winner)*:
   - Multi-layer proximity graph (like a **2D Skip List!**): upper layers take long express hops across clusters; lower layers refine local neighbors.
   - \`O(log N)\` query latency, super high recall, supports real-time inserts. *Trade-off*: High RAM (vectors + graph edges).
2. **IVF (Inverted File Index)**:
   - Cluster vectors into \`K\` Voronoi cells via K-Means; at query time search ONLY the \`nprobe\` nearest centroids!
3. **Product Quantization (PQ) / Binary Quantization (BQ)**:
   - Splits 1536-dim vector into \`M\` sub-vectors and maps each to an 8-bit centroid ID → **16×–32× memory compression**! Often paired as **IVF-PQ** + exact rescoring of top-100 candidates!
4. **Filtered Vector Search Trap**: Pre-filtering (check metadata ACLs first) breaks HNSW graph connectivity; Post-filtering (top-K then drop unauthorized docs) can return **0 results**! Production engines (Qdrant/Vespa/pgvector) use **inline bitmap-aware graph traversal**!`,
      },
      {
        id: 'ai-tabular-gbdt-dl',
        title: 'Tabular & Ranking Models: GBDT (XGBoost/LightGBM), Wide & Deep & DCNv2',
        difficulty: 'Medium',
        sourceRef: 'Designing ML Systems Ch. 6 · Google Wide & Deep / DCNv2',
        links: {
          youtube: 'https://www.youtube.com/watch?v=mIlw5j3WyVk',
          article: 'https://developers.google.com/machine-learning/guides/rules-of-ml',
          github: 'https://github.com/alirezadir/Machine-Learning-Interviews',
        },
        studyNote: `## Picking the Right Ranker Architecture
- **GBDT (XGBoost / LightGBM / CatBoost)**:
  - **Still undefeated baseline for structured tabular data** (fraud, credit risk, ETA prediction, pricing) — handles missing values, unscaled features, non-linear splits natively, fast CPU inference, easy SHAP feature attribution!
  - *Limitations*: Struggles with raw text/image embeddings, high-cardinality sparse IDs, and online streaming weight updates.
- **Wide & Deep / DeepFM / DCNv2 (Deep & Cross Network)**:
  - Combines **memorization** (explicit bounded-degree feature crosses: \`x_{l+1} = x_0 · (W_l x_l + b_l) + x_l\`) with **generalization** (deep MLP over dense + multimodal + sequential user-history embeddings!).
- **Sequence Modeling (DIN / Transformers for RecSys)**: Attend over the user's last 50 clicked items relative to the candidate item — huge CTR gain in e-commerce & video feeds!`,
      },
      {
        id: 'ai-cold-start-bandits',
        title: 'Cold Start, Exploration vs Exploitation & Contextual Bandits',
        difficulty: 'Medium',
        sourceRef: 'Eugene Yan: Bandits · RecSys Production Patterns',
        links: {
          article: 'https://eugeneyan.com/writing/bandits/',
          doc: 'https://www.hellointerview.com/learn/ml-system-design/problem-breakdowns/video-recommendations',
        },
        studyNote: `## Solving Both Sides of Cold Start
1. **New User Cold Start**:
   - Onboarding interest picker + geo/device/language priors → global/regional trending fallback → **real-time session-based updates** (after just 3 swipes on TikTok, feed personalizes via live streaming features!).
2. **New Item Cold Start** (brand-new video/product has 0 clicks!):
   - **Content-based multimodal embeddings** (CLIP image/video + title text) map new items into the same vector space immediately!
   - **Exploration Traffic Allocation**: Guarantee every fresh item \`N = 200\` initial impressions to gather unbiased CTR/completion signals!

### Multi-Armed & Contextual Bandits
- **Epsilon-Greedy**: Explore random item with prob \`ε\` (simple, wastes impressions on clearly bad items).
- **UCB (Upper Confidence Bound)**: Pick \`argmax(mean_i + c · sqrt(ln(t) / n_i))\` — optimism in the face of uncertainty!
- **Thompson Sampling**: Sample reward from each arm's Beta/Bayesian posterior and pick max — naturally balances exploration and handles delayed batch updates cleanly!`,
      },
      {
        id: 'ai-online-experimentation',
        title: 'Online Experimentation: A/B Testing, Interleaving, Shadow Deploys & SRM',
        difficulty: 'Medium',
        sourceRef: 'Designing ML Systems Ch. 9: Testing & Deployment',
        links: {
          article: 'https://www.hellointerview.com/learn/ml-system-design/core-concepts/evaluation',
          doc: 'https://developers.google.com/machine-learning/guides/rules-of-ml',
        },
        studyNote: `## Safely Shipping Models to Millions of Users
1. **Shadow Deployment**: Run new model on live traffic in parallel, log predictions & latency without affecting users — catches crashes, OOMs, and feature skew at **zero user risk**!
2. **Canary Rollout**: 1% → 5% → 25% → 100% with automated rollback on error/latency spike.
3. **A/B Testing Discipline**:
   - **Randomization Unit**: Hash \`user_id\` (never per-request!) so users have a consistent experience.
   - **SRM (Sample Ratio Mismatch)**: If 50/50 split shows 48.5% vs 51.5% (\`p < 0.001\`), **STOP!** There's a logging/crash bug invalidating the entire test!
   - **Network Effects (Uber / LinkedIn / WhatsApp)**: Control & treatment users compete for the same drivers or message each other → use **Cluster / Geo-Region Randomization** or **Switchback Experiments** (alternate treatment/control every 30 min per city)!
   - **Novelty Effect**: Run experiments ≥1–2 full weekly cycles so curiosity spikes settle.
4. **Team-Draft Interleaving (Search/Recs)**: Blend Model A and Model B results in the same list — **10×–100× more statistically sensitive** than standard A/B tests!`,
      },
      {
        id: 'ai-case-video-recs',
        title: 'ML Case Study: Design YouTube / TikTok Video Recommendation System',
        difficulty: 'Hard',
        sourceRef: 'Hello Interview ML · Google YouTube DNN & MMoE Papers',
        links: {
          article: 'https://www.hellointerview.com/learn/ml-system-design/problem-breakdowns/video-recommendations',
          doc: 'https://static.googleusercontent.com/media/research.google.com/en//pubs/archive/45530.pdf',
          youtube: 'https://www.youtube.com/watch?v=QrZTmiZSRcw',
        },
        studyNote: `## End-to-End Blueprint: Video Recommendations (1B+ Users, 100M+ Videos)
- **Objective**: Maximize **long-term user satisfaction** (weighted combo of **Watch Time / Completion Rate**, Likes, Shares, and negative penalties for Dislikes / "Not Interested" — NOT raw clicks, which incentivize clickbait!).
- **Multi-Stage Architecture**:
  1. **Candidate Generation (~1,000 videos, <20 ms)**:
     - Two-Tower Neural Retrieval (User watch history + search embeddings → HNSW/ScaNN) + Collaborative Filtering + Subscribed Creators + Fresh/Local Trending.
  2. **Multi-Task Ranker (~200 → 50, <40 ms)**:
     - **MMoE (Multi-gate Mixture-of-Experts)** jointly predicts \`P(click)\`, \`E[watch_time]\` (weighted logistic regression / ordinal buckets), \`P(like)\`, \`P(dismiss)\`.
     - Includes **Position Bias Tower** during training + **Example Age feature** (captures freshness bias; set to \`0\` at serving!).
  3. **Re-Ranking (~50 → 10)**: Diversity across topics/creators (MMR), filter already-watched videos via **Bloom Filter / Redis set**, inject exploration videos for creator cold start!`,
      },
      {
        id: 'ai-case-ads-ctr',
        title: 'ML Case Study: Design Real-Time Ads CTR Prediction & Auction System',
        difficulty: 'Hard',
        sourceRef: 'Meta DLRM / Google Ad Click Prediction · Calibration & Pacing',
        links: {
          article: 'https://eugeneyan.com/writing/system-design-for-discovery/',
          github: 'https://github.com/chiphuyen/machine-learning-systems-design',
        },
        studyNote: `## End-to-End Blueprint: Ads CTR & Real-Time Bidding (<50 ms SLA!)
- **Business Formula**: Advertisers pay per click (CPC) or conversion (CPA). Rank ads by **Expected Value**:
  \`eCPM = P(click | user, ad, context) × Bid + Quality_Score\`
- **Why Probability Calibration Is Mission-Critical**:
  - If your model overpredicts CTR by 2×, you misprice auctions and burn advertiser budgets or lose revenue!
  - Evaluate with **Normalized Cross-Entropy (NE / Log Loss)** and **Calibration Ratio** (\`sum(pred) / sum(actual) ≈ 1.0\`); apply Platt scaling / Isotonic calibration!
- **Architecture & Deep Dives**:
  - **Targeting Filter + Retrieval**: Inverted index filtering by geo, age, budget active, frequency cap → top 500 eligible ads.
  - **Ranker (DLRM / DCNv2)**: Huge embedding tables for \`ad_id\`, \`advertiser_id\`, \`user_history\` + dense continuous features; **online streaming updates** (near-real-time Kafka → incremental trainer every 10–15 min to catch hot campaigns fast!).
  - **Delayed Feedback (Conversions)**: User clicks now, buys 3 days later → don't prematurely treat un-converted clicks as hard negatives (use **delayed-feedback importance weighting**)!
  - **Budget Pacing**: Smooth advertiser spend across the day using probabilistic throttling so a campaign doesn't exhaust its daily budget by 9:05 AM!`,
      },
    ],
  },
  {
    id: 'ai-04-transformer-internals',
    title: '04 · Deep Learning & Frontier Transformer Architecture',
    videoUrl: 'https://www.youtube.com/watch?v=wjZofJX0v4M',
    problems: [
      {
        id: 'ai-backprop-optimization',
        title: 'Deep Learning Foundations: Autograd, Residual Streams, AdamW & Muon',
        difficulty: 'Easy',
        sourceRef: 'Karpathy Zero-to-Hero · Stanford CS336',
        links: {
          youtube: 'https://www.youtube.com/watch?v=VMj-3S1tku0',
          article: 'https://www.youtube.com/watch?v=Ilg3gGewQ5U',
          github: 'https://github.com/karpathy/nanoGPT',
        },
        studyNote: `## What Frontier Lab Screens Actually Ask About Training Dynamics
- **Why Residual Connections (\`x + F(x)\`) Saved Deep Learning**: Creates an unimpeded **gradient highway** (\`∂L/∂x = ∂L/∂y · (1 + ∂F/∂x)\`), preventing vanishing gradients across 100+ layers!
- **Pre-Norm vs Post-Norm**: Modern LLMs place LayerNorm/RMSNorm **before** Attention & FFN (\`x + Attn(Norm(x))\`) so gradients flow cleanly through the residual stream without needing delicate warmup hacks.
- **AdamW (Decoupled Weight Decay)**: Keeps per-parameter 1st moment \`m\` (momentum) and 2nd moment \`v\` (adaptive scaling), applying weight decay directly to weights (NOT inside adaptive variance denominator!).
  - *Memory cost*: 2 FP32 states per param = **8 bytes/param**!
- **Learning Rate Schedule**: Linear warmup (prevents early Adam variance instability) → **Cosine Decay** (or **WSD — Warmup-Stable-Decay** used in modern continual pretraining so you can resume/extend runs anytime!).
- **Frontier Optimizer (Muon)**: Applies Newton-Schulz orthogonalization to 2D matrix gradients, cutting step count on transformer matrices by ~20–30%!`,
      },
      {
        id: 'ai-tokenization-bpe',
        title: 'Tokenization Internals: Byte-Level BPE, Fertility & Frontier Gotchas',
        difficulty: 'Easy',
        sourceRef: 'Karpathy minbpe · Stanford CS336 Lecture 1',
        links: {
          youtube: 'https://www.youtube.com/watch?v=zduSFxRajkE',
          article: 'https://www.youtube.com/watch?v=SQ3fZ1sAqXI',
          github: 'https://github.com/karpathy/minbpe',
        },
        studyNote: `## Why Tokenization Causes Half of Weird LLM Bugs! (Karpathy)
- **Byte-Level BPE (GPT-4 / LLaMA 3 / Claude)**: Starts with 256 UTF-8 bytes (zero \`<UNK>\` tokens ever!) and iteratively merges the most frequent adjacent pair until reaching vocab size \`V\` (~100K–256K).
- **Pre-Tokenization Regex**: Prevents merging across categories (e.g., \`dog.\` vs \`dog?\`, splits digits into 1–3 digit chunks so arithmetic is consistent!).
- **Vocab Size Trade-Off**:
  - Larger \`V\` (e.g., 128K in LLaMA-3 vs 32K in LLaMA-2) → **fewer tokens per sentence** (faster decoding & longer effective context, especially for non-English & code!), **but** inflates Embedding & LM-Head matrix RAM (\`V × d_model\`) and softens rare-token gradients!
- **Classic Gotchas to Know**:
  - Why LLMs struggle with *"How many r's in strawberry?"*, reversing strings, or trailing whitespace (\`" hello"\` != \`"hello"\`) — they see opaque integer token IDs, not characters!
  - **Multilingual Fertility**: Non-Latin scripts (Hindi, Telugu, Japanese) can take 2×–4× more tokens per word if underrepresented in tokenizer training data → directly multiplies user latency and API cost!`,
      },
      {
        id: 'ai-attention-transformer',
        title: 'Transformer Internals: Scaled Dot-Product Attention & Causal Masking',
        difficulty: 'Easy',
        sourceRef: 'Attention Is All You Need (2017) · Jay Alammar · 3Blue1Brown',
        links: {
          youtube: 'https://www.youtube.com/watch?v=eMlx5fFNoYc',
          article: 'https://jalammar.github.io/illustrated-transformer/',
          doc: 'https://arxiv.org/abs/1706.03762',
        },
        studyNote: `## Scaled Dot-Product Attention Formula
\`\`\`text
Attention(Q, K, V) = softmax( (Q · K^T) / sqrt(d_k) + M ) · V
\`\`\`
### 4 Questions Every ML/AI Interviewer Asks
1. **Why divide by \`sqrt(d_k)\`?**
   - If \`q, k\` entries have mean 0 and variance 1, their dot product \`q · k\` has variance \`d_k\`! For large \`d_k = 128\`, huge logits push \`softmax\` into extreme saturation where **gradients vanish to ~0**! Dividing by \`sqrt(d_k)\` restores unit variance!
2. **Why Multi-Head Attention?**
   - Splits \`d_model\` into \`h\` subspaces (\`d_k = d_model / h\`) so different heads attend simultaneously to syntax, coreference, induction patterns, and long-range context at roughly the **same FLOPs** as 1 big head!
3. **Why Causal Mask \`M\`?**
   - Sets upper-triangle entries (\`j > i\`) to \`-∞\` before softmax so token \`i\` cannot cheat by peeking at future tokens — enabling **fully parallel teacher-forced training** across the whole sequence!
4. **Complexity**: Time & naive memory scale **\`O(L^2 · d)\`** in sequence length \`L\` — driving FlashAttention, GQA, and KV-cache research!`,
      },
      {
        id: 'ai-modern-llm-blocks',
        title: 'Modern LLM Stack: RoPE, RMSNorm, SwiGLU & Grouped-Query Attention (GQA)',
        difficulty: 'Medium',
        sourceRef: 'LLaMA 2/3 · RoFormer (2021) · GQA (2023) · Raschka Comparison',
        links: {
          youtube: 'https://www.youtube.com/watch?v=Mn_9W1nCFLo',
          article: 'https://magazine.sebastianraschka.com/p/the-big-llm-architecture-comparison',
          doc: 'https://arxiv.org/abs/2305.13245',
        },
        studyNote: `## How 2025/2026 Frontier LLMs Differ From the 2017 Transformer
Every modern open & frontier decoder (LLaMA 3, Qwen, Mistral, Gemma, Claude/Gemini family) upgraded 4 core blocks:

1. **RMSNorm (replaces LayerNorm)**: Drops mean-centering and only normalizes by root-mean-square: \`x / sqrt(mean(x^2) + ε) · γ\` → **~10–15% faster** with identical accuracy!
2. **RoPE (Rotary Positional Embeddings)**: Rotates \`Q\` and \`K\` vectors in 2D pairs by angle \`m · θ_i\`. Magic property: the dot product \`<R_m q, R_n k>\` depends **strictly on relative distance \`(m - n)\`** and decays gracefully!
3. **SwiGLU FFN (replaces ReLU/GELU)**: \`(Swish(x W_gate) ⊙ (x W_up)) W_down\` (uses hidden dim \`~8/3 · d_model\` to keep parameter count equal) — consistently lower perplexity!
4. **GQA (Grouped-Query Attention)**:
   - **MHA**: \`n_kv_heads = n_q_heads\` (huge KV cache!).
   - **MQA**: \`n_kv_heads = 1\` (tiny KV cache, slight quality loss).
   - **GQA**: Share 1 KV head across a group of e.g. 8 query heads → **8× smaller KV cache & faster decode bandwidth** with virtually zero quality loss!`,
      },
      {
        id: 'ai-flash-attention',
        title: 'FlashAttention & GPU Memory Hierarchy: SRAM Tiling & Online Softmax',
        difficulty: 'Hard',
        sourceRef: 'FlashAttention-2 (Dao, 2023) · Umar Jamil Triton Walkthrough',
        links: {
          youtube: 'https://www.youtube.com/watch?v=zy8ChVd_oTM',
          doc: 'https://arxiv.org/abs/2307.08691',
          article: 'https://jax-ml.github.io/scaling-book/transformers/',
        },
        studyNote: `## Why Standard Attention Is Slow (IO-Bound, NOT Compute-Bound!)
- **GPU Memory Hierarchy (H100)**:
  - **HBM (80 GB)**: ~3.35 TB/s (big, slow).
  - **On-Chip SRAM (~50 MB across SMs)**: ~30+ TB/s (**10× faster**, tiny!).
- Standard PyTorch attention materializes the full \`N × N\` attention matrix \`S = QK^T\` and \`P = softmax(S)\` to slow **HBM** → **\`O(N^2)\` memory & HBM reads/writes**!

### How FlashAttention Computes Exact Attention in \`O(N)\` Memory
1. **Tiling**: Load small blocks of \`Q, K, V\` from HBM into fast on-chip **SRAM**, compute block dot products, and accumulate output directly in SRAM — **never write the \`N × N\` matrix to HBM!**
2. **Online (Safe) Softmax**: Normally softmax needs the global row max \`m\` and sum \`l\` across all \`N\` keys first. Online Softmax updates running \`(m_new, l_new)\` and rescales the partial output block on the fly as each \`K, V\` tile streams in!
3. **Recomputation in Backward Pass**: Instead of storing \`N × N\` attention weights for backprop, store only \`O(N)\` row log-sum-exp stats and recompute attention inside fast SRAM — **2×–4× faster wall-clock AND unlocks 100K+ context!**`,
      },
      {
        id: 'ai-long-context',
        title: 'Long-Context Scaling (128K–1M+ Tokens): YaRN RoPE & Ring Attention',
        difficulty: 'Hard',
        sourceRef: 'RoFormer / YaRN · Ring Attention · Gemini Long Context',
        links: {
          youtube: 'https://www.youtube.com/watch?v=nC2nU9j9DVQ',
          doc: 'https://arxiv.org/abs/2104.09864',
          article: 'https://lilianweng.github.io/posts/2023-01-27-the-transformer-family-v2/',
        },
        studyNote: `## Scaling From 8K to 1,000,000+ Tokens
Two bottlenecks block long context: **Positional Extrapolation** and **KV-Cache / Attention Memory**:

1. **Extending RoPE Beyond Training Length**:
   - Naively feeding position 64K into an 8K model yields garbage (unseen rotation angles).
   - **NTK-Aware / YaRN Scaling**: Increases RoPE base frequency \`θ\` (e.g. from \`10,000\` to \`500,000+\` in LLaMA 3) + interpolates low-frequency dimensions more than high-frequency local dimensions, followed by short continued pretraining on long docs!
2. **Distributed Context Parallelism (Ring Attention)**:
   - Even with FlashAttention, activations & KV cache for 1M tokens exceed 1 GPU's 80 GB!
   - Split the sequence across \`P\` GPUs in a ring: each GPU holds its local \`Q\` block and **overlaps async peer-to-peer passing of \`K, V\` blocks around the ring** with FlashAttention computation!
3. **Evaluation Trap**: Don't stop at single **Needle-in-a-Haystack** — real long-context requires **multi-needle reasoning & aggregation** (many models suffer sharp degradation past 32K–64K on multi-hop tasks!).`,
      },
      {
        id: 'ai-sparse-moe',
        title: 'Sparse Mixture of Experts (MoE): Top-K Routing, Load Balancing & All-to-All',
        difficulty: 'Hard',
        sourceRef: 'Mixtral (2024) · DeepSeekMoE · Stanford CS336',
        links: {
          youtube: 'https://www.youtube.com/watch?v=UiX8K-xBUpE',
          doc: 'https://arxiv.org/abs/2401.04088',
          article: 'https://magazine.sebastianraschka.com/p/the-big-llm-architecture-comparison',
        },
        studyNote: `## Decoupling Model Capacity (Params) From Inference Cost (FLOPs)
Instead of 1 huge dense FFN layer, a **Sparse MoE** layer has \`E\` expert FFNs (e.g. 64–256 fine-grained experts) and a lightweight linear **Router** that sends each token to ONLY its **Top-K** (e.g., \`K = 2..8\`) experts (+ 1–2 **Shared Experts** in DeepSeekMoE for universal syntax/knowledge)!
- **Example (DeepSeek-V3)**: **671B total params**, but only **37B active params per token** → frontier knowledge at ~18× fewer training/inference FLOPs per token!

### The 3 Hard MoE Engineering Challenges
1. **Routing Collapse**: Router sends 90% of tokens to Expert #1, starving other experts!
   - *Fixes*: Auxiliary load-balancing loss (classic) OR DeepSeek-V3's **Auxiliary-Loss-Free Dynamic Bias** (nudges per-expert routing bias without polluting the main language-modeling gradient!).
2. **VRAM Footprint Still = Total Params**: You must still hold all 671B weights in GPU HBM even though only 37B fire per token!
3. **All-to-All Communication**: Under **Expert Parallelism (EP)**, tokens shuffle across GPUs to reach their routed experts — requires fast NVLink / InfiniBand and compute-comm overlap!`,
      },
      {
        id: 'ai-deepseek-mla',
        title: 'Frontier Architecture Deep Dive (DeepSeek-V3): MLA, FP8 & Multi-Token Prediction',
        difficulty: 'Hard',
        sourceRef: 'DeepSeek-V3 Technical Report (arXiv:2412.19437)',
        links: {
          doc: 'https://arxiv.org/abs/2412.19437',
          article: 'https://magazine.sebastianraschka.com/p/the-big-llm-architecture-comparison',
          youtube: 'https://www.youtube.com/watch?v=Mn_9W1nCFLo',
        },
        studyNote: `## Why DeepSeek-V3 Became a Must-Know AI Lab Interview Paper!
Three systems + modeling co-design breakthroughs that slashed training & serving costs by ~5×–10×:

1. **MLA (Multi-Head Latent Attention)**:
   - Even with GQA, KV-cache dominates long-context serving RAM.
   - MLA compresses both Keys and Values jointly into a **tiny low-rank latent vector \`c_KV\`** (~512 dims) and caches **ONLY \`c_KV\`**! At inference, up-projection matrices are **absorbed algebraically** into \`W_Q\` and \`W_O\` → **~93% KV-cache reduction** while matching or beating full MHA quality!
2. **Native FP8 Mixed-Precision Training**:
   - Fine-grained tile-wise (1×128 / 128×128) quantization prevents activation outliers from wrecking FP8 dynamic range — doubling H800/H100 tensor-core throughput!
3. **MTP (Multi-Token Prediction)**:
   - Trains lightweight sequential heads predicting tokens \`t+1, t+2\` simultaneously → denser training signal AND free built-in **Speculative Decoding draft head** at inference!`,
      },
      {
        id: 'ai-ssm-hybrid',
        title: 'Beyond Transformers: State Space Models (Mamba) & Hybrid Architectures',
        difficulty: 'Hard',
        sourceRef: 'Mamba (Gu & Dao) · Hybrid Attention-SSM (Jamba / Zamba)',
        links: {
          youtube: 'https://www.youtube.com/watch?v=8Q_tqwpTpVU',
          article: 'https://www.youtube.com/watch?v=iUfUFKQLGBQ',
          doc: 'https://lilianweng.github.io/posts/2023-01-27-the-transformer-family-v2/',
        },
        studyNote: `## Why Fixed-State Models (SSMs / Linear Attention) Exist
Transformers keep an **unbounded growing KV-cache** (\`O(L)\` memory, \`O(L^2)\` prefill). **Mamba / Selective SSMs** compress all prior context into a **fixed-size recurrent state \`h_t\`**!
- **Constant \`O(1)\` decode memory & latency** regardless of whether context is 1K or 1M tokens, plus **\`O(L)\` parallelizable training** via hardware-aware Parallel Scan!
- **Fundamental Theoretical Trade-Off (Huge Interview Point!)**:
  - Because state size is fixed, pure SSMs struggle on **exact verbatim recall / copying** (e.g., looking up a specific 12-digit order ID mentioned 50K tokens ago — a Transformer's KV-cache is lossless RAM, whereas an SSM is lossy compression!).
- **Production Winner — Hybrid Architectures**: Interleave ~7 Mamba/Local-Attention layers with ~1 Full Global Attention layer → massive KV-cache & throughput savings while retaining sharp needle-in-a-haystack recall!`,
      },
    ],
  },
];
