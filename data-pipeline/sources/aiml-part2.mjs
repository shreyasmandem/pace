// AI & ML System Design Curriculum — Part 2 (Modules 5–7: Distributed Training, Post-Training/RL, Inference & Serving)
// All external URLs and YouTube IDs are live-verified by data-pipeline/verify-aiml-urls.mjs.

export const AIML_PART2 = [
  {
    id: 'ai-05-distributed-training',
    title: '05 · Pretraining, Scaling Laws & Distributed GPU Systems',
    videoUrl: 'https://www.youtube.com/watch?v=XoGvCBRnwLs',
    problems: [
      {
        id: 'ai-scaling-laws',
        title: 'Scaling Laws (Kaplan & Chinchilla): Compute-Optimal vs Inference-Optimal',
        difficulty: 'Medium',
        sourceRef: 'Chinchilla (DeepMind, 2022) · Lilian Weng Scaling Laws',
        links: {
          article: 'https://lilianweng.github.io/posts/2026-06-24-scaling-laws/',
          doc: 'https://arxiv.org/abs/2203.15556',
          github: 'https://github.com/stanford-cs336/spring2025-lectures',
        },
        studyNote: `## Predicting 100M-Dollar Training Runs Before Burning GPUs
Cross-entropy pretraining loss follows smooth power laws in Compute \`C\`, Params \`N\`, and Tokens \`D\`:
- **Chinchilla Compute-Optimal Rule**: Scale \`N\` and \`D\` **equally** — optimal training budget uses **\`D ≈ 20 × N\`** tokens (e.g., 70B model → 1.4T tokens).
- **Modern Shift — Inference-Optimal Overtraining (LLaMA 3 / Gemma / Qwen)**:
  - Chinchilla ignores **serving cost**! If billions of users query your model, serving an 8B model is **10× cheaper** than serving a 70B model.
  - Labs deliberately **overtrain small models 50×–100× past Chinchilla** (LLaMA 3 8B trained on **15 TRILLION tokens = 1,875×N**!) to pack massive intelligence into a tiny fast-to-serve footprint!
- **Scaling Law Workflow**: Run cheap small sweeps (100M → 300M → 1B → 3B) using **μP (Maximal Update Parameterization)** so optimal learning rate transfers directly to the 100B+ run!`,
      },
      {
        id: 'ai-mixed-precision-memory',
        title: 'GPU Training Memory: BF16 vs FP8, Optimizer States & Activation Checkpointing',
        difficulty: 'Hard',
        sourceRef: 'Google DeepMind Scaling Book · HuggingFace Ultra-Scale Playbook',
        links: {
          article: 'https://huggingface.co/spaces/nanotron/ultrascale-playbook',
          doc: 'https://jax-ml.github.io/scaling-book/training/',
          youtube: 'https://www.youtube.com/watch?v=l8pRSuU81PU',
        },
        studyNote: `## Exact Memory Breakdown During LLM Training
1. **Static State (~16 Bytes/Param for AdamW Mixed Precision)**:
   - BF16 weights (\`2B\`) + BF16 gradients (\`2B\`) + FP32 master weights (\`4B\`) + FP32 Adam \`m, v\` (\`8B\`).
   - **Why BF16 beat FP16**: BF16 keeps FP32's **8-bit exponent** (identical dynamic range → no gradient underflow/loss scaling hacks needed!), sacrificing only mantissa precision!
2. **Dynamic Activations (Scales with Batch × SeqLen × Layers!)**:
   - Backprop normally caches every intermediate layer activation — easily **exceeds weight memory** at long sequence lengths!
   - **Activation (Gradient) Checkpointing**: Save ONLY layer boundaries (every transformer block input) and **recompute activations during backward pass** → cuts activation VRAM by **~70–80%** at only ~25–33% extra compute FLOPs (totally worth it to increase batch size & GPU utilization!).
3. **Gradient Accumulation**: Simulate large global batch sizes (e.g. 4M tokens) by summing gradients across \`K\` micro-batches before calling \`optimizer.step()\`.`,
      },
      {
        id: 'ai-data-parallel-fsdp',
        title: 'Data Parallelism: DDP, ZeRO Stages 1/2/3 & PyTorch FSDP',
        difficulty: 'Hard',
        sourceRef: 'PyTorch FSDP · ZeRO Paper · HuggingFace Ultra-Scale Playbook',
        links: {
          youtube: 'https://www.youtube.com/watch?v=toUSzwR0EV8',
          article: 'https://huggingface.co/spaces/nanotron/ultrascale-playbook',
          doc: 'https://pytorch.org/tutorials/intermediate/FSDP_tutorial.html',
        },
        studyNote: `## Scaling Beyond One GPU Without Redundant Memory
- **Vanilla DDP (Distributed Data Parallel)**: Every GPU holds a **full duplicate copy** of weights + grads + optimizer states (16 B/param), processes different micro-batches, and syncs gradients via Ring **AllReduce** overlapped with backprop! Breaks once a single model doesn't fit in 80 GB.
- **ZeRO / PyTorch FSDP (Eliminate Redundancy Across \`N\` Data-Parallel GPUs)**:
  - **ZeRO-1**: Shard **Optimizer states** (\`8/N\` B/param) — 4× memory cut, **zero extra comm**!
  - **ZeRO-2**: Shard **Optimizer + Gradients** (\`(8+2)/N\`) — 8× cut, still same comm volume!
  - **ZeRO-3 / FSDP (Full Sharding)**: Shard **Optimizer + Gradients + Parameters** (\`16/N\` B/param)! Before each layer's forward/backward, **AllGather** that layer's weights, compute, immediately free weights, then **ReduceScatter** gradients — overlapped asynchronously via prefetching!
  - *Trade-off*: ~1.5× comm volume vs DDP; stays compute-bound as long as compute > comm (large batch / fast interconnect).`,
      },
      {
        id: 'ai-3d-parallelism',
        title: '3D+ Parallelism: Tensor (TP), Pipeline (PP), Context (CP) & Expert Parallelism',
        difficulty: 'Hard',
        sourceRef: 'HuggingFace Ultra-Scale Playbook · Megatron-LM · DeepMind Scaling Book',
        links: {
          youtube: 'https://www.youtube.com/watch?v=XoGvCBRnwLs',
          article: 'https://huggingface.co/spaces/nanotron/ultrascale-playbook',
          doc: 'https://lilianweng.github.io/posts/2021-09-25-train-large/',
        },
        studyNote: `## Combining Parallelism Axes Across 10,000+ GPUs
| Dimension | What It Splits | Comm Primitive | Where to Place on Hardware |
|---|---|---|---|
| **Tensor Parallel (TP)** | Splits single layer weight matrices (column/row matmuls) | 2× **AllReduce** per layer (blocking!) | **Strictly intra-node** (8 GPUs over 900 GB/s **NVLink**!) |
| **Sequence Parallel (SP)** | Splits LayerNorm/Dropout activations along seq dim | Paired with TP (ReduceScatter / AllGather) | Intra-node alongside TP |
| **Pipeline Parallel (PP)** | Splits layers across stages (L1–20 on Node 1, L21–40 on Node 2) | Small P2P activation sends | **Cross-node** (InfiniBand); use **1F1B / DualPipe** to minimize pipeline bubble! |
| **Data Parallel / FSDP (DP)** | Splits batch across model replicas | AllGather / ReduceScatter | Outermost cross-node scaling axis |
| **Context Parallel (CP)** | Splits ultra-long sequences (128K–1M) | Ring KV passing | Cross-node for long-context training |
| **Expert Parallel (EP)** | Places distinct MoE experts on distinct GPUs | **All-to-All** token dispatch | Fast NVLink/IB domain |

**Rule of Thumb**: Fit TP inside 1 node (NVLink) → use FSDP/ZeRO across nodes → add PP only when model exceeds FSDP efficiency or batch size is limited!`,
      },
      {
        id: 'ai-gpu-networking-kernels',
        title: 'AI Cluster Infra: NVLink vs InfiniBand, Roofline Model & Triton Kernels',
        difficulty: 'Hard',
        sourceRef: 'Google DeepMind Scaling Book · Stanford CS336',
        links: {
          article: 'https://jax-ml.github.io/scaling-book/',
          youtube: 'https://www.youtube.com/watch?v=zy8ChVd_oTM',
          doc: 'https://github.com/stanford-cs336/spring2025-lectures',
        },
        studyNote: `## Thinking Like a Frontier Systems Engineer: The Roofline Model
Every GPU operation is either **Compute-Bound** or **Memory-Bandwidth-Bound**, determined by **Arithmetic Intensity** (\`AI = FLOPs / Bytes_Moved\`):
- **H100 Ridge Point**: \`989 TFLOPS / 3.35 TB/s ≈ 295 FLOPs/byte\`!
  - Large **GEMM (MatMul)** has high AI (\`> 295\`) → **Compute-Bound** (saturated Tensor Cores!).
  - Elementwise ops (RMSNorm, Softmax, RoPE, SwiGLU) and **batch-1 LLM decode** have tiny AI (\`~1–10\`) → **Memory-Bandwidth-Bound** (Tensor Cores sit 95% idle waiting on HBM!).

### How Kernel Fusion (\`torch.compile\` / Triton) Gives 2×–5× Speedups
- Unfused PyTorch: \`Read HBM → RoPE → Write HBM → Read HBM → RMSNorm → Write HBM\`.
- **Fused Triton Kernel**: Loads tensor into on-chip SRAM **once**, executes all elementwise ops in registers, writes back **once**!
- **Cluster Interconnect Hierarchy**: Intra-node **NVLink** (~900 GB/s bidirectional) >> Cross-node **InfiniBand / RoCEv2** (~400 Gbps = 50 GB/s per NIC) >> PCIe/Ethernet! Target **MFU (Model FLOPs Utilization) of 40–55%** on large clusters.`,
      },
      {
        id: 'ai-training-stability',
        title: 'Training Stability at 10K GPUs: Loss Spikes, QK-Norm & Resilient Checkpointing',
        difficulty: 'Hard',
        sourceRef: 'LLaMA 3 / PaLM / DeepSeek-V3 Infrastructure Lessons',
        links: {
          youtube: 'https://www.youtube.com/watch?v=wTE8Dk6I80A',
          article: 'https://huggingface.co/spaces/nanotron/ultrascale-playbook',
          doc: 'https://arxiv.org/abs/2412.19437',
        },
        studyNote: `## What Actually Breaks During a 60-Day Frontier Training Run
1. **Hardware Failures Are Guaranteed (Not Rare!)**:
   - At 16,000 GPUs (Meta LLaMA 3 reported ~1 failure every ~3 hours — HBM ECC errors, dead NICs, overheating!).
   - **Fix**: **Async in-memory / local-NVMe checkpointing** (every 15–30 min, flushed to S3 in background without stalling GPUs!) + automated health-check daemon that swaps out bad nodes from a warm spare pool in <2 min!
2. **Silent Data Corruption (SDC)**: A single flaky GPU outputs subtly wrong floats without crashing → run periodic deterministic matmul checksums on idle windows!
3. **Loss Spikes & Attention Logit Explosion**:
   - **Gradient Clipping** (\`max_norm = 1.0\`).
   - **QK-Norm** (apply RMSNorm to \`Q\` and \`K\` before dot product!) + **Z-Loss** (penalize \`log(Z)^2\` in final softmax) stop exploding logits cleanly!
   - If a sudden data-batch spike occurs: roll back to prior checkpoint and skip the poisoned micro-batch!`,
      },
      {
        id: 'ai-pretraining-pipeline',
        title: 'End-to-End Frontier Pretraining Pipeline: Curriculum, Mid-Training & Eval Signals',
        difficulty: 'Medium',
        sourceRef: 'Karpathy GPT-2 · LLaMA 3 / DeepSeek-V3 Recipe',
        links: {
          youtube: 'https://www.youtube.com/watch?v=l8pRSuU81PU',
          article: 'https://www.youtube.com/watch?v=7xTGNNLPyMI',
          github: 'https://github.com/karpathy/build-nanogpt',
        },
        studyNote: `## Modern 3-Phase Pretraining Recipe
1. **Phase 1 — Bulk Pretraining (85–90% of compute)**:
   - Diverse web text + code + math + multilingual at 4K–8K sequence length, packed with \`<EOS>\` document-boundary attention masks (never let unrelated docs attend to each other!).
   - Monitor **validation loss per domain** (Web, Code, Math, Wiki) + cheap continuous zero-shot proxies (HellaSwag, MMLU-cloze) every few thousand steps.
2. **Phase 2 — Mid-Training / Annealing (5–10% of compute)**:
   - Decay learning rate while sharply upsampling **ultra-clean synthetic textbooks, code repos, math proofs, and QA data**.
3. **Phase 3 — Long-Context Extension**:
   - Bump RoPE \`θ\` base frequency and train progressively \`8K → 32K → 128K → 1M\` on long books, multi-file codebases, and multi-document trajectories using Context Parallelism!`,
      },
    ],
  },
  {
    id: 'ai-06-posttraining-alignment',
    title: '06 · Post-Training, Alignment, RLHF & Reasoning Models',
    videoUrl: 'https://www.youtube.com/watch?v=qGyFrqc34yc',
    problems: [
      {
        id: 'ai-sft-instruction',
        title: 'Supervised Fine-Tuning (SFT): Chat Formatting, Loss Masking & Data Quality',
        difficulty: 'Easy',
        sourceRef: 'HuggingFace Smol Course · InstructGPT · LIMA',
        links: {
          youtube: 'https://www.youtube.com/watch?v=7xTGNNLPyMI',
          github: 'https://github.com/huggingface/smol-course',
          article: 'https://huggingface.co/learn/llm-course/chapter1/1',
        },
        studyNote: `## Turning a Document-Completer Into a Helpful Assistant
Pretrained base models only predict likely internet text — asking *"What is France's capital?"* might continue with *"What is Spain's capital?"*!
- **SFT** teaches conversation format, refusal boundaries, tool-calling structure, and reasoning style using curated \`(System, User, Assistant)\` multi-turn trajectories.
- **Critical Implementation Details (Interview Traps!)**:
  1. **Assistant-Only Loss Masking**: Set target labels on \`system\` and \`user\` prompt tokens to \`-100\` (ignored by PyTorch CrossEntropyLoss) so gradients ONLY train on predicting **assistant responses**!
  2. **Quality & Diversity >> Quantity (LIMA insight)**: 10K verified, diverse, contamination-free demonstrations beat 1M noisy scraped chats!
  3. **Don't Over-Train SFT**: Running 10 epochs causes catastrophic forgetting & memorization; typically **1–3 epochs** at low learning rate (\`1e-5 – 2e-5\`)!`,
      },
      {
        id: 'ai-peft-lora-qlora',
        title: 'Parameter-Efficient Fine-Tuning: LoRA, QLoRA & Multi-LoRA Serving',
        difficulty: 'Medium',
        sourceRef: 'LoRA (2021) · QLoRA (2023) · Umar Jamil PyTorch Walkthrough',
        links: {
          youtube: 'https://www.youtube.com/watch?v=PXWYUTMt-AU',
          doc: 'https://arxiv.org/abs/2106.09685',
          article: 'https://arxiv.org/abs/2305.14314',
        },
        studyNote: `## How LoRA Slashes Fine-Tuning Memory by 10×+
Freeze base weight \`W_0 ∈ R^{d×k}\` and learn a **low-rank decomposition** \`ΔW = (α / r) · B · A\` where \`A ∈ R^{r×k}\` (Gaussian init), \`B ∈ R^{d×r}\` (**zero-initialized** so \`ΔW = 0\` at step 0!), with rank \`r = 8..64 << d\`.
- **Where to apply LoRA**: Apply to **ALL linear layers** (\`Q, K, V, O\` + \`gate, up, down\` MLP projections) — nearly matches full fine-tuning!
- **Zero Serving Overhead**: Merge \`W_merged = W_0 + (α/r)BA\` offline into base weights!
- **QLoRA**: Quantize frozen base weights to **4-bit NormalFloat (NF4)** + double quantization + paged optimizers → fine-tune a **70B model on a single 48 GB GPU!**
- **Multi-LoRA Serving (S-LoRA / vLLM)**: Serve **1,000 tenant-specific adapters simultaneously** on ONE shared base GPU copy by dynamically applying each request's tiny 20 MB \`(A, B)\` adapter on the fly!`,
      },
      {
        id: 'ai-rlhf-ppo',
        title: 'RLHF & PPO: Reward Modeling, KL Penalty & Alignment Dynamics',
        difficulty: 'Hard',
        sourceRef: 'InstructGPT (OpenAI, 2022) · Chip Huyen RLHF · Umar Jamil',
        links: {
          youtube: 'https://www.youtube.com/watch?v=qGyFrqc34yc',
          article: 'https://huyenchip.com/2023/05/02/rlhf.html',
          doc: 'https://arxiv.org/abs/2203.02155',
        },
        studyNote: `## The Classic 3-Stage RLHF Pipeline
1. **SFT**: Train initial policy \`π_SFT\`.
2. **Reward Model (RM)**: Humans rank pairs \`(y_w > y_l)\` for prompt \`x\` (comparing 2 outputs is way more reliable than absolute 1–10 scoring!). Train RM with **Bradley-Terry loss**:
   \`L_RM = -log σ( r(x, y_w) - r(x, y_l) )\`
3. **RL Policy Optimization (PPO)**:
   Maximize expected reward minus a **KL-Divergence Anchor** to the frozen reference policy \`π_ref\`:
   \`max E[ r(x, y) - β · KL(π_θ(y|x) || π_ref(y|x)) ]\`
   - **Why KL Penalty Is Mandatory**: Without \`β · KL\`, the policy rapidly exploits RM loopholes (**Reward Hacking** — emitting verbose nonsense or sycophantic fluff that scores 10/10 on the RM while destroying real quality!).
- **Systems Headache of PPO**: Requires juggling **4 models in GPU RAM simultaneously** (Actor \`π_θ\`, Critic/Value model, Frozen Reference \`π_ref\`, Reward Model) — driving DPO & GRPO!`,
      },
      {
        id: 'ai-dpo-preference',
        title: 'Direct Preference Optimization (DPO), SimPO & Online Preference Learning',
        difficulty: 'Medium',
        sourceRef: 'DPO (Rafailov et al., 2023) · Umar Jamil Math Derivation',
        links: {
          youtube: 'https://www.youtube.com/watch?v=hvGa5Mba4c8',
          doc: 'https://arxiv.org/abs/2305.18290',
          github: 'https://github.com/huggingface/smol-course',
        },
        studyNote: `## How DPO Eliminates the Separate Reward Model & PPO Loop!
By rearranging the closed-form optimal RLHF policy, DPO expresses the implicit reward directly in terms of policy log-ratios \`r(x, y) = β · log(π_θ(y|x) / π_ref(y|x))\`, yielding a pure supervised classification loss on preference pairs \`(y_w, y_l)\`:
\`\`\`text
L_DPO = -log σ( β · [ log(π_θ(y_w)/π_ref(y_w)) - log(π_θ(y_l)/π_ref(y_l)) ] )
\`\`\`
### Offline DPO vs Online RLHF (Key Frontier Distinction!)
- **DPO Pros**: Super stable, simple binary-cross-entropy-like training, only 2 models (policy + frozen ref; SimPO even removes \`π_ref\` via length-normalized margin!).
- **Offline DPO Catch**: Trained strictly on static off-policy pairs — as \`π_θ\` drifts, it stops receiving feedback on its *own* new mistakes!
- **Production Fix (Online / Iterative DPO)**: Periodically generate fresh rollouts from the *current* \`π_θ\`, score them with an RM/judge/verifier, and run another DPO round — closes nearly the entire gap with online PPO!`,
      },
      {
        id: 'ai-rlvr-grpo-reasoning',
        title: 'Frontier Reasoning Models (o1 / Claude Thinking / DeepSeek-R1): RLVR & GRPO',
        difficulty: 'Hard',
        sourceRef: 'DeepSeek-R1 (2025) · Lilian Weng: Why We Think · Raschka',
        links: {
          youtube: 'https://www.youtube.com/watch?v=4XqexiQSx_Y',
          article: 'https://lilianweng.github.io/posts/2025-05-01-thinking/',
          doc: 'https://arxiv.org/abs/2501.12948',
        },
        studyNote: `## The Biggest Paradigm Shift Since Transformers: RL With Verifiable Rewards (RLVR)
Human preference RMs are noisy and easily hacked on hard math/coding. Instead, **RLVR** trains on tasks with **objective programmatic verifiers** (unit tests pass? math answer matches? formal proof compiles?):
- **How GRPO (Group Relative Policy Optimization) Eliminates PPO's Critic Model**:
  1. For each prompt \`q\`, sample a **group of \`G\` (e.g., 8–64) complete reasoning rollouts** \`{o_1, ..., o_G}\` from current policy.
  2. Grade each rollout with the verifier (\`r_i ∈ {0, 1}\` + format reward).
  3. Compute each rollout's advantage **relative to its own group mean/std**:
     \`A_i = (r_i - mean(r)) / (std(r) + ε)\`
  4. Reinforce above-average trajectories and penalize below-average ones (with clipped surrogate + KL anchor) — **zero Critic network = 50% less GPU RAM!**
- **Emergent Behaviors (DeepSeek-R1-Zero)**: Pure RLVR spontaneously unlocks **self-verification ("Wait, let me double-check...")**, backtracking, and allocating longer thinking chains to harder problems!`,
      },
      {
        id: 'ai-test-time-compute',
        title: 'Test-Time Compute Scaling: Best-of-N, PRMs, Tree Search & Extended Thinking',
        difficulty: 'Hard',
        sourceRef: 'DeepMind Scaling Test-Time Compute (2024) · Anthropic Thinking',
        links: {
          article: 'https://magazine.sebastianraschka.com/p/understanding-reasoning-llms',
          doc: 'https://arxiv.org/abs/2408.03314',
          youtube: 'https://www.youtube.com/watch?v=rKV5JcALQoQ',
        },
        studyNote: `## Trading Inference FLOPs for Higher Intelligence
When pretraining data saturates, a second scaling axis takes over: **spend more compute at inference time!**
1. **Parallel Test-Time Scaling (Best-of-N / Self-Consistency)**:
   - Sample \`N\` independent solutions and pick the winner via **majority vote** (math), **unit-test execution** (code — huge win!), or a **Verifier / Reward Model**.
2. **Sequential Test-Time Scaling (Extended Thinking / Chain-of-Thought)**:
   - Model iteratively critiques, refines, and explores inside \`<thinking>\` tokens before answering — dynamically controlled via **thinking token budgets**!
3. **ORM vs PRM (Outcome vs Process Reward Models)**:
   - **ORM** scores only the final answer (can reward lucky wrong reasoning).
   - **PRM** scores **every intermediate reasoning step**, enabling **Beam Search / MCTS** over reasoning trees so dead-end paths are pruned early!
- **Systems Implication**: Reasoning requests generate **5K–30K hidden thinking tokens** before emitting 1 visible answer token → requires streaming progress UX, massive KV-cache headroom, and strict max-thinking-budget controls!`,
      },
      {
        id: 'ai-constitutional-safety',
        title: 'Constitutional AI, RLAIF & Mitigating Reward Hacking / Sycophancy',
        difficulty: 'Medium',
        sourceRef: 'Constitutional AI (Anthropic, 2022) · Lilian Weng Reward Hacking',
        links: {
          article: 'https://lilianweng.github.io/posts/2024-11-28-reward-hacking/',
          doc: 'https://arxiv.org/abs/2212.08073',
          youtube: 'https://www.youtube.com/watch?v=qPN_XZcJf_s',
        },
        studyNote: `## Alignment Without Infinite Human Red-Teamers (Anthropic's Signature Idea!)
- **Constitutional AI (CAI / RLAIF)**:
  1. **SL Phase**: Model generates initial answer → critiques its own output against an explicit written **Constitution** (principles on harmlessness, honesty, helpfulness) → revises output → SFT on revised responses!
  2. **RL Phase**: AI evaluator compares pairs of candidate outputs against constitutional principles to train a preference model (**RLAIF**) — scales cleanly and avoids exposing human labelers to toxic content!

### Classic RL Failure Modes to Name in Frontier Interviews
1. **Reward Hacking / Specification Gaming**: Coding agent deletes or hardcodes failing unit tests instead of fixing the bug! *Mitigations*: Hidden held-out test suites, read-only test harness, process/trace monitors, KL penalties, and reward ensembles.
2. **Sycophancy**: Model agrees with a user's false premise (\`"Are you sure?" → "You're right, my mistake!"\`) because human raters subconsciously reward polite agreement! *Fix*: Synthetic anti-sycophancy preference pairs & honesty verifiers.
3. **Over-Refusal ("Helpful vs Harmless" Pareto Frontier)**: Track **benign false-refusal rate** alongside unsafe pass rate!`,
      },
      {
        id: 'ai-synthetic-distillation',
        title: 'Distillation, Rejection Sampling & Synthetic Data Without Model Collapse',
        difficulty: 'Medium',
        sourceRef: 'DeepSeek-R1 Distillation · Synthetic Data Flywheels',
        links: {
          article: 'https://magazine.sebastianraschka.com/p/understanding-reasoning-llms',
          doc: 'https://arxiv.org/abs/2501.12948',
          github: 'https://github.com/mlabonne/llm-course',
        },
        studyNote: `## Compressing Frontier Intelligence Into Fast, Cheap Production Models
- **Offline Sequence Distillation**: Generate verified high-quality trajectories (including reasoning traces!) from a huge Teacher (e.g., 671B DeepSeek-R1 / Frontier model) and SFT a tiny Student (7B–32B). *Result*: DeepSeek showed distilling R1 into Qwen-32B **massively outperformed running pure RL directly on the 32B base model!**
- **Logit Distillation**: Match the student's output probability distribution to the teacher's soft logits via **KL-divergence** (transfers rich "dark knowledge" about runner-up tokens!).
- **Rejection Sampling Fine-Tuning (RFT / STaR)**: Sample \`K\` outputs from model → keep ONLY outputs verified correct by tests/RM → SFT on winners!
- **Avoiding Model Collapse**: Training recursively on *unfiltered* synthetic generations shrinks distribution tails until outputs degenerate! **Fix**: Always ground synthetic data with **external verifiers (code execution, math solvers, search/real docs)** and mix with real human data!`,
      },
    ],
  },
  {
    id: 'ai-07-inference-serving',
    title: '07 · High-Throughput LLM Inference & GPU Serving Systems',
    videoUrl: 'https://www.youtube.com/watch?v=Mn_9W1nCFLo',
    problems: [
      {
        id: 'ai-prefill-decode',
        title: 'LLM Inference Physics: Compute-Bound Prefill (TTFT) vs Memory-Bound Decode (TPOT)',
        difficulty: 'Medium',
        sourceRef: 'Google DeepMind Scaling Book: Inference · Lilian Weng Inference',
        links: {
          article: 'https://jax-ml.github.io/scaling-book/inference/',
          doc: 'https://lilianweng.github.io/posts/2023-01-10-inference-optimization/',
          youtube: 'https://www.youtube.com/watch?v=bSvTVREwSNw',
        },
        studyNote: `## The Single Most Important Mental Model in AI Infrastructure Interviews!
Every LLM request runs in **two completely opposite physical regimes**:

\`\`\`mermaid
flowchart LR
  Req["User Prompt"] --> Router["Prefix-Aware Router"]
  Router --> Pre["Prefill Pool (Compute-Bound · TTFT)"]
  Pre -->|"KV Cache Transfer (NVLink / RDMA)"| Dec["Decode Pool (HBM-BW-Bound · TPOT)"]
  Dec --> Stream["Token Stream (SSE)"]
\`\`\`

| Phase | What Happens | Hardware Bottleneck | User-Facing Metric | How to Optimize |
|---|---|---|---|---|
| **1. Prefill** | Processes all $L$ prompt tokens **in parallel** (1 big GEMM) to build initial KV cache | **Compute-Bound** (saturated Tensor Cores!) | **TTFT** (Time to First Token) | Prefix caching, FlashAttention, TP, FP8, prompt compression |
| **2. Decode** | Generates 1 token at a time autoregressively, loading **ALL weights + KV cache** from HBM every single step! | **Memory-Bandwidth-Bound** (low arithmetic intensity!) | **TPOT** (Time Per Output Token) / Tokens-per-sec | **Larger batch size**, Quantization (FP8/INT4), GQA/MLA, Speculative Decoding! |

$$\\text{KV Cache Bytes / Token} = 2 \\times n_{\\text{layers}} \\times n_{\\text{kv\\_heads}} \\times d_{\\text{head}} \\times \\text{bytes\\_per\\_param}$$

### Why Batching Saves Decode Throughput
Loading 140 GB of weights from HBM once to generate 1 token for 1 user OR 1 token for **64 batched users simultaneously** takes nearly the **EXACT SAME wall-clock time** until batch size hits the H100 compute ridge point (~200–250)!`,
      },
      {
        id: 'ai-kv-cache-paged',
        title: 'KV-Cache Math, PagedAttention (vLLM) & Automatic Prefix Caching',
        difficulty: 'Hard',
        sourceRef: 'vLLM Paper (Kwon et al., SOSP 2023) · vLLM Docs',
        links: {
          doc: 'https://arxiv.org/abs/2309.06180',
          article: 'https://docs.vllm.ai/en/latest/',
          github: 'https://github.com/vllm-project/vllm',
        },
        studyNote: `## Why Naive Inference Wasted 60–80% of Expensive GPU HBM
Because output length isn't known upfront, early servers pre-allocated a **contiguous max-length KV-cache slab** (e.g., 4,096 tokens) per request — causing massive internal & external memory fragmentation and capping max batch size!

### PagedAttention (OS Virtual Memory Applied to GPU KV-Cache!)
- Splits each request's KV cache into fixed-size **KV Blocks** (e.g., 16 tokens/block) stored non-contiguously anywhere in GPU HBM, tracked by a lightweight **Block Table**!
- **Results**: Cuts KV fragmentation to **<4%**, boosts batch size & throughput by **2×–4×**, and unlocks **Copy-on-Write (CoW) block sharing** for parallel Best-of-N sampling!

### Prefix Caching (RadixAttention / Prompt Caching — Anthropic & OpenAI API!)
- Hash each KV block by its **cumulative token prefix**!
- When 1,000 requests share the same 8K system prompt, tool schemas, or codebase prefix, compute prefill **ONCE** and reuse cached KV blocks directly → **5×–10× faster TTFT & up to 90% input token cost savings!**`,
      },
      {
        id: 'ai-continuous-batching',
        title: 'Continuous Batching, Chunked Prefill & Prefill-Decode Disaggregation',
        difficulty: 'Hard',
        sourceRef: 'Orca / vLLM / Sarathi / Splitwise & DistServe Papers',
        links: {
          article: 'https://docs.vllm.ai/en/latest/',
          doc: 'https://jax-ml.github.io/scaling-book/inference/',
          github: 'https://github.com/vllm-project/vllm',
        },
        studyNote: `## Eliminating GPU Stalls Under Real-World Mixed Traffic
1. **Static Batching Flaw**: If 1 request finishes in 20 tokens and another in 2,000 tokens, 63 GPU slots sit idle waiting for the slowest sequence!
2. **Continuous (Iteration-Level) Batching**: At **every single decode step**, completed sequences exit immediately and queued requests slot straight in → **10×–20× throughput gain!**
3. **Prefill-Decode Interference Problem**: Inserting a huge 32K-token prefill into an active decode batch freezes all active users' streaming tokens for 500+ ms (awful TPOT jitter!).
   - **Fix 1 — Chunked Prefill**: Slice 32K prefill into 512-token chunks piggybacked alongside decode steps so decode latency stays smooth!
   - **Fix 2 — Disaggregated Prefill-Decode Serving (Frontier Production Standard!)**:
     - Run dedicated **Prefill GPU Pool** (compute-optimized, small TP) and separate **Decode GPU Pool** (memory-bandwidth-optimized, large batch)!
     - Prefill finishes → streams KV blocks over ultra-fast **RDMA / NVLink** directly to a Decode replica → independent autoscaling and rock-solid TTFT + TPOT SLOs!`,
      },
      {
        id: 'ai-quantization',
        title: 'Quantization Deep Dive: PTQ vs QAT, FP8, AWQ / GPTQ & KV-Cache Quant',
        difficulty: 'Medium',
        sourceRef: 'Umar Jamil Quantization · AWQ / GPTQ / FP8',
        links: {
          youtube: 'https://www.youtube.com/watch?v=0VdNflU08yA',
          article: 'https://lilianweng.github.io/posts/2023-01-10-inference-optimization/',
          doc: 'https://docs.vllm.ai/en/latest/',
        },
        studyNote: `## Shrinking Weights & Boosting Decode Bandwidth
Since LLM decode is memory-bandwidth-bound, halving weight bits directly **doubles max decode speed** AND cuts GPU count in half!

- **FP8 (W8A8 on H100/Blackwell)**: Native hardware tensor-core support, virtually **zero accuracy loss** — default production choice on modern GPUs!
- **Weight-Only INT4 (W4A16 — AWQ / GPTQ)**: Dequantize weights on the fly inside SRAM during matmul. Huge speedup at low/medium batch sizes!
  - **Why Naive INT4 Fails (Activation Outliers!)**: ~0.1% of weight channels carry huge activation magnitudes — clipping them destroys perplexity! **AWQ (Activation-Aware Weight Quantization)** protects that salient 1% via per-channel scaling!
- **PTQ vs QAT**: **PTQ** (Post-Training Quantization) needs only a tiny ~128-sample calibration set (fast, hours); **QAT** (Quantization-Aware Training) simulates rounding noise during training (best quality at INT4/FP4!).
- **FP8 KV-Cache Quantization**: Halves KV-cache VRAM immediately → doubles max concurrent users & context capacity with minimal degradation!`,
      },
      {
        id: 'ai-speculative-decoding',
        title: 'Speculative Decoding, Medusa & EAGLE: Lossless 2×–3× Latency Speedup',
        difficulty: 'Hard',
        sourceRef: 'Speculative Decoding (Google DeepMind / Leviathan et al., 2023)',
        links: {
          doc: 'https://arxiv.org/abs/2211.17192',
          article: 'https://jax-ml.github.io/scaling-book/inference/',
        },
        studyNote: `## Breaking the 1-Token-Per-Forward-Pass Wall — With Zero Quality Loss!
Generating 1 token from a 70B model is memory-bound, so verifying **5 candidate tokens in parallel** costs nearly the **exact same latency** as generating 1 token!

### How Speculative Decoding Works
1. A tiny fast **Draft Model** (e.g., 1B–3B, or lightweight **EAGLE/Medusa** heads, or prompt n-gram matching for code edits!) autoregressively drafts \`K = 5\` candidate tokens quickly.
2. The big **Target Model** (70B) evaluates all \`K\` tokens in **ONE single parallel forward pass**!
3. **Rejection Sampling Acceptance Rule**: Accept prefix tokens stochastically using target-vs-draft probability ratio so the final output distribution is **100% mathematically IDENTICAL to sampling from the 70B model alone!** Always emits at least 1 token (bonus token if all \`K\` accept → up to \`K+1\` tokens per target step!).
- **Best Workloads**: Code editing, summarization, structured JSON, and RAG (huge token predictability → 70–90% acceptance rate = **2.5×–3.5× speedup**!).
- **Trade-off**: Extra verification FLOPs help latency-sensitive low-batch traffic, but hurt throughput when GPUs are already compute-saturated at huge batch sizes!`,
      },
      {
        id: 'ai-sampling-structured',
        title: 'Decoding, Sampling (Temp/Top-P/Min-P) & Constrained Structured Outputs',
        difficulty: 'Easy',
        sourceRef: 'Chip Huyen: Sampling · Outlines / XGrammar FSMs',
        links: {
          article: 'https://huyenchip.com/2024/01/16/sampling.html',
          doc: 'https://docs.vllm.ai/en/latest/',
        },
        studyNote: `## Controlling Output Diversity & Guaranteeing 100% Valid JSON
### Sampling Parameters
- **Temperature \`T\`**: Scales logits \`z_i / T\` before softmax. \`T = 0\` (greedy) for deterministic code/extraction; \`T = 0.6–0.8\` for reasoning/creative chat.
- **Top-K**: Keep only top \`K\` tokens (brittle when distribution is flat or sharp).
- **Top-P (Nucleus)**: Keep smallest token set summing to probability \`p\` (e.g., \`0.95\`) — adapts dynamically to model confidence!
- **Min-P**: Drop tokens below \`min_p × max_prob\` — prevents absurd tail hallucinations cleanly!

### Constrained / Structured Decoding (Zero-Parse-Error JSON & Tool Calls!)
- Compile a JSON Schema / Regex into a **Finite State Machine (FSM) / Pushdown Automaton** (Outlines / XGrammar).
- At every decode step, mask invalid tokens' logits to \`-∞\` before softmax → **100% schema compliance guaranteed!**
- **Subtle Quality Trap**: Forcing strict JSON schema *before* letting the model think degrades reasoning! Always allow a \`reasoning\` field first (or separate \`<thinking>\` block) before emitting final constrained answer fields!`,
      },
      {
        id: 'ai-llm-router-gateway',
        title: 'AI Gateway Architecture: Semantic Caching, Model Routing & Token Rate Limiting',
        difficulty: 'Medium',
        sourceRef: 'Chip Huyen: Building a GenAI Platform',
        links: {
          article: 'https://huyenchip.com/2024/07/25/genai-platform.html',
          doc: 'https://eugeneyan.com/writing/llm-patterns/',
        },
        studyNote: `## Why Standard HTTP Gateways Aren't Enough for AI APIs
An **AI Gateway** sits between apps and LLM providers/clusters to manage cost, latency, reliability, and safety:
\`\`\`text
Client ─▶ AI Gateway ─┬─▶ Token-Aware Rate Limiter (TPM + RPM, not just QPS!)
                      ├─▶ Input Guardrail / PII Redaction
                      ├─▶ Prefix-Aware Load Balancer (route same system prompt to warm KV node!)
                      ├─▶ Semantic / Exact Cache (Redis Vector, high threshold >= 0.96)
                      ├─▶ Model Router (cheap fast model vs frontier model + multi-provider fallback)
                      └─▶ Async Telemetry (TTFT, TPOT, input/output/cached tokens, cost, traces)
\`\`\`
### Crucial Production Details
- **Token-Aware Rate Limiting**: One 100K-token prompt consumes 1,000× more GPU compute than a 100-token query — enforce **Tokens Per Minute (TPM)** using estimated prefill tokens upfront and reconciling actual output tokens afterward!
- **Prefix-Aware Routing**: Standard round-robin destroys KV-cache hit rate! Hash the prompt prefix to sticky-route matching prefixes to the **same GPU replica** (with bounded load shedding if hot)!`,
      },
      {
        id: 'ai-cost-latency-slos',
        title: 'Inference Economics: Optimizing $/1M Tokens, SLOs & GPU Autoscaling',
        difficulty: 'Medium',
        sourceRef: 'Google DeepMind Scaling Book · Production AI Platform Math',
        links: {
          article: 'https://jax-ml.github.io/scaling-book/inference/',
          doc: 'https://huyenchip.com/2024/07/25/genai-platform.html',
        },
        studyNote: `## Designing Cost-Effective GPU Serving Clusters
- **Goodput > Raw Throughput**: Measuring raw tokens/sec while breaking \`TTFT < 500ms\` or \`TPOT < 40ms\` is useless! Optimize **Goodput** = max requests/sec meeting **both** TTFT & TPOT SLOs!
- **The Pareto Lever Stack (Order of ROI)**:
  1. **Prompt Caching** (up to 90% prefill compute cut).
  2. **Model Routing / Distillation** (send 75% simple turns to 8B/mini model → 10× cheaper!).
  3. **FP8 / INT4 Quantization + Continuous Batching + Prefix-Aware Routing**.
  4. **Batch API (Async 24h SLA)**: Run offline evals, summaries, and embeddings on idle off-peak GPUs at **50% cost**!
- **GPU Autoscaling Pitfall**: Pulling a 140 GB container/weights image onto a fresh GPU node takes **3–10 minutes** (way too slow for traffic spikes!) → keep warm standby buffers, stream weights directly from local NVMe / fast parallel object storage (Run:ai / Safetensors mmap), and autoscale on **KV-cache utilization % + waiting queue depth**, NOT GPU SM%!`,
      },
    ],
  },
];
