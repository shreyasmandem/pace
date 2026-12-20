// Core ML & LLM Mechanics Curriculum — Part 1 (Modules 1–4: Math, Classical Supervised, Unsupervised, Neural Nets & Backprop)
// All external URLs and YouTube IDs are 100% free and verified by data-pipeline/verify-mlcore-urls.mjs.

export const MLCORE_PART1 = [
  {
    id: 'ml-01-math-foundations',
    title: '01 · Math Foundations: Linear Algebra, Calculus, Probability & Info Theory',
    videoUrl: 'https://www.youtube.com/watch?v=fNk_zzaMoSs',
    problems: [
      {
        id: 'ml-vectors-matrices',
        title: 'Vectors, Norms (L1/L2/L∞), Projections, Orthogonality & Matrix Rank',
        difficulty: 'Easy',
        sourceRef: 'Mathematics for Machine Learning (Ch. 2–3) · 3Blue1Brown',
        links: {
          youtube: 'https://www.youtube.com/watch?v=fNk_zzaMoSs',
          doc: 'https://mml-book.github.io/',
          practice: 'https://www.deep-ml.com/problems/1',
        },
        studyNote: `## Linear Algebra Intuition Every ML Engineer Must Master
- **Dot Product & Cosine Similarity**: \`a · b = ||a|| ||b|| cos(θ)\`. Measures alignment; dividing by norms gives scale-invariant cosine similarity (backbone of embeddings & attention!).
- **Vector Norms**:
  - **L1 (\`Σ|x_i|\`)**: Diamond ball with sharp corners on axes → induces **sparsity** (Lasso!).
  - **L2 (\`sqrt(Σ x_i^2)\`)**: Smooth Euclidean sphere → shrinks weights evenly (Ridge / Weight Decay!).
  - **L∞ (\`max |x_i|\`)**: Adversarial perturbation budget (\`||δ||_∞ ≤ ε\`).
- **Orthogonal Projection**: Projecting \`y\` onto column space of \`X\` minimizes squared distance \`||y - Xw||_2^2\` — this geometric fact **IS** Ordinary Least Squares!
- **Matrix Rank**: Number of linearly independent columns (= rows). If \`rank(X) < d\` (collinear features), \`X^T X\` is **singular (non-invertible)** — solved by Ridge \`(X^T X + λI)^-1\` or SVD!`,
      },
      {
        id: 'ml-eigen-svd',
        title: 'Eigenvalues, Eigenvectors, Positive Semi-Definite Matrices & SVD',
        difficulty: 'Medium',
        sourceRef: 'MML Ch. 4 · 3Blue1Brown · Steve Brunton SVD',
        links: {
          youtube: 'https://www.youtube.com/watch?v=PFDu9oVAE-g',
          doc: 'https://www.youtube.com/watch?v=gXbThCXjZFM',
          practice: 'https://www.deep-ml.com/problems/6',
        },
        studyNote: `## Spectral Decomposition & SVD (The Swiss Army Knife of ML!)
- **Eigenvector \`v\` & Eigenvalue \`λ\`**: \`A v = λ v\` (directions stretched without rotation!).
  - Symmetric matrices (like covariance \`Σ\`) ALWAYS have real eigenvalues and **orthogonal eigenvectors** (\`A = Q Λ Q^T\`).
  - **Positive Semi-Definite (PSD)**: \`x^T A x ≥ 0\` for all \`x\` ⇔ all \`λ_i ≥ 0\` (required for valid covariance matrices, convex Hessians, and Mercer kernels!).
- **Singular Value Decomposition (SVD)** works on **ANY rectangular \`m × n\` matrix**:
  \`A = U Σ V^T\`
  - \`U\` (\`m×m\` orthogonal), \`V\` (\`n×n\` orthogonal), \`Σ\` (diagonal non-negative singular values \`σ_1 ≥ σ_2 ≥ ...\`).
  - **Best Rank-\`r\` Approximation (Eckart-Young Theorem)**: Keep top \`r\` singular triplets → minimizes Frobenius error! Powers **PCA, LoRA low-rank intuition, Latent Semantic Analysis, and matrix factorization**!`,
      },
      {
        id: 'ml-matrix-calculus',
        title: 'Matrix Calculus: Gradients, Jacobians, Hessians & Chain Rule for ML',
        difficulty: 'Medium',
        sourceRef: 'The Matrix Calculus You Need For Deep Learning (Parr & Howard)',
        links: {
          article: 'https://explained.ai/matrix-calculus/',
          doc: 'https://cs229.stanford.edu/main_notes.pdf',
        },
        studyNote: `## Essential Matrix Derivatives (Memorize & Know Shape Rules!)
- **Gradient \`∇_x f(x)\`**: Same shape as \`x\`, points in direction of steepest ascent.
- **Jacobian \`J\`**: Matrix of partial derivatives \`J_ij = ∂f_i / ∂x_j\` for vector-to-vector map \`R^n → R^m\`.
- **Hessian \`H\`**: Matrix of 2nd partials \`H_ij = ∂²f / (∂x_i ∂x_j)\`. If \`H ≽ 0\` everywhere → function is **convex** (every local minimum is global!). Its **condition number \`λ_max / λ_min\`** governs how violently gradient descent zig-zags!

### Top 4 Derivatives Used in Derivations
\`\`\`text
∂(a^T x) / ∂x   = a
∂(x^T A x) / ∂x = (A + A^T) x    (= 2Ax when A is symmetric!)
For Y = X W (X: B×d_in, W: d_in×d_out, dL/dY: B×d_out):
  dL/dX = (dL/dY) · W^T   (shape check: (B×d_out)(d_out×d_in) = B×d_in!)
  dL/dW = X^T · (dL/dY)   (shape check: (d_in×B)(B×d_out) = d_in×d_out!)
\`\`\`
**Golden Interview Trick**: Always verify matrix backprop formulas by **matching shapes** — there is almost always only ONE transpose/order whose inner dimensions match!`,
      },
      {
        id: 'ml-probability-bayes',
        title: 'Probability Rules, Independence, Bayes Theorem & Naive Bayes',
        difficulty: 'Easy',
        sourceRef: 'MML Ch. 6 · 3Blue1Brown Bayes · StatQuest Naive Bayes',
        links: {
          youtube: 'https://www.youtube.com/watch?v=HZGCoVF3YvM',
          article: 'https://www.youtube.com/watch?v=O2L2Uv9pdDA',
          doc: 'https://mml-book.github.io/',
        },
        studyNote: `## Bayes Theorem & Generative vs Discriminative Classifiers
\`\`\`text
Posterior = (Likelihood × Prior) / Evidence
P(y | x)  =  P(x | y) · P(y) / P(x)
\`\`\`
- **Classic Medical/Fraud Base-Rate Trap**: Test has 99% sensitivity & 99% specificity, disease prevalence is 0.1%. Positive test → \`P(disease|+) ≈ 0.001×0.99 / (0.001×0.99 + 0.999×0.01) ≈ 9%\` — NOT 99%!
- **Naive Bayes Assumption**: Assumes features are **conditionally independent given class \`y\`**: \`P(x_1..x_d | y) = Π P(x_j | y)\`.
  - Use **log-probabilities** (\`Σ log P(x_j | y)\`) to prevent floating-point underflow!
  - Use **Laplace Smoothing (\`+α\`)** so an unseen word doesn't multiply the entire class probability by \`0\`!
- **Generative (\`P(x, y)\`: Naive Bayes, GMM, Diffusion)** vs **Discriminative (\`P(y | x)\`: Logistic Regression, Neural Nets)**: Discriminative models usually beat generative on classification with enough data because they don't waste capacity modeling \`P(x)\`!`,
      },
      {
        id: 'ml-distributions-clt',
        title: 'Core Distributions (Gaussian, Bernoulli, Softmax/Exp Family), Covariance & CLT',
        difficulty: 'Easy',
        sourceRef: 'CS229 Notes · Probabilistic ML (Murphy)',
        links: {
          article: 'https://cs229.stanford.edu/main_notes.pdf',
          github: 'https://github.com/probml/pml-book',
          practice: 'https://www.deep-ml.com/problems/10',
        },
        studyNote: `## Probability Toolkit for ML Interviews
- **Expectation & Variance Identities**:
  - \`E[aX + bY] = aE[X] + bE[Y]\` (ALWAYS true, even if dependent!).
  - \`Var(X) = E[X^2] - (E[X])^2\`; \`Var(aX) = a^2 Var(X)\`; \`Var(X + Y) = Var(X) + Var(Y) + 2Cov(X, Y)\`.
  - *Directly proves Attention scaling*: If \`q_i, k_i ~ N(0, 1)\` indep, \`Var(Σ_{i=1..d} q_i k_i) = d\` → divide by \`sqrt(d)\` to restore unit variance!
- **Multivariate Gaussian \`N(μ, Σ)\`**: Diagonal \`Σ\` = uncorrelated features; full \`Σ\` rotates ellipse along eigenvectors.
- **Central Limit Theorem (CLT)**: Sample mean of \`n\` i.i.d. variables approaches \`N(μ, σ^2/n)\` → std error shrinks as \`1 / sqrt(n)\` (cutting A/B confidence interval in half requires **4× more samples!**).
- **Jensen's Inequality**: For convex \`f\`, \`f(E[X]) ≤ E[f(X)]\` (and concave \`log\`: \`E[log X] ≤ log E[X]\`) — directly derives **ELBO in VAEs & EM**!`,
      },
      {
        id: 'ml-mle-map',
        title: 'Maximum Likelihood (MLE) vs Maximum A Posteriori (MAP) & Loss Equivalence',
        difficulty: 'Medium',
        sourceRef: 'CS229 Notes · StatQuest MLE',
        links: {
          youtube: 'https://www.youtube.com/watch?v=XepXtl9YKwc',
          doc: 'https://cs229.stanford.edu/main_notes.pdf',
        },
        studyNote: `## The Unifying Bridge Between Probability and Loss Functions!
- **MLE**: Pick \`θ\` maximizing data likelihood \`argmax Σ log P(y_i | x_i; θ)\` (= minimizing **Negative Log-Likelihood**!).
  - **Gaussian noise \`y ~ N(w^T x, σ^2)\`** → MLE **literally equals MSE (Mean Squared Error)**!
  - **Bernoulli \`y ~ Bern(σ(w^T x))\`** → MLE **literally equals Binary Cross-Entropy**!
  - **Categorical / Softmax** → MLE **literally equals Cross-Entropy** (and LLM next-token loss)!
- **MAP**: Add a prior belief \`P(θ)\`: \`argmax [ Σ log P(y_i | x_i; θ) + log P(θ) ]\`.
  - **Gaussian Prior \`w ~ N(0, τ^2 I)\`** → MAP **literally equals L2 Regularization (Ridge / Weight Decay)**!
  - **Laplace Prior \`w ~ Laplace(0, b)\`** → MAP **literally equals L1 Regularization (Lasso)**!
- **As \`n → ∞\`**: Data likelihood overwhelms prior, so MAP converges to MLE.`,
      },
      {
        id: 'ml-info-theory',
        title: 'Information Theory: Entropy, Cross-Entropy, Perplexity & KL Divergence',
        difficulty: 'Medium',
        sourceRef: 'Chris Olah: Visual Information Theory · 3Blue1Brown · StatQuest',
        links: {
          article: 'https://colah.github.io/posts/2015-09-Visual-Information/',
          youtube: 'https://www.youtube.com/watch?v=YtebGVx-Fxw',
          doc: 'https://www.youtube.com/watch?v=GlYgs6v2YfU',
        },
        studyNote: `## The Core Formulas Behind Classification, Trees & LLM Training
- **Entropy \`H(P) = -Σ P(x) log P(x)\`**: Minimum average bits needed to encode samples from true distribution \`P\`. Uniform = max entropy; deterministic = 0.
- **Cross-Entropy \`H(P, Q) = -Σ P(x) log Q(x)\`**: Average bits spent when encoding \`P\` using model \`Q\`.
- **KL Divergence \`KL(P || Q) = Σ P(x) log(P(x) / Q(x)) = H(P, Q) - H(P) ≥ 0\`**:
  - Extra wasted bits from using \`Q\` instead of true \`P\`!
  - Since \`H(P)\` is constant wrt model params \`θ\`, **minimizing Cross-Entropy IS minimizing \`KL(P_data || Q_θ)\`!**
- **Asymmetry of KL (Frontier RLHF Favorite!)**:
  - **Forward KL \`KL(P || Q)\`** (*mean-seeking / mode-covering*): Penalizes \`Q(x) → 0\` whenever \`P(x) > 0\` → forces \`Q\` to cover all modes (pretraining MLE!).
  - **Reverse KL \`KL(Q || P)\`** (*mode-seeking*): Forces \`Q(x) = 0\` wherever \`P(x) = 0\` → concentrates sharply on one high-density mode (RLHF & Variational Inference!).`,
      },
      {
        id: 'ml-bias-variance-cv',
        title: 'Bias-Variance Decomposition, Overfitting & Cross-Validation',
        difficulty: 'Easy',
        sourceRef: 'ISLR/ISLP Ch. 2 & Ch. 5 · StatQuest',
        links: {
          youtube: 'https://www.youtube.com/watch?v=EuBBz3bI-aA',
          article: 'https://www.statlearning.com/',
          doc: 'https://scikit-learn.org/stable/modules/cross_validation.html',
        },
        studyNote: `## Exact Decomposition of Expected Squared Test Error
\`\`\`text
E[ (y - f̂(x))^2 ] = Bias(f̂(x))^2  +  Var(f̂(x))  +  σ_ε^2 (Irreducible Noise)
\`\`\`
- **High Bias (Underfitting)**: Model too rigid (linear fit on curved data) → **both train & val error are high**. *Fixes*: More expressive model, better features, lower regularization, train longer.
- **High Variance (Overfitting)**: Model memorizes training noise → **low train error, huge val gap**. *Fixes*: More data, stronger L1/L2/dropout regularization, bagging (Random Forest), simpler model, data augmentation.
- **Cross-Validation Rules**:
  - **Stratified K-Fold**: Preserves class ratios on imbalanced classification.
  - **Group K-Fold**: Keeps all records of the same \`user_id\` / patient in ONE fold (prevents leakage!).
  - **Time-Series Rolling Split**: Always train on past, validate on future!`,
      },
    ],
  },
  {
    id: 'ml-02-classical-supervised',
    title: '02 · Classical Supervised ML: Linear Models, Trees, Boosting & SVMs',
    videoUrl: 'https://www.youtube.com/watch?v=Gv9_4yMHFhI',
    problems: [
      {
        id: 'ml-linear-regression',
        title: 'Linear Regression: OLS Normal Equation, Gradient Descent & Collinearity',
        difficulty: 'Easy',
        sourceRef: 'StatQuest Linear Regression · Stanford CS229 · ISLP Ch. 3',
        links: {
          youtube: 'https://www.youtube.com/watch?v=7ArmBVF2dCs',
          doc: 'https://cs229.stanford.edu/main_notes.pdf',
          practice: 'https://www.deep-ml.com/problems/14',
        },
        studyNote: `## Closed-Form vs Iterative Optimization
Minimize \`J(w) = (1/2n) ||Xw - y||_2^2\`:
- **Normal Equation**: Setting \`∇_w J = 0\` gives \`w* = (X^T X)^-1 X^T y\`.
  - *Complexity*: \`O(d^3 + n d^2)\` — instant when \`d < 10,000\`, unusable when \`d = 10^6\`!
  - *Failure mode*: Singular/ill-conditioned \`X^T X\` when features are multicollinear or \`d > n\` → use **SVD pseudoinverse** or **Ridge \`(X^T X + λI)^-1\`**!
- **Gradient Descent**: \`w ← w - η · (1/n) X^T (Xw - y)\` — \`O(nd)\` per epoch, scales to billions of rows (needs **feature scaling** so loss contours aren't stretched ellipses!).
- **Outlier Sensitivity**: Squared error magnifies outliers quadratically → swap MSE for **Huber Loss** (quadratic near 0, linear in tails) or L1 (MAE)!`,
      },
      {
        id: 'ml-regularization-l1-l2',
        title: 'Regularization: Ridge (L2) vs Lasso (L1) Geometry & Sparsity Proof',
        difficulty: 'Easy',
        sourceRef: 'ISLP Ch. 6 · StatQuest Ridge vs Lasso',
        links: {
          youtube: 'https://www.youtube.com/watch?v=Xm2C_gTAl8c',
          article: 'https://www.statlearning.com/',
          practice: 'https://www.deep-ml.com/problems/43',
        },
        studyNote: `## Why Does L1 Produce Exact Zeros While L2 Only Shrinks?
1. **Geometric View**: Contours of OLS error hit the **L1 diamond \`|w_1| + |w_2| ≤ t\`** right at its sharp **corners on the axes** (\`w_j = 0\`!), whereas the smooth **L2 circle \`w_1^2 + w_2^2 ≤ t\`** touches off-axis!
2. **Gradient View**:
   - L2 penalty gradient is \`2λw\` → vanishes as \`w → 0\`, so weights shrink asymptotically toward 0 without hitting exact 0.
   - L1 subgradient is \`λ · sign(w)\` → constant push of magnitude \`λ\` all the way into **exact \`0\`** (automatic feature selection!).
- **Correlated Features Trap**: Lasso arbitrarily picks 1 feature from a correlated pair and zeros the other; Ridge shares weight evenly. **Elastic Net (\`λ_1 ||w||_1 + λ_2 ||w||_2^2\`)** gets BOTH sparsity and stability!
- **Remember**: ALWAYS standardize features before L1/L2, and **never regularize the bias intercept \`b\`**!`,
      },
      {
        id: 'ml-logistic-regression',
        title: 'Logistic Regression: Sigmoid, Log-Odds, Convexity & Softmax Generalization',
        difficulty: 'Easy',
        sourceRef: 'CS229 Notes · StatQuest Logistic Regression',
        links: {
          youtube: 'https://www.youtube.com/watch?v=yIYKR4sgzI8',
          practice: 'https://www.deep-ml.com/problems/106',
          doc: 'https://cs229.stanford.edu/main_notes.pdf',
        },
        studyNote: `## Why Logistic Regression Uses Cross-Entropy — NOT MSE!
- Models log-odds linearly: \`log(p / (1-p)) = w^T x + b  ⇒  p = σ(z) = 1 / (1 + e^-z)\`.
- **Why MSE Fails Here**: Plugging sigmoid into MSE creates a **non-convex** loss with flat vanishing-gradient plateaus!
- **Binary Cross-Entropy (Log Loss)**: \`L = -[y log p + (1-y) log(1-p)]\` is **strictly convex** AND yields a magically clean gradient:
  \`∇_w L = (1/n) X^T (p - y)\` (identical form to Linear Regression — zero \`σ'(z)\` vanishing factor!).
- **Linearly Separable Data Gotcha**: Without L2 regularization, weights grow to \`±∞\` trying to push sigmoid to exact \`0\` and \`1\`!
- **Multi-Class**: Softmax \`P(y=k|x) = exp(z_k) / Σ_j exp(z_j)\` + categorical cross-entropy (translation invariant: subtracting \`max(z)\` doesn't change probabilities!).`,
      },
      {
        id: 'ml-decision-trees',
        title: 'Decision Trees (CART): Gini vs Information Gain, Splits & Overfitting',
        difficulty: 'Easy',
        sourceRef: 'ISLP Ch. 8 · StatQuest Decision Trees',
        links: {
          youtube: 'https://www.youtube.com/watch?v=_L39rN6gz7Y',
          practice: 'https://www.deep-ml.com/problems/20',
          article: 'https://www.statlearning.com/',
        },
        studyNote: `## How CART Builds Trees Greedily
At each node, test candidate \`(feature, threshold)\` splits and maximize impurity reduction:
- **Gini Impurity** (default in sklearn, faster — no \`log\`!): \`G = 1 - Σ p_k^2\`.
- **Entropy / Information Gain**: \`H = -Σ p_k log_2 p_k\`; \`IG = H(parent) - weighted_avg(H(children))\`.
- **Regression Trees**: Minimize weighted **Variance / MSE** inside child leaves (leaf prediction = mean of samples in leaf).
- **Strengths**: Zero feature scaling needed, handles non-linear interactions & missing values, totally interpretable.
- **Fatal Weakness**: **Extremely high variance** (tiny data tweak changes root split completely!) and **axis-aligned step boundaries** (cannot extrapolate linear trends outside training range!) → fixed by **Ensembles**!`,
      },
      {
        id: 'ml-bagging-random-forest',
        title: 'Bagging & Random Forests: Variance Reduction Math & Out-of-Bag Error',
        difficulty: 'Easy',
        sourceRef: 'ISLP Ch. 8 · StatQuest Random Forests',
        links: {
          youtube: 'https://www.youtube.com/watch?v=J4Wdy0Wc_xQ',
          doc: 'https://scikit-learn.org/stable/modules/ensemble.html',
        },
        studyNote: `## Why Averaging Trees Works — And Why Feature Subsampling Is the Secret!
For \`B\` identically distributed trees each with variance \`σ^2\` and pairwise correlation \`ρ\`:
\`\`\`text
Var(average of B trees) = ρ · σ^2  +  ((1 - ρ) / B) · σ^2
\`\`\`
- **Pure Bagging** trains deep trees on bootstrap samples (sampling \`n\` rows with replacement — leaves **~36.8% (\`1/e\`) Out-of-Bag (OOB)** samples per tree for free validation!).
  - *Problem*: If 1 dominant feature drives every tree's top split, \`ρ\` stays high, bottlenecking variance reduction!
- **Random Forest Breakthrough**: At **every split**, restrict search to a random subset of **\`m ≈ sqrt(d)\`** features (classification) or \`d/3\` (regression) → **decorrelates trees (slashes \`ρ\`)**, dramatically cutting variance while keeping low bias!
- **Parallelizable**: All \`B\` trees train independently (unlike sequential Boosting!).`,
      },
      {
        id: 'ml-gradient-boosting-xgboost',
        title: 'Gradient Boosting & XGBoost / LightGBM: 2nd-Order Newton Steps & Regularization',
        difficulty: 'Medium',
        sourceRef: 'XGBoost Paper (Chen & Guestrin, 2016) · StatQuest XGBoost',
        links: {
          youtube: 'https://www.youtube.com/watch?v=OtD8wVaFm6E',
          doc: 'https://arxiv.org/abs/1603.02754',
          article: 'https://xgboost.readthedocs.io/en/stable/tutorials/model.html',
        },
        studyNote: `## Bagging vs Boosting (Classic Placement Comparison!)
- **Random Forest (Bagging)**: Deep high-variance trees trained **in parallel** → reduces **Variance**.
- **Gradient Boosting**: Shallow high-bias trees (depth 3–8) trained **sequentially**, where tree \`t\` fits the **negative gradient (pseudo-residuals)** of loss wrt prior ensemble \`F_{t-1}(x)\` → primarily reduces **Bias**!

### What Makes XGBoost & LightGBM So Fast & Accurate
1. **2nd-Order Taylor Approximation**: Uses BOTH 1st derivative \`g_i\` AND 2nd derivative (Hessian) \`h_i\` → closed-form optimal leaf weight \`w_j* = -Σ g_i / (Σ h_i + λ)\` and exact Split Gain formula with L2 leaf penalty \`λ\` and complexity cost \`γ\`!
2. **Sparsity-Aware Split Finding**: Learns optimal default branch direction for missing values automatically.
3. **Histogram Binning & Leaf-Wise Growth (LightGBM)**: Buckets continuous values into 256 bins (10× faster!) and grows the single leaf with highest gain reduction (watch \`max_depth\` to prevent overfitting small datasets!).`,
      },
      {
        id: 'ml-svm-kernels',
        title: 'Support Vector Machines (SVM): Maximum Margin, Hinge Loss & Kernel Trick',
        difficulty: 'Medium',
        sourceRef: 'CS229 Notes · StatQuest SVM · Scikit-Learn',
        links: {
          youtube: 'https://www.youtube.com/watch?v=efR1C6CvhmE',
          doc: 'https://scikit-learn.org/stable/modules/svm.html',
          practice: 'https://www.deep-ml.com/problems/21',
        },
        studyNote: `## Maximum-Margin Geometry & The Kernel Trick
- **Objective (Soft-Margin Primal)**: Maximize geometric margin \`2 / ||w||\` ⇔ minimize \`(1/2) ||w||^2 + C · Σ max(0, 1 - y_i (w^T x_i + b))\` (**Hinge Loss**!).
  - Large \`C\` = narrow strict margin (low bias, high variance); small \`C\` = wider forgiving margin (stronger regularization).
- **Support Vectors**: Only training points lying on or inside the margin have non-zero dual weights \`α_i > 0\` — moving all other points changes the decision boundary **zero**!
- **The Kernel Trick**: In the Dual formulation, data ONLY appears as dot products \`x_i · x_j\`. Replace with a PSD **Kernel \`K(x, z) = φ(x) · φ(z)\`** (e.g., **RBF Kernel \`exp(-γ ||x - z||^2)\`** = infinite-dimensional feature space!) without ever computing \`φ(x)\` explicitly!
- **Scaling Note**: Exact Kernel SVM takes \`O(n^2 – n^3)\` → great for small/medium high-dim data, beaten by linear models / GBDTs / neural nets at millions of rows!`,
      },
      {
        id: 'ml-metrics-roc-pr',
        title: 'Classification Metrics: Precision/Recall, ROC-AUC vs PR-AUC & Threshold Tuning',
        difficulty: 'Easy',
        sourceRef: 'StatQuest ROC & AUC · Deep-ML Metrics',
        links: {
          youtube: 'https://www.youtube.com/watch?v=4jRBRDbJemM',
          practice: 'https://www.deep-ml.com/problems/77',
          doc: 'https://www.deep-ml.com/problems/46',
        },
        studyNote: `## Exact Definitions & Probabilistic Interpretation
- **Precision** = \`TP / (TP + FP)\` (*"Of flagged positives, how many are truly positive?"* — optimize when false alarms are costly: spam filter, auto-ban).
- **Recall (TPR / Sensitivity)** = \`TP / (TP + FN)\` (*"Of all true positives, how many did we catch?"* — optimize when misses are catastrophic: cancer screening, fraud ring).
- **F1** = Harmonic mean \`2PR / (P + R)\` (punishes extreme imbalance between P and R far more than arithmetic mean!).
- **ROC-AUC Probabilistic Meaning (Favorite Interview Question!)**: Literally equals the probability that the model assigns a **higher score to a randomly chosen positive example than to a randomly chosen negative example**! Completely threshold-invariant (only cares about ranking order, NOT calibration!).
- **Why PR-AUC Wins on Rare Classes (0.1% positives)**: Adding 10,000 false positives barely nudges \`FPR = FP/(FP+TN)\` on ROC, so ROC-AUC stays 0.99 while Precision crashes to 5% — **PR-AUC exposes that immediately!**`,
      },
    ],
  },
  {
    id: 'ml-03-unsupervised-dimred',
    title: '03 · Unsupervised Learning, Clustering & Dimensionality Reduction',
    videoUrl: 'https://www.youtube.com/watch?v=FgakZw6K1QQ',
    problems: [
      {
        id: 'ml-kmeans-knn',
        title: 'KNN & K-Means Clustering: Lloyd Algorithm, K-Means++ & Distance Pitfalls',
        difficulty: 'Easy',
        sourceRef: 'ISLP Ch. 12 · StatQuest K-Means & KNN',
        links: {
          youtube: 'https://www.youtube.com/watch?v=4b5d3muPQmA',
          doc: 'https://www.youtube.com/watch?v=HVXime0nQeI',
          practice: 'https://www.deep-ml.com/problems/17',
        },
        studyNote: `## K-Means vs KNN (Never Mix Them Up!)
- **KNN (Supervised, Non-Parametric)**: Zero training time, \`O(nd)\` inference (accelerated by KD-Trees / HNSW). High \`K\` = smoother boundary (higher bias, lower variance); \`K=1\` = zero training error, high variance!
- **K-Means (Unsupervised)**: Minimizes within-cluster sum of squares (**WCSS / Inertia**):
  1. **Assign** each point to nearest centroid.
  2. **Update** each centroid to mean of assigned points. Repeat until convergence!
- **Key K-Means Limitations & Fixes**:
  - Converges to **local optima** → use **K-Means++** (pick subsequent centroids with probability \`∝ D(x)^2\`) + multiple random restarts!
  - Assumes **spherical, equal-variance clusters** & sensitive to outliers/feature scale!
  - Picking \`K\`: **Elbow Method** (inertia bend) + **Silhouette Score** \`(b - a) / max(a, b) ∈ [-1, 1]\`.`,
      },
      {
        id: 'ml-pca-svd',
        title: 'Principal Component Analysis (PCA): Covariance Eigenvectors & SVD Equivalence',
        difficulty: 'Easy',
        sourceRef: 'MML Ch. 10 · StatQuest PCA · Deep-ML #19',
        links: {
          youtube: 'https://www.youtube.com/watch?v=FgakZw6K1QQ',
          doc: 'https://mml-book.github.io/',
          practice: 'https://www.deep-ml.com/problems/19',
        },
        studyNote: `## Two Equivalent Derivations of PCA (Know Both!)
Given **mean-centered** data \`X ∈ R^{n×d}\`:
1. **Maximum Variance View**: Find unit vector \`v_1\` maximizing projected variance \`v_1^T Σ v_1\` subject to \`||v_1||^2 = 1\`. Using Lagrange multiplier \`λ\` gives \`Σ v_1 = λ v_1\` → **top eigenvectors of covariance \`Σ = (1/n) X^T X\`!**
2. **Minimum Reconstruction Error View**: Minimizing \`||X - X V_k V_k^T||_F^2\` yields the exact same top-\`k\` eigenvectors!
3. **SVD Equivalence (How Sklearn Actually Computes PCA)**: If \`X = U S V^T\`, then \`X^T X = V S^2 V^T\` — right singular vectors \`V\` ARE the principal components, and explained variance ratios are \`s_i^2 / Σ s_j^2\` (numerically stable without squaring condition number!).
- **Pitfalls**: Must standardize features first (otherwise large-unit features dominate PC1!), purely linear, and unsupervised (high-variance direction ≠ most predictive direction for \`y\`!).`,
      },
      {
        id: 'ml-gmm-em',
        title: 'Gaussian Mixture Models (GMM) & Expectation-Maximization (EM) Derivation',
        difficulty: 'Hard',
        sourceRef: 'CS229 Notes · Probabilistic ML',
        links: {
          youtube: 'https://www.youtube.com/watch?v=C7jhwN6H9LU',
          doc: 'https://cs229.stanford.edu/main_notes.pdf',
        },
        studyNote: `## Soft Elliptical Clustering & Latent-Variable MLE
K-Means is literally a hard-assignment, isotropic-covariance special case of **GMM**: \`P(x) = Σ_k π_k N(x | μ_k, Σ_k)\`.
- **Why Direct MLE Fails**: The \`log(Σ_k ...)\` couples all cluster params so setting gradient = 0 has no closed form!
- **EM Algorithm (Derived via Jensen's Inequality — Maximizes ELBO Monotonically!)**:
  1. **E-Step**: Compute soft posterior responsibilities \`γ_ik = P(z_i = k | x_i) = π_k N(x_i|μ_k,Σ_k) / Σ_j ...\`.
  2. **M-Step**: Update \`π_k, μ_k, Σ_k\` via closed-form responsibility-weighted averages!
- **Degeneracy Trap**: If 1 Gaussian collapses onto a single data point (\`Σ_k → 0\`), likelihood shoots to \`+∞\`! *Fix*: Add small diagonal jitter \`εI\` to \`Σ_k\`!`,
      },
      {
        id: 'ml-hierarchical-dbscan',
        title: 'DBSCAN, Hierarchical Clustering & Isolation Forest Anomaly Detection',
        difficulty: 'Medium',
        sourceRef: 'ISLP Ch. 12 · Scikit-Learn Unsupervised',
        links: {
          article: 'https://www.statlearning.com/',
          doc: 'https://scikit-learn.org/stable/modules/ensemble.html',
        },
        studyNote: `## When K-Means Fails (Non-Spherical Shapes & Outliers)
- **DBSCAN**: Density-based clustering using \`(ε, minPts)\`. Discovers **arbitrary non-convex shapes** (crescents, rings), needs **no pre-specified \`K\`**, and labels sparse points naturally as **noise/outliers**! *Weakness*: Struggles when clusters have wildly different densities (use **HDBSCAN**) or in high dimensions where Euclidean distances concentrate!
- **Agglomerative Hierarchical Clustering**: Builds a full dendrogram bottom-up (Single, Complete, Average, or **Ward** linkage) — cut at any height afterward. \`O(n^2 log n)\` limits huge \`n\`.
- **Isolation Forest (Production Favorite for Anomaly Detection!)**: Randomly splits features; **anomalies are few and different, so they get isolated in much shorter random tree path lengths** than dense normal points!`,
      },
      {
        id: 'ml-manifold-tsne-umap',
        title: 'Non-Linear Visualization: t-SNE vs UMAP & Interpretation Traps',
        difficulty: 'Medium',
        sourceRef: 'Understanding Deep Learning · Manifold Embeddings',
        links: {
          article: 'https://udlbook.github.io/udlbook/',
          doc: 'https://mml-book.github.io/',
        },
        studyNote: `## Inspecting High-Dimensional LLM & Image Embeddings Without Fooling Yourself
- **t-SNE**: Models local pairwise affinities in high-D as Gaussians and in 2D as **heavy-tailed Student-t** (prevents the "crowding problem"), minimizing \`KL(P || Q)\`.
- **UMAP**: Constructs fuzzy topological neighbor graph and optimizes cross-entropy — **10× faster**, scales to millions of vectors, preserves **more global structure**, and supports \`.transform()\` on new points!
- **4 Mandatory Interpretation Rules**:
  1. Never treat cluster **sizes** or **distances between far clusters** in t-SNE as literal metric distances!
  2. Always run PCA first (e.g. 1536 → 50 dims) to denoise before t-SNE.
  3. Perplexity / \`n_neighbors\` dramatically changes apparent cluster counts — inspect multiple values!`,
      },
      {
        id: 'ml-feature-selection-stat',
        title: 'Hypothesis Testing, p-Values, Multiple Testing (Bonferroni/FDR) & Mutual Info',
        difficulty: 'Easy',
        sourceRef: 'StatQuest FDR · Statistical Inference for ML',
        links: {
          youtube: 'https://www.youtube.com/watch?v=L3nlGfSyHV0',
          article: 'https://www.statlearning.com/',
        },
        studyNote: `## Statistics Every ML & Data Interview Tests
- **p-Value Definition (Get This Word-for-Word Right!)**: Probability of observing a test statistic *at least as extreme as yours*, **assuming the Null Hypothesis \`H_0\` is true** — it is **NOT** \`P(H_0 is true | data)\`!
- **Type I (\`α\`, False Positive)** vs **Type II (\`β\`, False Negative; Power = \`1 - β\`)**.
- **Multiple Testing Problem**: Testing 20 independent metrics at \`α = 0.05\` gives a \`1 - 0.95^20 = 64%\` chance of at least 1 bogus "statistically significant" winner!
  - *Fixes*: **Bonferroni** (\`α / m\`, conservative) or **Benjamini-Hochberg FDR** (controls expected fraction of false discoveries!).
- **Pearson Correlation vs Mutual Information**: Pearson ONLY detects linear relationships (\`r = 0\` on \`y = x^2\`!); **Mutual Information \`I(X; Y) = KL(P(X,Y) || P(X)P(Y))\`** captures arbitrary non-linear statistical dependence!`,
      },
    ],
  },
  {
    id: 'ml-04-neural-nets-backprop',
    title: '04 · Neural Networks, Backpropagation & Training Dynamics',
    videoUrl: 'https://www.youtube.com/watch?v=VMj-3S1tku0',
    problems: [
      {
        id: 'ml-perceptron-mlp',
        title: 'Perceptrons, MLPs & Universal Approximation Theorem',
        difficulty: 'Easy',
        sourceRef: '3Blue1Brown Deep Learning Ch. 1 · Understanding Deep Learning Ch. 3–4',
        links: {
          youtube: 'https://www.youtube.com/watch?v=aircAruvnKk',
          doc: 'https://udlbook.github.io/udlbook/',
          practice: 'https://www.deep-ml.com/problems/24',
        },
        studyNote: `## Why Depth Beats Pure Width
- A single linear layer cannot even solve **XOR** (not linearly separable!). Stacking linear layers without a non-linearity collapses to 1 matrix: \`W_2(W_1 x) = (W_2 W_1) x\`!
- **Universal Approximation Theorem**: A 1-hidden-layer MLP with a non-polynomial activation can approximate any continuous function on a compact set — **but may need exponentially many neurons**!
- **Why Deep Networks Win**: Depth creates **hierarchical compositional piecewise-linear regions** — \`L\` layers of width \`D\` create exponentially more linear regions (\`O((D/d)^L)\`) than a single shallow wide layer with the same parameter count!`,
      },
      {
        id: 'ml-autograd-backprop',
        title: 'Computational Graphs, Reverse-Mode Autodiff & Backpropagation',
        difficulty: 'Medium',
        sourceRef: 'Karpathy Micrograd · Chris Olah Backprop · 3Blue1Brown Ch. 3–4',
        links: {
          youtube: 'https://www.youtube.com/watch?v=VMj-3S1tku0',
          article: 'https://colah.github.io/posts/2015-08-Backprop/',
          github: 'https://github.com/karpathy/micrograd',
        },
        studyNote: `## Why Deep Learning Uses Reverse-Mode (Not Forward-Mode) Autodiff!
In ML we map **billions of parameters \`θ ∈ R^N\` → 1 scalar loss \`L ∈ R\`**:
- **Forward-mode autodiff** computes 1 column of the Jacobian per pass → needs **\`N\` (billions of) passes!**
- **Reverse-mode autodiff (Backpropagation)** computes **ALL \`N\` gradients \`∂L/∂θ\` in ONE single backward pass** (~2× forward FLOPs)!

### Key Local Gradient Rules (Graph Gates)
- **Add gate (\`z = x + y\`)**: Distributes upstream gradient equally (\`dx += dz, dy += dz\`).
- **Mul gate (\`z = x * y\`)**: Swaps inputs (\`dx += y * dz, dy += x * dz\`).
- **Max gate (\`ReLU: max(0, x)\`)**: Routes gradient ONLY to active branch (\`dx += (x > 0) * dz\`).
- **Fan-out (variable reused twice)**: **SUM** incoming gradients from all branches (classic bug in custom autograd: overwriting \`grad =\` instead of accumulating \`grad +=\`!).`,
      },
      {
        id: 'ml-activations',
        title: 'Activation Functions: Sigmoid/Tanh Saturation, ReLU, GELU, SiLU & SwiGLU',
        difficulty: 'Easy',
        sourceRef: 'StatQuest GELU/SiLU/SwiGLU · Shazeer GLU Paper (2020)',
        links: {
          youtube: 'https://www.youtube.com/watch?v=2FaI2Fen1mQ',
          doc: 'https://arxiv.org/abs/2002.05202',
          practice: 'https://www.deep-ml.com/problems/42',
        },
        studyNote: `## Evolution of Non-Linearities From 1990s to Modern LLMs
- **Sigmoid**: \`σ'(x) = σ(x)(1 - σ(x)) ≤ 0.25\`! Multiplying \`0.25\` across 20 layers shrinks gradients by \`10^-12\` (vanishing gradient) + non-zero-centered outputs cause zig-zag updates! Use ONLY on final binary probability output!
- **ReLU (\`max(0, x)\`)**: Constant gradient \`1\` for \`x > 0\` → unlocked deep networks! *Issue*: **Dying ReLU** (if a large update pushes a neuron permanently \`< 0\`, its gradient stays \`0\` forever!).
- **GELU / SiLU (Swish = \`x · σ(x)\`)**: Smooth, with a slight negative dip (lowest near \`x ≈ -0.75\` for GELU and \`x ≈ -1.28\` for SiLU), zero dead-neuron corner — standard in GPT-2/BERT/ViT!
- **SwiGLU (LLaMA / PaLM / Qwen / DeepSeek)**: \`(SiLU(x W_gate) ⊙ (x W_up)) W_down\` — multiplicative gating acts like dynamic per-token feature routing!`,
      },
      {
        id: 'ml-weight-init',
        title: 'Weight Initialization: Symmetry Breaking, Xavier/Glorot vs He/Kaiming',
        difficulty: 'Medium',
        sourceRef: 'Karpathy Makemore Part 3 · Understanding Deep Learning Ch. 7',
        links: {
          youtube: 'https://www.youtube.com/watch?v=P6sfmUTpUmc',
          doc: 'https://udlbook.github.io/udlbook/',
        },
        studyNote: `## Preserving Signal & Gradient Variance Across 100 Layers!
- **Why Zero Initialization Fails**: Every neuron in a hidden layer outputs identical values and receives **identical gradients** → symmetry never breaks (1,000 neurons behave like 1 neuron!).
- **Variance Propagation Math**: For \`y = Σ_{i=1..n_in} w_i x_i\`, \`Var(y) = n_in · Var(w) · Var(x)\`.
  - If \`n_in · Var(w) > 1\` → activations **explode** exponentially across layers; if \`< 1\` → they **vanish to 0**!
- **Exact Formulas**:
  - **Xavier / Glorot (Tanh/Linear)**: \`Var(w) = 2 / (n_in + n_out)\` (or \`1 / n_in\`).
  - **He / Kaiming (ReLU)**: ReLU zeroes half the distribution, halving variance → double weight variance: **\`Var(w) = 2 / n_in\`**!
  - **GPT-2 / LLM Residual Projection Scaling**: Scale output projections (\`W_O\`, \`W_down\`) by **\`1 / sqrt(2 · n_layers)\`** so residual stream variance doesn't grow linearly with depth \`L\`!`,
      },
      {
        id: 'ml-vanishing-residuals',
        title: 'Vanishing/Exploding Gradients, Gradient Clipping & Residual Streams',
        difficulty: 'Easy',
        sourceRef: 'ResNet (He et al., 2015) · Karpathy Backprop Ninja',
        links: {
          doc: 'https://arxiv.org/abs/1512.03385',
          youtube: 'https://www.youtube.com/watch?v=q8SA3rM6ckI',
        },
        studyNote: `## Why Deep Plain Networks Degrade Even on Training Error!
ResNet revealed that a 56-layer plain CNN had **higher training error** than a 20-layer CNN — NOT overfitting, but an **optimization failure** (product of 56 Jacobians either shrinks to 0 or blows up)!
- **Residual Skip Connection (\`x_{l+1} = x_l + F(x_l)\`)**:
  \`∂L / ∂x_l = (∂L / ∂x_L) · (1 + ∂(Σ F)/∂x_l)\`
  That **\`+ 1\` identity term** routes clean gradients directly from the loss to layer 1 unmodified!
- **Gradient Clipping (\`clip_grad_norm_(params, 1.0)\`)**: If global L2 gradient norm \`||g|| > C\`, rescale \`g ← g · (C / ||g||)\` — keeps exact update **direction** while preventing exploding cliff steps from wrecking weights!`,
      },
      {
        id: 'ml-normalization',
        title: 'Normalization Internals: BatchNorm vs LayerNorm vs RMSNorm & QK-Norm',
        difficulty: 'Medium',
        sourceRef: 'BatchNorm (2015) · LayerNorm (2016) · RMSNorm (2019)',
        links: {
          doc: 'https://arxiv.org/abs/1502.03167',
          article: 'https://arxiv.org/abs/1910.07467',
          practice: 'https://www.deep-ml.com/problems/115',
        },
        studyNote: `## The Exact Axis Difference Every ML Interviewer Tests!
For tensor shape \`(B, T, D)\` (or CNN \`(B, C, H, W)\`):
| Norm | Normalizes Across | Train vs Eval Difference? | Where Used |
|---|---|---|---|
| **BatchNorm** | Batch \`B\` (per feature/channel) | **YES!** Uses batch stats at train, EMA running mean/var at eval (\`model.eval()\` bug!) | CNNs / Vision |
| **LayerNorm** | Feature dim \`D\` (per token independently!) | **NO!** Zero batch coupling — works at \`B=1\` & variable seq lengths! | Transformers (GPT-2/BERT) |
| **RMSNorm** | Feature dim \`D\` (drops mean centering, scales by RMS only!) | **NO!** ~10–15% faster, equal quality | Modern LLMs (LLaMA 3, Qwen, Gemma) |
| **QK-Norm** | Applied to \`Q\` and \`K\` heads before dot product | Prevents attention logit explosion at huge scale! | Frontier LLMs & DiT |

**Why Transformers Ditched BatchNorm**: Variable sequence lengths, small micro-batches on multi-GPU training, and unstable batch-axis token statistics!`,
      },
      {
        id: 'ml-regularization-dl',
        title: 'Deep Regularization: Inverted Dropout, Label Smoothing & Weight Decay',
        difficulty: 'Easy',
        sourceRef: 'Deep Learning Book Ch. 7 · Deep-ML #151 & #194',
        links: {
          doc: 'https://www.deeplearningbook.org/',
          practice: 'https://www.deep-ml.com/problems/151',
          article: 'https://www.deep-ml.com/problems/194',
        },
        studyNote: `## How Deep Regularizers Actually Work Under the Hood
1. **Inverted Dropout (Why We Divide by \`1 - p\` During Training!)**:
   - During training, randomly zero activations with prob \`p\` AND **scale survivors by \`1 / (1 - p)\`** so expected activation stays identical between training and inference (zero extra compute at test time!). Acts as an implicit ensemble of \`2^N\` sub-networks!
   - *LLM Note*: Frontier single-epoch LLM pretraining (trillions of unique tokens) sets **dropout = 0.0** (no overfitting on 1 pass!), re-enabling slight dropout only during small SFT!
2. **Label Smoothing (\`y_smooth = (1 - ε) y_onehot + ε / V\`)**: Prevents overconfident infinite logits, improves probability calibration & generalization.
3. **Data Augmentation**: Random crops/Mixup/CutMix (vision) or synthetic paraphrases — cheapest way to inject true domain invariances!`,
      },
      {
        id: 'ml-training-diagnostics',
        title: 'Karpathy Recipe for Training Neural Nets: Sanity Checks & Debugging',
        difficulty: 'Medium',
        sourceRef: 'Andrej Karpathy: A Recipe for Training Neural Networks',
        links: {
          article: 'https://karpathy.github.io/2019/04/25/recipe/',
          youtube: 'https://www.youtube.com/watch?v=P6sfmUTpUmc',
          github: 'https://github.com/karpathy/makemore',
        },
        studyNote: `## The 6 Non-Negotiable Sanity Checks Before Scaling Any Run (Karpathy)
1. **Verify Loss at Init**: Before 1 gradient step, random classifier over \`V\` balanced classes MUST have \`loss ≈ ln(V)\` (e.g., \`ln(10) ≈ 2.30\`, \`ln(50257) ≈ 10.82\`)! If init loss is 40.0, your output weights are way too large ("hockey-stick loss" wasted compute!).
2. **Overfit ONE Tiny Batch (8–32 samples)**: Turn off regularization and verify train loss drops straight to \`0.000\`! Catches 90% of silent bugs (wrong loss shape, forgotten \`zero_grad()\`, wrong transpose, inverted mask!).
3. **Input-Independent Baseline**: Feed all-zero inputs — verify real inputs beat all-zeros!
4. **Visualize Exact Batch Right Before \`model(x)\`**: Catches mis-normalized images, shifted targets, or leaked labels instantly!
5. **Track Update-to-Data Ratio**: \`std(lr * grad) / std(weight)\` should sit near \`~1e-3\` across layers (if \`1e-1\` → LR too high; if \`1e-5\` → dead layer!).`,
      },
    ],
  },
];
