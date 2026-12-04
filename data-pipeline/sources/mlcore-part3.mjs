// Core ML & LLM Mechanics Curriculum — Part 3 (Modules 9–11: RL/Alignment Math, Generative Modeling, ICL & Interpretability)
// All external URLs and YouTube IDs are 100% free and verified by data-pipeline/verify-mlcore-urls.mjs.

export const MLCORE_PART3 = [
  {
    id: 'ml-09-rl-alignment-math',
    title: '09 · Reinforcement Learning, RLHF, DPO & Frontier Reasoning Math',
    videoUrl: 'https://www.youtube.com/watch?v=8jtAzxUwDj0',
    problems: [
      {
        id: 'ml-mdp-bellman',
        title: 'RL Foundations: MDPs, Discounted Return & Bellman Optimality Equations',
        difficulty: 'Easy',
        sourceRef: 'OpenAI Spinning Up Ch. 1 · Lilian Weng RL Overview',
        links: {
          article: 'https://spinningup.openai.com/en/latest/spinningup/rl_intro.html',
          doc: 'https://lilianweng.github.io/posts/2018-02-19-rl-overview/',
          practice: 'https://www.deep-ml.com/problems/157',
        },
        studyNote: `## Mathematical Foundations of Sequential Decision-Making
An **MDP** is \`(S, A, P, R, γ)\` maximizing expected discounted return \`G_t = Σ_{k=0..∞} γ^k r_{t+k}\`:
- **State Value \`V^π(s)\`**: Expected return starting from state \`s\` under policy \`π\`.
- **Action Value \`Q^π(s, a)\`**: Expected return taking action \`a\` in state \`s\`, then following \`π\`.
- **Advantage \`A^π(s, a) = Q^π(s, a) - V^π(s)\`**: How much **better or worse** action \`a\` is compared to the average action in state \`s\`!
- **Bellman Optimality Equation**:
  \`Q*(s, a) = E[ r + γ · max_{a'} Q*(s', a') ]\`
  - **On-Policy** (REINFORCE, PPO, GRPO): Learns strictly from fresh rollouts of current policy \`π_θ\`.
  - **Off-Policy** (Q-Learning / DQN / SAC): Can reuse historical replay buffer transitions!`,
      },
      {
        id: 'ml-policy-gradient-reinforce',
        title: 'Policy Gradient Theorem, Log-Derivative Trick & Baseline Variance Reduction',
        difficulty: 'Medium',
        sourceRef: 'OpenAI Spinning Up Ch. 3 · Lilian Weng Policy Gradients',
        links: {
          article: 'https://spinningup.openai.com/en/latest/spinningup/rl_intro3.html',
          doc: 'https://lilianweng.github.io/posts/2018-04-08-policy-gradient/',
          practice: 'https://www.deep-ml.com/problems/122',
        },
        studyNote: `## Exact Derivation of the Policy Gradient Theorem!
We want \`∇_θ J(θ) = ∇_θ E_{τ ~ π_θ}[ R(τ) ]\`, where rewards \`R(τ)\` (e.g., unit tests passing!) are **NOT differentiable** wrt \`θ\`!
- **Log-Derivative Trick (\`∇ P = P · ∇ log P\`)**:
  \`\`\`text
  ∇_θ J(θ) = E_{τ ~ π_θ} [ Σ_t ∇_θ log π_θ(a_t | s_t) · (G_t - b(s_t)) ]
  \`\`\`
  Notice the environment dynamics \`P(s_{t+1}|s_t, a_t)\` **cancel out completely** — you never need a differentiable simulator!
- **Why Subtracting Any State-Only Baseline \`b(s_t)\` Is Unbiased (Favorite Frontier Proof!)**:
  \`E_{a ~ π}[ ∇_θ log π(a|s) · b(s) ] = b(s) · Σ_a ∇_θ π(a|s) = b(s) · ∇_θ(1) = 0\`!
  Expected gradient is **100% unchanged**, while variance plummets (and negative advantages actively push down bad trajectories)!`,
      },
      {
        id: 'ml-actor-critic-gae',
        title: 'Actor-Critic Methods, TD Error & Generalized Advantage Estimation (GAE)',
        difficulty: 'Medium',
        sourceRef: 'OpenAI Spinning Up · Schulman GAE',
        links: {
          article: 'https://lilianweng.github.io/posts/2018-04-08-policy-gradient/',
          doc: 'https://spinningup.openai.com/en/latest/spinningup/rl_intro3.html',
        },
        studyNote: `## Balancing Bias vs Variance in Advantage Estimation
- **Monte Carlo Return (\`G_t - V(s_t)\`)**: **Zero bias**, **huge variance** (noisy over long trajectories!).
- **1-Step TD Residual (\`δ_t = r_t + γ V(s_{t+1}) - V(s_t)\`)**: **Low variance**, **biased** if Critic \`V\` is inaccurate!
- **GAE (\`λ ∈ [0, 1]\`)**: Exponentially weighted blend of k-step TD errors:
  \`Â_t^{GAE} = Σ_{l=0..∞} (γ λ)^l δ_{t+l}\`
  - \`λ = 0\` → pure 1-step TD (low variance); \`λ = 1\` → pure Monte Carlo (zero bias); \`λ ≈ 0.95\` is the PPO sweet spot!
- **LLM Note**: In RLHF, reward only arrives at the final \`<EOS>\` token (\`r_T = RM(x, y)\`, intermediate \`r_t = -β KL_t\`), so accurate Critic credit assignment is hard — motivating Critic-free GRPO!`,
      },
      {
        id: 'ml-ppo-math',
        title: 'Proximal Policy Optimization (PPO): Importance Ratio & Clipped Surrogate',
        difficulty: 'Hard',
        sourceRef: 'PPO (Schulman et al., 2017) · OpenAI Spinning Up · Julia Turc',
        links: {
          youtube: 'https://www.youtube.com/watch?v=8jtAzxUwDj0',
          doc: 'https://arxiv.org/abs/1707.06347',
          article: 'https://spinningup.openai.com/en/latest/algorithms/ppo.html',
        },
        studyNote: `## Why Naive Policy Gradient Collapses — And How PPO Prevents It!
Taking multiple gradient steps on one batch of rollouts pushes \`π_θ\` too far from \`π_old\` → catastrophic collapse!
- **Importance Sampling Ratio**: \`r_t(θ) = π_θ(a_t | s_t) / π_old(a_t | s_t)\` (starts at \`1.0\`).
- **PPO Clipped Surrogate Objective**:
  \`\`\`text
  L_CLIP(θ) = E[ min( r_t(θ) · Â_t ,  clip(r_t(θ), 1 - ε, 1 + ε) · Â_t ) ]    (ε ≈ 0.2)
  \`\`\`
- **Exact Pessimistic Mechanism (Trace Both Signs of \`Â_t\`!)**:
  - If \`Â_t > 0\` (good action): objective caps once \`r_t > 1 + ε\` → stops greedily over-boosting that token!
  - If \`Â_t < 0\` (bad action): objective caps once \`r_t < 1 - ε\` → stops catastrophically collapsing probability to 0!
  - Taking \`min\` gives a **pessimistic lower bound**, enabling safe multi-epoch minibatch updates per rollout batch!`,
      },
      {
        id: 'ml-rlhf-bradley-terry',
        title: 'RLHF Mechanics: Bradley-Terry Reward Model & Reverse-KL Regularization',
        difficulty: 'Hard',
        sourceRef: 'InstructGPT (2022) · Umar Jamil RLHF Math & PyTorch',
        links: {
          youtube: 'https://www.youtube.com/watch?v=qGyFrqc34yc',
          doc: 'https://arxiv.org/abs/2203.02155',
          article: 'https://huyenchip.com/2023/05/02/rlhf.html',
        },
        studyNote: `## Exact Math of RLHF From Pairwise Comparisons
1. **Bradley-Terry Preference Model**: Probability human prefers \`y_w\` over \`y_l\` given prompt \`x\`:
   \`P(y_w ≻ y_l | x) = σ( r_φ(x, y_w) - r_φ(x, y_l) )\`
   Train scalar Reward Model \`r_φ\` by minimizing \`-log σ(r(x, y_w) - r(x, y_l))\`. *(Notice: shift-invariant — adding \`+100\` to all rewards doesn't change loss, so normalize RM outputs before RL!)*
2. **KL-Regularized RL Objective**:
   \`max_θ E[ r_φ(x, y) - β · log(π_θ(y|x) / π_ref(y|x)) ]\`
   - Uses **Reverse KL \`KL(π_θ || π_ref)\`** (mode-seeking) to prevent the model from drifting out of the Reward Model's training distribution (where RM scores become garbage = **Goodhart's Law / Reward Hacking**)!`,
      },
      {
        id: 'ml-dpo-derivation',
        title: 'DPO Mathematical Derivation: Closed-Form Policy & Implicit Reward',
        difficulty: 'Hard',
        sourceRef: 'DPO (Rafailov et al., 2023) · Umar Jamil Derivation',
        links: {
          youtube: 'https://www.youtube.com/watch?v=hvGa5Mba4c8',
          doc: 'https://arxiv.org/abs/2305.18290',
        },
        studyNote: `## The 4-Line Proof That Took Over Alignment Interviews!
1. The KL-regularized RLHF objective has an **exact closed-form optimal policy**:
   $$\\pi^*(y|x) = \\frac{1}{Z(x)}\\,\\pi_{\\text{ref}}(y|x)\\exp\\!\\left(\\frac{r(x, y)}{\\beta}\\right)$$
2. Solve algebraically for the reward $r(x, y)$ in terms of $\\pi^*$:
   $$r(x, y) = \\beta \\log \\frac{\\pi^*(y|x)}{\\pi_{\\text{ref}}(y|x)} + \\beta \\log Z(x)$$
3. Substitute into Bradley-Terry $r(x, y_w) - r(x, y_l)$ — the intractable partition function **$\\beta \\log Z(x)$ CANCELS OUT IDENTICALLY!!**
4. **Resulting DPO Loss**:
   $$\\mathcal{L}_{\\text{DPO}}(\\pi_\\theta; \\pi_{\\text{ref}}) = -\\mathbb{E}\\!\\left[\\log \\sigma\\!\\left(\\beta \\log \\frac{\\pi_\\theta(y_w|x)}{\\pi_{\\text{ref}}(y_w|x)} - \\beta \\log \\frac{\\pi_\\theta(y_l|x)}{\\pi_{\\text{ref}}(y_l|x)}\\right)\\right]$$
- **Gradient Intuition**: Weights each pair dynamically by **how badly the current policy mis-ranks it** ($\\sigma(\\hat{r}_l - \\hat{r}_w)$), pushing $\\pi_\\theta(y_w)$ up and $\\pi_\\theta(y_l)$ down!
- **Known Pitfall**: Can sometimes lower **both** $\\log \\pi(y_w)$ and $\\log \\pi(y_l)$ (just lowering $y_l$ faster!) → mitigated by adding a small SFT NLL anchor term or using online rollouts!`,
      },
      {
        id: 'ml-grpo-rlvr-math',
        title: 'Frontier Reasoning Math (DeepSeek-R1): RLVR & GRPO Group-Normalized Advantage',
        difficulty: 'Hard',
        sourceRef: 'DeepSeek-R1 (2025) · StatQuest GRPO · Lilian Weng Thinking',
        links: {
          youtube: 'https://www.youtube.com/watch?v=4XqexiQSx_Y',
          doc: 'https://arxiv.org/abs/2501.12948',
          article: 'https://lilianweng.github.io/posts/2025-05-01-thinking/',
        },
        studyNote: `## Exact GRPO Objective vs PPO (Must Know for 2025/2026 Frontier Loops!)
- **PPO** needs a separate **Critic network \`V_ψ\`** (same 70B+ size as policy!) to estimate baseline advantage.
- **GRPO (Group Relative Policy Optimization)**:
  1. Sample \`G\` full completions \`{o_1, ..., o_G}\` for the same prompt \`q\`.
  2. Score each with a deterministic **Verifier** (\`r_i ∈ {0, 1}\` for math/code correctness + format tag compliance).
  3. Compute **Group-Relative Advantage** (applied uniformly to every token \`t\` in rollout \`i\`):
     \`Â_i = (r_i - mean(r_1..r_G)) / (std(r_1..r_G) + ε)\`
  4. Optimize PPO-clipped surrogate + **unbiased KL estimator** (Schulman's \`k3\`: \`π_ref/π_θ - log(π_ref/π_θ) - 1 ≥ 0\`)!
- **Subtle Failure Modes (Dr. GRPO / DAPO Improvements!)**:
  - If all \`G\` rollouts get 0 or all get 1 → \`std = 0\` (zero gradient! Fix: dynamic prompt filtering!).
  - Dividing by \`|o_i|\` biases incorrect responses to grow longer (length bias) → normalize by constant max length instead!`,
      },
      {
        id: 'ml-prm-search-math',
        title: 'Test-Time Search Mechanics: Best-of-N, Self-Consistency & PRM Verification',
        difficulty: 'Medium',
        sourceRef: 'DeepMind Scaling Test-Time Compute (2024) · Raschka Reasoning LLMs',
        links: {
          doc: 'https://arxiv.org/abs/2408.03314',
          article: 'https://magazine.sebastianraschka.com/p/understanding-reasoning-llms',
        },
        studyNote: `## The Mathematics of Inference-Time Scaling
- **pass@k Unbiased Estimator (Chen et al., Codex Paper!)**:
  Drawing \`n ≥ k\` samples with \`c\` correct answers:
  \`pass@k = 1 - C(n - c, k) / C(n, k)\` (compute via log-gamma/product loop to avoid factorial overflow!).
- **Self-Consistency (Majority Voting)**: Marginalizes over latent reasoning paths \`P(a | x) = Σ_r P(a, r | x)\` — boosts math accuracy sharply when wrong answers scatter across different errors while right answers converge!
- **Process Reward Model (PRM) Beam Search**: Scores each intermediate step \`s_1, s_2, ...\` and multiplies/mins step probabilities to expand only the top-\`B\` promising reasoning branches — DeepMind showed a smaller model + PRM search can beat a **14× larger model** on fixed test-time FLOPs!`,
      },
    ],
  },
  {
    id: 'ml-10-generative-models',
    title: '10 · Generative Modeling Theory: VAEs, GANs, Diffusion & Flow Matching',
    videoUrl: 'https://www.youtube.com/watch?v=iwEzwTTalbg',
    problems: [
      {
        id: 'ml-vae-elbo',
        title: 'Variational Autoencoders (VAE): ELBO Derivation & Reparameterization Trick',
        difficulty: 'Hard',
        sourceRef: 'Kingma & Welling (2013) · Umar Jamil VAE · Lilian Weng VAE',
        links: {
          youtube: 'https://www.youtube.com/watch?v=iwEzwTTalbg',
          article: 'https://lilianweng.github.io/posts/2018-08-12-vae/',
          doc: 'https://arxiv.org/abs/1312.6114',
        },
        studyNote: `## Exact ELBO Derivation (Top Research Interview Proof!)
Goal: Maximize intractable marginal log-likelihood $\\log p(x) = \\log \\int p(x|z)p(z)\\,dz$. Multiply & divide by encoder $q_\\phi(z|x)$ and apply **Jensen's Inequality**:
$$\\log p_\\theta(x) \\ge \\underbrace{\\mathbb{E}_{z \\sim q_\\phi(z|x)}[\\log p_\\theta(x|z)]}_{\\text{Reconstruction Fidelity}} - \\underbrace{D_{\\mathrm{KL}}\\!\\left(q_\\phi(z|x)\\,\\|\\,p(z)\\right)}_{\\text{Latent Regularity}} = \\text{ELBO}$$

\`\`\`mermaid
flowchart LR
  X["Input x"] --> Enc["Encoder q_phi(z|x)"]
  Enc --> Mu["mu(x), sigma(x)"]
  Eps["Noise eps ~ N(0, I)"] --> Rep["z = mu + sigma * eps"]
  Mu --> Rep
  Rep --> Dec["Decoder p_theta(x|z)"]
  Dec --> Xhat["Reconstruction x_hat"]
\`\`\`
### Why the Reparameterization Trick Is Mandatory
Sampling $z \\sim \\mathcal{N}(\\mu_\\phi, \\sigma_\\phi^2)$ is a **non-differentiable random node** — backprop cannot flow through $\\mu_\\phi, \\sigma_\\phi$!
- **Fix**: Isolate randomness into parameter-free $\\epsilon \\sim \\mathcal{N}(0, I)$ and write **$z = \\mu_\\phi(x) + \\sigma_\\phi(x) \\odot \\epsilon$** → deterministic & cleanly differentiable wrt $\\phi$!
- **Posterior Collapse**: If decoder is too strong (e.g., autoregressive), it ignores $z$ and drives $D_{\\mathrm{KL}} \\to 0$ (mitigated by KL warmup / $\\beta$-VAE). Today VAEs are the **exact latent compressors powering Stable Diffusion, Flux & Sora!**`,
      },
      {
        id: 'ml-gan-minimax',
        title: 'GANs: Minimax Game, Jensen-Shannon Divergence, Mode Collapse & WGAN',
        difficulty: 'Medium',
        sourceRef: 'Goodfellow GAN (2014) · Lilian Weng GAN · Normalized Nerd',
        links: {
          youtube: 'https://www.youtube.com/watch?v=Gib_kiXgnvA',
          article: 'https://lilianweng.github.io/posts/2017-08-20-gan/',
          doc: 'https://arxiv.org/abs/1406.2661',
        },
        studyNote: `## Minimax Equilibrium & Why GANs Are Hard to Train
\`min_G max_D  E_{x~p_data}[log D(x)] + E_{z~p_z}[log(1 - D(G(z)))]\`
- For fixed \`G\`, optimal discriminator is \`D*(x) = p_data(x) / (p_data(x) + p_g(x))\`. Plugging \`D*\` back shows the Generator minimizes **\`2 · JSD(p_data || p_g) - log 4\`**!
- **3 Classic GAN Failure Modes**:
  1. **Vanishing Generator Gradients**: If \`D\` gets too good early, \`log(1 - D(G(z)))\` saturates flat → practical fix maximizes \`log D(G(z))\` instead!
  2. **Mode Collapse**: Generator outputs only 1–2 realistic faces that fool \`D\` instead of covering full diversity.
  3. **Disjoint Support**: When \`p_data\` and \`p_g\` live on low-dim manifolds that don't overlap, JSD is a constant \`log 2\` (zero gradient!) → **Wasserstein GAN (WGAN)** swaps JSD for Earth-Mover distance (via 1-Lipschitz Critic) providing smooth gradients everywhere!`,
      },
      {
        id: 'ml-diffusion-ddpm',
        title: 'Denoising Diffusion (DDPM): Closed-Form Noising, ε-Prediction & DDIM',
        difficulty: 'Hard',
        sourceRef: 'DDPM (Ho et al., 2020) · Lilian Weng Diffusion · Umar Jamil',
        links: {
          youtube: 'https://www.youtube.com/watch?v=I1sPXkm2NH4',
          article: 'https://lilianweng.github.io/posts/2021-07-11-diffusion-models/',
          doc: 'https://arxiv.org/abs/2006.11239',
        },
        studyNote: `## The Magic Closed-Form Property of Gaussian Diffusion
- **Forward Process**: Add small Gaussian noise \`β_t\` over \`T = 1,000\` steps. Because sums of Gaussians stay Gaussian, jump **directly to ANY timestep \`t\` in ONE step**:
  \`x_t = sqrt(ᾱ_t) · x_0 + sqrt(1 - ᾱ_t) · ε\`,  where \`ε ~ N(0, I)\`, \`α_t = 1 - β_t\`, \`ᾱ_t = Π_{s=1..t} α_s\`!
- **Simplified Training Objective (Ho et al.)**: Rather than predicting \`x_0\` or mean \`μ_t\`, train U-Net/DiT to simply **predict the added noise \`ε\`**:
  \`L_simple = E_{t, x_0, ε}[ || ε - ε_θ(x_t, t) ||_2^2 ]\`
- **DDIM (Fast Deterministic Sampling)**: Removes reverse stochastic noise, turning 1,000-step Markov chain into a deterministic ODE solved in **20–50 steps** with zero retraining!`,
      },
      {
        id: 'ml-score-cfg',
        title: 'Score Matching, Tweedie Formula & Classifier-Free Guidance (CFG) Math',
        difficulty: 'Hard',
        sourceRef: 'Song Score SDEs · Lilian Weng Diffusion · CFG',
        links: {
          article: 'https://lilianweng.github.io/posts/2021-07-11-diffusion-models/',
          doc: 'https://arxiv.org/abs/2006.11239',
        },
        studyNote: `## Unifying Diffusion With Score-Based Generative Modeling
- **Score Function**: Gradient of log data density wrt data: \`s(x) = ∇_x log p(x)\` (points uphill toward dense real-image regions!).
- **Exact Equivalence (Tweedie's Formula)**: Predicting noise \`ε_θ(x_t, t)\` is **strictly proportional to predicting the score**:
  \`∇_{x_t} log p(x_t) = -ε_θ(x_t, t) / sqrt(1 - ᾱ_t)\`!
- **Classifier-Free Guidance (CFG — Why Text-to-Image Looks Sharp!)**:
  - During training, randomly drop text prompt \`c → ∅\` 10–15% of the time so ONE network learns both conditional \`ε_θ(x_t, c)\` and unconditional \`ε_θ(x_t, ∅)\` scores!
  - At sampling: \`ε̃ = ε_θ(x_t, ∅) + w · (ε_θ(x_t, c) - ε_θ(x_t, ∅))\` (\`w ≈ 5–7.5\`).
  - Effectively samples from sharpened implicit posterior \`p(x) · p(c | x)^w\` — **trades sample diversity for dramatic prompt alignment!**`,
      },
      {
        id: 'ml-flow-matching',
        title: 'Flow Matching & Rectified Flows (Flux / SD3): Straight ODE Velocity Paths',
        difficulty: 'Hard',
        sourceRef: 'Flow Matching (Lipman et al., 2022) · Yannic Kilcher',
        links: {
          youtube: 'https://www.youtube.com/watch?v=7cMzfkWFWhI',
          doc: 'https://arxiv.org/abs/2210.02747',
          article: 'https://www.youtube.com/watch?v=7NNxK3CqaDk',
        },
        studyNote: `## Why Modern Frontier Generators (Flux, SD3, MovieGen) Switched to Flow Matching!
- DDPM curves along noisy stochastic variance schedules → requires many small curved steps!
- **Conditional Flow Matching / Rectified Flow**: Define a **straight-line linear interpolation** between pure noise \`x_0 ~ N(0, I)\` and real data \`x_1\`:
  \`\`\`text
  x_t = (1 - t) · x_0 + t · x_1      (t ∈ [0, 1])
  Target constant velocity:  v* = dx_t / dt = x_1 - x_0
  Loss: E_{t, x_0, x_1} [ || v_θ(x_t, t) - (x_1 - x_0) ||_2^2 ]
  \`\`\`
- **Why Straight Paths Win**: Nearly constant velocity along straight trajectories lets an Euler ODE solver take **huge clean steps** (high quality in 10–25 steps, and trivial to distill down to **1–4 steps!**) with a super simple, schedule-free loss!`,
      },
      {
        id: 'ml-autoregressive-vs-diffusion',
        title: 'Unified Generative Trilemma: Autoregressive vs Diffusion vs VAE vs GAN',
        difficulty: 'Medium',
        sourceRef: 'Understanding Deep Learning Ch. 14–18',
        links: {
          article: 'https://udlbook.github.io/udlbook/',
          doc: 'https://www.deeplearningbook.org/',
        },
        studyNote: `## Side-by-Side Comparison of the 4 Generative Families
| Family | Exact Likelihood? | Mode Coverage | Sample Quality | Sampling Speed | Best Domain |
|---|---|---|---|---|---|
| **Autoregressive (LLM)** | **Exact** (\`Π P(x_t|x_<t)\`) | Excellent | State of the art | Sequential \`O(T)\` (KV-cache) | Discrete tokens: Text, Code, Audio codecs |
| **Diffusion / Flow** | Variational bound / ODE | Excellent | State of the art | Iterative (4–30 steps) | Continuous: Images, Video, 3D, Molecules |
| **VAE** | Lower bound (ELBO) | Good | Blurry pixels | **1 forward pass** | Latent compression (Front-end for Diffusion!) |
| **GAN** | None (implicit) | Poor (collapse!) | Sharp | **1 forward pass** | Fast specialized super-res / distillation |`,
      },
    ],
  },
  {
    id: 'ml-11-interp-icl',
    title: '11 · In-Context Learning & Mechanistic Interpretability',
    videoUrl: 'https://www.youtube.com/watch?v=lg1-M8hEX50',
    problems: [
      {
        id: 'ml-icl-induction',
        title: 'In-Context Learning Mechanics: Induction Heads & Implicit Gradient Descent',
        difficulty: 'Hard',
        sourceRef: 'Anthropic Transformer Circuits: In-Context Learning & Induction Heads (2022)',
        links: {
          article: 'https://transformer-circuits.pub/2022/in-context-learning-and-induction-heads/index.html',
          youtube: 'https://www.youtube.com/watch?v=lg1-M8hEX50',
        },
        studyNote: `## How Frozen Weights "Learn" New Tasks Right Inside the Prompt!
Anthropic discovered a sudden **phase change** during Transformer training where In-Context Learning (ICL) leaps abruptly — coinciding with the exact formation of **Induction Heads**!
- **2-Layer Induction Circuit**:
  1. **Layer 1 (Previous-Token Head)**: Copies information from token \`i - 1\` into position \`i\` (so \`B\` remembers *"I came right after \`A\`"*!).
  2. **Layer 2 (Induction Head)**: When seeing \`... [A] [B] ... [A]\`, its query for the second \`[A]\` matches \`[B]\`'s copied key \`"preceded by A"\` and boosts output logits for \`[B]\`!
- **Algorithmic Generalization**: Induction heads don't just copy verbatim tokens — they generalize to fuzzy semantic analogies (*"dog→bark, cat→meow"*) and approximate **implicit gradient-descent steps in activation space**!`,
      },
      {
        id: 'ml-residual-logit-lens',
        title: 'Transformer Circuits Framework: Residual Stream, QK vs OV Circuits & Logit Lens',
        difficulty: 'Hard',
        sourceRef: 'Anthropic: A Mathematical Framework for Transformer Circuits (2021)',
        links: {
          article: 'https://transformer-circuits.pub/2021/framework/index.html',
          youtube: 'https://www.youtube.com/watch?v=9-Jl0dxWQs8',
        },
        studyNote: `## Thinking of the Residual Stream as Shared Communication RAM
Every attention head and MLP **reads** from a low-rank subspace of the residual stream \`x\` and **adds** its result back into \`x\`!
- **Factoring Each Attention Head Into TWO Independent Circuits**:
  1. **QK Circuit (\`W_Q^T W_K\`)**: Decides **WHERE** to attend (which source token matters for the current destination token!).
  2. **OV Circuit (\`W_V W_O\`)**: Decides **WHAT** information to copy/transform from the attended token into the destination's logits!
- **Logit Lens / Tuned Lens**: Project any intermediate layer's residual stream \`h_l\` directly through the final \`Norm + W_unembed\` — lets you watch the model iteratively refine its predicted next-token guess layer by layer!`,
      },
      {
        id: 'ml-activation-patching',
        title: 'Causal Mediation Analysis: Activation Patching & Representation Steering',
        difficulty: 'Hard',
        sourceRef: 'Mechanistic Interpretability Methods · Umar Jamil Interp',
        links: {
          youtube: 'https://www.youtube.com/watch?v=lg1-M8hEX50',
          article: 'https://transformer-circuits.pub/2025/attribution-graphs/biology.html',
        },
        studyNote: `## Proving Causality (Not Just Correlation!) Inside Neural Nets
Looking at high attention weights does NOT prove a head caused an output!
- **Activation Patching (Causal Tracing)**:
  1. Run **Clean Prompt** (*"The Eiffel Tower is in..." → "Paris"*) and cache activations.
  2. Run **Corrupted Prompt** (*"The Colosseum is in..." → "Rome"*).
  3. Swap **one single component** (e.g., Layer 12 MLP or Head 9.3) from the Clean run into the Corrupted run and measure how much logit difference \`logit("Paris") - logit("Rome")\` recovers!
  - Localizes exact factual recall & circuit bottlenecks causally!
- **Activation Steering (Contrastive Addition)**: Compute mean residual difference \`v_honest = E[h(honest)] - E[h(deceptive)]\` and add \`+α · v_honest\` during inference to steer behavior without changing weights!`,
      },
      {
        id: 'ml-superposition-sae',
        title: 'Superposition Hypothesis & Sparse Autoencoder (SAE) Dictionary Learning Math',
        difficulty: 'Hard',
        sourceRef: 'Anthropic: Toy Models of Superposition (2022) & Monosemanticity (2023)',
        links: {
          article: 'https://transformer-circuits.pub/2022/toy_model/index.html',
          doc: 'https://transformer-circuits.pub/2023/monosemantic-features/index.html',
          youtube: 'https://www.youtube.com/watch?v=j2knrqAzYVY',
        },
        studyNote: `## How \`d\` Dimensions Pack Exponentially More Than \`d\` Features!
- **Johnson-Lindenstrauss Geometry**: In \`R^d\`, you can only fit \`d\` exact orthogonal axes, **but you can fit \`exp(c · ε^2 · d)\` almost-orthogonal vectors** (\`|v_i · v_j| < ε\`)!
- Because real-world concepts are **sparse** (only ~50 of 1,000,000 concepts are active on any single token!), networks pack features in **Superposition** — causing individual neurons to look **polysemantic**!
- **Sparse Autoencoder (SAE) Objective**:
  \`\`\`text
  f = ReLU( W_enc (x - b_dec) + b_enc )     [f ∈ R^M where M >> d, e.g. 64× wider!]
  x̂ = W_dec f + b_dec
  Loss = || x - x̂ ||_2^2  +  λ · || f ||_1  (or Top-K / JumpReLU sparsity!)
  \`\`\`
  Disentangles polysemantic activations into clean interpretable monosemantic features with minimal reconstruction loss!`,
      },
      {
        id: 'ml-emergent-failure-mechanics',
        title: 'Mechanistic Root Causes of LLM Failures: Hallucination, Reversal Curse & Calibration',
        difficulty: 'Medium',
        sourceRef: 'Lilian Weng Hallucination · Frontier Error Mechanics',
        links: {
          article: 'https://lilianweng.github.io/posts/2024-07-07-hallucination/',
          doc: 'https://lilianweng.github.io/posts/2024-11-28-reward-hacking/',
        },
        studyNote: `## Explaining Famous LLM Quirks From First Principles!
1. **Why LLMs Confidently Hallucinate**: Pretraining rewards guessing a plausible continuation on every token (never rewards *"I don't know"*!), and RLHF human raters often prefer confident fluent answers over hedged uncertainty!
2. **The Reversal Curse**: Training on *"A is B's parent"* updates directional associative weights \`A → B\`, NOT the reverse gradient \`B → A\` (autoregressive factorization is strictly directional!).
3. **Post-RLHF Miscalibration**: Base pretrained models are surprisingly **well-calibrated** (80% confidence ≈ 80% accuracy); RLHF sharpens distributions toward high-reward modes, making chat models **severely overconfident**!
4. **Attention Sinks**: Early tokens (\`<BOS>\`) absorb leftover softmax probability mass when a head has nothing relevant to attend to (since softmax MUST sum to 1 — explains why dropping token 0 crashes StreamingLLM!).`,
      },
    ],
  },
];
