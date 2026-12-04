// Admin-only Coursera Plus curated video/course catalog (strictly rendered ONLY when isPaceAdmin(user) === true).
// Every URL below is live-verified HTTP 200 on coursera.org.
//
// action:
// - 'replace': In Smart Mix mode, replaces the default YouTube icon with the deeper structured Coursera lecture/course.
// - 'add':     Keeps irreplaceable YouTube visual/code explainers (3Blue1Brown, Karpathy, Umar Jamil, StatQuest,
//              Welch Labs, Hello Interview) AND adds the Coursera course link right alongside it.

export interface CourseraResource {
  url: string;
  course: string;
  provider: string;
  note: string;
  action: 'replace' | 'add';
}

const C = {
  // Math for ML (DeepLearning.AI + Imperial College)
  laMath: {
    url: 'https://www.coursera.org/learn/machine-learning-linear-algebra',
    course: 'Linear Algebra for ML & Data Science',
    provider: 'DeepLearning.AI',
  },
  calcMath: {
    url: 'https://www.coursera.org/learn/machine-learning-calculus',
    course: 'Calculus for ML & Data Science',
    provider: 'DeepLearning.AI',
  },
  probMath: {
    url: 'https://www.coursera.org/learn/machine-learning-probability-and-statistics',
    course: 'Probability & Statistics for ML',
    provider: 'DeepLearning.AI',
  },
  pcaMath: {
    url: 'https://www.coursera.org/learn/pca-machine-learning',
    course: 'PCA for Machine Learning',
    provider: 'Imperial College London',
  },

  // Andrew Ng Machine Learning Specialization (Stanford + DeepLearning.AI)
  supML: {
    url: 'https://www.coursera.org/learn/machine-learning',
    course: 'Supervised ML: Regression & Classification',
    provider: 'Stanford · DeepLearning.AI',
  },
  advML: {
    url: 'https://www.coursera.org/learn/advanced-learning-algorithms',
    course: 'Advanced Learning Algorithms',
    provider: 'Stanford · DeepLearning.AI',
  },
  unsupML: {
    url: 'https://www.coursera.org/learn/unsupervised-learning-recommenders-reinforcement-learning',
    course: 'Unsupervised Learning, Recommenders & RL',
    provider: 'Stanford · DeepLearning.AI',
  },

  // Andrew Ng Deep Learning Specialization
  nnDL: {
    url: 'https://www.coursera.org/learn/neural-networks-deep-learning',
    course: 'Neural Networks and Deep Learning',
    provider: 'DeepLearning.AI',
  },
  optDL: {
    url: 'https://www.coursera.org/learn/deep-neural-network',
    course: 'Hyperparameter Tuning, Regularization & Optimization',
    provider: 'DeepLearning.AI',
  },
  structML: {
    url: 'https://www.coursera.org/learn/machine-learning-projects',
    course: 'Structuring Machine Learning Projects',
    provider: 'DeepLearning.AI',
  },
  cnnDL: {
    url: 'https://www.coursera.org/learn/convolutional-neural-networks',
    course: 'Convolutional Neural Networks',
    provider: 'DeepLearning.AI',
  },
  seqDL: {
    url: 'https://www.coursera.org/learn/nlp-sequence-models',
    course: 'Sequence Models (RNN, LSTM, Attention)',
    provider: 'DeepLearning.AI',
  },
  pytorchDL: {
    url: 'https://www.coursera.org/learn/deep-learning-with-pytorch',
    course: 'Deep Learning with PyTorch',
    provider: 'IBM',
  },

  // Transformers, LLMs, Fine-Tuning, RAG & Agents
  genaiLLM: {
    url: 'https://www.coursera.org/learn/generative-ai-with-llms',
    course: 'Generative AI with Large Language Models',
    provider: 'DeepLearning.AI · AWS',
  },
  attnNLP: {
    url: 'https://www.coursera.org/learn/attention-models-in-nlp',
    course: 'NLP with Attention Models',
    provider: 'DeepLearning.AI',
  },
  vecNLP: {
    url: 'https://www.coursera.org/learn/classification-vector-spaces-in-nlp',
    course: 'NLP with Classification & Vector Spaces',
    provider: 'DeepLearning.AI',
  },
  ftLLM: {
    url: 'https://www.coursera.org/learn/generative-ai-advanced-fine-tuning-for-llms',
    course: 'Advanced Fine-Tuning for LLMs (LoRA/QLoRA/DPO)',
    provider: 'IBM',
  },
  ragDL: {
    url: 'https://www.coursera.org/learn/retrieval-augmented-generation-rag',
    course: 'Retrieval Augmented Generation (RAG)',
    provider: 'DeepLearning.AI',
  },
  agenticDL: {
    url: 'https://www.coursera.org/learn/agentic-ai',
    course: 'Agentic AI',
    provider: 'DeepLearning.AI',
  },
  langGraph: {
    url: 'https://www.coursera.org/learn/agentic-ai-with-langchain-and-langgraph',
    course: 'Agentic AI with LangChain & LangGraph',
    provider: 'IBM',
  },
  ragAgents: {
    url: 'https://www.coursera.org/learn/fundamentals-of-ai-agents-using-rag-and-langchain',
    course: 'AI Agents Using RAG & LangChain',
    provider: 'IBM',
  },

  // Reinforcement Learning Specialization (University of Alberta)
  rlFund: {
    url: 'https://www.coursera.org/learn/fundamentals-of-reinforcement-learning',
    course: 'Fundamentals of Reinforcement Learning',
    provider: 'University of Alberta',
  },
  rlSample: {
    url: 'https://www.coursera.org/learn/sample-based-learning-methods',
    course: 'Sample-Based Learning Methods (MC, TD, Q-Learning)',
    provider: 'University of Alberta',
  },
  rlApprox: {
    url: 'https://www.coursera.org/learn/prediction-control-function-approximation',
    course: 'Prediction & Control with Function Approximation',
    provider: 'University of Alberta',
  },
  rlComplete: {
    url: 'https://www.coursera.org/learn/complete-reinforcement-learning-system',
    course: 'A Complete Reinforcement Learning System',
    provider: 'University of Alberta',
  },

  // Generative Models & Probabilistic Models
  ganBasic: {
    url: 'https://www.coursera.org/learn/build-basic-generative-adversarial-networks-gans',
    course: 'Build Basic GANs (BCE, WGAN-GP, Conditional)',
    provider: 'DeepLearning.AI',
  },
  ganBetter: {
    url: 'https://www.coursera.org/learn/build-better-generative-adversarial-networks-gans',
    course: 'Build Better GANs (FID, StyleGAN, Bias)',
    provider: 'DeepLearning.AI',
  },
  pgmStanford: {
    url: 'https://www.coursera.org/learn/probabilistic-graphical-models',
    course: 'Probabilistic Graphical Models',
    provider: 'Stanford',
  },

  // Production ML, MLOps & RecSys
  mlProd: {
    url: 'https://www.coursera.org/learn/introduction-to-machine-learning-in-production',
    course: 'Introduction to Machine Learning in Production',
    provider: 'DeepLearning.AI',
  },
  mlopsSpec: {
    url: 'https://www.coursera.org/specializations/machine-learning-engineering-for-production-mlops',
    course: 'MLOps Specialization (Data, Pipelines & Deployment)',
    provider: 'DeepLearning.AI',
  },
  recsGcp: {
    url: 'https://www.coursera.org/learn/recommendation-models-gcp',
    course: 'Recommendation Systems on Google Cloud',
    provider: 'Google Cloud',
  },

  // System Design, Distributed Systems, LLD, Networking, Databases & Kafka
  uiucDist1: {
    url: 'https://www.coursera.org/learn/cloud-computing',
    course: 'Cloud Computing Concepts, Part 1 (Gossip, Dynamo, CAP)',
    provider: 'UIUC · Indranil Gupta',
  },
  uiucDist2: {
    url: 'https://www.coursera.org/learn/cloud-computing-2',
    course: 'Cloud Computing Concepts, Part 2 (Consensus, Paxos, Tx)',
    provider: 'UIUC · Indranil Gupta',
  },
  oodAlberta: {
    url: 'https://www.coursera.org/learn/object-oriented-design',
    course: 'Object-Oriented Design',
    provider: 'University of Alberta',
  },
  patternsAlberta: {
    url: 'https://www.coursera.org/learn/design-patterns',
    course: 'Design Patterns',
    provider: 'University of Alberta',
  },
  soaAlberta: {
    url: 'https://www.coursera.org/learn/service-oriented-architecture',
    course: 'Service-Oriented Architecture',
    provider: 'University of Alberta',
  },
  archAlberta: {
    url: 'https://www.coursera.org/learn/software-architecture',
    course: 'Software Architecture',
    provider: 'University of Alberta',
  },
  concJava: {
    url: 'https://www.coursera.org/learn/concurrent-programming-in-java',
    course: 'Concurrent Programming in Java',
    provider: 'Rice University',
  },
  distJava: {
    url: 'https://www.coursera.org/learn/distributed-programming-in-java',
    course: 'Distributed Programming in Java',
    provider: 'Rice University',
  },
  kafkaIbm: {
    url: 'https://www.coursera.org/learn/etl-and-data-pipelines-shell-airflow-kafka',
    course: 'ETL & Data Pipelines with Airflow & Kafka',
    provider: 'IBM',
  },
  microIbm: {
    url: 'https://www.coursera.org/learn/applications-development-microservices-serverless-openshift',
    course: 'Microservices & Serverless Architecture',
    provider: 'IBM',
  },
  metaApis: {
    url: 'https://www.coursera.org/learn/apis',
    course: 'APIs (REST, Auth, Rate Limiting, Versioning)',
    provider: 'Meta',
  },
  metaDb: {
    url: 'https://www.coursera.org/learn/intro-to-databases-back-end-development',
    course: 'Intro to Databases for Back-End Development',
    provider: 'Meta',
  },
  metaMysql: {
    url: 'https://www.coursera.org/learn/database-structures-and-management-with-mysql',
    course: 'Database Structures & Management (Indexing, Optimization)',
    provider: 'Meta',
  },
  googleNet: {
    url: 'https://www.coursera.org/learn/computer-networking',
    course: 'The Bits and Bytes of Computer Networking',
    provider: 'Google',
  },

  // DSA Gold Standards (Princeton + UCSD)
  princeton1: {
    url: 'https://www.coursera.org/learn/algorithms-part1',
    course: 'Algorithms, Part I (Sedgewick & Wayne)',
    provider: 'Princeton University',
  },
  princeton2: {
    url: 'https://www.coursera.org/learn/algorithms-part2',
    course: 'Algorithms, Part II (Graphs, Tries, Strings)',
    provider: 'Princeton University',
  },
  ucsdToolbox: {
    url: 'https://www.coursera.org/learn/algorithmic-toolbox',
    course: 'Algorithmic Toolbox (Greedy, Divide & Conquer, DP)',
    provider: 'UC San Diego',
  },
  ucsdDs: {
    url: 'https://www.coursera.org/learn/data-structures',
    course: 'Data Structures (Heaps, Hashing, Balanced Trees)',
    provider: 'UC San Diego',
  },
  ucsdGraphs: {
    url: 'https://www.coursera.org/learn/algorithms-on-graphs',
    course: 'Algorithms on Graphs',
    provider: 'UC San Diego',
  },
  ucsdStrings: {
    url: 'https://www.coursera.org/learn/algorithms-on-strings',
    course: 'Algorithms on Strings',
    provider: 'UC San Diego',
  },
} as const;

const make = (
  base: { url: string; course: string; provider: string },
  note: string,
  action: 'replace' | 'add'
): CourseraResource => ({ ...base, note, action });

/** Module-level Coursera Plus companion courses shown in expanded TopicSection headers (Admin only). */
export const GROUP_COURSERA: Record<string, CourseraResource> = {
  // Core ML & LLM Mechanics
  'ml-01-math-foundations': make(C.laMath, 'Structured Linear Algebra + Calculus + Probability labs', 'add'),
  'ml-02-classical-supervised': make(C.supML, 'Andrew Ng Supervised ML + Advanced Learning Algorithms', 'add'),
  'ml-03-unsupervised-dimred': make(C.unsupML, 'K-Means, Anomaly Detection & Imperial PCA labs', 'add'),
  'ml-04-neural-nets-backprop': make(C.nnDL, 'Andrew Ng vectorized forward/backprop notebooks', 'add'),
  'ml-05-optimization-generalization': make(C.optDL, 'BatchNorm, Adam, LR decay, Regularization & Init', 'add'),
  'ml-06-vision-sequence-repr': make(C.cnnDL, 'CNNs, ResNets & Sequence Models Specialization', 'add'),
  'ml-07-transformer-mechanics': make(C.attnNLP, 'Attention, Transformer Encoder/Decoder & GenAI LLMs', 'add'),
  'ml-08-llm-efficiency-mechanics': make(C.genaiLLM, 'PEFT/LoRA, Quantization & LLM scaling labs', 'add'),
  'ml-09-rl-alignment-math': make(C.rlFund, 'Sutton & White Lab — Full RL Specialization', 'add'),
  'ml-10-generative-models': make(C.ganBasic, 'DeepLearning.AI GANs & Probabilistic Models', 'add'),
  'ml-12-practice-classical': make(C.supML, 'Graded NumPy from-scratch ML labs', 'add'),
  'ml-13-practice-dl-llm': make(C.pytorchDL, 'PyTorch + DeepLearning.AI vectorized labs', 'add'),

  // AI & ML System Design
  'ai-01-ml-framework': make(C.mlProd, 'Andrew Ng Production ML Scoping & Metrics', 'add'),
  'ai-02-data-features': make(C.mlopsSpec, 'Data-Centric AI, Drift & Feature Pipelines (MLOps)', 'add'),
  'ai-03-classical-recsys': make(C.recsGcp, 'Candidate Generation, Ranking & Cold-Start Systems', 'add'),
  'ai-04-transformer-internals': make(C.genaiLLM, 'LLM Architecture, Pretraining & Scaling Laws', 'add'),
  'ai-05-distributed-training': make(C.genaiLLM, 'Multi-GPU FSDP, Memory Math & Compute Scaling', 'add'),
  'ai-06-posttraining-alignment': make(C.ftLLM, 'SFT, LoRA/QLoRA, RLHF & DPO Hands-On Labs', 'add'),
  'ai-07-inference-serving': make(C.mlopsSpec, 'Model Serving, Quantization & Production Latency', 'add'),
  'ai-08-rag-search-memory': make(C.ragDL, 'DeepLearning.AI Production RAG Architecture', 'add'),
  'ai-09-agents-mcp': make(C.agenticDL, 'Andrew Ng Agentic AI & LangGraph Workflows', 'add'),
  'ai-10-evals-safety-interp': make(C.structML, 'Error Analysis, Evals & Production ML Reliability', 'add'),
  'ai-11-multimodal-diffusion': make(C.cnnDL, 'Vision Backbones, Multimodal & Generative Systems', 'add'),

  // System Design Mastery
  'sd-01-foundations': make(C.archAlberta, 'Software Architecture & System Quality Attributes', 'add'),
  'sd-02-networking-apis': make(C.metaApis, 'Google Networking + Meta Production APIs', 'add'),
  'sd-03-caching-resilience': make(C.soaAlberta, 'Caching, Rate Limiting & Resilient Service Design', 'add'),
  'sd-04-storage-databases': make(C.metaMysql, 'Meta Database Structures, Indexing & Query Plans', 'add'),
  'sd-05-replication-sharding': make(C.uiucDist1, 'UIUC Cloud Computing Part 1: Consistent Hashing & Dynamo', 'add'),
  'sd-06-transactions-consensus': make(C.uiucDist2, 'UIUC Cloud Computing Part 2: Paxos, Clocks & Transactions', 'add'),
  'sd-07-messaging-data': make(C.kafkaIbm, 'IBM Streaming Data Pipelines with Kafka & Airflow', 'add'),
  'sd-08-lld-foundations': make(C.patternsAlberta, 'UAlberta Object-Oriented Design & Design Patterns', 'add'),
  'sd-09-lld-machine-coding': make(C.oodAlberta, 'OOP Class Modeling, UML & Design Pattern Labs', 'add'),
  'sd-10-hands-on-coding': make(C.concJava, 'Rice Concurrent & Lock-Free Data Structures', 'add'),
  'sd-14-production-mocks': make(C.microIbm, 'Microservices, Containers & Production Observability', 'add'),
};

/** Problem/topic-level Coursera upgrades & additions (Admin only). */
export const PROBLEM_COURSERA: Record<string, CourseraResource> = {
  // === MLCORE: Math Foundations ===
  'ml-vectors-matrices': make(C.laMath, 'Structured matrix rank & linear transformation labs', 'add'),
  'ml-eigen-svd': make(C.laMath, 'Eigenvalues, Eigenvectors & SVD modules', 'add'),
  'ml-matrix-calculus': make(C.calcMath, 'Full multivariable gradients, Jacobians & Hessians', 'replace'),
  'ml-probability-bayes': make(C.probMath, 'Bayes theorem, conditional probability & Naive Bayes', 'add'),
  'ml-distributions-clt': make(C.probMath, 'Distributions, Covariance & CLT with Python labs', 'replace'),
  'ml-mle-map': make(C.probMath, 'Maximum Likelihood & MAP Estimation modules', 'add'),
  'ml-bias-variance-cv': make(C.structML, 'Andrew Ng Bias/Variance diagnostics & error analysis', 'add'),

  // === MLCORE: Classical Supervised ===
  'ml-linear-regression': make(C.supML, 'Andrew Ng Linear Regression & Gradient Descent labs', 'add'),
  'ml-regularization-l1-l2': make(C.supML, 'Overfitting & Regularization Week 3 labs', 'add'),
  'ml-logistic-regression': make(C.supML, 'Andrew Ng Logistic Regression & Decision Boundaries', 'replace'),
  'ml-decision-trees': make(C.advML, 'Andrew Ng Decision Trees, Information Gain & Splits', 'add'),
  'ml-bagging-random-forest': make(C.advML, 'Tree Ensembles & Random Forest labs', 'replace'),
  'ml-gradient-boosting-xgboost': make(C.advML, 'XGBoost & Gradient Boosted Trees module', 'add'),
  'ml-metrics-roc-pr': make(C.advML, 'Precision/Recall, Skewed Classes & Model Evaluation', 'replace'),

  // === MLCORE: Unsupervised ===
  'ml-kmeans-knn': make(C.unsupML, 'Andrew Ng K-Means objective, init & elbow method', 'replace'),
  'ml-pca-svd': make(C.pcaMath, 'Imperial College full mathematical PCA derivation + lab', 'add'),
  'ml-gmm-em': make(C.unsupML, 'Gaussian Density Estimation & Anomaly Detection', 'add'),

  // === MLCORE: Neural Nets & Backprop ===
  'ml-perceptron-mlp': make(C.nnDL, 'Andrew Ng Vectorized Neural Network forward pass', 'add'),
  'ml-autograd-backprop': make(C.nnDL, 'Andrew Ng Computation Graph & Vectorized Backprop', 'add'),
  'ml-activations': make(C.nnDL, 'Activation functions & non-linearity derivatives', 'replace'),
  'ml-weight-init': make(C.optDL, 'He & Xavier initialization derivation + lab', 'replace'),
  'ml-vanishing-residuals': make(C.cnnDL, 'ResNet Skip Connections & Identity Blocks', 'add'),
  'ml-normalization': make(C.optDL, 'BatchNorm & Normalization stabilization module', 'replace'),
  'ml-regularization-dl': make(C.optDL, 'Dropout, Inverted Dropout & L2 Weight Decay labs', 'replace'),
  'ml-training-diagnostics': make(C.structML, 'Systematic deep learning debugging & error analysis', 'replace'),

  // === MLCORE: Optimization ===
  'ml-sgd-momentum': make(C.optDL, 'Mini-batch GD, Exponentially Weighted Averages & Momentum', 'replace'),
  'ml-adaptive-adamw': make(C.optDL, 'RMSProp & Adam optimization derivation + code', 'replace'),
  'ml-lr-schedules': make(C.optDL, 'Learning Rate Decay & Hyperparameter Search', 'replace'),
  'ml-loss-functions-deep': make(C.advML, 'Softmax numerical stability & multi-class loss', 'replace'),

  // === MLCORE: Vision, Sequence & Repr ===
  'ml-cnn-mechanics': make(C.cnnDL, 'Andrew Ng Conv2D padding, stride, 1x1 & depthwise convs', 'replace'),
  'ml-resnet-vit': make(C.cnnDL, 'ResNets, Inception & Modern Vision architectures', 'add'),
  'ml-rnn-bptt': make(C.seqDL, 'RNN forward pass & Backprop Through Time (BPTT)', 'replace'),
  'ml-lstm-gru': make(C.seqDL, 'Andrew Ng GRU & LSTM gate mechanics + labs', 'replace'),
  'ml-seq2seq-bahdanau': make(C.seqDL, 'Seq2Seq, Beam Search & Bahdanau Attention', 'replace'),
  'ml-word2vec-tfidf': make(C.vecNLP, 'Word2Vec, Negative Sampling & Vector Spaces', 'replace'),

  // === MLCORE: Transformers & LLM Efficiency ===
  'ml-scaled-attention-math': make(C.attnNLP, 'Scaled Dot-Product Attention & Transformer math lab', 'add'),
  'ml-mha-tensor-flow': make(C.attnNLP, 'Multi-Head Attention implementation walkthrough', 'add'),
  'ml-causal-masking': make(C.attnNLP, 'Causal Decoder Masking & Autoregressive Generation', 'add'),
  'ml-decoding-sampling-math': make(C.genaiLLM, 'Temperature, Top-k, Top-p & Beam Search decoding', 'replace'),
  'ml-lora-qlora-math': make(C.ftLLM, 'LoRA, QLoRA & PEFT hands-on PyTorch labs', 'add'),
  'ml-quantization-math': make(C.genaiLLM, 'FP16/BF16/INT8 quantization & memory math', 'add'),

  // === MLCORE: RL & Alignment ===
  'ml-mdp-bellman': make(C.rlFund, 'UAlberta MDPs, Bellman Optimality & Dynamic Programming', 'replace'),
  'ml-policy-gradient-reinforce': make(C.rlApprox, 'Policy Gradient Theorem & REINFORCE with baselines', 'replace'),
  'ml-actor-critic-gae': make(C.rlApprox, 'Actor-Critic methods & function approximation', 'replace'),
  'ml-ppo-math': make(C.genaiLLM, 'PPO & RLHF Reward Model loop in LLM alignment', 'add'),
  'ml-rlhf-bradley-terry': make(C.ftLLM, 'RLHF, Reward Modeling & Preference Alignment lab', 'add'),
  'ml-dpo-derivation': make(C.ftLLM, 'DPO Direct Preference Optimization implementation', 'add'),

  // === MLCORE: Generative Models ===
  'ml-vae-elbo': make(C.pgmStanford, 'Variational Inference & ELBO foundations', 'add'),
  'ml-gan-minimax': make(C.ganBasic, 'DeepLearning.AI GAN Minimax, WGAN-GP & Mode Collapse', 'replace'),
  'ml-diffusion-ddpm': make(C.ganBetter, 'Generative evaluation (FID) & modern image generation', 'add'),

  // === AIML: Framework, Data, RecSys, LLM, RAG, Agents, Evals ===
  'ai-interview-framework': make(C.mlProd, 'Scoping production ML projects & defining milestones', 'replace'),
  'ai-framing-objectives': make(C.structML, 'Single-number eval metrics + satisficing guardrails', 'add'),
  'ai-metrics-offline-online': make(C.mlProd, 'Baseline selection, human-level performance & metrics', 'replace'),
  'ai-data-centric-quality': make(C.mlProd, 'Andrew Ng Data-Centric AI & label consistency', 'replace'),
  'ai-feature-engineering': make(C.mlopsSpec, 'Production feature transforms & TFX pipelines', 'replace'),
  'ai-feature-stores': make(C.mlopsSpec, 'Feature stores & eliminating training-serving skew', 'replace'),
  'ai-drift-monitoring': make(C.mlProd, 'Concept drift, data drift & production monitoring', 'replace'),
  'ai-two-stage-funnel': make(C.recsGcp, 'Two-stage retrieval + ranking architecture on GCP', 'replace'),
  'ai-case-video-recs': make(C.recsGcp, 'Production neural recommendation systems', 'add'),
  'ai-cold-start-bandits': make(C.rlFund, 'Multi-armed bandits & exploration-exploitation', 'replace'),
  'ai-attention-transformer': make(C.genaiLLM, 'Transformer scaling & pretraining objectives', 'add'),
  'ai-sft-instruction': make(C.genaiLLM, 'Instruction fine-tuning & FLAN datasets', 'add'),
  'ai-peft-lora-qlora': make(C.ftLLM, 'Hands-on LoRA / QLoRA fine-tuning labs', 'add'),
  'ai-rlhf-ppo': make(C.genaiLLM, 'RLHF with PPO & KL penalty regularization', 'add'),
  'ai-dpo-preference': make(C.ftLLM, 'Direct Preference Optimization (DPO) labs', 'add'),
  'ai-rag-architecture': make(C.ragDL, 'DeepLearning.AI end-to-end production RAG course', 'replace'),
  'ai-hybrid-reranking': make(C.ragDL, 'Hybrid BM25 + Vector search & Cross-Encoder reranking', 'add'),
  'ai-rag-evals-hallucination': make(C.ragDL, 'RAG faithfulness, context recall & hallucination evals', 'replace'),
  'ai-workflows-vs-agents': make(C.agenticDL, 'Andrew Ng Agentic Design Patterns & Workflows', 'add'),
  'ai-tool-calling-design': make(C.agenticDL, 'Tool Use, Reflection & Structured Function Calling', 'replace'),
  'ai-multi-agent': make(C.langGraph, 'Stateful Multi-Agent graphs with LangGraph', 'replace'),
  'ai-agent-evals': make(C.agenticDL, 'Evaluating & iterating on Agentic AI workflows', 'replace'),
  'ai-mlops-observability': make(C.mlopsSpec, 'Production MLOps monitoring & lifecycle pipelines', 'replace'),
  'ai-case-enterprise-rag': make(C.ragAgents, 'Enterprise RAG + LangChain production architecture', 'replace'),
  'ai-case-customer-agent': make(C.langGraph, 'Production customer support agent with LangGraph', 'replace'),

  // === SYSDESIGN: Networking, DBs, Distributed Systems, Messaging, LLD ===
  'sd-tcp-udp-http': make(C.googleNet, 'Google TCP/IP, DNS, TLS & Networking layers', 'add'),
  'sd-rest-graphql-grpc': make(C.metaApis, 'Meta REST API design, pagination & versioning', 'replace'),
  'sd-api-gateway': make(C.microIbm, 'API Gateway, Auth, Service Mesh & Microservices', 'add'),
  'sd-sql-vs-nosql': make(C.metaDb, 'Relational vs NoSQL modeling & schema trade-offs', 'add'),
  'sd-db-indexing': make(C.metaMysql, 'MySQL B-Tree indexing, EXPLAIN & query optimization', 'replace'),
  'sd-single-leader-rep': make(C.uiucDist2, 'UIUC Leader Replication, Failover & Quorum reads', 'add'),
  'sd-leaderless-quorums': make(C.uiucDist1, 'UIUC Cassandra / Dynamo quorums (W+R>N) & gossip', 'add'),
  'sd-consistent-hashing': make(C.uiucDist1, 'UIUC Chord / Consistent Hashing & Virtual Nodes', 'add'),
  'sd-unreliable-clocks': make(C.uiucDist1, 'UIUC Lamport Timestamps, Vector Clocks & NTP drift', 'replace'),
  'sd-cap-pacelc-linearizability': make(C.uiucDist1, 'UIUC CAP Theorem & Consistency Models', 'add'),
  'sd-consensus-raft': make(C.uiucDist2, 'UIUC Consensus, FLP Impossibility & Paxos/Raft', 'add'),
  'sd-distributed-tx-2pc-saga': make(C.uiucDist2, 'UIUC Distributed Transactions, 2PC & Concurrency', 'add'),
  'sd-kafka-internals': make(C.kafkaIbm, 'IBM Kafka architecture, partitions & streaming ETL', 'add'),
  'sd-batch-mapreduce-spark': make(C.uiucDist1, 'UIUC MapReduce execution & fault tolerance', 'replace'),
  'sd-oop-solid': make(C.oodAlberta, 'UAlberta Object-Oriented Modeling, Coupling & SOLID', 'replace'),
  'sd-patterns-creational': make(C.patternsAlberta, 'UAlberta Factory, Singleton & Builder Patterns', 'replace'),
  'sd-patterns-structural': make(C.patternsAlberta, 'UAlberta Adapter, Decorator, Proxy & Facade Patterns', 'replace'),
  'sd-patterns-behavioral-1': make(C.patternsAlberta, 'UAlberta Strategy, Observer & Command Patterns', 'replace'),
  'sd-patterns-behavioral-2': make(C.patternsAlberta, 'UAlberta State, Chain of Responsibility & Template', 'replace'),
  'sd-lld-concurrency-locks': make(C.concJava, 'Rice Locks, Monitors, Deadlocks & Thread Safety', 'replace'),
  'sd-lld-concurrency-patterns': make(C.concJava, 'Rice Producer-Consumer, Semaphores & Fork-Join', 'replace'),
  'sd-lc-multithreaded': make(C.concJava, 'Rice Multithreaded Synchronization Patterns', 'replace'),
  'sd-microservices-monolith': make(C.microIbm, 'IBM Microservices vs Monolith & Cloud-Native Design', 'add'),
};

/** Keyword fallback for DSA modules (A2Z / NeetCode / Blind 75) -> Princeton Algorithms & UCSD DSA. */
export function getAdminCourseraForGroup(groupId: string, groupTitle?: string): CourseraResource | null {
  if (GROUP_COURSERA[groupId]) return GROUP_COURSERA[groupId];

  const t = (groupTitle || '').toLowerCase();
  if (!t) return null;

  if (t.includes('graph') || t.includes('shortest path') || t.includes('mst') || t.includes('topo')) {
    return make(C.ucsdGraphs, 'UCSD Graphs + Princeton Algorithms Part II', 'add');
  }
  if (t.includes('trie') || t.includes('string')) {
    return make(C.princeton2, 'Princeton Algorithms Part II (Tries & Substring Search)', 'add');
  }
  if (t.includes('dynamic programming') || t.includes('dp') || t.includes('greedy') || t.includes('recursion') || t.includes('backtrack')) {
    return make(C.ucsdToolbox, 'UCSD Algorithmic Toolbox (Greedy, Divide & Conquer, DP)', 'add');
  }
  if (t.includes('tree') || t.includes('bst') || t.includes('heap') || t.includes('priority queue') || t.includes('hash')) {
    return make(C.ucsdDs, 'UCSD Data Structures (Heaps, Hashing, Balanced BSTs)', 'add');
  }
  if (t.includes('sort') || t.includes('stack') || t.includes('queue') || t.includes('linked list') || t.includes('binary search') || t.includes('array')) {
    return make(C.princeton1, 'Princeton Algorithms Part I (Sedgewick & Wayne)', 'add');
  }
  return null;
}

export function getAdminCourseraForProblem(problemId?: string): CourseraResource | null {
  if (!problemId) return null;
  return PROBLEM_COURSERA[problemId] || null;
}
