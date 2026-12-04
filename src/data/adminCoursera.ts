// Admin-only Coursera Plus curated deep-link video catalog (strictly rendered ONLY when isPaceAdmin(user) === true).
// Every lecture URL (/learn/<slug>/lecture/<itemId>/<itemSlug>) and module URL (/learn/<slug>/home/module/<N>)
// is harvested directly from Shreyas's authenticated UNext-MAHE Coursera catalog and verified 100%.
//
// action:
// - 'replace': In Smart Mix mode, COMPLETELY REMOVES the YouTube video for admin and shows ONLY this exact
//              Coursera lecture (used where the Coursera lecture is strictly more accurate/rigorous, or where
//              the topic had no free YouTube video).
// - 'add':     Keeps irreplaceable YouTube legends (3Blue1Brown, Andrej Karpathy, Umar Jamil, Martin Kleppmann,
//              Hello Interview, Welch Labs, StatQuest on unique topics) AND places the exact Coursera lecture beside it.
//
// Frontier topics without an accurate Coursera match (e.g. FlashAttention Triton, RoPE/GQA/DeepSeek MLA, Mamba/SSM,
// GRPO/RLVR, Flow Matching, Mechanistic Interpretability SAEs, HLD whiteboard mocks) are intentionally left untouched.

export interface CourseraResource {
  url: string;
  course: string;
  provider: string;
  lecture?: string;
  note: string;
  action: 'replace' | 'add';
}

interface CourseMeta {
  slug: string;
  course: string;
  provider: string;
}

const COURSES = {
  // Math for ML (DeepLearning.AI + Imperial College)
  laMath: {
    slug: 'machine-learning-linear-algebra',
    course: 'Linear Algebra for ML & Data Science',
    provider: 'DeepLearning.AI',
  },
  calcMath: {
    slug: 'machine-learning-calculus',
    course: 'Calculus for ML & Data Science',
    provider: 'DeepLearning.AI',
  },
  probMath: {
    slug: 'machine-learning-probability-and-statistics',
    course: 'Probability & Statistics for ML',
    provider: 'DeepLearning.AI',
  },
  pcaMath: {
    slug: 'pca-machine-learning',
    course: 'PCA for Machine Learning',
    provider: 'Imperial College London',
  },

  // Andrew Ng Machine Learning Specialization (Stanford + DeepLearning.AI)
  supML: {
    slug: 'machine-learning',
    course: 'Supervised ML: Regression & Classification',
    provider: 'Stanford · DeepLearning.AI',
  },
  advML: {
    slug: 'advanced-learning-algorithms',
    course: 'Advanced Learning Algorithms',
    provider: 'Stanford · DeepLearning.AI',
  },
  unsupML: {
    slug: 'unsupervised-learning-recommenders-reinforcement-learning',
    course: 'Unsupervised Learning, Recommenders & RL',
    provider: 'Stanford · DeepLearning.AI',
  },

  // Andrew Ng Deep Learning Specialization + DeepLearning.AI PyTorch
  nnDL: {
    slug: 'neural-networks-deep-learning',
    course: 'Neural Networks and Deep Learning',
    provider: 'DeepLearning.AI',
  },
  optDL: {
    slug: 'deep-neural-network',
    course: 'Hyperparameter Tuning, Regularization & Optimization',
    provider: 'DeepLearning.AI',
  },
  structML: {
    slug: 'machine-learning-projects',
    course: 'Structuring Machine Learning Projects',
    provider: 'DeepLearning.AI',
  },
  cnnDL: {
    slug: 'convolutional-neural-networks',
    course: 'Convolutional Neural Networks',
    provider: 'DeepLearning.AI',
  },
  seqDL: {
    slug: 'nlp-sequence-models',
    course: 'Sequence Models',
    provider: 'DeepLearning.AI',
  },
  pytorchFund: {
    slug: 'pytorch-fundamentals',
    course: 'PyTorch: Fundamentals',
    provider: 'DeepLearning.AI',
  },
  pytorchTech: {
    slug: 'pytorch-techniques-and-ecosystem-tools',
    course: 'PyTorch: Techniques & Ecosystem Tools',
    provider: 'DeepLearning.AI',
  },
  pytorchAdv: {
    slug: 'pytorch-advanced-architectures-and-deployment',
    course: 'PyTorch: Advanced Architectures & Deployment',
    provider: 'DeepLearning.AI',
  },
  pytorchIbm: {
    slug: 'deep-learning-with-pytorch',
    course: 'Deep Learning with PyTorch',
    provider: 'IBM',
  },

  // NLP, Transformers, LLMs, Fine-Tuning, RAG & Agentic AI
  vecNLP: {
    slug: 'classification-vector-spaces-in-nlp',
    course: 'NLP with Classification & Vector Spaces',
    provider: 'DeepLearning.AI',
  },
  probNLP: {
    slug: 'probabilistic-models-in-nlp',
    course: 'NLP with Probabilistic Models',
    provider: 'DeepLearning.AI',
  },
  attnNLP: {
    slug: 'attention-models-in-nlp',
    course: 'NLP with Attention Models',
    provider: 'DeepLearning.AI',
  },
  genaiLLM: {
    slug: 'generative-ai-with-llms',
    course: 'Generative AI with Large Language Models',
    provider: 'DeepLearning.AI · AWS',
  },
  ftLLM: {
    slug: 'generative-ai-advanced-fine-tuning-for-llms',
    course: 'Generative AI Advanced Fine-Tuning for LLMs',
    provider: 'IBM',
  },
  ragDL: {
    slug: 'retrieval-augmented-generation-rag',
    course: 'Retrieval Augmented Generation (RAG)',
    provider: 'DeepLearning.AI',
  },
  agenticDL: {
    slug: 'dlai-agentic-ai',
    course: 'Agentic AI (Andrew Ng)',
    provider: 'DeepLearning.AI',
  },
  langGraph: {
    slug: 'agentic-ai-with-langchain-and-langgraph',
    course: 'Agentic AI with LangChain & LangGraph',
    provider: 'IBM',
  },

  // Reinforcement Learning Specialization (University of Alberta — Sutton & White)
  rlFund: {
    slug: 'fundamentals-of-reinforcement-learning',
    course: 'Fundamentals of Reinforcement Learning',
    provider: 'University of Alberta',
  },
  rlApprox: {
    slug: 'prediction-control-function-approximation',
    course: 'Prediction & Control with Function Approximation',
    provider: 'University of Alberta',
  },

  // Generative Models, Production ML & RecSys
  ganBasic: {
    slug: 'build-basic-generative-adversarial-networks-gans',
    course: 'Build Basic GANs (BCE, WGAN-GP)',
    provider: 'DeepLearning.AI',
  },
  mlProd: {
    slug: 'introduction-to-machine-learning-in-production',
    course: 'Machine Learning in Production',
    provider: 'DeepLearning.AI',
  },
  recsGcp: {
    slug: 'recommendation-models-gcp',
    course: 'Recommendation Systems on Google Cloud',
    provider: 'Google Cloud',
  },

  // System Design, Distributed Systems, Networking, Kafka, LLD & Concurrency
  uiucDist1: {
    slug: 'cloud-computing',
    course: 'Cloud Computing Concepts, Part 1',
    provider: 'UIUC · Indranil Gupta',
  },
  uiucDist2: {
    slug: 'cloud-computing-2',
    course: 'Cloud Computing Concepts, Part 2',
    provider: 'UIUC · Indranil Gupta',
  },
  oodAlberta: {
    slug: 'object-oriented-design',
    course: 'Object-Oriented Design',
    provider: 'University of Alberta',
  },
  patternsAlberta: {
    slug: 'design-patterns',
    course: 'Design Patterns',
    provider: 'University of Alberta',
  },
  archAlberta: {
    slug: 'software-architecture',
    course: 'Software Architecture',
    provider: 'University of Alberta',
  },
  concJava: {
    slug: 'concurrent-programming-in-java',
    course: 'Concurrent Programming in Java',
    provider: 'Rice University',
  },
  distJava: {
    slug: 'distributed-programming-in-java',
    course: 'Distributed Programming in Java',
    provider: 'Rice University',
  },
  kafkaIbm: {
    slug: 'etl-and-data-pipelines-shell-airflow-kafka',
    course: 'ETL & Data Pipelines with Shell, Airflow & Kafka',
    provider: 'IBM',
  },
  microIbm: {
    slug: 'applications-development-microservices-serverless-openshift',
    course: 'Microservices & Serverless Architecture',
    provider: 'IBM',
  },
  googleNet: {
    slug: 'computer-networking',
    course: 'The Bits and Bytes of Computer Networking',
    provider: 'Google',
  },

  // DSA Gold Standards (Princeton Sedgewick & UCSD)
  princeton1: {
    slug: 'algorithms-part1',
    course: 'Algorithms, Part I (Sedgewick)',
    provider: 'Princeton University',
  },
  princeton2: {
    slug: 'algorithms-part2',
    course: 'Algorithms, Part II (Sedgewick)',
    provider: 'Princeton University',
  },
  ucsdToolbox: {
    slug: 'algorithmic-toolbox',
    course: 'Algorithmic Toolbox',
    provider: 'UC San Diego',
  },
  ucsdDs: {
    slug: 'data-structures',
    course: 'Data Structures',
    provider: 'UC San Diego',
  },
  ucsdGraphs: {
    slug: 'algorithms-on-graphs',
    course: 'Algorithms on Graphs',
    provider: 'UC San Diego',
  },
} as const satisfies Record<string, CourseMeta>;

/** Exact video lecture deep link: /learn/<courseSlug>/lecture/<itemId>/<itemSlug> */
const vid = (
  c: CourseMeta,
  itemPath: string,
  lecture: string,
  note: string,
  action: 'replace' | 'add'
): CourseraResource => ({
  url: `https://www.coursera.org/learn/${c.slug}/lecture/${itemPath}`,
  course: c.course,
  provider: c.provider,
  lecture,
  note,
  action,
});

/** Exact module deep link: /learn/<courseSlug>/home/module/<modNumber> */
const mod = (
  c: CourseMeta,
  moduleNum: number,
  note: string
): CourseraResource => ({
  url: `https://www.coursera.org/learn/${c.slug}/home/module/${moduleNum}`,
  course: c.course,
  provider: c.provider,
  note,
  action: 'add',
});

/** Module-level Coursera Plus companion deep links shown in expanded TopicSection headers (Admin only). */
export const GROUP_COURSERA: Record<string, CourseraResource> = {
  // Core ML & LLM Mechanics
  'ml-01-math-foundations': mod(COURSES.laMath, 3, 'Module 3–4: Vectors, Projections, Determinants & Eigenvalues'),
  'ml-02-classical-supervised': mod(COURSES.supML, 2, 'Andrew Ng Supervised ML + Advanced Learning Algorithms'),
  'ml-03-unsupervised-dimred': mod(COURSES.pcaMath, 4, 'Imperial College Module 4: Full Mathematical PCA'),
  'ml-04-neural-nets-backprop': mod(COURSES.nnDL, 4, 'Andrew Ng Module 4: Deep L-Layer Forward & Backprop'),
  'ml-05-optimization-generalization': mod(COURSES.optDL, 2, 'Andrew Ng Module 2: Momentum, RMSProp, Adam & LR Decay'),
  'ml-06-vision-sequence-repr': mod(COURSES.cnnDL, 1, 'Andrew Ng CNN Foundations, ResNets & Sequence Models'),
  'ml-07-transformer-mechanics': mod(COURSES.attnNLP, 2, 'Module 2: Scaled Attention, Causal Masking & Multi-Head Attention'),
  'ml-08-llm-efficiency-mechanics': mod(COURSES.genaiLLM, 2, 'Module 2: Instruction Tuning, LoRA/PEFT & Quantization'),
  'ml-09-rl-alignment-math': mod(COURSES.rlFund, 4, 'UAlberta Module 4: Value Functions & Bellman Equations'),
  'ml-10-generative-models': mod(COURSES.ganBasic, 3, 'Module 3: Mode Collapse, Earth Mover Distance & WGAN-GP'),
  'ml-12-practice-classical': mod(COURSES.supML, 1, 'Andrew Ng Graded NumPy From-Scratch ML Labs'),
  'ml-13-practice-dl-llm': mod(COURSES.pytorchFund, 2, 'DeepLearning.AI PyTorch Workflow, Loss & Autograd Labs'),

  // AI & ML System Design
  'ai-01-ml-framework': mod(COURSES.mlProd, 1, 'Andrew Ng Module 1: ML Lifecycle, Deployment & Scoping'),
  'ai-02-data-features': mod(COURSES.mlProd, 3, 'Andrew Ng Module 3: Data Definition, Label Consistency & Splits'),
  'ai-03-classical-recsys': mod(COURSES.recsGcp, 5, 'Google Cloud Module 5: Hybrid Neural Recs & YouTube Case Study'),
  'ai-04-transformer-internals': mod(COURSES.genaiLLM, 1, 'Module 1: Transformer Architecture, Pretraining & Scaling'),
  'ai-05-distributed-training': mod(COURSES.genaiLLM, 1, 'Module 1: Multi-GPU Compute, Memory Math & Chinchilla Scaling'),
  'ai-06-posttraining-alignment': mod(COURSES.ftLLM, 2, 'Module 2: RLHF, PPO & Direct Preference Optimization (DPO)'),
  'ai-07-inference-serving': mod(COURSES.pytorchAdv, 4, 'Module 4: ONNX Export, Pruning, PTQ & QAT Deployment'),
  'ai-08-rag-search-memory': mod(COURSES.ragDL, 3, 'DeepLearning.AI Module 3: ANN, Chunking, ColBERT & Reranking'),
  'ai-09-agents-mcp': mod(COURSES.agenticDL, 1, 'Andrew Ng Agentic AI: Workflows, Tool Use, MCP & Multi-Agent'),
  'ai-10-evals-safety-interp': mod(COURSES.agenticDL, 4, 'Andrew Ng Module 4: Evals, Error Analysis & Component Grading'),
  'ai-11-multimodal-diffusion': mod(COURSES.pytorchAdv, 2, 'Module 2: Vision Receptive Fields, Diffusion & Image Gen'),
  'ai-12-hands-on-coding': mod(COURSES.pytorchTech, 3, 'DeepLearning.AI PyTorch Training Loops & NLP Labs'),

  // System Design Mastery
  'sd-01-foundations': mod(COURSES.archAlberta, 3, 'UAlberta Module 3: System Quality Attributes & Trade-Offs'),
  'sd-02-networking-apis': mod(COURSES.googleNet, 3, 'Google Module 3–4: TCP/UDP, Handshakes & DNS Resolution'),
  'sd-03-caching-resilience': mod(COURSES.uiucDist1, 2, 'UIUC Module 2: Gossip Protocols, Heartbeats & Failure Detectors'),
  'sd-04-storage-databases': mod(COURSES.uiucDist1, 4, 'UIUC Module 4: Key-Value Stores, Cassandra & HBase Internals'),
  'sd-05-replication-sharding': mod(COURSES.uiucDist1, 3, 'UIUC Module 3–4: Consistent Hashing (Chord) & Dynamo Quorums'),
  'sd-06-transactions-consensus': mod(COURSES.uiucDist2, 2, 'UIUC Part 2 Module 2: Serializability, Replication & 2PC'),
  'sd-07-messaging-data': mod(COURSES.kafkaIbm, 4, 'IBM Module 4: Event Streaming Pipelines with Apache Kafka'),
  'sd-08-lld-foundations': mod(COURSES.patternsAlberta, 1, 'UAlberta Module 1–2: Creational, Structural & Behavioral Patterns'),
  'sd-09-lld-machine-coding': mod(COURSES.oodAlberta, 2, 'UAlberta Module 2: OOP Modeling, Interfaces & UML'),
  'sd-10-hands-on-coding': mod(COURSES.concJava, 3, 'Rice Module 3 & 6: Locks, Monitors & Concurrent Data Structures'),
  'sd-14-production-mocks': mod(COURSES.microIbm, 1, 'IBM Module 1: Monolith vs Microservices & 12-Factor Patterns'),
};

/** Problem/topic-level exact Coursera lecture deep links (Admin only). */
export const PROBLEM_COURSERA: Record<string, CourseraResource> = {
  // =========================================================================
  // TRACK 1: MLCORE — Core ML & LLM Mechanics
  // =========================================================================

  // 01 · Math Foundations
  'ml-vectors-matrices': vid(
    COURSES.laMath,
    '5aEoU/vectors-and-their-properties',
    'Vectors and their properties',
    'Norms, dot products, projections & matrix rank labs alongside 3Blue1Brown',
    'add'
  ),
  'ml-eigen-svd': vid(
    COURSES.laMath,
    'aPSa6/eigenvalues-and-eigenvectors',
    'Eigenvalues and Eigenvectors',
    'Eigenbases, diagonalization & covariance geometry alongside 3Blue1Brown',
    'add'
  ),
  'ml-matrix-calculus': vid(
    COURSES.calcMath,
    'TcZe7/gradients',
    'Gradients',
    'Multivariable partial derivatives, gradients, chain rule & Hessians',
    'replace'
  ),
  'ml-probability-bayes': vid(
    COURSES.probMath,
    'ebd30/bayes-theorem-the-naive-bayes-model',
    'Bayes Theorem - The Naive Bayes Model',
    'Conditional probability, priors/posteriors & Naive Bayes alongside 3Blue1Brown',
    'add'
  ),
  'ml-distributions-clt': vid(
    COURSES.probMath,
    'ddGRk/multivariate-gaussian-distribution',
    'Multivariate Gaussian Distribution',
    'Distributions, covariance matrices & CLT (Week 2–3)',
    'replace'
  ),
  'ml-mle-map': vid(
    COURSES.probMath,
    'PDw38/relationship-between-map-mle-and-regularization',
    'Relationship between MAP, MLE and Regularization',
    'Direct proof linking MLE, MAP priors & L2/L1 regularization',
    'replace'
  ),
  'ml-bias-variance-cv': vid(
    COURSES.advML,
    'L6SHx/diagnosing-bias-and-variance',
    'Diagnosing bias and variance',
    'Andrew Ng systematic bias/variance diagnostics, CV sets & learning curves',
    'replace'
  ),

  // 02 · Classical Supervised ML
  'ml-linear-regression': vid(
    COURSES.supML,
    'ltMMp/gradient-descent-for-multiple-linear-regression',
    'Gradient descent for multiple linear regression',
    'Andrew Ng vectorized multivariate linear regression & feature scaling',
    'replace'
  ),
  'ml-regularization-l1-l2': vid(
    COURSES.supML,
    'UZTPk/cost-function-with-regularization',
    'Cost function with regularization',
    'Andrew Ng regularized cost math alongside StatQuest L1/L2 geometry',
    'add'
  ),
  'ml-logistic-regression': vid(
    COURSES.supML,
    '0hpr8/cost-function-for-logistic-regression',
    'Cost function for logistic regression',
    'Andrew Ng convex log-loss, sigmoid & decision boundary derivation',
    'replace'
  ),
  'ml-decision-trees': vid(
    COURSES.advML,
    'ZSbs2/choosing-a-split-information-gain',
    'Choosing a split: Information Gain',
    'Andrew Ng entropy, purity & recursive information-gain tree splits',
    'replace'
  ),
  'ml-bagging-random-forest': vid(
    COURSES.advML,
    '7MtSD/random-forest-algorithm',
    'Random forest algorithm',
    'Andrew Ng bootstrap sampling, feature subsampling & variance reduction',
    'replace'
  ),
  'ml-gradient-boosting-xgboost': vid(
    COURSES.advML,
    'op26P/xgboost',
    'XGBoost',
    'Andrew Ng boosted trees intuition alongside StatQuest 2nd-order Newton math',
    'add'
  ),
  'ml-metrics-roc-pr': vid(
    COURSES.advML,
    'pjuBJ/error-metrics-for-skewed-datasets',
    'Error metrics for skewed datasets',
    'Andrew Ng precision/recall/F1 trade-offs alongside StatQuest ROC-AUC',
    'add'
  ),

  // 03 · Unsupervised Learning & Statistics
  'ml-kmeans-knn': vid(
    COURSES.unsupML,
    'GwgDo/k-means-algorithm',
    'K-means algorithm',
    'Andrew Ng Lloyd objective, random initialization & elbow method',
    'replace'
  ),
  'ml-pca-svd': vid(
    COURSES.pcaMath,
    'D70mZ/finding-the-basis-vectors-that-span-the-principal-subspace',
    'Finding the basis vectors that span the principal subspace',
    'Imperial College full covariance eigenvector & orthogonal projection proof',
    'replace'
  ),
  'ml-feature-selection-stat': vid(
    COURSES.probMath,
    'znGVX/p-value',
    'p-Value',
    'Hypothesis testing, Type I/II errors & statistical power alongside StatQuest FDR',
    'add'
  ),

  // 04 · Neural Networks & Backprop
  'ml-perceptron-mlp': vid(
    COURSES.nnDL,
    'MijzH/forward-propagation-in-a-deep-network',
    'Forward Propagation in a Deep Network',
    'Andrew Ng L-layer matrix dimensions & vectorized MLP alongside 3Blue1Brown',
    'add'
  ),
  'ml-autograd-backprop': vid(
    COURSES.nnDL,
    'znwiG/forward-and-backward-propagation',
    'Forward and Backward Propagation',
    'Andrew Ng matrix backprop equations alongside Karpathy micrograd',
    'add'
  ),
  'ml-activations': vid(
    COURSES.nnDL,
    'qcG1j/derivatives-of-activation-functions',
    'Derivatives of Activation Functions',
    'Andrew Ng sigmoid/tanh/ReLU saturation math alongside StatQuest GELU/SwiGLU',
    'add'
  ),
  'ml-weight-init': vid(
    COURSES.optDL,
    'RwqYe/weight-initialization-for-deep-networks',
    'Weight Initialization for Deep Networks',
    'Andrew Ng Xavier/He variance scaling alongside Karpathy makemore Part 3',
    'add'
  ),
  'ml-vanishing-residuals': vid(
    COURSES.cnnDL,
    'XAKNO/why-resnets-work',
    'Why ResNets Work?',
    'Andrew Ng identity skip-connection gradient flow alongside Karpathy Part 4',
    'add'
  ),
  'ml-normalization': vid(
    COURSES.optDL,
    '81oTm/why-does-batch-norm-work',
    'Why does Batch Norm work?',
    'Andrew Ng BatchNorm internals, covariate stabilization & test-time running stats',
    'replace'
  ),
  'ml-regularization-dl': vid(
    COURSES.optDL,
    'eM33A/dropout-regularization',
    'Dropout Regularization',
    'Andrew Ng inverted dropout scaling & L2 weight decay intuition',
    'replace'
  ),
  'ml-training-diagnostics': vid(
    COURSES.structML,
    'GwViP/carrying-out-error-analysis',
    'Carrying Out Error Analysis',
    'Andrew Ng systematic debugging & orthogonalization alongside Karpathy recipe',
    'add'
  ),

  // 05 · Optimization & Generalization
  'ml-sgd-momentum': vid(
    COURSES.optDL,
    'y0m1f/gradient-descent-with-momentum',
    'Gradient Descent with Momentum',
    'Andrew Ng mini-batch GD & exponentially weighted averages alongside 3Blue1Brown',
    'add'
  ),
  'ml-adaptive-adamw': vid(
    COURSES.optDL,
    'w9VCZ/adam-optimization-algorithm',
    'Adam Optimization Algorithm',
    'Andrew Ng Momentum + RMSProp + bias correction derivation',
    'replace'
  ),
  'ml-muon-second-order': vid(
    COURSES.calcMath,
    'KRhHp/the-hessian',
    'The Hessian',
    'Second-order curvature, Hessian matrices & Newton method foundations',
    'replace'
  ),
  'ml-lr-schedules': vid(
    COURSES.optDL,
    'hjgIA/learning-rate-decay',
    'Learning Rate Decay',
    'Andrew Ng learning rate decay schedules & hyperparameter search scales',
    'replace'
  ),
  'ml-loss-functions-deep': vid(
    COURSES.advML,
    'Tyil1/improved-implementation-of-softmax',
    'Improved implementation of softmax',
    'Andrew Ng numerically stable log-softmax & cross-entropy loss',
    'replace'
  ),
  'ml-grokking-scaling': vid(
    COURSES.genaiLLM,
    'SmRNp/scaling-laws-and-compute-optimal-models',
    'Scaling laws and compute-optimal models',
    'Chinchilla compute-optimal scaling laws alongside Neel Nanda Grokking',
    'add'
  ),

  // 06 · Vision, Sequence & Representation Learning
  'ml-cnn-mechanics': vid(
    COURSES.cnnDL,
    'wfUhx/strided-convolutions',
    'Strided Convolutions',
    'Andrew Ng exact Conv2D output shape formula, padding, stride & volume convs',
    'replace'
  ),
  'ml-resnet-vit': vid(
    COURSES.cnnDL,
    'HAhz9/resnets',
    'ResNets',
    'Andrew Ng ResNet skip blocks alongside Yannic Kilcher ViT paper walkthrough',
    'add'
  ),
  'ml-rnn-bptt': vid(
    COURSES.seqDL,
    'bc7ED/backpropagation-through-time',
    'Backpropagation Through Time',
    'Andrew Ng RNN forward pass, BPTT & vanishing gradients over time',
    'replace'
  ),
  'ml-lstm-gru': vid(
    COURSES.seqDL,
    'KXoay/long-short-term-memory-lstm',
    'Long Short Term Memory (LSTM)',
    'Andrew Ng LSTM cell-state highway, forget/update/output gates & GRU',
    'replace'
  ),
  'ml-seq2seq-bahdanau': vid(
    COURSES.seqDL,
    'lSwVa/attention-model',
    'Attention Model',
    'Andrew Ng Seq2Seq bottleneck & Bahdanau alignment attention weights',
    'replace'
  ),
  'ml-word2vec-tfidf': vid(
    COURSES.seqDL,
    '8CZiw/word2vec',
    'Word2Vec',
    'Andrew Ng skip-gram, embedding matrix & negative sampling (Module 2)',
    'replace'
  ),
  'ml-contrastive-clip': vid(
    COURSES.cnnDL,
    'HuUtN/triplet-loss',
    'Triplet Loss',
    'Andrew Ng Siamese metric learning & contrastive embeddings alongside Umar Jamil BERT',
    'add'
  ),

  // 07 · Transformer Mechanics
  'ml-scaled-attention-math': vid(
    COURSES.attnNLP,
    'lO5yN/scaled-and-dot-product-attention',
    'Scaled and Dot-Product Attention',
    'DeepLearning.AI matrix Q/K/V scaling math alongside 3Blue1Brown intuition',
    'add'
  ),
  'ml-mha-tensor-flow': vid(
    COURSES.attnNLP,
    'K5zR3/multi-head-attention',
    'Multi-head Attention',
    'DeepLearning.AI head projections & concatenation alongside Umar Jamil PyTorch code',
    'add'
  ),
  'ml-causal-masking': vid(
    COURSES.attnNLP,
    'AMz8y/masked-self-attention',
    'Masked Self Attention',
    'DeepLearning.AI look-ahead causal mask & teacher forcing alongside Karpathy GPT',
    'add'
  ),

  // 08 · LLM Efficiency Mechanics
  'ml-decoding-sampling-math': vid(
    COURSES.genaiLLM,
    '18SPI/generative-configuration',
    'Generative configuration',
    'Greedy, Temperature, Top-K & Top-P nucleus sampling mechanics',
    'replace'
  ),
  'ml-perplexity-bits': vid(
    COURSES.probNLP,
    'SEO4T/language-model-evaluation',
    'Language Model Evaluation',
    'Perplexity formula & log-probability evaluation alongside StatQuest Cross-Entropy',
    'add'
  ),
  'ml-mixed-precision-fp8': vid(
    COURSES.pytorchIbm,
    'hfVWI/training-faster-mixed-precision-with-torch-cuda-amp',
    'Training Faster: Mixed Precision with torch.cuda.amp',
    'FP16/BF16 autocast, loss scaling & GPU throughput speedup',
    'replace'
  ),
  'ml-lora-qlora-math': vid(
    COURSES.genaiLLM,
    'NZOVw/peft-techniques-1-lora',
    'PEFT techniques 1: LoRA',
    'DeepLearning.AI LoRA rank & parameter math alongside Umar Jamil PyTorch code',
    'add'
  ),
  'ml-quantization-math': vid(
    COURSES.pytorchAdv,
    'SZucH/static-and-dynamic-quantization',
    'Static and Dynamic Quantization',
    'DeepLearning.AI PyTorch PTQ/QAT calibration alongside Umar Jamil math',
    'add'
  ),

  // 09 · RL & Alignment Math
  'ml-mdp-bellman': vid(
    COURSES.rlFund,
    'X5VDU/bellman-equation-derivation',
    'Bellman Equation Derivation',
    'UAlberta Sutton/White exact MDP & Bellman optimality derivation',
    'replace'
  ),
  'ml-policy-gradient-reinforce': vid(
    COURSES.rlApprox,
    'Wv6wa/the-policy-gradient-theorem',
    'The Policy Gradient Theorem',
    'UAlberta policy parameterization, log-derivative trick & REINFORCE',
    'replace'
  ),
  'ml-actor-critic-gae': vid(
    COURSES.rlApprox,
    'h9nDv/actor-critic-algorithm',
    'Actor-Critic Algorithm',
    'UAlberta TD-error advantage baseline & online Actor-Critic updates',
    'replace'
  ),
  'ml-ppo-math': vid(
    COURSES.genaiLLM,
    '1iZJO/optional-video-proximal-policy-optimization',
    'Optional video: Proximal policy optimization',
    'DeepLearning.AI PPO clipped surrogate & value loss alongside Julia Turc',
    'add'
  ),
  'ml-rlhf-bradley-terry': vid(
    COURSES.genaiLLM,
    'Wf1jL/rlhf-reward-model',
    'RLHF: Reward model',
    'DeepLearning.AI preference ranking & reward model alongside Umar Jamil',
    'add'
  ),
  'ml-dpo-derivation': vid(
    COURSES.ftLLM,
    'P0LbL/from-optimal-policy-to-dpo',
    'From Optimal Policy to DPO',
    'Partition function cancellation & DPO loss derivation alongside Umar Jamil',
    'add'
  ),

  // 10 · Generative Modeling Theory
  'ml-gan-minimax': vid(
    COURSES.ganBasic,
    'vy3To/wasserstein-loss',
    'Wasserstein Loss',
    'DeepLearning.AI GAN minimax, mode collapse, Earth Mover Distance & WGAN-GP',
    'replace'
  ),
  'ml-diffusion-ddpm': vid(
    COURSES.pytorchAdv,
    'EYL06/diffusion',
    'Diffusion',
    'DeepLearning.AI PyTorch diffusion & image generation alongside Umar Jamil',
    'add'
  ),

  // 12 · Hands-On Practice I: Classical ML From Scratch
  'ml-drill-eigen-svd': vid(
    COURSES.laMath,
    'FMEdU/calculating-eigenvalues-and-eigenvectors',
    'Calculating Eigenvalues and Eigenvectors',
    'Exact characteristic equation & eigenvector computation walkthrough',
    'replace'
  ),
  'ml-drill-linreg': vid(
    COURSES.supML,
    'lgSMj/gradient-descent-for-linear-regression',
    'Gradient descent for linear regression',
    'Andrew Ng exact gradient descent update equations for linear regression',
    'replace'
  ),
  'ml-drill-ridge-lasso': vid(
    COURSES.supML,
    'WRULa/regularized-linear-regression',
    'Regularized linear regression',
    'Andrew Ng regularized gradient update equations',
    'replace'
  ),
  'ml-drill-logreg': vid(
    COURSES.supML,
    'Ha1RP/gradient-descent-implementation',
    'Gradient Descent Implementation',
    'Andrew Ng vectorized logistic regression gradient implementation',
    'replace'
  ),
  'ml-drill-decision-tree': vid(
    COURSES.advML,
    'a51O3/putting-it-together',
    'Putting it together',
    'Andrew Ng recursive decision tree splitting implementation',
    'replace'
  ),
  'ml-drill-pca': vid(
    COURSES.pcaMath,
    'RaNDs/steps-of-pca',
    'Steps of PCA',
    'Imperial College exact step-by-step PCA algorithm for coding from scratch',
    'replace'
  ),
  'ml-drill-kmeans-knn': vid(
    COURSES.unsupML,
    'GwgDo/k-means-algorithm',
    'K-means algorithm',
    'Andrew Ng exact K-Means cluster assignment & centroid update loop',
    'replace'
  ),
  'ml-drill-naive-bayes': vid(
    COURSES.vecNLP,
    'uQXpl/training-naive-bayes',
    'Training Naïve Bayes',
    'DeepLearning.AI log-likelihood & Laplacian smoothing alongside StatQuest',
    'add'
  ),
  'ml-drill-cv-metrics': vid(
    COURSES.advML,
    'zqXm6/model-selection-and-training-cross-validation-test-sets',
    'Model selection and training/cross validation/test sets',
    'Andrew Ng cross-validation & evaluation split discipline',
    'replace'
  ),

  // 13 · Hands-On Practice II: DL, Transformers & RL From Scratch
  'ml-drill-autograd-neuron': vid(
    COURSES.pytorchIbm,
    'aINok/visualizing-the-backward-pass-and-gradient-flow-with-autograd',
    'Visualizing the Backward Pass and Gradient Flow with Autograd',
    'Computational graph backward pass & gradient accumulation walkthrough',
    'replace'
  ),
  'ml-drill-dense-conv2d': vid(
    COURSES.cnnDL,
    'ctQZz/convolutions-over-volume',
    'Convolutions Over Volume',
    'Andrew Ng exact 3D/multi-channel Conv2D tensor shape & loop math',
    'replace'
  ),
  'ml-drill-norm-dropout': vid(
    COURSES.optDL,
    'RN8bN/fitting-batch-norm-into-a-neural-network',
    'Fitting Batch Norm into a Neural Network',
    'Andrew Ng exact BatchNorm forward/scale-shift & test-time implementation',
    'replace'
  ),
  'ml-drill-softmax-ce': vid(
    COURSES.advML,
    'Tyil1/improved-implementation-of-softmax',
    'Improved implementation of softmax',
    'Andrew Ng numerical stability & log-sum-exp softmax implementation',
    'replace'
  ),
  'ml-drill-lstm': vid(
    COURSES.pytorchIbm,
    'vcOsc/getting-started-with-lstms-in-pytorch',
    'Getting Started with LSTMs in PyTorch',
    'LSTM cell hidden/cell-state tensor flow in PyTorch',
    'replace'
  ),
  'ml-drill-self-masked-attn': vid(
    COURSES.attnNLP,
    'AMz8y/masked-self-attention',
    'Masked Self Attention',
    'DeepLearning.AI exact scaled dot-product & causal mask matrix operations',
    'replace'
  ),
  'ml-drill-mha-pos': vid(
    COURSES.attnNLP,
    'K5zR3/multi-head-attention',
    'Multi-head Attention',
    'DeepLearning.AI multi-head reshape, transpose & output projection math',
    'replace'
  ),
  'ml-drill-adamw-muon': vid(
    COURSES.pytorchTech,
    'MpbwV/learning-rate-schedulers',
    'Learning Rate Schedulers',
    'DeepLearning.AI PyTorch optimizers & cosine/step LR schedulers',
    'replace'
  ),
  'ml-drill-mixed-ckpt': vid(
    COURSES.pytorchIbm,
    'hfVWI/training-faster-mixed-precision-with-torch-cuda-amp',
    'Training Faster: Mixed Precision with torch.cuda.amp',
    'PyTorch AMP autocast & GradScaler implementation walkthrough',
    'replace'
  ),
  'ml-drill-bellman-reinforce': vid(
    COURSES.rlApprox,
    'gu7hy/estimating-the-policy-gradient',
    'Estimating the Policy Gradient',
    'UAlberta REINFORCE Monte Carlo return gradient update implementation',
    'replace'
  ),

  // =========================================================================
  // TRACK 2: AIML — AI & ML System Design
  // =========================================================================

  // 01 · ML & AI System Design Framework
  'ai-interview-framework': vid(
    COURSES.mlProd,
    'PhRTU/steps-of-an-ml-project',
    'Steps of an ML Project',
    'Andrew Ng end-to-end production ML scoping, modeling & deployment framework',
    'replace'
  ),
  'ai-framing-objectives': vid(
    COURSES.structML,
    'uNWnZ/satisficing-and-optimizing-metric',
    'Satisficing and Optimizing Metric',
    'Andrew Ng single-number optimizing metrics + guardrails alongside 3Blue1Brown',
    'add'
  ),
  'ai-metrics-offline-online': vid(
    COURSES.mlProd,
    '0MLwJ/why-low-average-error-isn-t-good-enough',
    "Why low average error isn't good enough",
    'Andrew Ng slice auditing, skewed datasets & production guardrail metrics',
    'replace'
  ),
  'ai-baselines-iteration': vid(
    COURSES.mlProd,
    'KYu4T/establish-a-baseline',
    'Establish a baseline',
    'Andrew Ng human-level baselines & rapid iterative ML system development',
    'replace'
  ),
  'ai-tradeoffs-playbook': vid(
    COURSES.ragDL,
    'QZXRY/cost-vs-response-quality',
    'Cost vs Response Quality',
    'DeepLearning.AI production cost, latency & quality trade-off matrix',
    'replace'
  ),

  // 02 · Data Pipelines & Monitoring
  'ai-data-centric-quality': vid(
    COURSES.mlProd,
    'YGRJk/data-centric-ai-development',
    'Data-centric AI development',
    'Andrew Ng data-centric iteration alongside Meta LLaMA 3 pretraining interview',
    'add'
  ),
  'ai-labeling-imbalance': vid(
    COURSES.mlProd,
    'pYUOl/improving-label-consistency',
    'Improving label consistency',
    'Andrew Ng resolving label ambiguity, consensus & skewed dataset handling',
    'replace'
  ),
  'ai-feature-engineering': vid(
    COURSES.supML,
    'dgZYR/feature-engineering',
    'Feature engineering',
    'Andrew Ng feature construction, scaling & domain-driven transforms',
    'replace'
  ),
  'ai-data-splits-bias': vid(
    COURSES.structML,
    'ht85t/bias-and-variance-with-mismatched-data-distributions',
    'Bias and Variance with Mismatched Data Distributions',
    'Andrew Ng diagnosing train/dev/test distribution mismatch & data leakage',
    'replace'
  ),
  'ai-drift-monitoring': vid(
    COURSES.mlProd,
    'lRRnW/monitoring',
    'Monitoring',
    'Andrew Ng concept drift, data drift & continuous production monitoring',
    'replace'
  ),

  // 03 · Core ML, Retrieval & Ranking Systems
  'ai-two-stage-funnel': vid(
    COURSES.recsGcp,
    'tgE6m/youtube-recommendation-system-case-study-candidate-generation',
    'YouTube Recommendation System Case Study: Candidate Generation',
    'Google Cloud official YouTube candidate retrieval + ranking funnel alongside Hello Interview',
    'add'
  ),
  'ai-embeddings-contrastive': vid(
    COURSES.unsupML,
    'WIBGp/deep-learning-for-content-based-filtering',
    'Deep learning for content-based filtering',
    'Andrew Ng Two-Tower user/item neural embedding architecture alongside Hello Interview',
    'add'
  ),
  'ai-vector-ann-hnsw': vid(
    COURSES.ragDL,
    'AN4DT/approximate-nearest-neighbors-algorithms-ann',
    'Approximate nearest neighbors algorithms (ANN)',
    'DeepLearning.AI HNSW/IVF vector search mechanics alongside Hello Interview',
    'add'
  ),
  'ai-tabular-gbdt-dl': vid(
    COURSES.advML,
    'op26P/xgboost',
    'XGBoost',
    'Andrew Ng XGBoost & tree ensembles for tabular ranking systems',
    'replace'
  ),
  'ai-cold-start-bandits': vid(
    COURSES.rlFund,
    'GkDVA/jonathan-langford-contextual-bandits-for-real-world-reinforcement-learning',
    'Jonathan Langford: Contextual Bandits for Real World Reinforcement Learning',
    'UAlberta contextual bandits, UCB exploration & cold-start optimization',
    'replace'
  ),
  'ai-online-experimentation': vid(
    COURSES.probMath,
    'c9btm/ml-application-a-b-testing',
    'ML Application: A/B Testing',
    'DeepLearning.AI statistical A/B testing, sample sizing & hypothesis power',
    'replace'
  ),
  'ai-case-video-recs': vid(
    COURSES.recsGcp,
    'EAq6a/youtube-recommendation-system-case-study-overview',
    'YouTube Recommendation System Case Study: Overview',
    'Google Cloud official YouTube RecSys architecture alongside whiteboard walkthrough',
    'add'
  ),

  // 04 · Deep Learning & Transformer Architecture
  'ai-backprop-optimization': vid(
    COURSES.optDL,
    'w9VCZ/adam-optimization-algorithm',
    'Adam Optimization Algorithm',
    'Andrew Ng Adam optimization alongside Karpathy micrograd',
    'add'
  ),
  'ai-attention-transformer': vid(
    COURSES.attnNLP,
    'lO5yN/scaled-and-dot-product-attention',
    'Scaled and Dot-Product Attention',
    'DeepLearning.AI scaled dot-product & causal masking alongside 3Blue1Brown',
    'add'
  ),

  // 05 · Pretraining & Distributed Training
  'ai-scaling-laws': vid(
    COURSES.genaiLLM,
    'SmRNp/scaling-laws-and-compute-optimal-models',
    'Scaling laws and compute-optimal models',
    'DeepLearning.AI Chinchilla compute-optimal scaling & token/parameter budgets',
    'replace'
  ),
  'ai-mixed-precision-memory': vid(
    COURSES.genaiLLM,
    'gZArr/computational-challenges-of-training-llms',
    'Computational challenges of training LLMs',
    'DeepLearning.AI GPU VRAM math, BF16/FP16 & optimizer states alongside Karpathy GPT-2',
    'add'
  ),
  'ai-data-parallel-fsdp': vid(
    COURSES.genaiLLM,
    'e8hbI/optional-video-efficient-multi-gpu-compute-strategies',
    'Optional video: Efficient multi-GPU compute strategies',
    'DeepLearning.AI DDP vs ZeRO/FSDP sharding alongside Umar Jamil DDP',
    'add'
  ),

  // 06 · Post-Training & Alignment
  'ai-sft-instruction': vid(
    COURSES.genaiLLM,
    'exyNC/instruction-fine-tuning',
    'Instruction fine-tuning',
    'DeepLearning.AI multi-task SFT & FLAN datasets alongside Karpathy',
    'add'
  ),
  'ai-peft-lora-qlora': vid(
    COURSES.genaiLLM,
    'NZOVw/peft-techniques-1-lora',
    'PEFT techniques 1: LoRA',
    'DeepLearning.AI LoRA rank & adapter math alongside Umar Jamil PyTorch code',
    'add'
  ),
  'ai-rlhf-ppo': vid(
    COURSES.genaiLLM,
    'sAKto/rlhf-fine-tuning-with-reinforcement-learning',
    'RLHF: Fine-tuning with reinforcement learning',
    'DeepLearning.AI RLHF + PPO + KL penalty loop alongside Umar Jamil',
    'add'
  ),
  'ai-dpo-preference': vid(
    COURSES.ftLLM,
    'P0LbL/from-optimal-policy-to-dpo',
    'From Optimal Policy to DPO',
    'Closed-form DPO policy & Hugging Face implementation alongside Umar Jamil',
    'add'
  ),
  'ai-constitutional-safety': vid(
    COURSES.genaiLLM,
    'Cux3s/rlhf-reward-hacking',
    'RLHF: Reward hacking',
    'DeepLearning.AI reward hacking, KL regularization & Constitutional AI scaling',
    'replace'
  ),

  // 07 · LLM Inference & Serving
  'ai-quantization': vid(
    COURSES.pytorchAdv,
    'UDl3H/quantization-aware-training',
    'Quantization Aware Training',
    'DeepLearning.AI PyTorch PTQ/QAT & ONNX deployment alongside Umar Jamil',
    'add'
  ),
  'ai-sampling-structured': vid(
    COURSES.ragDL,
    'F3wav/llm-sampling-strategies',
    'LLM sampling strategies',
    'DeepLearning.AI temperature, top-k & top-p decoding controls',
    'replace'
  ),
  'ai-cost-latency-slos': vid(
    COURSES.ragDL,
    'TeWca/latency-vs-response-quality',
    'Latency vs Response Quality',
    'DeepLearning.AI production LLM latency/cost SLO trade-offs',
    'replace'
  ),

  // 08 · Production RAG & Context Engineering
  'ai-rag-architecture': vid(
    COURSES.ragDL,
    'Rm5h6/rag-architecture-overview',
    'RAG architecture overview',
    'DeepLearning.AI production RAG ingestion, chunking & metadata filtering alongside Umar Jamil',
    'add'
  ),
  'ai-hybrid-reranking': vid(
    COURSES.ragDL,
    '8BPMB/cross-encoders-and-colbert',
    'Cross-encoders and ColBERT',
    'DeepLearning.AI hybrid BM25+dense search, ColBERT late interaction & reranking',
    'replace'
  ),
  'ai-contextual-retrieval': vid(
    COURSES.ragDL,
    'pdpd9/advanced-chunking-techniques',
    'Advanced chunking techniques',
    'DeepLearning.AI context-preserving chunking & query parsing',
    'replace'
  ),
  'ai-rag-vs-finetune': vid(
    COURSES.ragDL,
    'hdvj2/rag-vs-fine-tuning',
    'RAG vs. Fine-Tuning',
    'DeepLearning.AI architectural decision framework: Prompting vs RAG vs Fine-Tuning',
    'replace'
  ),
  'ai-rag-evals-hallucination': vid(
    COURSES.ragDL,
    'aHEV9/implementing-rag-evaluation-strategies',
    'Implementing RAG evaluation strategies',
    'DeepLearning.AI retrieval recall, faithfulness & hallucination evaluation',
    'replace'
  ),

  // 09 · AI Agents, Tool Use & MCP (Andrew Ng Official Agentic AI!)
  'ai-workflows-vs-agents': vid(
    COURSES.agenticDL,
    'HlP3h/agentic-design-patterns',
    'Agentic design patterns',
    'Andrew Ng composable agentic workflows, degrees of autonomy & reflection',
    'replace'
  ),
  'ai-tool-calling-design': vid(
    COURSES.agenticDL,
    'V8PRb/tool-syntax',
    'Tool syntax',
    'Andrew Ng designing clean tool schemas, function calling & execution feedback',
    'replace'
  ),
  'ai-mcp-architecture': vid(
    COURSES.agenticDL,
    '882RF/mcp',
    'MCP',
    'Andrew Ng Model Context Protocol (MCP) architecture & standardized tool servers',
    'replace'
  ),
  'ai-coding-agents': vid(
    COURSES.agenticDL,
    'B3gMZ/planning-with-code-execution',
    'Planning with code execution',
    'Andrew Ng code-execution agents, planning loops & sandboxed verification',
    'replace'
  ),
  'ai-multi-agent': vid(
    COURSES.agenticDL,
    'DSYsk/communication-patterns-for-multi-agent-systems',
    'Communication patterns for multi-agent systems',
    'Andrew Ng multi-agent orchestration & inter-agent communication patterns',
    'replace'
  ),
  'ai-agent-reliability': vid(
    COURSES.langGraph,
    'ius5N/core-components-of-langgraph',
    'Core Components of LangGraph',
    'IBM stateful agent graphs, checkpointing & deterministic control loops',
    'replace'
  ),
  'ai-agent-security': vid(
    COURSES.langGraph,
    'FjALQ/risks-of-agentic-ai-what-you-need-to-know-about-autonomous-ai',
    'Risks of Agentic AI: What You Need to Know About Autonomous AI',
    'Autonomous agent failure modes & sandboxing alongside ByteByteGo prompt injection',
    'add'
  ),

  // 10 · Evals Engineering & Observability
  'ai-eval-driven-dev': vid(
    COURSES.agenticDL,
    'EXfkA/error-analysis-and-prioritizing-next-steps',
    'Error analysis and prioritizing next steps',
    'Andrew Ng eval-driven development, error analysis & golden dataset iteration',
    'replace'
  ),
  'ai-llm-as-judge': vid(
    COURSES.ragDL,
    'aUHnC/evaluating-your-llm-s-performance',
    "Evaluating your LLM's performance",
    'DeepLearning.AI LLM-as-a-Judge rubrics & automated grading pipelines',
    'replace'
  ),
  'ai-agent-evals': vid(
    COURSES.agenticDL,
    'UX5HN/component-level-evaluations',
    'Component-level evaluations',
    'Andrew Ng end-to-end vs trajectory & component-level agent evaluation',
    'replace'
  ),
  'ai-mlops-observability': vid(
    COURSES.ragDL,
    'az0MV/logging-monitoring-and-observability',
    'Logging, monitoring, and observability',
    'DeepLearning.AI LLM trace trees, telemetry & production observability',
    'replace'
  ),

  // 11 · Multimodal Models & Audio
  'ai-diffusion-models': vid(
    COURSES.pytorchAdv,
    'EYL06/diffusion',
    'Diffusion',
    'DeepLearning.AI PyTorch diffusion walkthrough alongside Umar Jamil',
    'add'
  ),
  'ai-audio-speech': vid(
    COURSES.seqDL,
    'sjiUm/speech-recognition',
    'Speech Recognition',
    'Andrew Ng spectrograms, CTC loss & end-to-end ASR pipelines',
    'replace'
  ),

  // 12 · Hands-On AI/ML Coding Drills
  'ai-code-softmax-ce': vid(
    COURSES.advML,
    'Tyil1/improved-implementation-of-softmax',
    'Improved implementation of softmax',
    'Andrew Ng numerically stable log-sum-exp softmax alongside 3Blue1Brown',
    'add'
  ),
  'ai-code-self-attention': vid(
    COURSES.attnNLP,
    'AMz8y/masked-self-attention',
    'Masked Self Attention',
    'DeepLearning.AI causal masked attention alongside Karpathy GPT',
    'add'
  ),
  'ai-code-mha': vid(
    COURSES.attnNLP,
    'K5zR3/multi-head-attention',
    'Multi-head Attention',
    'DeepLearning.AI multi-head attention tensor flow alongside Umar Jamil',
    'add'
  ),
  'ai-code-adamw-muon': vid(
    COURSES.optDL,
    'w9VCZ/adam-optimization-algorithm',
    'Adam Optimization Algorithm',
    'Andrew Ng exact Adam step & bias correction implementation',
    'replace'
  ),
  'ai-code-mixed-checkpoint': vid(
    COURSES.pytorchIbm,
    'hfVWI/training-faster-mixed-precision-with-torch-cuda-amp',
    'Training Faster: Mixed Precision with torch.cuda.amp',
    'PyTorch AMP mixed precision training loop walkthrough',
    'replace'
  ),
  'ai-code-reinforce-bandits': vid(
    COURSES.rlFund,
    'gaarM/upper-confidence-bound-ucb-action-selection',
    'Upper-Confidence Bound (UCB) Action Selection',
    'UAlberta exact UCB & epsilon-greedy bandit action selection',
    'replace'
  ),
  'ai-code-metrics-kl': vid(
    COURSES.attnNLP,
    'CtY2v/rouge-n-score',
    'ROUGE-N Score',
    'DeepLearning.AI precision/recall/ROUGE evaluation metrics computation',
    'replace'
  ),
  'ai-code-kmeans-knn': vid(
    COURSES.vecNLP,
    'ZmRFC/approximate-nearest-neighbors',
    'Approximate nearest neighbors',
    'DeepLearning.AI LSH & KNN vector search indexing from scratch',
    'replace'
  ),

  // 13 · Flagship AI/ML Case Studies & 14 · Debugging
  'ai-case-chatgpt': vid(
    COURSES.genaiLLM,
    'LLhcT/llm-application-architectures',
    'LLM application architectures',
    'DeepLearning.AI production LLM stack alongside ByteByteGo overview',
    'add'
  ),
  'ai-case-enterprise-rag': vid(
    COURSES.ragDL,
    'Onlyc/what-makes-production-challenging',
    'What makes production challenging',
    'DeepLearning.AI enterprise RAG security, access controls & production scale',
    'replace'
  ),
  'ai-case-customer-agent': vid(
    COURSES.langGraph,
    'Ubd1Y/react-building-agents-that-reason-before-acting',
    'ReAct: Building Agents that Reason Before Acting',
    'IBM LangGraph ReAct tool-calling & stateful agent workflow',
    'replace'
  ),
  'ai-case-llm-serving-platform': vid(
    COURSES.genaiLLM,
    'qojKp/model-optimizations-for-deployment',
    'Model optimizations for deployment',
    'DeepLearning.AI distillation, quantization & multi-tenant LLM deployment',
    'replace'
  ),
  'ai-case-eval-platform': vid(
    COURSES.ragDL,
    'oFZUS/customized-evaluation',
    'Customized evaluation',
    'DeepLearning.AI custom eval harness design & automated regression pipelines',
    'replace'
  ),
  'ai-debugging-ml': vid(
    COURSES.mlProd,
    '0wecB/error-analysis-example',
    'Error analysis example',
    'Andrew Ng diagnosing silent model decay alongside Karpathy training debugging',
    'add'
  ),

  // =========================================================================
  // TRACK 3: SYSDESIGN — System Design Mastery (HLD + Distributed + LLD)
  // =========================================================================

  // 01–03 · Foundations, Networking & Resilience
  'sd-reliability-scalability': vid(
    COURSES.archAlberta,
    'xAwkW/3-3-1-quality-attributes',
    '3.3.1 – Quality Attributes',
    'UAlberta formal reliability, scalability & quality trade-offs alongside Gaurav Sen',
    'add'
  ),
  'sd-dns-cdn': vid(
    COURSES.googleNet,
    'D6Kti/the-many-steps-of-name-resolution',
    'The Many Steps of Name Resolution',
    'Google recursive/authoritative DNS resolution & records alongside ByteByteGo',
    'add'
  ),
  'sd-tcp-udp-http': vid(
    COURSES.googleNet,
    'hGnHm/tcp-control-flags-and-the-three-way-handshake',
    'TCP Control Flags and the Three-way Handshake',
    'Google TCP 3-way handshake, segments & UDP alongside ByteByteGo HTTP/1–3',
    'add'
  ),
  'sd-encoding-evolution': vid(
    COURSES.distJava,
    '4Lkph/2-2-serialization-deserialization',
    '2.2 Serialization/Deserialization',
    'Rice wire serialization & framing alongside Jordan schema evolution',
    'add'
  ),
  'sd-shuffle-sharding': vid(
    COURSES.uiucDist1,
    '5AOex/1-2-the-gossip-protocol',
    '1.2. The Gossip Protocol',
    'UIUC Indranil Gupta (co-inventor of SWIM): Gossip membership & failure detection',
    'replace'
  ),

  // 04–06 · Storage, Replication, Sharding, Transactions & Consensus (UIUC Masterclass)
  'sd-nosql-deep-dive': vid(
    COURSES.uiucDist1,
    'W2oeS/1-2-cassandra',
    '1.2. Cassandra',
    'UIUC Cassandra ring, SSTables & HBase internals alongside Hello Interview DynamoDB',
    'add'
  ),
  'sd-single-leader-rep': vid(
    COURSES.uiucDist2,
    'VihHw/2-1-replication',
    '2.1. Replication',
    'UIUC Indranil Gupta primary-backup replication & failover alongside Jordan',
    'add'
  ),
  'sd-leaderless-quorums': vid(
    COURSES.uiucDist1,
    'W2oeS/1-2-cassandra',
    '1.2. Cassandra',
    'UIUC Dynamo/Cassandra quorums (W+R>N), read repair & consistency levels alongside Jordan',
    'add'
  ),
  'sd-consistent-hashing': vid(
    COURSES.uiucDist1,
    'U0ILe/5-chord',
    '5. Chord',
    'UIUC Chord consistent hashing ring, finger tables & churn alongside Hello Interview',
    'add'
  ),
  'sd-write-skew-serializable': vid(
    COURSES.uiucDist2,
    'bLuad/1-3-serial-equivalence',
    '1.3. Serial Equivalence',
    'UIUC serializability, 2PL pessimistic & optimistic concurrency alongside Jordan',
    'add'
  ),
  'sd-unreliable-clocks': vid(
    COURSES.uiucDist1,
    '4nPtE/2-4-lamport-timestamps',
    '2.4. Lamport Timestamps',
    'UIUC NTP, Cristian algorithm, Lamport & vector clocks alongside Jordan TrueTime',
    'add'
  ),
  'sd-distributed-locks-fencing': vid(
    COURSES.uiucDist2,
    'rhXDK/2-2-distributed-mutual-exclusion',
    '2.2. Distributed Mutual Exclusion',
    'UIUC Ricart-Agrawala & quorum mutual exclusion alongside Jordan fencing tokens',
    'add'
  ),
  'sd-cap-pacelc-linearizability': vid(
    COURSES.uiucDist1,
    'dRvQk/1-3-the-mystery-of-x-the-cap-theorem',
    '1.3. The Mystery of X-The Cap Theorem',
    'UIUC CAP proof & consistency spectrum alongside Hello Interview',
    'add'
  ),
  'sd-distributed-tx-2pc-saga': vid(
    COURSES.uiucDist2,
    '5hKqB/2-2-two-phase-commit',
    '2.2. Two-Phase Commit',
    'UIUC Indranil Gupta 2PC blocking hazards & recovery alongside Hello Interview Saga',
    'add'
  ),
  'sd-consensus-raft': vid(
    COURSES.uiucDist1,
    '0Y9In/3-3-paxos-simply',
    '3.3. Paxos, Simply',
    'UIUC Indranil Gupta Paxos & FLP impossibility alongside Martin Kleppmann Raft',
    'add'
  ),
  'sd-coordination-zookeeper': vid(
    COURSES.uiucDist2,
    'IDKhR/1-3-election-in-chubby-and-zookeeper',
    '1.3. Election in Chubby and ZooKeeper',
    'UIUC leader election in Chubby & ZooKeeper alongside Jordan',
    'add'
  ),

  // 07 · Async Messaging, Batch & Stream Processing
  'sd-queues-vs-logs': vid(
    COURSES.kafkaIbm,
    'EPoBK/distributed-event-streaming-platform-components',
    'Distributed Event Streaming Platform Components',
    'IBM event brokers, topics & streaming architecture alongside Hello Interview',
    'add'
  ),
  'sd-batch-mapreduce-spark': vid(
    COURSES.uiucDist1,
    'a3hCy/3-1-mapreduce-paradigm',
    '3.1. MapReduce Paradigm',
    'UIUC Indranil Gupta canonical MapReduce execution, scheduling & fault tolerance',
    'replace'
  ),
  'sd-stream-processing-flink': vid(
    COURSES.uiucDist2,
    'XQsCV/stream-processing-in-storm',
    'Stream Processing in Storm',
    'UIUC distributed stream processing & Spark alongside Jordan Flink',
    'add'
  ),

  // 08 · Low-Level Design (LLD): OOP, Patterns & Concurrency
  'sd-oop-solid': vid(
    COURSES.oodAlberta,
    'q8wGt/1-3-1-coupling-and-cohesion',
    '1.3.1 – Coupling and Cohesion',
    'UAlberta coupling, cohesion, UML & OOD principles alongside Amigoscode SOLID',
    'add'
  ),
  'sd-patterns-creational': vid(
    COURSES.patternsAlberta,
    'LIUcy/2-1-4-factory-method-pattern',
    '2.1.4 – Factory Method Pattern',
    'UAlberta concise Singleton & Factory Method patterns with UML (Module 1)',
    'replace'
  ),
  'sd-patterns-structural': vid(
    COURSES.patternsAlberta,
    'RRZST/2-1-6-adapter-pattern',
    '2.1.6 – Adapter Pattern',
    'UAlberta Facade, Adapter, Composite, Proxy & Decorator UML alongside Okhravi',
    'add'
  ),
  'sd-patterns-behavioral-1': vid(
    COURSES.patternsAlberta,
    'ggJze/2-2-3-state-pattern',
    '2.2.3 – State Pattern',
    'UAlberta State & Observer patterns alongside Okhravi Strategy Pattern',
    'add'
  ),
  'sd-patterns-behavioral-2': vid(
    COURSES.patternsAlberta,
    '8F2NL/2-2-2-chain-of-responsibility-pattern',
    '2.2.2 – Chain of Responsibility Pattern',
    'UAlberta Template Method, Chain of Responsibility & Command patterns (Module 2)',
    'replace'
  ),
  'sd-lld-concurrency-locks': vid(
    COURSES.concJava,
    'TA8C0/1-3-unstructured-locks',
    '1.3 Unstructured Locks',
    'Rice University structured/unstructured locks, monitors & atomics alongside Hello Interview',
    'add'
  ),
  'sd-lld-concurrency-patterns': vid(
    COURSES.concJava,
    'V8ctc/3-4-producer-consumer-problem',
    '3.4 Producer-Consumer Problem',
    'Rice University Producer-Consumer, bounded buffer, deadlock & optimistic concurrency',
    'replace'
  ),

  // 10 · Hands-On Design & Concurrency Coding Drills
  'sd-lc-design-hashmap': vid(
    COURSES.princeton1,
    'qFJf7/separate-chaining',
    'Separate Chaining',
    'Princeton Sedgewick hash tables & separate chaining alongside NeetCode',
    'add'
  ),
  'sd-lc-trie': vid(
    COURSES.princeton2,
    'CPVdr/r-way-tries',
    'R-way Tries',
    'Princeton Sedgewick R-way tries & prefix tree implementation',
    'replace'
  ),
  'sd-lc-multithreaded': vid(
    COURSES.concJava,
    'djUwe/2-2-object-based-isolation-monitors',
    '2.2 Object Based Isolation (Monitors)',
    'Rice University monitors, critical sections & multithreaded synchronization',
    'replace'
  ),

  // 11 & 14 · Infrastructure & Production Architecture
  'sd-hld-kv-store': vid(
    COURSES.uiucDist1,
    'bEZDN/1-1-why-key-value-nosql',
    '1.1. Why Key-Value/NOSQL?',
    'UIUC Dynamo/Cassandra distributed KV architecture alongside whiteboard walkthrough',
    'add'
  ),
  'sd-microservices-monolith': vid(
    COURSES.microIbm,
    'DrpUR/comparison-of-monolith-vs-soa-vs-microservices',
    'Comparison of Monolith vs. SOA vs. Microservices',
    'IBM monolith vs microservices trade-offs & patterns alongside ByteByteGo',
    'add'
  ),
};

/** Exact Princeton / UCSD module deep links for DSA tracks (A2Z / NeetCode / Blind 75). */
export function getAdminCourseraForGroup(groupId: string, groupTitle?: string): CourseraResource | null {
  if (GROUP_COURSERA[groupId]) return GROUP_COURSERA[groupId];

  const t = (groupTitle || '').toLowerCase();
  if (!t) return null;

  if (t.includes('advanced graph') || t.includes('shortest path') || t.includes('mst')) {
    return mod(COURSES.ucsdGraphs, 4, 'UCSD Module 4–5: Dijkstra, Bellman-Ford & Minimum Spanning Trees');
  }
  if (t.includes('graph') || t.includes('topo')) {
    return mod(COURSES.ucsdGraphs, 1, 'UCSD Module 1–3: Graph DFS, DAGs, Topological Sort & BFS');
  }
  if (t.includes('trie')) {
    return mod(COURSES.princeton2, 8, 'Princeton Module 8: R-Way Tries & Ternary Search Tries');
  }
  if (t.includes('string')) {
    return mod(COURSES.princeton2, 9, 'Princeton Module 9: KMP, Boyer-Moore & Rabin-Karp Substring Search');
  }
  if (t.includes('2-d') && t.includes('dynamic programming')) {
    return mod(COURSES.ucsdToolbox, 6, 'UCSD Module 6: Knapsack & 2-D Dynamic Programming');
  }
  if (t.includes('dynamic programming') || t.includes('dp')) {
    return mod(COURSES.ucsdToolbox, 5, 'UCSD Module 5: Edit Distance, Coin Change & 1-D DP');
  }
  if (t.includes('greedy') || t.includes('interval')) {
    return mod(COURSES.ucsdToolbox, 3, 'UCSD Module 3: Greedy Choice Proofs & Optimal Substructure');
  }
  if (t.includes('binary search') || t.includes('recursion') || t.includes('backtrack')) {
    return mod(COURSES.ucsdToolbox, 4, 'UCSD Module 4: Binary Search, Divide & Conquer & Master Theorem');
  }
  if (t.includes('heap') || t.includes('priority queue')) {
    return mod(COURSES.princeton1, 8, 'Princeton Module 8: Binary Heaps & Priority Queues');
  }
  if (t.includes('tree') || t.includes('bst')) {
    return mod(COURSES.princeton1, 9, 'Princeton Module 9–10: Binary Search Trees & Red-Black Trees');
  }
  if (t.includes('stack') || t.includes('queue')) {
    return mod(COURSES.princeton1, 4, 'Princeton Module 4: Stacks, Queues & Resizing Arrays');
  }
  if (t.includes('linked list') || t.includes('linkedlist')) {
    return mod(COURSES.ucsdDs, 1, 'UCSD Module 1: Singly & Doubly Linked Lists');
  }
  if (t.includes('sort')) {
    return mod(COURSES.princeton1, 6, 'Princeton Module 6–7: Mergesort, Quicksort & Stability');
  }
  if (t.includes('hash') || t.includes('array')) {
    return mod(COURSES.princeton1, 12, 'Princeton Module 12: Hash Tables, Chaining & Linear Probing');
  }
  return null;
}

export function getAdminCourseraForProblem(problemId?: string): CourseraResource | null {
  if (!problemId) return null;
  return PROBLEM_COURSERA[problemId] || null;
}
