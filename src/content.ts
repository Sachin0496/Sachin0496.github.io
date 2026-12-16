export const PROFILE = {
  name: 'SACHIN A S',
  role: 'AI Engineer',
  location: 'Coimbatore, India',
  coords: '11.02° N · 76.96° E',
  timeZone: 'Asia/Kolkata',
  email: 'sachin0621as@gmail.com',
  github: 'https://github.com/Sachin0496',
  githubHandle: 'Sachin0496',
  linkedin: 'https://linkedin.com/in/as-sachin',
  linkedinHandle: 'as-sachin',
  huggingface: 'https://huggingface.co/Sachin0496as',
  huggingfaceHandle: 'Sachin0496as',
  kaggle: 'https://www.kaggle.com/sachin0496',
  kaggleHandle: 'sachin0496',
}

export const SECTIONS = [
  { id: 'prompt', index: '01', label: 'Prompt', blurb: 'Hello' },
  { id: 'context', index: '02', label: 'Context', blurb: 'What I work on' },
  { id: 'attention', index: '03', label: 'Attention', blurb: 'Selected work' },
  { id: 'weights', index: '04', label: 'Weights', blurb: 'How I build' },
  { id: 'receipts', index: '05', label: 'Receipts', blurb: 'Awards & research' },
  { id: 'blogs', index: '06', label: 'Blogs', blurb: 'Writing' },
  { id: 'next', index: '07', label: 'Next token', blurb: 'Get in touch' },
] as const

export type SectionId = (typeof SECTIONS)[number]['id']

/** Hero slots. At high temperature the headline samples true alternatives; at T = 0 it settles on `final`. */
export const HERO_SLOTS = {
  what: { final: 'MODELS', alts: ['AGENTS', 'VLMS', 'KERNELS', 'LLMS', 'VISION'] },
  where: { final: 'SILICON', alts: ['NPUS', 'GPUS', 'PHONES', 'A PI 5', 'THE EDGE'] },
}

export const CONTEXT_LINES = [
  'I work on everything',
  'between the silicon',
  'and the sentence.',
]

export const BIO =
  'AI engineer in Coimbatore, India. Lately: fused HIP kernels for batch-1 decoding on an MI300X, quantized vision-language models on Snapdragon NPUs, metrology-grade localization for SEM images, and agent systems that ask before they act.'

export type Pattern = 'image' | 'rings' | 'contours' | 'waves' | 'lattice'

export interface Work {
  id: string
  index: string
  title: string
  kicker: string
  year: string
  badge: string
  subtitle: string
  recognition: string
  summary: string
  how: string[]
  numbers: { value: string; label: string; note?: string }[]
  stack: string[]
  tags: string[]
  repo?: string
  image?: string
  pattern: Pattern
}

export const WORKS: Work[] = [
  {
    id: 'drift-sense',
    index: '01',
    title: 'Drift-Sense',
    kicker: 'Silicon · Vision',
    year: '2026',
    badge: 'National 1st runner-up',
    subtitle: 'Cross-magnification SEM localization that knows when to say “not here”.',
    recognition: 'National 1st Runner-Up, SEMICON India 2026 · Accepted at IRIS ’27, IIT Madras',
    summary:
      'Finds a 1000×1000 high-resolution reference patch inside a coarser 8–12× scanning-electron-microscope frame under ±5° rotation — or rejects the frame when the site is absent — in under 1.2 s on a CPU.',
    how: [
      '1.02M-parameter Siamese encoder paired with multi-scale cross-correlation verification.',
      'GDSII-to-raster bridge that aligns up to 8 polygon design layers against SEM captures.',
      'Calibrated rejection gate for true non-matches (~20% of real sites are absent).',
    ],
    numbers: [
      { value: '90.8%', label: 'Real SEM pairs', note: 'n = 800' },
      { value: '89.5%', label: 'Synthetic pairs', note: 'vs 45.3% classical' },
      { value: '42.7→2.0%', label: 'Wrong localizations', note: '98% within 5 px' },
    ],
    stack: ['Python', 'PyTorch', 'OpenCV', 'GDSII', 'NumPy'],
    tags: ['vision', 'silicon', 'research', 'pytorch', 'cpu'],
    repo: 'https://github.com/vhmaadhav/semicon-driftsense',
    image: '/images/plate-sem-metrology.png',
    pattern: 'image',
  },
  {
    id: 'redline',
    index: '02',
    title: 'Redline',
    kicker: 'Inference · Kernels',
    year: '2026',
    badge: '−5.3% vs SGLang',
    subtitle: 'A batch-1 LLM inference engine for the AMD Instinct MI300X.',
    recognition: '5.3% faster than SGLang and 9.3% faster than vLLM on 1K-token prompts',
    summary:
      'Model-specific BF16 inference engine for Qwen3.8-27B: a Rust host driving custom HIP/ROCm kernels, DFlash2 speculative decoding and split-sequence flash attention past 200K tokens of context.',
    how: [
      'Rust runtime dispatching fused decode and large-chunk prefill HIP kernels.',
      'Split-sequence flash attention for 200K+ token contexts.',
      'DFlash2 speculation, verified against a plain VALU reference on 16/16 prompts.',
    ],
    numbers: [
      { value: '3.366 s', label: '1,024-token prompt', note: '512 generated' },
      { value: '−5.3%', label: 'vs SGLang NEXTN', note: '3.555 s' },
      { value: '−9.3%', label: 'vs vLLM MTP', note: '3.712 s' },
    ],
    stack: ['Rust', 'HIP', 'ROCm', 'MI300X', 'Qwen3.8-27B'],
    tags: ['inference', 'silicon', 'kernels', 'llm', 'rust'],
    repo: 'https://github.com/vhmaadhav/redline',
    image: '/images/plate-mi300x-compute.png',
    pattern: 'image',
  },
  {
    id: 'crisiscrew',
    index: '03',
    title: 'CrisisCrew',
    kicker: 'Agents · MCP',
    year: '2026',
    badge: '1st prize, track 1',
    subtitle: 'Six agents that turn a pile of support tickets into a rollback.',
    recognition: '1st Prize, Track 1 — The Great Agent Hackathon by Freshworks',
    summary:
      'Clusters customer complaints, ranks root causes across Kubernetes and CloudWatch signals over MCP, finds the users who were hit but never complained, and runs recovery behind a policy gate.',
    how: [
      'Six specialised agents for triage, root-cause ranking, blast radius and outreach.',
      'Tiered authority gate on every MCP tool call, with human-in-the-loop approvals.',
      'Tamper-evident, hash-chained audit log of every query and action.',
    ],
    numbers: [
      { value: '6', label: 'Coordinated agents', note: 'MCP tool routing' },
      { value: '100%', label: 'Actions gated', note: 'hash-chained audit' },
      { value: '1st', label: 'Track 1', note: 'Stage 2 finalist' },
    ],
    stack: ['TypeScript', 'Node.js', 'MCP', 'transformers.js', 'Vitest'],
    tags: ['agents', 'llm', 'backend', 'mcp', 'typescript'],
    repo: 'https://github.com/Sachin0496/crisiscrew',
    pattern: 'rings',
  },
  {
    id: 'gaja-alert',
    index: '04',
    title: 'Gaja Alert',
    kicker: 'Edge · Multimodal',
    year: '2026',
    badge: 'National finalist',
    subtitle: 'An early warning for elephants, running entirely on-device.',
    recognition: 'Finalist — Snapdragon Multiverse Hackathon 2026 (24-hour build)',
    summary:
      'Snapdragon X Elite AI PC plus an Arduino UNO Q: YOLO gates a quantized Qwen3-VL-4B on the Hexagon NPU while YAMNet + XGBoost supplies independent audio evidence, then alerts go out in the local language.',
    how: [
      'UNO Q relays camera frames and runs YAMNet + XGBoost acoustic classification.',
      'An audio trigger opens a 13 s corroboration window; YOLO decides which frames reach the VLM.',
      'Incident-locked multilingual translation and spoken broadcast to receiver phones.',
    ],
    numbers: [
      { value: '4B', label: 'VLM on the NPU', note: 'W4A16 · QAIRT' },
      { value: '13 s', label: 'Corroboration window', note: 'audio + vision' },
      { value: '24 h', label: 'Build sprint', note: 'national finalist' },
    ],
    stack: ['Python', 'YOLO', 'Qwen3-VL', 'QAIRT / QNN', 'XGBoost'],
    tags: ['edge', 'vision', 'npu', 'quantization', 'llm', 'hardware'],
    repo: 'https://github.com/Team-Highest/Gaja-alert',
    pattern: 'contours',
  },
  {
    id: 'rakshak-edge',
    index: '05',
    title: 'Rakshak-Edge',
    kicker: 'Edge · Safety',
    year: '2026',
    badge: '27 / 27 offline',
    subtitle: 'Scam SMS and URL checks that never touch the network.',
    recognition: 'Arm Bharat AI-SoC Challenge · 27/27 offline Android tests passing',
    summary:
      'On arm64 Android and a Raspberry Pi 5, calibrated char-CNN detectors gate a SpinQuant INT4 Llama 3.2 1B explainer — and a deterministic verifier drops any sentence that cites evidence it can’t prove.',
    how: [
      'Canonicaliser that undoes homoglyphs, shorteners and spaced-out scam tokens.',
      'Fused SMS + URL char-CNNs and rules emit SCAM, UNCERTAIN or SAFE.',
      'Receipt verifier strips any explainer sentence citing unverified evidence.',
    ],
    numbers: [
      { value: '27/27', label: 'Offline Android tests', note: 'no network permission' },
      { value: 'INT4', label: 'Llama 3.2 1B', note: 'SpinQuant · ExecuTorch' },
      { value: 'Pi 5', label: 'and arm64 phones', note: 'Cortex-A76' },
    ],
    stack: ['Python', 'ONNX', 'ExecuTorch', 'Android', 'Raspberry Pi 5'],
    tags: ['edge', 'llm', 'quantization', 'android', 'safety'],
    repo: 'https://github.com/vhmaadhav/rakshak-edge',
    pattern: 'waves',
  },
  {
    id: 'terra-mine',
    index: '06',
    title: 'Terra Mine',
    kicker: 'Robotics · Fleets',
    year: '2026',
    badge: 'Top 10 of 7,500+',
    subtitle: 'Mixed fleets of autonomous haul trucks, no pre-planned dump spots.',
    recognition: 'Finalist — Caterpillar Tech Challenge 2026 (Top 80 of 7,500+ teams, Top 10 in track)',
    summary:
      'A haulage simulator where heterogeneous trucks pick their own dump targets with Next-Best-Dump planning and CBBA-style claims, with Raspberry Pi nodes in the loop.',
    how: [
      'Decentralised target selection with route-window reservations and conflict checks.',
      'Polygon ingestion, reachability grids, no-dump zones and a deterministic 30 Hz loop.',
      'UDP-to-WebSocket bridge linking physical Pi nodes to the simulated fleet.',
    ],
    numbers: [
      { value: '≥90%', label: 'Packing density', note: 'vs 41% baseline' },
      { value: '≤3.5 m', label: 'Truck spacing', note: 'vs 7.38 m' },
      { value: 'Top 10', label: 'In track', note: '7,500+ teams' },
    ],
    stack: ['Python', 'TypeScript', 'React', 'Three.js', 'WebSockets'],
    tags: ['robotics', 'simulation', 'hardware', 'realtime', 'typescript'],
    pattern: 'lattice',
  },
  {
    id: 'axial-vad',
    index: '07',
    title: 'Axial VAD',
    kicker: 'CAD · Simulation',
    year: '2026',
    badge: 'Clinical guidance',
    subtitle: 'A low-cost, seal-free blood pump, designed as code.',
    recognition: 'Guided by Floaid (IIT-incubated) and a senior cardiothoracic surgeon',
    summary:
      'A parametric design and physics-first simulation harness for an extracorporeal ventricular assist device with magnetic coupling and a transparent clot-inspection reservoir.',
    how: [
      'One parametric build123d model generating reproducible variants and STEP/STL exports.',
      'Magnetic coupling between motor and impeller — no shaft seals in the blood path.',
      'CFD studies on clearances and fillets, targeting wall shear below 400 Pa.',
    ],
    numbers: [
      { value: '<400 Pa', label: 'Wall-shear target', note: 'stagnation study' },
      { value: '0', label: 'Blood-path seals', note: 'magnetic drive' },
      { value: '1', label: 'Parametric model', note: 'STEP / STL' },
    ],
    stack: ['Python', 'build123d', 'CFD', 'STEP / STL'],
    tags: ['cad', 'simulation', 'hardware', 'research'],
    image: '/images/plate-axial-pump-cad.png',
    pattern: 'image',
  },
]

export interface ArchiveItem {
  year: string
  name: string
  role: string
  note: string
  url?: string
}

export const ARCHIVE: ArchiveItem[] = [
  { year: '2026', name: 'Mouna', role: 'Silent lip-to-speech', note: 'iQOO finals · false triggers 23% → 7%', url: 'https://mouna-spike.vercel.app' },
  { year: '2026', name: 'Study Buddy', role: 'Local-first multimodal RAG', note: '2nd prize · Avanzare', url: 'https://github.com/nakultt/StudyBuddy-3' },
  { year: '2026', name: 'VeriTransit', role: 'Warehouse VLM on NPU', note: 'Qwen3-VL · Kotlin / Compose', url: 'https://github.com/nakultt/VeriTransit' },
  { year: '2026', name: 'DocuMind', role: 'Production RAG, 5 services', note: 'Qdrant · reranking · abstention', url: 'https://github.com/Sachin0496/production_rag' },
  { year: '2026', name: 'VehicleGPT & SLM bench', role: 'Constrained decoding', note: 'Raspberry Pi 5 offline voice SLM · 12 models <= 2 GiB · 100% schema-valid' },
  { year: '2026', name: 'KSP Crime Copilot', role: 'Bilingual voice-to-SQL', note: 'English & Kannada · sqlglot guardrails · Ollama Qwen3 8B', url: 'https://github.com/Sachin0496/datathon' },
  { year: '2026', name: 'Audio Translator', role: 'Multilingual speech dubbing', note: 'FastAPI · ASR -> NMT -> TTS pipeline', url: 'https://github.com/Sachin0496/Audio_Translator' },
  { year: '2026', name: 'Qwen 35B-A3B Runtimes', role: 'Local MoE decode engines', note: 'MLX Metal + INT4 CUDA kernels', url: 'https://github.com/Sachin0496/colibri_for_qwen3.6_35B_A3B' },
  { year: '2026', name: 'Finetune', role: 'QLoRA agent distillation', note: 'Gemma on a 16 GB T4', url: 'https://github.com/Sachin0496/Finetune' },
  { year: '2026', name: 'PunarGati', role: 'On-device physio coach', note: 'MoveNet on Hexagon · 7 languages', url: 'https://github.com/Sachin0496/punargati' },
  { year: '2026', name: 'Captioning study', role: 'Does BLEU reduce hallucination?', note: 'COCO · live dashboard', url: 'https://sachin0496.github.io/comp-vision-captioning-dashboard/' },
  { year: '2026', name: 'DT Guardian', role: 'Grid flexibility control', note: 'Schneider Yuva Yodha' },
]

export const STATEMENT = ['Small models.', 'Hard limits.', 'Honest numbers.']

export const PRECISION_STEPS = [
  { label: 'INT1', block: 26, levels: 2 },
  { label: 'INT2', block: 15, levels: 4 },
  { label: 'INT4', block: 8, levels: 16 },
  { label: 'INT8', block: 3, levels: 256 },
  { label: 'BF16', block: 1, levels: 0 },
]

export const STATS = [
  { value: 3.366, decimals: 3, suffix: ' s', label: '1K-token prompt on an MI300X' },
  { value: 90.8, decimals: 1, suffix: '%', label: 'Real-SEM localization' },
  { value: 27, decimals: 0, suffix: '/27', label: 'Offline Android tests' },
  { value: 2, decimals: 0, prefix: '≤ ', suffix: ' GiB', label: 'RAM budget, 12 small LLMs' },
]

export const PRACTICE = [
  {
    title: 'Inference',
    line: 'Batch-1 decode, fused kernels, speculative drafting.',
    tools: ['Rust', 'HIP / ROCm', 'vLLM', 'SGLang', 'llama.cpp', 'MLX'],
  },
  {
    title: 'Edge',
    line: 'Quantized models under hard RAM ceilings, fully offline.',
    tools: ['QAIRT / Hexagon', 'ExecuTorch', 'ONNX', 'SpinQuant', 'Android'],
  },
  {
    title: 'Agents',
    line: 'Tool-using systems that ask before they act.',
    tools: ['MCP', 'FastAPI', 'Qdrant', 'LanceDB', 'PostgreSQL'],
  },
  {
    title: 'Perception',
    line: 'Vision from SEM frames to field cameras.',
    tools: ['PyTorch', 'OpenCV', 'YOLO', 'GDSII', 'Unsloth / PEFT'],
  },
]

export const RECEIPTS = [
  { year: '2026', title: 'National 1st Runner-Up', event: 'SEMICON India Hackathon', note: 'Drift-Sense · Applied Materials track · ₹75,000' },
  { year: '2026', title: '1st Prize, Track 1', event: 'The Great Agent Hackathon, Freshworks', note: 'CrisisCrew · stage 2 finalist' },
  { year: '2026', title: '2nd Prize', event: 'Avanzare National Hackathon', note: 'Study Buddy · 24-hour build' },
  { year: '2026', title: 'Top 10 of 7,500+', event: 'Caterpillar Tech Challenge', note: 'Terra Mine · autonomous dump packing' },
  { year: '2026', title: 'National Finalist', event: 'Snapdragon Multiverse Hackathon', note: 'Gaja Alert · on-device VLM' },
  { year: '2026', title: 'Finalist', event: 'iQOO Hackathon, Chennai', note: 'Mouna · silent lip-to-speech' },
  { year: '2026', title: 'Accepted abstract', event: 'IRIS ’27, IIT Madras', note: 'Drift-Sense · accepted for presentation (Springer LNEE submitted)' },
  { year: '2025', title: 'AI Intern', event: 'Infosys Springboard', note: 'Predictive maintenance · XGBoost ROC-AUC 0.85' },
  { year: '2024–26', title: 'NPTEL Star', event: 'IIT Madras', note: 'Industry 4.0 & IIoT · Security & Privacy · Networks' },
]

export const CONTACT_TOKENS = [
  { id: 'email', label: 'Email', value: PROFILE.email, href: `mailto:${PROFILE.email}`, logit: 2.1 },
  { id: 'github', label: 'GitHub', value: `@${PROFILE.githubHandle}`, href: PROFILE.github, logit: 1.2 },
  { id: 'linkedin', label: 'LinkedIn', value: `in/${PROFILE.linkedinHandle}`, href: PROFILE.linkedin, logit: 0.8 },
  { id: 'huggingface', label: 'HuggingFace', value: PROFILE.huggingfaceHandle, href: PROFILE.huggingface, logit: 0.45 },
  { id: 'kaggle', label: 'Kaggle', value: PROFILE.kaggleHandle, href: PROFILE.kaggle, logit: 0.25 },
]
