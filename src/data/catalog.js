/**
 * ============================================================================
 * OPSKITAI CATALOG & CONTENT CONFIG
 * ============================================================================
 * Edit this single file to add your own:
 *   1. Paid College Projects  (category: "Paid College Projects", pricingType: "paid")
 *   2. Free Resources         (category: "Free Resources", pricingType: "free")
 *   3. Setup Guides           (category: "Setup Guides", pricingType: "free", guide: { ... })
 *   4. Completed & Ongoing    (status: "completed" | "ongoing")
 *
 * Every entry automatically gets its own dedicated page at `#/item/<id>`
 * displaying `overview`, `deliverables`, `milestones`, `fileTree`, `guide`, and `faqs`.
 *
 * Payment integration:
 *   - Set `razorpayUrl` (used automatically for INR visitors) and/or `stripeUrl`
 *     (used automatically for USD/EUR/GBP visitors), or `checkoutUrl` as a single fallback.
 *   - If all payment URLs are empty, the built-in interactive OpsKitAI Checkout
 *     modal runs with auto-localized UPI/Card/International tabs & Vault unlock.
 * ============================================================================
 */

export const SITE_CONFIG = {
  brandName: 'OpsKitAI',
  handle: '@opskitai',
  instagramUrl: 'https://instagram.com/opskitai',
  githubUrl: 'https://github.com/opskitai',
  email: 'hello@opskitai.dev',
  heroEyebrow: 'Curated by @opskitai',
  heroScriptWord: 'Ship faster,',
  heroHeadline: 'Real codebases, setup guides & college projects.',
  heroSubcopy:
    'Inspect complete project folder trees upfront, follow copy-paste setup playbooks, track ongoing builds, and grab ready-to-submit college projects with instant archive access.',
};

export const CATEGORIES = [
  'All',
  'Paid College Projects',
  'Free Resources',
  'Setup Guides',
  'Completed',
  'Ongoing',
];

/**
 * Top 9:16 showcase strip items.
 * To play your real Instagram Reels inside each moving 9:16 card:
 *   1. Put .mp4 clips inside `public/reels/` (e.g. `public/reels/reel-1.mp4`)
 *   2. Set `videoUrl: '/reels/reel-1.mp4'` (and optional `posterUrl`)
 * When `videoUrl` is empty, each card renders an animated live 9:16 preview.
 */
export const REEL_HIGHLIGHTS = [
  {
    id: 'reel-1',
    tag: 'Paid Project Demo',
    title: 'AI Exam & Notes RAG Portal',
    metric: '1.2k saves',
    previewCmd: 'uvicorn rag_pipeline:app',
    gradient: 'from-[#C2410C] via-[#9A3412] to-[#431407]',
    videoUrl: '',
    posterUrl: '',
    href: 'https://instagram.com/opskitai',
    catalogId: 'ai-campus-rag',
  },
  {
    id: 'reel-2',
    tag: 'Setup Guide',
    title: 'Local Ollama + OpenWebUI in 4 Mins',
    metric: 'Step-by-step',
    previewCmd: 'docker compose up -d',
    gradient: 'from-[#292524] via-[#44403C] to-[#1C1917]',
    videoUrl: '',
    posterUrl: '',
    href: 'https://instagram.com/opskitai',
    catalogId: 'local-llm-setup',
  },
  {
    id: 'reel-3',
    tag: 'Free Resource',
    title: 'n8n Lead Scraper & CRM Starter',
    metric: 'Free .JSON',
    previewCmd: 'npx n8n start --tunnel',
    gradient: 'from-[#0F766E] via-[#115E59] to-[#134E4A]',
    videoUrl: '',
    posterUrl: '',
    href: 'https://instagram.com/opskitai',
    catalogId: 'n8n-automation-kit',
  },
  {
    id: 'reel-4',
    tag: 'Ongoing Build',
    title: 'Campus Placement ATS Analyzer',
    metric: '75% built',
    previewCmd: 'npm run score:resume',
    gradient: 'from-[#B45309] via-[#92400E] to-[#451A03]',
    videoUrl: '',
    posterUrl: '',
    href: 'https://instagram.com/opskitai',
    catalogId: 'ats-resume-engine',
  },
  {
    id: 'reel-5',
    tag: 'Paid Project Demo',
    title: 'Full-Stack Attendance & Face Auth',
    metric: 'Docs + PPT',
    previewCmd: 'python vision/liveness.py',
    gradient: 'from-[#9A3412] via-[#7C2D12] to-[#292524]',
    videoUrl: '',
    posterUrl: '',
    href: 'https://instagram.com/opskitai',
    catalogId: 'smart-attendance-cv',
  },
];

/**
 * Starter catalog entries — replace, duplicate, or append your own items below.
 */
export const CATALOG_ITEMS = [
  {
    id: 'ai-campus-rag',
    title: 'AI Study Vault & PDF Q&A Portal',
    category: 'Paid College Projects',
    status: 'completed',
    pricingType: 'paid',
    priceInr: 499,
    priceUsd: 9,
    version: 'v2.1',
    updatedAt: 'Dec 2026',
    license: 'Academic & Personal Submission License',
    archiveName: 'OpsKitAI-Study-Vault-RAG.zip',
    fileSize: '14.2 MB',
    summary:
      'Final-year ready full-stack AI app: upload lecture PDFs, generate vector embeddings, chat with citations, and export viva-ready flashcards. Includes README, synopsis & PPT.',
    overview: [
      'Built specifically for B.Tech / BCA / MCA semester and final-year project submissions, this workspace turns multi-hundred-page lecture PDFs and syllabus textbooks into a fast citation-grounded study assistant.',
      'Under the hood, the FastAPI backend extracts page-numbered text chunks, stores embeddings inside a persistent ChromaDB vector index, and streams cited responses back to a clean React + Tailwind workspace with side-by-side page references.',
    ],
    stack: ['React', 'FastAPI', 'ChromaDB', 'Tailwind'],
    highlights: [
      'Page-accurate inline citations so answers never hallucinate silently',
      'One-click export of topic flashcards & quiz questions for exam prep',
      'Clean modular backend ready for Groq, OpenAI, or local Ollama swap',
    ],
    deliverables: [
      { label: 'Full Frontend + Backend Source Code', detail: 'React Vite UI + FastAPI RAG pipeline' },
      { label: 'Project Synopsis & Report (.docx)', detail: 'Formatted abstract, DFD, ER & system architecture' },
      { label: 'Presentation Deck (.pptx)', detail: '14 editable slides ready for review panels' },
      { label: 'Environment & Setup Playbook', detail: 'Copy-paste commands for Windows, macOS & Linux' },
    ],
    milestones: [
      { label: 'Multi-PDF chunker & ChromaDB persistence', done: true },
      { label: 'Streaming chat UI with clickable page citations', done: true },
      { label: 'Flashcard export + college synopsis & PPT pack', done: true },
    ],
    razorpayUrl: '',
    stripeUrl: '',
    checkoutUrl: '',
    downloadUrl: '',
    demoUrl: 'https://instagram.com/opskitai',
    fileTree: [
      'OpsKitAI-Study-Vault-RAG/',
      '├── backend/',
      '│   ├── app/',
      '│   │   ├── main.py',
      '│   │   ├── rag_pipeline.py',
      '│   │   ├── pdf_chunker.py',
      '│   │   └── models.py',
      '│   ├── .env.example',
      '│   └── requirements.txt',
      '├── frontend/',
      '│   ├── src/pages/Workspace.jsx',
      '│   ├── src/components/CitationDrawer.jsx',
      '│   ├── src/components/FlashcardExport.jsx',
      '│   └── package.json',
      '├── docs/',
      '│   ├── Project-Report-Synopsis.docx',
      '│   └── Review-Deck.pptx',
      '└── SETUP.md',
    ],
    guide: {
      duration: '8 min setup',
      prerequisites: ['Node.js 20+', 'Python 3.11+', 'Groq or OpenAI API Key (or Ollama local)'],
      steps: [
        {
          title: '1. Configure environment variables',
          note: 'Copy the example environment file and insert your LLM API key or local Ollama base URL.',
          command: 'cp backend/.env.example backend/.env',
        },
        {
          title: '2. Install dependencies & boot the FastAPI vector server',
          note: 'Creates the ChromaDB storage directory automatically and starts Uvicorn on port 8000.',
          command: 'cd backend && pip install -r requirements.txt && uvicorn app.main:app --reload',
        },
        {
          title: '3. Launch the React frontend',
          note: 'Open localhost:5173 in your browser to upload sample PDFs and test cited Q&A.',
          command: 'cd frontend && npm install && npm run dev',
        },
      ],
    },
    faqs: [
      {
        q: 'Can I run this completely free without an OpenAI billing card?',
        a: 'Yes — switch `LLM_PROVIDER=groq` (free tier key) or `LLM_PROVIDER=ollama` inside `backend/.env` and it works at zero cost.',
      },
      {
        q: 'Are architecture diagrams included for college documentation?',
        a: 'Yes, `docs/Project-Report-Synopsis.docx` and `docs/Review-Deck.pptx` include editable system flow and sequence diagrams.',
      },
    ],
  },
  {
    id: 'local-llm-setup',
    title: 'Private Local AI Stack (Ollama + OpenWebUI)',
    category: 'Setup Guides',
    status: 'completed',
    pricingType: 'free',
    priceInr: 0,
    priceUsd: 0,
    version: '2026 Edition',
    updatedAt: 'Dec 2026',
    license: 'Open Setup Playbook (MIT)',
    archiveName: 'OpsKitAI-Local-LLM-Playbook.zip',
    fileSize: '1.8 MB',
    summary:
      'Zero-API-cost setup playbook to run Llama / Qwen / DeepSeek locally with Docker Compose, GPU acceleration flags, and LAN access for your team.',
    overview: [
      'Stop burning paid API credits during hackathons, college labs, and daily coding sessions. This tested playbook pairs Ollama with OpenWebUI inside a clean two-service Docker Compose stack.',
      'You get a ChatGPT-like browser interface with document uploads, custom system prompts, model switching, and optional LAN sharing so roommates or teammates on the same Wi-Fi can query your GPU.',
    ],
    stack: ['Docker', 'Ollama', 'OpenWebUI', 'YAML'],
    highlights: [
      'Works on CPU-only laptops as well as NVIDIA CUDA GPUs',
      'VRAM sizing guide covering 4GB, 8GB, 12GB, and 24GB machines',
      'Includes pre-tuned coding Modelfile with larger context window',
    ],
    deliverables: [
      { label: 'Production docker-compose.yml', detail: 'Pinned service tags & persistent named volumes' },
      { label: 'Custom Coding Modelfile', detail: 'Tuned temperature & 16k context window template' },
      { label: 'Model Pull Script', detail: 'Curated fast models for coding & reasoning' },
    ],
    milestones: [
      { label: 'Compose profile for CPU & NVIDIA GPU passthrough', done: true },
      { label: 'Custom Modelfile & quantization matrix', done: true },
      { label: 'Windows WSL2 + macOS Apple Silicon verification', done: true },
    ],
    downloadUrl: '',
    demoUrl: 'https://instagram.com/opskitai',
    fileTree: [
      'OpsKitAI-Local-LLM-Playbook/',
      '├── docker-compose.yml',
      '├── docker-compose.gpu.yml',
      '├── Modelfile.custom',
      '├── scripts/pull-recommended-models.sh',
      '└── SETUP-GUIDE.md',
    ],
    guide: {
      duration: '5 min setup',
      prerequisites: ['Docker Desktop installed', '8GB+ RAM (16GB recommended)'],
      steps: [
        {
          title: '1. Start Ollama & OpenWebUI containers',
          note: 'Pulls pinned images and creates persistent volume storage for models and chat history.',
          command: 'docker compose up -d',
        },
        {
          title: '2. Pull a fast coding & chat model',
          note: 'Qwen 2.5 Coder 7B runs smoothly on most 8GB–16GB developer laptops.',
          command: 'docker exec -it ollama ollama pull qwen2.5-coder:7b',
        },
        {
          title: '3. Verify WebUI dashboard',
          note: 'Visit http://localhost:3000 in your browser and create your local admin account.',
          command: 'curl -I http://localhost:3000',
        },
      ],
    },
    faqs: [
      {
        q: 'Will my downloaded models vanish if I restart Docker?',
        a: 'No — both Ollama weights and OpenWebUI chats are stored in persistent Docker named volumes.',
      },
    ],
  },
  {
    id: 'smart-attendance-cv',
    title: 'Face-Recognition Attendance & Admin Suite',
    category: 'Paid College Projects',
    status: 'completed',
    pricingType: 'paid',
    priceInr: 699,
    priceUsd: 12,
    version: 'v1.4',
    updatedAt: 'Nov 2026',
    license: 'Academic & Personal Submission License',
    archiveName: 'OpsKitAI-FaceAuth-Attendance.zip',
    fileSize: '22.5 MB',
    summary:
      'Computer-vision college project with live webcam check-in, anti-spoof blink verification, CSV attendance export, and role-based faculty dashboard.',
    overview: [
      'A complete computer-vision semester project that goes beyond basic Haar cascades. Students check in via live webcam while a MediaPipe eye-aspect-ratio blink detector verifies liveness to block photo spoofing.',
      'Includes an interactive React faculty portal for subject-wise attendance logs, low-attendance defaulter filtering (<75%), and one-click CSV sheet downloads.',
    ],
    stack: ['Python', 'OpenCV', 'React', 'SQLite'],
    highlights: [
      'Anti-spoof blink liveness verification prevents phone-photo check-ins',
      'Fast student enrollment CLI + live camera bounding-box feedback',
      'Subject-wise attendance analytics & instant CSV export for faculty',
    ],
    deliverables: [
      { label: 'Computer Vision Backend', detail: 'OpenCV + MediaPipe liveness + SQLite storage' },
      { label: 'Faculty Analytics Dashboard', detail: 'React live scanner & defaulter report filters' },
      { label: 'IEEE Base Paper & Viva Q&A PDF', detail: '30 expected panel questions with answers' },
    ],
    milestones: [
      { label: 'Student face embedding registration pipeline', done: true },
      { label: 'Eye-blink liveness anti-spoof gate', done: true },
      { label: 'Faculty dashboard + CSV export + viva pack', done: true },
    ],
    razorpayUrl: '',
    stripeUrl: '',
    checkoutUrl: '',
    downloadUrl: '',
    demoUrl: 'https://instagram.com/opskitai',
    fileTree: [
      'OpsKitAI-FaceAuth-Attendance/',
      '├── vision-engine/',
      '│   ├── detector.py',
      '│   ├── liveness.py',
      '│   ├── enroll.py',
      '│   └── database.py',
      '├── dashboard-ui/',
      '│   ├── src/views/LiveScanner.jsx',
      '│   ├── src/views/ReportsTable.jsx',
      '│   └── package.json',
      '├── docs/Viva-Questions-Answers.pdf',
      '└── README.md',
    ],
    guide: {
      duration: '10 min setup',
      prerequisites: ['Python 3.10 or 3.11', 'Laptop/USB Webcam', 'Node.js 18+'],
      steps: [
        {
          title: '1. Create Python environment & install vision deps',
          note: 'Installs OpenCV, MediaPipe, and FastAPI cleanly inside a virtual environment.',
          command: 'python -m venv .venv && .venv\\Scripts\\activate && pip install -r requirements.txt',
        },
        {
          title: '2. Register sample student profiles',
          note: 'Captures 5 webcam frames per student and writes normalized embeddings to SQLite.',
          command: 'python vision-engine/enroll.py --name "Demo Student" --roll "CS101"',
        },
        {
          title: '3. Launch scanner + faculty UI',
          note: 'Starts the live camera check-in endpoint and opens the React reporting UI.',
          command: 'npm --prefix dashboard-ui run dev',
        },
      ],
    },
    faqs: [
      {
        q: 'Does it require an expensive GPU?',
        a: 'No — face landmarking and embedding matching run smoothly at 20+ FPS on a standard laptop CPU.',
      },
    ],
  },
  {
    id: 'n8n-automation-kit',
    title: 'n8n Social & Lead Automation Pack',
    category: 'Free Resources',
    status: 'completed',
    pricingType: 'free',
    priceInr: 0,
    priceUsd: 0,
    version: 'v1.2',
    updatedAt: 'Dec 2026',
    license: 'Free Creator Resource (MIT)',
    archiveName: 'OpsKitAI-n8n-Starter-Pack.zip',
    fileSize: '940 KB',
    summary:
      'Importable JSON workflow templates: Instagram DM keyword auto-responder, Notion content tracker sync, and daily AI digest bot.',
    overview: [
      'Three battle-tested n8n workflow blueprints extracted directly from real creator and micro-SaaS automations. Import the `.json` files, swap in your webhook or Notion tokens, and trigger immediately.',
      'Designed to save hours of node wiring while demonstrating clean error-handling branches, rate-limit delays, and structured AI JSON parsing.',
    ],
    stack: ['n8n', 'Webhooks', 'Notion API', 'JSON'],
    highlights: [
      'Comment/DM keyword webhook handler with link delivery',
      'Notion content pipeline status updater with Slack/Telegram ping',
      'Daily AI news & RSS summarizer with deduplication',
    ],
    deliverables: [
      { label: '3 Importable .json Workflows', detail: 'Comment DM, Notion Sync, and Daily AI Digest' },
      { label: 'Sample Webhook Payloads', detail: 'Test curl scripts for local webhook debugging' },
      { label: 'Prompt Library (.md)', detail: 'Clean system prompts used inside LLM nodes' },
    ],
    milestones: [
      { label: 'IG keyword DM workflow JSON & test fixture', done: true },
      { label: 'Notion reel tracker two-way sync', done: true },
      { label: 'RSS to Telegram daily AI digest flow', done: true },
    ],
    downloadUrl: '',
    demoUrl: 'https://instagram.com/opskitai',
    fileTree: [
      'OpsKitAI-n8n-Starter-Pack/',
      '├── workflows/',
      '│   ├── 01-ig-dm-resource-sender.json',
      '│   ├── 02-notion-reel-sync.json',
      '│   └── 03-daily-ai-digest.json',
      '├── prompts/system-prompts.md',
      '├── tests/mock-webhook.sh',
      '└── IMPORT-STEPS.md',
    ],
    guide: {
      duration: '4 min setup',
      prerequisites: ['Self-hosted n8n or n8n Cloud account'],
      steps: [
        {
          title: '1. Boot n8n locally via npx or Docker',
          note: 'Runs a local n8n studio on localhost:5678 without extra database setup.',
          command: 'npx n8n',
        },
        {
          title: '2. Import any workflow JSON blueprint',
          note: 'Open n8n → Workflows → Import from File and select any file in workflows/.',
          command: 'ls workflows/',
        },
      ],
    },
    faqs: [
      {
        q: 'Do these work on free self-hosted n8n?',
        a: 'Yes — all three flows use standard community/core nodes with zero enterprise-only nodes.',
      },
    ],
  },
  {
    id: 'ats-resume-engine',
    title: 'Campus Placement ATS & JD Matcher',
    category: 'Paid College Projects',
    status: 'ongoing',
    progress: 75,
    pricingType: 'paid',
    priceInr: 399,
    priceUsd: 7,
    version: 'Beta 0.8',
    updatedAt: 'In Active Dev',
    license: 'Early-Access + Free v1.0 Upgrade',
    archiveName: 'OpsKitAI-ATS-Matcher-Beta.zip',
    fileSize: '8.4 MB',
    summary:
      'Currently building: parses student PDF resumes against company job descriptions, scores keyword gaps, and generates tailored bullet rewrites.',
    overview: [
      'Built for campus placement cells and pre-final year students preparing for technical interviews. Upload any resume PDF alongside a target job description to get an instant match breakdown.',
      'This project is currently in active build (75% complete): core PDF parsing, section scoring, and missing-keyword heatmaps are live, while batch CSV ranking and PDF export are shipping next.',
    ],
    stack: ['Next.js', 'Tailwind', 'PDF.js', 'LLM'],
    highlights: [
      'Client-safe PDF text extraction & structured section parser',
      'Weighted skills + impact-verb gap score against any JD',
      'Early-access buyers receive automatic free upgrades through v1.0',
    ],
    deliverables: [
      { label: 'Next.js App Router Codebase (Beta 0.8)', detail: 'Working dropzone, scorer API, and heatmap UI' },
      { label: 'Live Build Roadmap', detail: 'Weekly milestone updates until v1.0 release' },
      { label: 'Draft Documentation Outline', detail: 'Starter synopsis structure for college reviews' },
    ],
    milestones: [
      { label: 'PDF resume parser & JD keyword extractor', done: true },
      { label: 'Weighted ATS score & skill-gap heatmap UI', done: true },
      { label: 'AI bullet-point rewrite suggestions', done: true },
      { label: 'Batch placement-cell ZIP upload & PDF report export', done: false },
    ],
    razorpayUrl: '',
    stripeUrl: '',
    checkoutUrl: '',
    downloadUrl: '',
    demoUrl: 'https://instagram.com/opskitai',
    fileTree: [
      'OpsKitAI-ATS-Matcher-Beta/',
      '├── app/api/score/route.ts',
      '├── components/ResumeDropzone.tsx',
      '├── components/GapHeatmap.tsx',
      '├── lib/ats-weights.ts',
      '├── ROADMAP.md',
      '└── package.json',
    ],
    guide: {
      duration: '6 min setup',
      prerequisites: ['Node.js 20+', 'pnpm or npm'],
      steps: [
        {
          title: '1. Install packages',
          note: 'Installs Next.js, Tailwind, and PDF parsing utilities.',
          command: 'npm install',
        },
        {
          title: '2. Run local development server',
          note: 'Test resume scoring and keyword heatmaps on localhost:3000.',
          command: 'npm run dev',
        },
      ],
    },
    faqs: [
      {
        q: 'What happens when v1.0 finishes?',
        a: 'Your Vault receipt token stays valid — you can download the finished v1.0 release and final PPT/synopsis pack at no extra fee.',
      },
    ],
  },
  {
    id: 'cloud-deploy-guide',
    title: 'Zero-Cost Student Deploy Guide (CF Pages + Workers)',
    category: 'Setup Guides',
    status: 'ongoing',
    progress: 60,
    pricingType: 'free',
    priceInr: 0,
    priceUsd: 0,
    version: 'Draft v0.6',
    updatedAt: 'In Active Dev',
    license: 'Open Setup Playbook (MIT)',
    archiveName: 'OpsKitAI-ZeroCost-Deploy-Guide.zip',
    fileSize: '620 KB',
    summary:
      'Ongoing guide documenting how to host React frontends, serverless APIs, and SQLite/D1 databases for ₹0/month during college demos.',
    overview: [
      'Never let a college viva fail because a free Heroku/Render dyno went to sleep. This guide shows step-by-step how to ship static Vite/React sites on Cloudflare Pages backed by edge Workers and D1 SQL.',
      'Currently adding the signed Razorpay webhook verification snippet and R2 file-bucket upload patterns.',
    ],
    stack: ['Cloudflare', 'Wrangler', 'D1 SQL', 'Vite'],
    highlights: [
      'Zero cold-start serverless API endpoints on Cloudflare free tier',
      'Ready-to-run D1 SQL schema + local wrangler dev workflow',
      'Production CORS, custom domain SSL & environment secrets guide',
    ],
    deliverables: [
      { label: 'Wrangler Worker Template', detail: 'Pre-configured TypeScript edge API + CORS helper' },
      { label: 'D1 SQL Starter Schema', detail: 'Orders & resource download token tables' },
      { label: 'Deploy Checklist (.md)', detail: 'Step-by-step DNS and secret verification' },
    ],
    milestones: [
      { label: 'Vite → Cloudflare Pages CI deploy flow', done: true },
      { label: 'Wrangler Worker + D1 SQL local & prod bindings', done: true },
      { label: 'Razorpay webhook signature & R2 signed URLs', done: false },
    ],
    downloadUrl: '',
    demoUrl: 'https://instagram.com/opskitai',
    fileTree: [
      'OpsKitAI-ZeroCost-Deploy-Guide/',
      '├── wrangler.toml',
      '├── worker/src/index.ts',
      '├── schema.sql',
      '└── DEPLOY-CHECKLIST.md',
    ],
    guide: {
      duration: '5 min setup',
      prerequisites: ['Free Cloudflare account', 'Node.js 18+'],
      steps: [
        {
          title: '1. Authenticate Wrangler CLI',
          note: 'Logs into your Cloudflare dashboard once from terminal.',
          command: 'npx wrangler login',
        },
        {
          title: '2. Build & deploy static Vite app to Pages',
          note: 'Publishes your dist/ folder onto a global HTTPS *.pages.dev URL in under 20s.',
          command: 'npm run build && npx wrangler pages deploy dist',
        },
      ],
    },
    faqs: [
      {
        q: 'Do I need a credit card for Cloudflare Pages or Workers free tier?',
        a: 'No — Pages static hosting, Workers (100k req/day), and D1 SQLite work without adding a billing card.',
      },
    ],
  },
];
