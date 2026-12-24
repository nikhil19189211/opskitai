/**
 * Complete Setup Guides published by @opskitai.
 * Each entry renders its full dedicated page at `#/item/<id>` with overview,
 * step-by-step setup, copy-paste prompts/code, reference tables, checklists, and links.
 */

export const PDF_SETUP_GUIDES = [
  {
    id: 'open-ultron-guide',
    title: 'Open Ultron: Free Local PC Voice AI Guide',
    category: 'Github',
    status: 'completed',
    pricingType: 'free',
    priceInr: 0,
    priceUsd: 0,
    version: 'OpenJarvis',
    updatedAt: 'Dec 2026',
    license: 'Open Source (@opskitai Guide)',
    archiveName: 'OpsKitAI-OpenUltron-Setup-Guide.pdf',
    downloadUrl: '/guides/OpsKitAI-OpenUltron-Setup-Guide.pdf',
    thumbnailUrl: '/thumbnails/open-ultron-guide.svg',
    fileSize: '2-Page Playbook',
    summary:
      "Say 'Ultron' and it answers out loud: controls desktop apps, checks Google Calendar, drafts Gmail, and sees your screen locally—built on Stanford OpenJarvis with free API tier + offline Ollama fallback.",
    overview: [
      'Open Ultron brings a floating neural orb, offline wake-word detection, faster-whisper speech-to-text, neural TTS, and local screen vision directly to your Windows 10/11 PC (with server/HUD support on Mac & Linux).',
      'Use a free-tier cloud API key (NVIDIA Nemotron or OpenRouter) for near-instant reasoning while online, and automatically fall back to local Ollama (qwen3.5:2b) when Wi-Fi is off.',
    ],
    stack: ['OpenJarvis', 'Python 3.11+', 'Ollama', 'Node.js 22+'],
    highlights: [
      "Offline 'Ultron' wake word + floating neural orb and /ultron HUD",
      'Local screen vision ("What\'s on my screen?") — screenshots never leave your PC',
      'Pause-and-confirm safety gate before risky actions like sending Gmail or shutting down',
    ],
    deliverables: [
      { label: 'No-Coding Claude Code / Codex Prompt', detail: 'Auto-installs Python, HUD frontend & Ollama model' },
      { label: 'Manual PowerShell / Terminal Block', detail: 'Exact uv sync + npm + ollama pull commands' },
      { label: 'Cloud Free Tier vs Offline Guide', detail: 'NVIDIA Nemotron / OpenRouter + qwen3.5:2b fallback' },
    ],
    tables: [
      {
        title: 'Official Repo & System Requirements',
        headers: ['Component', 'Exact Requirement / Link', 'Notes'],
        rows: [
          ['Open Ultron GitHub', 'https://github.com/codeWithNitish01/OpenUltron', 'Voice + Orb + HUD built on open-jarvis/OpenJarvis'],
          ['OS & Hardware', 'Windows 10/11 + Microphone', 'Windows needed for desktop orb/PC control; server/HUD run on Mac/Linux'],
          ['Runtime Stack', 'Python 3.11–3.13, uv, Node.js 22+', 'Optional Rust only for --group desktop-native speedups'],
          ['Local LLM / Vision', 'Ollama (ollama.com/download) + qwen3.5:2b', 'Offline fallback (~2–3s/reply) & local screen vision'],
        ],
      },
      {
        title: 'Free API Key vs Offline Mode',
        headers: ['Mode', 'Latency / Cost', 'How It Works'],
        rows: [
          ['Free Cloud API Key (Fastest)', 'Near-instant · ₹0 free tier', 'Use NVIDIA Nemotron or OpenRouter free key in .env / cloud-keys.env; screen vision stays local'],
          ['No-Internet Offline Mode', '~2–3s/reply · ₹0 offline', 'Works with Wi-Fi off via local Ollama qwen3.5:2b; ideal for privacy-first local tasks'],
        ],
      },
    ],
    prompts: [
      {
        title: 'No-Coding Setup Prompt (Claude Code / Codex)',
        badge: 'PASTE IN CLAUDE CODE / CODEX',
        content: `Install and configure Open Ultron on my PC without me writing code:

1. Check prerequisites on my machine: Python (3.11–3.13), uv, Node.js 22+, Ollama, and Rust (optional).
2. Clone https://github.com/codeWithNitish01/OpenUltron.git and read its README for exact launch scripts.
3. Install Python + frontend packages:
   - Run: uv sync --extra desktop --extra voice --extra browser (include --group desktop-native only if Rust is installed).
   - Run: cd frontend && npm install && cd ..
4. Set up Ollama and pull qwen3.5:2b for offline local fallback & screen vision.
5. Guide me to add ONE free API key (NVIDIA Nemotron or OpenRouter) into .env / cloud-keys.env safely—never hardcode keys.
6. Start Open Ultron, verify the 'Ultron' wake word + microphone, and confirm risky actions (sending email / shutdown) ask for 'yes' first.`,
      },
    ],
    checklists: [
      {
        title: 'Safety & Catch Notes',
        tone: 'warning',
        items: [
          "Risky actions—like sending a Gmail email or shutting down your PC—pause and wait until you explicitly say 'yes'.",
          'Offline small models reply slower (~2–3s) than free cloud APIs.',
          'Native floating orb and PC control features require Windows 10/11 + a working microphone.',
        ],
      },
    ],
    links: [
      { label: 'OpenUltron GitHub Repo', url: 'https://github.com/codeWithNitish01/OpenUltron' },
      { label: 'Ollama Download', url: 'https://ollama.com/download' },
    ],
    demoUrl: 'https://www.instagram.com/reel/Dg4ZL28u0sQ/',
    fileTree: [
      'OpenUltron/',
      '├── backend / uv pyproject.toml',
      '├── frontend/ (HUD & neural orb)',
      '├── .env / cloud-keys.env',
      '└── README.md',
    ],
    guide: {
      duration: '8 min setup',
      prerequisites: ['Windows 10/11 + Mic', 'Python 3.11–3.13 + uv', 'Node.js 22+', 'Ollama'],
      steps: [
        {
          title: '1. Clone Open Ultron (built on Stanford OpenJarvis)',
          note: 'Downloads the official repository to your local machine.',
          command: 'git clone https://github.com/codeWithNitish01/OpenUltron.git && cd OpenUltron',
        },
        {
          title: '2. Install Python dependencies with uv',
          note: 'Drop --group desktop-native if Rust is not installed on your system.',
          command: 'uv sync --extra desktop --extra voice --extra browser --group desktop-native',
        },
        {
          title: '3. Install HUD frontend packages',
          note: 'Installs the frontend dependencies for the floating orb and /ultron HUD.',
          command: 'cd frontend && npm install && cd ..',
        },
        {
          title: '4. Pull local Ollama model for offline fallback & vision',
          note: 'Powers private local screen vision and offline Wi-Fi-free replies.',
          command: 'ollama pull qwen3.5:2b',
        },
      ],
    },
  },
  {
    id: 'crazygames-ai-game-guide',
    title: 'AI Web Game to CrazyGames Ad Revenue Guide',
    category: 'Project',
    status: 'completed',
    pricingType: 'free',
    priceInr: 0,
    priceUsd: 0,
    version: 'SDK v3',
    updatedAt: 'Dec 2026',
    license: 'Open Playbook (@opskitai)',
    archiveName: 'OpsKitAI-CrazyGames-SDKv3-Guide.pdf',
    downloadUrl: '/guides/OpsKitAI-CrazyGames-SDKv3-Guide.pdf',
    thumbnailUrl: '/thumbnails/crazygames-ai-game-guide.svg',
    fileSize: '2-Page Playbook',
    summary:
      'Generate a playable HTML5 Canvas arcade game with free Claude or OpenCode, upload your ZIP cleanly to developer.crazygames.com, pass Basic Launch QA, and enable CrazyGames SDK v3 ad revenue share.',
    overview: [
      'A complete 4-step publishing workflow to go from a prompt in free Claude or OpenCode to a live HTML5 game earning ad revenue share on CrazyGames—without writing manual ad integration boilerplate.',
      'Includes the exact QA-ready game generation prompt, proved CrazyGames SDK v3 midgame/rewarded snippet, upload ZIP limits, and the 3 mandatory checks that prevent instant QA rejection.',
    ],
    stack: ['HTML5 Canvas', 'CrazyGames SDK v3', 'Claude Free', 'OpenCode'],
    highlights: [
      'Relative-path single ZIP structure with delta-time 60Hz/144Hz physics',
      'Exact SDK v3 init, gameplayStart/Stop, audio mute & adError handlers',
      'Hard upload limits & 3-format cover art QA checklist (Landscape, Portrait, Square)',
    ],
    deliverables: [
      { label: 'Copy-Paste AI Game Prompt', detail: 'Generates QA-ready index.html + game.js' },
      { label: 'CrazyGames SDK v3 Snippet', detail: 'Init, gameplay events & midgame ad wrapper' },
      { label: 'QA & Upload Limits Spec', detail: 'ZIP caps, cover rules & anti-rejection checks' },
    ],
    tables: [
      {
        title: 'CrazyGames Launch Phases',
        headers: ['Phase', 'Requirements', 'Distribution & Ads'],
        rows: [
          ['1. Basic Launch', 'Basic SDK setup + initial QA check', 'Tested 7–21 days on limited audience (ads disabled)'],
          ['2. Full Launch', 'Full SDK v3 (loading/gameplay events + mute) + Full QA', 'Global catalog release + Ad Revenue Share active'],
        ],
      },
    ],
    prompts: [
      {
        title: 'Copy-Paste AI Prompt (Claude Free / OpenCode)',
        badge: 'HTML5 + SDK V3',
        content: `Build a fun, addictive, family-friendly (PEGI 12) HTML5 Canvas arcade game in index.html + game.js using relative paths only (<= 20MB total).
1. Use requestAnimationFrame delta-time so physics run identically on 60Hz and 144Hz monitors, and support both desktop keyboard/mouse and mobile touch.
2. Include https://sdk.crazygames.com/crazygames-sdk-v3.js in <head>, await window.CrazyGames.SDK.init() on load with safe local fallback.
3. Fire SDK.game.loadingStart/Stop(), gameplayStart/Stop(), addSettingsChangeListener (muteAudio), and wrap midgame/rewarded ads with audio mute + pause in adStarted and unmute + resume in both adFinished and adError.
4. Also write a clean game title, controls description, and 3 image generation prompts for Landscape, Portrait, and Square cover art (game title only, zero extra promo badges).`,
      },
      {
        title: 'Proved Working CrazyGames SDK v3 Snippet',
        badge: 'INDEX.HTML + GAME.JS',
        content: `<!-- index.html <head> -->
<script src="https://sdk.crazygames.com/crazygames-sdk-v3.js"></script>

// game.js (init + gameplay + midgame ad)
await window.CrazyGames.SDK.init();
window.CrazyGames.SDK.game.gameplayStart();

window.CrazyGames.SDK.ad.requestAd("midgame", {
  adStarted: () => { pauseGame(); muteAudio(true); },
  adFinished: () => { muteAudio(false); resumeGame(); },
  adError: (err) => { muteAudio(false); resumeGame(); }
});`,
      },
    ],
    checklists: [
      {
        title: 'ZIP Build, Path Limits & Cover Art QA Checklist',
        tone: 'default',
        items: [
          'Max total zip <= 250MB | Max <= 1,500 files.',
          'Initial load <= 50MB (<= 20MB for mobile homepage).',
          'Relative paths ONLY (never /assets/... leading slash).',
          'Test locally on localhost/127.0.0.1 SDK preview first.',
          "Upload Landscape + Portrait + Square covers + 15–20s video; NO borders, store badges, or text like 'New' / 'Play Now'.",
          'Land directly in fast onboarding/gameplay + English UI, and handle adError/adblock cleanly without freezing.',
        ],
      },
      {
        title: 'Avoid Instant QA Rejection (3 Mandatory Checks)',
        tone: 'warning',
        items: [
          'Always trigger requestAd() directly from a user click/level-end transition and unmute + resume inside BOTH adFinished and adError (unfilled ads fire adError).',
          'Never grant a rewarded-ad bonus inside adError.',
          'Keep page scroll disabled (overflow: hidden) so Space/Arrow keys never scroll the CrazyGames iframe.',
        ],
      },
    ],
    links: [{ label: 'CrazyGames Developer Portal', url: 'https://developer.crazygames.com' }],
    demoUrl: 'https://www.instagram.com/reel/DhIIW9sOlZL/',
    fileTree: [
      'crazygames-html5-game/',
      '├── index.html (with crazygames-sdk-v3.js)',
      '├── game.js (delta-time loop + SDK events)',
      '├── style.css (overflow: hidden)',
      '└── covers/ (landscape, portrait, square + 15-20s clip)',
    ],
    guide: {
      duration: '30 min build',
      prerequisites: ['Free Claude or OpenCode', 'CrazyGames Developer account', 'Local static server'],
      steps: [
        {
          title: 'Step 01 // Build HTML5 Game with Free Claude or OpenCode',
          note: 'Paste the prompt below to generate index.html + game.js with relative paths, responsive controls, and delta-time physics.',
        },
        {
          title: 'Step 02 // Test locally with localhost preview',
          note: 'Verify SDK v3 hooks, mute toggle, and overflow:hidden before zipping.',
          command: 'npx serve .',
        },
        {
          title: 'Step 03 // Register at developer.crazygames.com & Upload ZIP',
          note: 'Upload your zip bundle, title, controls description, 3 cover formats (Landscape, Portrait, Square), and a 15–20s preview clip.',
        },
        {
          title: 'Step 04 // Pass Basic Launch (7–21 Days) → Enable Full Launch Ads',
          note: 'Once Basic Launch metrics pass QA, Full Launch opens global distribution and SDK v3 midgame/rewarded ad revenue share.',
        },
      ],
    },
  },
  {
    id: 'n8n-gym-manager-guide',
    isLatest: true,
    title: 'n8n Gym Manager Automation: Complete 9-Chapter Guide',
    category: 'Project',
    status: 'completed',
    pricingType: 'free',
    priceInr: 0,
    priceUsd: 0,
    version: '9 Chapters',
    updatedAt: 'Dec 20, 2026',
    license: 'Open Playbook (@opskitai)',
    archiveName: 'OpsKitAI-n8n-Gym-Manager-Guide.pdf',
    downloadUrl: '/guides/OpsKitAI-n8n-Gym-Manager-Guide.pdf',
    thumbnailUrl: '/thumbnails/n8n-gym-manager-guide.svg',
    fileSize: '11-Page Ebook',
    summary:
      'Google Sheet, WhatsApp reminders, Razorpay payment tracking, aur daily owner report: ek gym ke liye poora n8n workflow system step by step, plus 9 chapters, copy-paste JS code & client proposal playbook.',
    overview: [
      'Is 9-chapter playbook ka goal simple hai: n8n + Google Sheets + WhatsApp Business Cloud API (+ optional Razorpay Payment Links) ko jodkar ek working Gym Manager Automation build karna aur gym owners ko ₹10,000–₹15,000 setup service ke roop mein demo aur pitch karna.',
      'System 4 clean workflows mein split hai: (1) New Member Entry form → Google Sheet, (2) Daily 9 AM Expiry Reminder via approved WhatsApp Utility template, (3) Razorpay payment_link.paid webhook with HMAC SHA256 verification + idempotency, aur (4) Daily Active/Expired/Pending Owner Report.',
    ],
    stack: ['n8n', 'Google Sheets', 'WhatsApp Cloud API', 'Razorpay Webhooks'],
    highlights: [
      '12-column Google Sheet database schema + 4 live Dashboard tab formulas',
      'Guarded copy-paste JavaScript for month-end dates (31 Jan + 1m = 28 Feb) & idempotency',
      'Razorpay x-razorpay-signature HMAC SHA256 verification + Manual Cash/UPI alternative',
      'Includes 10-minute live demo flow, client proposal template, 12-point go-live checklist & 4-week plan',
    ],
    deliverables: [
      { label: 'Chapters 1–3: Architecture & Sheet Schema', detail: '12 exact column names, plain-text date rules & formulas' },
      { label: 'Chapters 4–7: All 4 n8n Workflows + JS Code', detail: 'Entry, Reminders, Razorpay HMAC & Daily Summary' },
      { label: 'Chapters 8–9: QA, DPDP Privacy & Sales Pitch', detail: '5 edge cases, 10-min demo script & proposal template' },
    ],
    tables: [
      {
        title: 'Chapter 2: n8n Hosting & WhatsApp Sending Options',
        headers: ['Tool / Option', 'Best For', 'Cost & Important Notes'],
        rows: [
          ['n8n Cloud Starter', 'Beginners avoiding server ops', '~€20/mo annual (€24 monthly), 2,500 executions/mo; 14-day free trial'],
          ['n8n Cloud Pro', 'Multi-gym agencies', '~€50/mo annual (€60 monthly), 10,000 executions/mo'],
          ['Self-Hosted Community', 'VPS users', 'Software free + low-cost VPS; backups & updates are your responsibility'],
          ['WhatsApp Cloud API (Official)', 'Official n8n Send Template node', 'Needs Business verification & template approval; ~₹0.115 utility / ₹0.86 marketing (India approx.)'],
          ['BSP (e.g., AiSensy)', 'Easier UI dashboard', 'BSP platform fee may apply on top of Meta rates'],
          ['Unofficial Web Wrappers', 'Not recommended', 'Violates WhatsApp terms and risks number ban'],
        ],
      },
      {
        title: 'Chapter 3: Google Sheet Tab 1 — Members (12 Columns Exact Spelling)',
        headers: ['Column', 'Purpose', 'Updated By'],
        rows: [
          ['member_id', 'Unique ID (e.g., GYM-001)', 'n8n (Workflow 1)'],
          ['name', 'Member full name', 'n8n (Workflow 1)'],
          ['phone', 'Country code + digits, e.g. 919876543210 (no + or spaces)', 'n8n (Workflow 1)'],
          ['plan / plan_months / fee', 'Monthly/Quarterly/Half-yearly/Yearly · 1/3/6/12 · INR', 'n8n (Workflow 1)'],
          ['start_date / expiry_date', 'Plain text YYYY-MM-DD (Format -> Number -> Plain text)', 'n8n (Workflow 1 & 3)'],
          ['payment_status / last_payment_date', 'Pending or Paid · YYYY-MM-DD', 'n8n (Workflow 1 & 3)'],
          ['last_reminder_date', 'Date last WhatsApp reminder sent (YYYY-MM-DD)', 'n8n (Workflow 2)'],
          ['last_payment_ref', '12th column — Razorpay link_id for duplicate webhook idempotency', 'n8n (Workflow 3)'],
        ],
      },
      {
        title: 'Chapter 3: Google Sheet Tab 2 — Dashboard Formulas',
        headers: ['Cell Label', 'Exact Google Sheets Formula (expiry_date=H, payment_status=I)'],
        rows: [
          ['Total members', '=COUNTA(Members!A2:A)'],
          ['Active members', '=SUMPRODUCT((Members!H2:H<>"")*(Members!H2:H>=TEXT(TODAY(),"yyyy-mm-dd")))'],
          ['Expired members', '=SUMPRODUCT((Members!H2:H<>"")*(Members!H2:H<TEXT(TODAY(),"yyyy-mm-dd")))'],
          ['Pending payments', '=COUNTIF(Members!I2:I,"Pending")'],
        ],
      },
      {
        title: 'Chapter 8: Troubleshooting Matrix',
        headers: ['Problem', 'Root Cause', 'Fix'],
        rows: [
          ['WhatsApp "invalid parameter"', 'Template variable order or count mismatch', 'Match {{1}}, {{2}} order exactly & keep fallback values'],
          ['Reminder not sent', 'Phone has +/spaces or missing opt-in consent', 'Normalize phone in Workflow 1 code & verify consent checkbox'],
          ['Schedule did not trigger', 'Workflow inactive or wrong timezone', 'Publish/activate workflow and set Asia/Kolkata timezone'],
          ['Wrong Dashboard / Expiry', 'Dates not Plain text or month-end overflow', 'Set date columns to Plain text YYYY-MM-DD & use addMonths()'],
        ],
      },
      {
        title: '4-Week Execution & Quick Node Reference',
        headers: ['Week / Task', 'n8n Node / Chapters', 'Critical Setting'],
        rows: [
          ['Week 1 · Setup', 'Chapters 2 & 3 (Accounts, Sheet, Meta)', 'Plain text YYYY-MM-DD dates + sample test rows'],
          ['Week 2 · Entry & Remind', 'Form Trigger + Schedule + WhatsApp', 'Production URL bookmarked; Asia/Kolkata 9 AM; Continue on Fail ON'],
          ['Week 3 · Payments & Report', 'Webhook + Crypto HMAC + Daily Report', 'Raw Body ON; payment_link.paid; Error Trigger linked on every flow'],
          ['Week 4 · QA & Pitch', 'Chapters 8 & 9 (Edge cases + 5 gyms)', 'Test 31 Jan, duplicate phone, retry webhook; 10-min live demo'],
        ],
      },
    ],
    prompts: [
      {
        title: 'Sample CSV Test Rows (Chapter 3)',
        badge: 'CSV TEST FIXTURE',
        content: `member_id,name,phone,plan,plan_months,fee,start_date,expiry_date,payment_status,last_payment_date,last_reminder_date
GYM-001,Rohit Kumar,919000000001,Monthly,1,1200,2026-11-01,2026-12-01,Paid,2026-11-01,
GYM-002,Neha Singh,919000000002,Quarterly,3,3000,2026-09-10,2026-12-10,Paid,2026-09-10,
GYM-003,Amit Verma,919000000003,Monthly,1,1200,2026-10-05,2026-11-05,Pending,,`,
      },
      {
        title: 'Workflow 1 Code Node — New Member Entry (Guarded)',
        badge: 'JAVASCRIPT · N8N',
        content: `const planMonths = { 'Monthly': 1, 'Quarterly': 3, 'Half-yearly': 6, 'Yearly': 12 };

function addMonths(isoDate, months) {
  const [y, m, d] = isoDate.split('-').map(Number);
  const total = (m - 1) + months;
  const ny = y + Math.floor(total / 12);
  const nm = total % 12;
  const lastDay = new Date(Date.UTC(ny, nm + 1, 0)).getUTCDate();
  const nd = Math.min(d, lastDay);
  return ny + '-' + String(nm + 1).padStart(2, '0') + '-' + String(nd).padStart(2, '0');
}

return $input.all().map(item => {
  const f = item.json;
  let phone = String(f['Phone'] || '').replace(/\\D/g, '');
  if (phone.length === 10) phone = '91' + phone;
  const months = planMonths[f['Plan']] || 1;
  const fallbackToday = new Date().toLocaleDateString('en-CA', { timeZone: 'Asia/Kolkata' });
  const rawStart = String(f['Start Date'] || fallbackToday).slice(0, 10);
  const start = /^\\d{4}-\\d{2}-\\d{2}$/.test(rawStart) ? rawStart : fallbackToday;
  return {
    json: {
      member_id: 'GYM-' + String(Date.now()).slice(-6),
      name: String(f['Name'] || '').trim(),
      phone: phone,
      plan: f['Plan'],
      plan_months: months,
      fee: Number(f['Fee'] || 0),
      start_date: start,
      expiry_date: addMonths(start, months),
      payment_status: 'Pending'
    }
  };
});`,
      },
      {
        title: 'Workflow 2 Filter Code & Utility Template (Chapter 5)',
        badge: 'JAVASCRIPT · N8N',
        content: `// Approved WhatsApp Utility Template (no discount/offer words):
// "Namaste {{1}}, aapki gym membership {{2}} ko khatam ho rahi hai. Renew karne ke liye gym par aayein ya hamse sampark karein. Dhanyavaad!"

const REMIND_DAYS = [3, 0]; // 3 din pehle aur expiry wale din
const today = new Date().toLocaleDateString('en-CA', { timeZone: 'Asia/Kolkata' });

function toUtc(iso) {
  const [y, m, d] = iso.split('-').map(Number);
  return Date.UTC(y, m - 1, d);
}

return $input.all().filter(item => {
  const r = item.json;
  if (!r.expiry_date || !r.phone) return false;
  if (!/^\\d{4}-\\d{2}-\\d{2}$/.test(String(r.expiry_date))) return false;
  if (r.last_reminder_date === today) return false;
  const daysLeft = Math.round((toUtc(String(r.expiry_date)) - toUtc(today)) / 86400000);
  return REMIND_DAYS.includes(daysLeft);
});`,
      },
      {
        title: 'Workflow 3 Extract & Compute Code — Razorpay Idempotent Update (Chapter 6)',
        badge: 'JAVASCRIPT · N8N',
        content: `// Crypto node (HMAC SHA256 on Raw Body) IF check:
// {{ $json.data === $('Webhook').first().json.headers['x-razorpay-signature'] }}

// Node 1: Extract Payment
const b = $input.first().json.body;
const e = b.payload.payment_link.entity;
return [{ json: {
  event: b.event,
  member_id: e.reference_id,
  link_id: e.id,
  amount_paid: e.amount_paid / 100 // Razorpay sends amount in paise
}}];

// Node 2: Compute Expiry (safe for retries + late first payments)
function addMonths(isoDate, months) {
  const [y, m, d] = isoDate.split('-').map(Number);
  const total = (m - 1) + months;
  const ny = y + Math.floor(total / 12);
  const nm = total % 12;
  const lastDay = new Date(Date.UTC(ny, nm + 1, 0)).getUTCDate();
  const nd = Math.min(d, lastDay);
  return ny + '-' + String(nm + 1).padStart(2, '0') + '-' + String(nd).padStart(2, '0');
}
const row = $input.first().json;
const pay = $('Extract Payment').first().json;
const today = new Date().toLocaleDateString('en-CA', { timeZone: 'Asia/Kolkata' });

if (row.last_payment_ref === pay.link_id) return []; // Idempotency guard

const firstPayment = !row.last_payment_date;
const base = row.expiry_date > today ? row.expiry_date : today;
const newExpiry = (firstPayment && row.expiry_date >= today)
  ? row.expiry_date
  : addMonths(base, Number(row.plan_months || 1));

return [{ json: {
  member_id: row.member_id,
  payment_status: 'Paid',
  last_payment_date: today,
  expiry_date: newExpiry,
  last_payment_ref: pay.link_id
}}];`,
      },
      {
        title: 'Workflow 4 Daily Report Code (Chapter 7)',
        badge: 'JAVASCRIPT · N8N',
        content: `const today = new Date().toLocaleDateString('en-CA', { timeZone: 'Asia/Kolkata' });
const rows = $input.all().map(i => i.json).filter(r => r.member_id);

const active = rows.filter(r => r.expiry_date && r.expiry_date >= today);
const expired = rows.filter(r => r.expiry_date && r.expiry_date < today);
const pending = rows.filter(r => r.payment_status === 'Pending');
const names = list => list.length ? list.map(r => r.name).join(', ') : 'Koi nahi';

const text = 'Gym report ' + today + '\\n' +
  'Active members: ' + active.length + '\\n' +
  'Expired memberships: ' + expired.length + ' (' + names(expired) + ')\\n' +
  'Pending payments: ' + pending.length + ' (' + names(pending) + ')';

return [{ json: { date: today, active: active.length, expired: expired.length, pending: pending.length, text } }];`,
      },
      {
        title: 'Client Proposal Template (Chapter 9)',
        badge: 'COPY-PASTE PROPOSAL',
        content: `Prepared by: @opskitAI | Client: [Gym ka naam]
Scope: 1) Naye member ki entry Google Sheet mein apne aap 2) Expiry se pehle WhatsApp reminder (approved template) 3) Payment hone par status update 4) Roz ki report (active, expired, pending payments)
Shamil nahi hai: website, mobile app, biometric/attendance machine integration, ya kuch bhi jo upar list mein nahi hai.
Setup fee: ₹[amount], ek baar | Delivery time: [X] din (client accounts & Meta approval ready hone par)
Client ki zimmedari: WhatsApp Business verification, purane members data, test number | Running costs: client accounts par alag se
Support: Setup ke baad [X] din tak free bug fixes.`,
      },
    ],
    checklists: [
      {
        title: 'Final 12-Point Go-Live Checklist',
        tone: 'default',
        items: [
          'n8n Cloud / self-hosted VPS ready & Error Trigger workflow linked to every production flow.',
          'Members tab (12 cols incl. last_payment_ref) + Dashboard tab with Plain text YYYY-MM-DD dates ready.',
          'Workflow 1 duplicate phone test pass + consent checkbox added on registration form.',
          'WhatsApp Utility template approved & tested (exact {{1}}, {{2}} order) + Asia/Kolkata timezone active.',
          'Workflow 3 Razorpay HMAC SHA256 signature & idempotency verified (or Raasta B manual payment form).',
          'Workflow 4 counts manually verified against Dashboard + client received account ownership & handover doc.',
        ],
      },
      {
        title: 'Data Privacy, Consent & Common Mistakes (DPDP Act 2023)',
        tone: 'warning',
        items: [
          'Keep the Google Sheet in the gym owner account with public link sharing OFF; never store ID proofs or health records.',
          'Collect explicit WhatsApp opt-in consent and remove opt-out numbers immediately (DPDP Act 2023 compliance).',
          'Never test on real members—test 31 Jan join date, duplicate phone, expired renewal, webhook retry, and blank phone rows on a dummy sheet first.',
        ],
      },
    ],
    demoUrl: 'https://www.instagram.com/reel/DhKmwzeO4Ll/',
    fileTree: [
      'n8n-gym-manager/',
      '├── 1-new-member-entry.json (Form Trigger -> Code -> Sheets)',
      '├── 2-expiry-reminder.json (Schedule -> Sheets -> Code -> WhatsApp -> Sheets)',
      '├── 3-payment-update.json (Webhook -> Crypto HMAC -> IF -> Code -> Sheets)',
      '├── 4-daily-report.json (Schedule -> Sheets -> Code -> Gmail/WhatsApp)',
      '└── gym-manager-sheet-template.csv',
    ],
    guide: {
      duration: '4-week blueprint',
      prerequisites: ['n8n Cloud or Community VPS', 'Google Account (client-owned)', 'WhatsApp Business Cloud API', 'Optional: Razorpay Payment Links'],
      steps: [
        {
          title: 'Chapter 3: Design the Google Sheet (Members + Dashboard)',
          note: 'Create 12 columns in Members tab (member_id through last_payment_ref), format date columns as Plain Text (YYYY-MM-DD), and add the 4 Dashboard formulas.',
        },
        {
          title: 'Chapter 4: Build Workflow 1 (New Member Entry)',
          note: 'Form Trigger -> Code (phone normalization + addMonths) -> Google Sheets Append or Update Row matching on phone. Bookmark Production URL at front desk.',
        },
        {
          title: 'Chapter 5: Build Workflow 2 (Daily 9 AM Expiry Reminder)',
          note: 'Schedule Trigger (Asia/Kolkata) -> Get Rows -> Filter Code (REMIND_DAYS = [3, 0]) -> WhatsApp Send Template (Continue on Fail ON) -> Update last_reminder_date.',
        },
        {
          title: 'Chapter 6: Build Workflow 3 (Razorpay Payment Update + HMAC)',
          note: 'Webhook (POST, Raw Body ON) -> Crypto HMAC SHA256 check -> IF payment_link.paid -> Extract + Get Row -> Compute Expiry with idempotency check -> Update Row.',
        },
        {
          title: 'Chapter 7–9: Daily Owner Report, Error Trigger & Client Pitch',
          note: 'Schedule 8 AM/9 PM report to Gmail/WhatsApp, attach an Error Trigger workflow to every flow, test the 5 edge cases, and run the 10-minute live demo.',
        },
      ],
    },
  },
  {
    id: 'holiday-web-cards-guide',
    title: 'Animated Christmas & New Year Cards: Rs 15,000 Playbook',
    category: 'Guide',
    status: 'completed',
    pricingType: 'free',
    priceInr: 0,
    priceUsd: 0,
    version: '4-Day Guide',
    updatedAt: 'Dec 21, 2026',
    license: 'Open Playbook (@opskitai)',
    archiveName: 'OpsKitAI-Holiday-Web-Cards-Guide.pdf',
    downloadUrl: '/guides/OpsKitAI-Holiday-Web-Cards-Guide.pdf',
    thumbnailUrl: '/thumbnails/holiday-web-cards-guide.svg',
    fileSize: '3-Page Playbook',
    summary:
      'Build a custom animated Holiday Web Card (live Canvas snowfall, glowing lights, tap-to-open reveal, Web Audio chime & custom URL params) in Free Claude, host free forever, and list on Fiverr & Upwork.',
    overview: [
      'Foreign buyers gladly pay $15–$45 for personalized interactive HTTPS greeting cards instead of flat static JPGs. You generate one clean single-file index.html in Claude Free, deploy via Vercel Drop or Netlify Drop in 30 seconds, and deliver custom URLs or dedicated slugs.',
      'Includes the exact XSS-safe URLSearchParams prompt, 3 free hosting flows, Fiverr 78/80-character title + 5 search tags + gig description, Upwork $25 pitch, and 5-minute fulfillment SOP.',
    ],
    stack: ['HTML5 Canvas', 'Web Audio API', 'Claude Free', 'Vercel / Netlify Drop'],
    highlights: [
      'Zero external assets or npm packages — single standalone index.html',
      'Safe URL parameter customization (?name=, ?from=, ?msg=, ?theme=xmas|ny) via .textContent',
      'Verified Fiverr character limits, 3 pricing tiers ($15/$25/$45), and Upwork proposal script',
    ],
    deliverables: [
      { label: 'Engineered Claude.ai Free Prompt', detail: 'Snowfall canvas, lights, Web Audio bell & safe URL params' },
      { label: '3 Zero-Server Deploy Options', detail: 'Vercel Drop, Netlify Drop & GitHub + Vercel' },
      { label: 'Fiverr & Upwork Listing Blueprint', detail: '78-char title, 5 tags, description & $25 pitch' },
    ],
    tables: [
      {
        title: 'Free Hosting Options (30-Second Deploy)',
        headers: ['Free Host', 'Exact Steps', 'Critical Rule'],
        rows: [
          ['Vercel Drop (vercel.com/drop)', 'Drop holiday-card/ folder -> copy https://*.vercel.app', 'Click Claim Project & sign in—unclaimed drops auto-expire!'],
          ['Netlify Drop (app.netlify.com/drop)', 'Drop holiday-card/ folder -> copy https://*.netlify.app', 'Click Claim Project on free Netlify account to keep live'],
          ['GitHub + Vercel (vercel.com/new)', 'Push index.html -> Import -> leave Build/Output blank', 'Best for custom domains & clean updates across orders'],
        ],
      },
      {
        title: 'Fiverr Package Tiers & Work Time',
        headers: ['Package Tier', 'Fiverr Price', 'What Buyer Gets', 'Work Time'],
        rows: [
          ['Basic', '$15 (~₹1,250)', '1 animated Holiday Web Card link + recipient name & custom wish (24h)', '2–3 min'],
          ['Standard (Target)', '$25 (~₹2,100)', 'Clean private URL (no query text) + theme choice (Xmas/NY) + chime + QR PNG', '5–8 min'],
          ['Premium (Business)', '$45 (~₹3,750)', 'Brand logo + custom palette + up to 10 personalized client/team links', '15–20 min'],
        ],
      },
    ],
    prompts: [
      {
        title: 'Step 1: Copy-Paste Prompt for Claude.ai (Free Plan)',
        badge: 'CLAUDE.AI',
        content: `Build a complete, standalone single-file HTML5 + CSS + Vanilla JS animated Christmas & New Year greeting card webpage in one index.html file (zero external assets or npm packages).
Requirements:
1. Visuals: Deep winter night sky background (#071022 to #111D3B), smooth HTML5 Canvas snowfall (70 snowflakes with subtle wind drift), top string of twinkling multicolor fairy lights (red, gold, emerald, blue), and a luxury glassmorphism envelope / gift card in the center.
2. Interaction: On load show a closed festive card ("Tap to Open Your Holiday Surprise"). Clicking opens it with smooth spring CSS transition, reveals the personalized wish, and plays a soft gentle holiday bell melody using pure Web Audio API (plus a Mute/Unmute toggle).
3. Dynamic Buyer Customization via URL parameters: Read ?name=, ?from=, ?msg=, and ?theme=xmas|ny via URLSearchParams. Safely render values with .textContent ONLY (never innerHTML). Defaults: name="Sarah & Family", from="David", msg="Wishing you warmth, joy, and bright beginnings!", theme="xmas".
4. Mobile Polish: Use min-height: 100dvh, responsive typography, and a clean bottom "Replay" button. Export all code cleanly inside a single index.html.`,
      },
      {
        title: 'Fiverr Gig Setup, Description & Upwork Pitch',
        badge: 'READY TO PASTE',
        content: `GIG TITLE (78/80 chars including "I will "):
create a custom animated christmas and new year web card with your name

CATEGORY: Graphics & Design -> Invitation Design (or Web Programming -> Landing Pages)
5 SEARCH TAGS (all <= 20 chars):
1. christmas card | 2. animated ecard | 3. holiday greeting | 4. new year card | 5. custom web card

--- FIVERR DESCRIPTION ---
Want to send a Christmas or New Year greeting that stands out from boring static images?
I will create a custom interactive holiday web card hosted live on a fast HTTPS link—playable on any phone or desktop browser without downloading any app.

What your animated card includes:
- Falling snow & glowing holiday lights animation
- Tap-to-open gift card reveal with gentle festive chime (mute toggle included)
- Your recipient's exact name, personal message, and sender sign-off
- Optional QR code PNG (Standard/Premium) for printed cards, emails, or WhatsApp

Send me: 1) Recipient Name(s) 2) Short Message 3) Sender Name 4) Christmas or New Year theme.
Order now and share a magical digital greeting in 24 hours!

--- UPWORK FIXED-PRICE PITCH ($25 MILESTONE) ---
Hi [Name], I saw you need a custom digital Christmas / New Year card. Instead of a flat PDF, I build fast interactive holiday web cards (live snow, glowing lights, tap-to-open reveal, mobile-first HTTPS link + shareable QR code). Reply with recipient name + message and I can share a live interactive preview link today!`,
      },
    ],
    checklists: [
      {
        title: '4 Mandatory Rules to Avoid Account Issues & Refunds',
        tone: 'warning',
        items: [
          'Always Click "Claim Project": Unclaimed Vercel Drop / Netlify Drop URLs auto-expire.',
          'Use .textContent Only (Never innerHTML) when reading URLSearchParams to prevent XSS.',
          'Never fake autoplay audio: keep the Web Audio chime inside the "Open Your Card" click handler.',
          'Always encode ampersands (& -> %26 via encodeURIComponent()) or hardcode buyer text on Standard/Premium tiers.',
        ],
      },
      {
        title: '30-Minute Launch Checklist',
        tone: 'default',
        items: [
          'Run the Step 1 prompt in claude.ai and download index.html into holiday-card/.',
          'Drag & drop onto vercel.com/drop or app.netlify.com/drop and click Claim Project.',
          'Record a 10–15s phone video tapping "Open Your Card" for your Fiverr Gig Video.',
          'Publish Fiverr Gig ($15 / $25 / $45) + send 5 tailored Upwork proposals with your live demo link.',
          'Test every delivered buyer link on mobile Safari/Chrome + include a scannable QR PNG.',
        ],
      },
    ],
    links: [
      { label: 'Claude.ai', url: 'https://claude.ai' },
      { label: 'Vercel Drop', url: 'https://vercel.com/drop' },
      { label: 'Netlify Drop', url: 'https://app.netlify.com/drop' },
    ],
    demoUrl: 'https://www.instagram.com/reel/DhNNzSWOIMl/',
    fileTree: [
      'holiday-card/',
      '└── index.html (Canvas snow + Web Audio chime + URLSearchParams)',
    ],
    guide: {
      duration: '30 min launch',
      prerequisites: ['Free Claude.ai account', 'Free Vercel or Netlify account', 'Fiverr / Upwork seller profile'],
      steps: [
        {
          title: 'Step 1: Generate index.html inside Claude.ai Free',
          note: 'Paste the Step 1 prompt and click Download inside Claude Artifacts (save inside a holiday-card/ folder).',
        },
        {
          title: 'Step 2: Host live in 30 seconds & Claim Project',
          note: 'Drag & drop holiday-card/ on vercel.com/drop or app.netlify.com/drop and click Claim Project so the URL never expires.',
        },
        {
          title: 'Step 3: Publish Fiverr Gig & Upwork Proposals',
          note: 'Use the 78-char title, 5 SEO tags, and $15 / $25 / $45 tiers (remember Fiverr takes 20% fee, so $25 nets ~₹1,680).',
        },
        {
          title: 'Step 4: 5-Minute Order Fulfillment SOP',
          note: 'Collect recipient, message, sender & theme -> deploy query URL (Basic) or clean slug (Standard/Premium) -> check on mobile + send QR PNG.',
        },
      ],
    },
  },
  {
    id: 'opensky-windows-guide',
    title: 'Skydive for Windows (Opensky): 100% Free Setup',
    category: 'Github',
    status: 'completed',
    pricingType: 'free',
    priceInr: 0,
    priceUsd: 0,
    version: 'v0.8.0+',
    updatedAt: 'Dec 2026',
    license: 'MIT Open Source (@opskitai Guide)',
    archiveName: 'OpsKitAI-Windows-OpenSky-Guide.pdf',
    downloadUrl: '/guides/OpsKitAI-Windows-OpenSky-Guide.pdf',
    thumbnailUrl: '/thumbnails/opensky-windows-guide.svg',
    fileSize: '2-Page Playbook',
    summary:
      'Open-source Hindi + English voice & screen agent for Windows 10/11 (Opensky). Control Chrome, YouTube & desktop apps via Gemini Live, OpenAI, DeepSeek, or offline Ollama—API keys stay encrypted locally.',
    overview: [
      'OpenAI Skydive is macOS-only and gated behind ChatGPT Pro (~₹9,000/mo). Opensky is a signed native Windows x64 open-source alternative supporting both Hindi/Hinglish and English voice commands via local Whisper.',
      'Test desktop commands immediately with "Skip for now", or connect Gemini Live, OpenAI, OpenRouter, DeepSeek, or 100% offline Ollama inside encrypted local Windows storage.',
    ],
    stack: ['Windows 10/11', 'Opensky', 'Local Whisper', 'Ollama / Gemini Live'],
    highlights: [
      'Signed Windows x64 Setup.exe & portable .zip from GitHub Releases',
      'Local Hindi, Hinglish & English Whisper commands run deterministically at ₹0 cost',
      'Optional 100% offline mode using Ollama qwen3-vl:2b-instruct + deepseek-r1',
    ],
    deliverables: [
      { label: 'Signed GitHub Release Guide', detail: 'Avoid fake clones — official saadkamal/opensky link' },
      { label: 'Offline Ollama PowerShell Commands', detail: 'Pull vision + reasoning models on localhost:11434' },
      { label: 'Hindi / English Test Commands', detail: 'Ready-to-speak desktop & Chrome triggers' },
    ],
    tables: [
      {
        title: 'OpenAI Skydive vs Opensky (Windows)',
        headers: ['Capability', 'OpenAI Skydive', 'Opensky (Windows Alternative)'],
        rows: [
          ['Windows Support', 'macOS-only (no Windows release yet)', 'Native signed Windows x64 Setup.exe & .zip (Windows 10/11)'],
          ['Price & Lock-In', 'ChatGPT Pro / Business (~₹9,000/mo)', '100% Free & Open Source (MIT License)'],
          ['AI Connections', 'Locked to OpenAI proprietary models', 'Gemini Live, OpenAI, OpenRouter, DeepSeek & offline Ollama'],
          ['Voice & Privacy', 'Cloud-streamed OpenAI voice pipeline', 'Hindi + English local Whisper + encrypted local API key store'],
        ],
      },
    ],
    prompts: [
      {
        title: '100% Offline Setup (Ollama + Vision) & Test Voice Commands',
        badge: 'WINDOWS POWERSHELL',
        content: `# 1. Install Ollama for Windows from https://ollama.com/download
# 2. Pull local vision + reasoning models for screen control
ollama pull qwen3-vl:2b-instruct
ollama pull deepseek-r1

# 3. Point Opensky -> Settings -> Connection -> Ollama
# Endpoint: http://localhost:11434

# Local fast voice commands to test (zero cloud cost):
"Chrome mein YouTube khol do"
"Open Chrome and search latest AI workflow tools"
"Scroll down on this page and open the top result"`,
      },
    ],
    checklists: [
      {
        title: 'Mandatory Windows Safety & Verification Rules',
        tone: 'warning',
        items: [
          "Never download 'Skydive for Windows' from random domains—only use https://github.com/saadkamal/opensky/releases/latest.",
          'Test your first voice commands inside safe tabs (YouTube, Notepad, File Explorer) rather than banking or admin PowerShell windows.',
          'For Hinglish/Hindi voice recognition, set Preferences -> Language to Auto or Hindi.',
        ],
      },
    ],
    links: [
      { label: 'Opensky GitHub Repo', url: 'https://github.com/saadkamal/opensky' },
      { label: 'Signed Windows Releases', url: 'https://github.com/saadkamal/opensky/releases/latest' },
      { label: 'Ollama for Windows', url: 'https://ollama.com/download' },
    ],
    demoUrl: 'https://www.instagram.com/reel/DhFhNapuYXY/',
    fileTree: [
      'Opensky-Windows/',
      '├── Opensky-Setup-x64.exe (Signed Release)',
      '├── Settings -> Connection (Gemini Live / OpenAI / Ollama)',
      '└── Preferences -> Language (Auto / Hindi)',
    ],
    guide: {
      duration: '5 min setup',
      prerequisites: ['Windows 10 or 11 (x64)', 'Microphone', 'Optional: Ollama or Gemini Live API key'],
      steps: [
        {
          title: 'Step 01 // Download Signed Windows x64 Setup.exe',
          note: 'Open github.com/saadkamal/opensky/releases/latest, grab the signed Setup.exe (or portable .zip), and run the installer.',
        },
        {
          title: 'Step 02 // Launch & Test Hindi / English Local Voice',
          note: "Click 'Skip for now' on startup to test local Whisper desktop triggers immediately (open Chrome/YouTube, scroll).",
        },
        {
          title: 'Step 03 // Connect Gemini Live, OpenAI, DeepSeek or Ollama',
          note: 'Open Settings -> Connection and add a cloud key or point to local Ollama (http://localhost:11434).',
          command: 'ollama pull qwen3-vl:2b-instruct && ollama pull deepseek-r1',
        },
        {
          title: 'Step 04 // Verify Encrypted Local Key Storage',
          note: 'Keys remain encrypted in local Windows storage—never synced externally. Switch between Cloud & Offline anytime.',
        },
      ],
    },
  },
  {
    id: 'meta-muse-1b-tokens-guide',
    title: 'Meta Muse AI: 1B Lifetime Tokens + 4 Invite Codes',
    category: 'Resources',
    status: 'completed',
    pricingType: 'free',
    priceInr: 0,
    priceUsd: 0,
    version: '48h Window',
    updatedAt: 'Dec 2026',
    license: 'Official Activation Guide (@opskitai)',
    archiveName: 'OpsKitAI-Meta-Muse-1B-Tokens-Guide.pdf',
    downloadUrl: '/guides/OpsKitAI-Meta-Muse-1B-Tokens-Guide.pdf',
    thumbnailUrl: '/thumbnails/meta-muse-1b-tokens-guide.svg',
    fileSize: '2-Page Playbook',
    summary:
      'Step-by-step official activation guide to claim 1,000,000,000 lifetime Muse AI tokens for free—plus 4 ready-to-try invite codes inside your strict 48-hour signup window.',
    overview: [
      'Instead of 30-day $5 API trials requiring a credit card, Meta Muse AI gives new accounts 1,000,000,000 lifetime tokens inside an autonomous cloud VM agent when redeemed with a valid invite code within 48 hours of signup.',
      'Try the 4 invite codes in order (O5MALV -> RHH1TN -> BMEXTU -> SNV6H7) inside Settings -> General -> Usage -> Redeem Invite Code, then test with the included deep-research workflow prompt.',
    ],
    stack: ['Meta Muse AI', 'Cloud VM Agent', 'No Credit Card', '1B Tokens'],
    highlights: [
      '4 invite codes included (try in order if a referral cap is reached)',
      'Zero credit card required — tokens do not expire once credited',
      'Includes troubleshooting fixes & first autonomous agent prompt',
    ],
    deliverables: [
      { label: '4 Invite Redeem Codes', detail: 'O5MALV, RHH1TN, BMEXTU, SNV6H7' },
      { label: 'Web & Mobile Redeem Path', detail: 'Exact Settings menu path within 48h window' },
      { label: 'First Agent Workflow Prompt', detail: 'Deep research + rollout plan inside Muse VM' },
    ],
    tables: [
      {
        title: 'Standard API Trials vs Meta Muse AI Invite Grant',
        headers: ['Feature', 'Standard API Trials', 'Muse AI (With Invite Code)'],
        rows: [
          ['Token Expiry', '30-day hard cutoff', 'Lifetime tokens once credited (never expire)'],
          ['Free Credit Pool', 'Small starter tier ($5–$10 cap)', '1,000,000,000 Muse tokens (₹0 cost)'],
          ['Agent Capabilities', 'Single-turn chat completions', 'Autonomous cloud VM agent (browse, research, tasks)'],
          ['Unlock Requirement', 'Credit card billing setup', 'New account + valid invite code within 48 hours'],
        ],
      },
    ],
    prompts: [
      {
        title: '4 Muse AI Redeem Codes (Try in Order)',
        badge: 'REDEEM < 48 HOURS',
        content: `1- O5MALV
2- RHH1TN
3- BMEXTU
4- SNV6H7

Official Signup Portal : https://muse.ai/join (or https://muse.meta.com)
Strict Time Limit      : Must redeem within 48 hours of creating account`,
      },
      {
        title: 'First Workflow Prompt (After 1B Tokens Unlock)',
        badge: 'MUSE AI WORKSPACE',
        content: `Research the top 5 AI workflow tools launched this month, compare pricing, free tiers, and setup time in a clean structured table, draft a 3-step rollout plan for a solo creator, and save the summary so I can review it in one glance.`,
      },
    ],
    checklists: [
      {
        title: 'Troubleshooting & 48-Hour Account Safety Rules',
        tone: 'warning',
        items: [
          'Redeem strictly within 48 hours of creating your account—the invite code option disappears once 48h pass.',
          'Code cap reached -> try all 4 codes in order (O5MALV -> RHH1TN -> BMEXTU -> SNV6H7).',
          'Only sign in through https://muse.ai/join, https://muse.meta.com, or official App Store/Play Store apps—never install third-party APKs.',
        ],
      },
    ],
    links: [
      { label: 'Muse AI Join Portal', url: 'https://muse.ai/join' },
      { label: 'Meta Muse Portal', url: 'https://muse.meta.com' },
    ],
    demoUrl: 'https://www.instagram.com/reel/DhC2b4iOwwo/',
    fileTree: [
      'Meta-Muse-Activation/',
      '├── 1-Signup: https://muse.ai/join',
      '├── 2-Path: Settings -> General -> Usage -> Redeem Invite Code',
      '└── 3-Codes: O5MALV | RHH1TN | BMEXTU | SNV6H7',
    ],
    guide: {
      duration: '3 min claim',
      prerequisites: ['New Meta / Email account', 'Redeem within 48 hours of signup'],
      steps: [
        {
          title: 'Step 01 // Create Official Muse AI Account',
          note: 'Open https://muse.ai/join (or https://muse.meta.com) and sign up with your email or Meta login.',
        },
        {
          title: 'Step 02 // Navigate to Redeem Invite Code',
          note: 'Web: Settings -> General -> Usage -> Redeem Invite Code. Mobile App: Settings -> Redeem Token (or Invite Code).',
        },
        {
          title: 'Step 03 // Paste One of the 4 Invite Codes (<48h)',
          note: 'Try O5MALV first; if it hits its referral slot cap, try RHH1TN, BMEXTU, or SNV6H7.',
        },
        {
          title: 'Step 04 // Confirm 1,000,000,000 Lifetime Tokens',
          note: 'Check Settings -> Usage to confirm 1B tokens are credited, then paste the workflow prompt to test your cloud VM agent.',
        },
      ],
    },
  },
  {
    id: 'freefall-macos-guide',
    title: 'Freefall: Open-Source macOS Voice & Screen Agent',
    category: 'Github',
    status: 'completed',
    pricingType: 'free',
    priceInr: 0,
    priceUsd: 0,
    version: 'MIT · Swift 6',
    updatedAt: 'Dec 2026',
    license: 'MIT Open Source (@opskitai Guide)',
    archiveName: 'OpsKitAI-Freefall-Skydive-Guide.pdf',
    downloadUrl: '/guides/OpsKitAI-Freefall-Skydive-Guide.pdf',
    thumbnailUrl: '/thumbnails/freefall-macos-guide.svg',
    fileSize: '2-Page Playbook',
    summary:
      'Open-source macOS alternative to ₹9,000/mo OpenAI Skydive: talk or type commands so AI sees your live screen and acts—using local Ollama or Claude/Gemini/OpenAI with dry-run safety defaults.',
    overview: [
      'Freefall (github.com/walidboulanouar/freefall) pairs a native Swift 6 menu-bar app with a Python brain and MCP server for Claude Code, Codex, and Cursor.',
      'Unlike closed cloud pipelines, Freefall runs CLI commands in dry-run preview mode by default, pauses on send/delete/pay actions, and aborts instantly when you press Esc twice.',
    ],
    stack: ['macOS 14+', 'Swift 6', 'Python 3.11+', 'Ollama / MCP'],
    highlights: [
      'Dry-run default + local code guardrails + double-Esc emergency kill',
      'Supports local Ollama/LM Studio/vLLM at ₹0 or cloud Claude/Gemini/OpenAI/OpenRouter',
      'Built-in MCP server connects straight into Claude Code, Codex & Cursor',
    ],
    deliverables: [
      { label: 'Official Terminal Quickstart Block', detail: 'xcode-select + make app + make doctor + make demo' },
      { label: 'Manual Python Venv Option', detail: 'CLI-only / brain-only install without Swift GUI' },
      { label: 'No-Coding Claude Code Install Prompt', detail: 'Verifies deps and System Settings permissions' },
    ],
    tables: [
      {
        title: 'OpenAI Skydive vs Freefall (Open Source)',
        headers: ['Capability', 'OpenAI Skydive', 'Freefall (Open Source)'],
        rows: [
          ['Price & Access', 'ChatGPT Pro paywall (~₹9,000/mo)', '100% Free & Open Source (MIT License)'],
          ['AI Models', 'Locked to OpenAI models', 'Local (Ollama, LM Studio, vLLM) or Cloud (Claude, Gemini, OpenAI, OpenRouter)'],
          ['Safety Defaults', 'Cloud prompt guardrails', 'Dry-run default + local code checks (send/delete/pay) + double-Esc kill'],
          ['Developer Control', 'Closed ChatGPT macOS binary', 'Swift 6 menu-bar app + Python brain + MCP server (Claude Code, Codex, Cursor)'],
        ],
      },
    ],
    prompts: [
      {
        title: 'Copy-Paste Terminal Quickstart (macOS 14+)',
        badge: 'MACOS TERMINAL',
        content: `# 1. Prerequisites & clone repo (Python 3.11+ required)
xcode-select --install
git clone https://github.com/walidboulanouar/freefall.git && cd freefall

# 2. Build Swift app + Python brain (.venv) & verify
make app && make doctor && make demo

# 3. Launch app (grant Screen Recording, Accessibility, Mic)
open app/build/Freefall.app

# Optional: Manual Python brain without Swift app
# python3 -m venv .venv && source .venv/bin/activate
# pip install -e ".[dev]"   # or ".[dev,voice]"`,
      },
      {
        title: 'No-Coding Install Prompt (Claude Code / Codex)',
        badge: 'CLAUDE CODE / CODEX',
        content: `Clone https://github.com/walidboulanouar/freefall into ~/freefall and read Makefile + README first. Verify macOS 14+, Python 3.11+, and Xcode Command Line Tools. Run \`make app\` and \`make doctor\`, stop on any missing dependency, and list the exact System Settings permissions needed before opening \`app/build/Freefall.app\`.`,
      },
    ],
    checklists: [
      {
        title: 'Mandatory Safety & Sanity Checklist',
        tone: 'warning',
        items: [
          'Never test live screen control inside logged-in banking, production shells, or destructive delete dialogs—start with make demo or dry-run.',
          'CLI runs in dry-run preview mode by default; only opt into live clicks with freefall --live (Esc twice aborts immediately).',
          'macOS OS updates may require re-toggling Screen Recording, Accessibility, and Input Monitoring permissions.',
        ],
      },
    ],
    links: [
      { label: 'Freefall GitHub Repo', url: 'https://github.com/walidboulanouar/freefall' },
      { label: 'Freefall Official Site', url: 'https://freefall.site' },
    ],
    demoUrl: 'https://www.instagram.com/reel/DhAVG_AuQj7/',
    fileTree: [
      'freefall/',
      '├── app/ (Swift 6 Menu-Bar App)',
      '├── brain/ (Python 3.11+ Screen Agent & MCP Server)',
      '└── Makefile (make app / make doctor / make demo / make brain-only)',
    ],
    guide: {
      duration: '6 min setup',
      prerequisites: ['macOS 14+ (Apple Silicon recommended)', 'Xcode Command Line Tools', 'Python 3.11+ (or uv)'],
      steps: [
        {
          title: 'Step 01 // Install Command Line Tools & Clone Repo',
          note: 'Full Xcode is not required—Apple Command Line Tools + Python 3.11+ are enough.',
          command: 'xcode-select --install && git clone https://github.com/walidboulanouar/freefall.git && cd freefall',
        },
        {
          title: 'Step 02 // Build Swift Menu-Bar App + Python Brain (.venv)',
          note: 'Use `make brain-only` instead if you only want the CLI without the Swift GUI.',
          command: 'make app && make doctor && make demo',
        },
        {
          title: 'Step 03 // Launch Freefall.app & Enable macOS Privacy Scopes',
          note: 'Approve Screen Recording, Accessibility, and Microphone / Input Monitoring in System Settings.',
          command: 'open app/build/Freefall.app',
        },
        {
          title: 'Step 04 // Pick Ollama (Free Local) or Cloud API Key',
          note: 'Run offline on Apple Silicon with Ollama/LM Studio/vLLM, or connect Claude/Gemini/OpenAI/OpenRouter.',
        },
      ],
    },
  },
  {
    id: 'claude-day-trader-guide',
    title: 'Claude Day-Trader Skill + 10,000x Time Machine',
    category: 'Github',
    status: 'completed',
    pricingType: 'free',
    priceInr: 0,
    priceUsd: 0,
    version: '11 Skills',
    updatedAt: 'Dec 2026',
    license: 'MIT Open Source · Educational Only',
    archiveName: 'OpsKitAI-Claude-Day-Trader-Guide.pdf',
    downloadUrl: '/guides/OpsKitAI-Claude-Day-Trader-Guide.pdf',
    thumbnailUrl: '/thumbnails/claude-day-trader-guide.svg',
    fileSize: '2-Page Playbook',
    summary:
      'Install the open-source 11-skill AI trading desk into Claude Code with zero paid API keys and zero signups. Scan charts & news via free public feeds, then replay any setup 10,000 times before risking capital.',
    overview: [
      'Instead of paid market terminals or subscriptions, day-trader-skill wires 11 modular Claude Code skills into free public market feeds (Yahoo Finance, Nasdaq Trader, SEC EDGAR, US House Clerk).',
      'Its /trader-timemachine engine takes your exact entry, stop, and target and replays 10,000 historical 5-minute session paths to measure honest win probability, max drawdown, and expected value—with paper-trading mode locked ON by default.',
    ],
    stack: ['Claude Code', '11 Skills', 'Free Public Feeds', 'Paper Mode'],
    highlights: [
      '1-minute install inside Claude Code via /plugin marketplace or git clone',
      '/trader-timemachine runs 10,000 session replays on 5-minute historical bars',
      'Strict paper-trading default + mandatory risk check + explicit "yes" confirmation',
    ],
    deliverables: [
      { label: '1-Minute Plugin Marketplace Commands', detail: 'Install straight inside Claude Code' },
      { label: '11-Skill Workflow Breakdown', detail: 'Scanner -> News -> Time Machine -> Plan -> Guard' },
      { label: 'Ready-to-Run Desk Prompts', detail: 'Scan, 10,000x stress-test & 1% paper risk check' },
    ],
    tables: [
      {
        title: 'Official GitHub Repo & Free Data Stack',
        headers: ['Component', 'Verified Source / Detail', 'Cost / Auth'],
        rows: [
          ['GitHub Repository', 'https://github.com/Jakeschincariol/day-trader-skill', 'Free · MIT Open Source'],
          ['Free Market Feeds', 'Yahoo Finance, Nasdaq Trader, SEC EDGAR, US House Clerk', 'Zero API Keys · Zero Signups'],
          ['Time Machine Engine', '/trader-timemachine (10,000 replays on 5-min bars)', 'Included in Skill Pack'],
          ['Execution Guardrail', "Paper trading ON by default + risk check + manual 'yes'", 'No Auto-Orders Without Approval'],
        ],
      },
    ],
    prompts: [
      {
        title: '1-Minute Install (Plugin Marketplace / Manual / No-Coding)',
        badge: 'CLAUDE CODE',
        content: `# OPTION A — Install directly inside Claude Code (Recommended):
/plugin marketplace add Jakeschincariol/day-trader-skill
/plugin install day-trader-skill@day-trader-skill

# OPTION B — Manual install (copy skills into ~/.claude/skills/):
git clone https://github.com/Jakeschincariol/day-trader-skill.git

# NO-CODING PROMPT:
"Clone https://github.com/Jakeschincariol/day-trader-skill, install the plugin/skills into my Claude Code environment, verify Python dependencies work, and keep paper-trading mode locked ON."`,
      },
      {
        title: 'Ready-to-Run Desk Prompts (US & Global Tickers)',
        badge: 'PASTE AFTER INSTALL',
        content: `# 1. Run a 4-minute chart + news scan:
/trader-scanner Scan high-volume momentum setups today and cross-check catalysts with /trader-news.

# 2. Stress-test a setup 10,000 times BEFORE risking capital:
/trader-timemachine Test [TICKER e.g. NVDA or RELIANCE.NS] with entry [PRICE], stop [STOP], target [TARGET] across 10,000 session paths and show win probability, max drawdown, and expected value.

# 3. Full desk risk check (Paper Mode):
Run /trader-budget and /trader-risk on this setup using max 1% account risk. Do NOT place any live order.`,
      },
    ],
    checklists: [
      {
        title: 'Educational & Simulation Disclaimer',
        tone: 'warning',
        items: [
          'Educational research & simulation tool only—NOT financial advice.',
          '10,000x Time Machine replays model historical 5-minute volatility and past setup days; they do not guarantee future market performance.',
          'Always keep paper-trading mode enabled while testing.',
        ],
      },
    ],
    links: [{ label: 'day-trader-skill GitHub', url: 'https://github.com/Jakeschincariol/day-trader-skill' }],
    demoUrl: 'https://www.instagram.com/reel/Dg9aF7POrZ_/',
    fileTree: [
      'day-trader-skill/',
      '├── /trader-scanner & /trader-news (Free Feeds)',
      '├── /trader-timemachine (10,000x 5-min Bar Simulator)',
      '├── /trader-entry · /trader-exit · /trader-budget · /trader-risk',
      '└── /trader-broker (Paper Default · Explicit yes Gate)',
    ],
    guide: {
      duration: '1 min install',
      prerequisites: ['Claude Code CLI / Desktop', 'Python 3 (for local skill helpers)'],
      steps: [
        {
          title: 'Step 01 // Install Plugin inside Claude Code',
          note: 'Add the GitHub marketplace and install the 11-skill pack.',
          command: '/plugin marketplace add Jakeschincariol/day-trader-skill && /plugin install day-trader-skill@day-trader-skill',
        },
        {
          title: 'Step 02 // Scan Charts & Catalysts (/trader-scanner + /trader-news)',
          note: 'Scans thousands of Nasdaq/Yahoo tickers plus SEC filings with zero paid feeds.',
        },
        {
          title: 'Step 03 // Replay 10,000 Times (/trader-timemachine)',
          note: 'Stress-test your entry, stop, and target on historical 5-minute bars to inspect win odds and drawdown.',
        },
        {
          title: 'Step 04 // Size & Guard in Paper Mode (/trader-budget, /trader-risk, /trader-broker)',
          note: "Runs in paper-trading mode by default; no order executes without passing risk checks and explicit 'yes'.",
        },
      ],
    },
  },
  {
    id: 'chatgpt-metricool-guide',
    title: 'ChatGPT × Metricool: Proved Connector + Mega Prompt',
    category: 'Prompt',
    status: 'completed',
    pricingType: 'free',
    priceInr: 0,
    priceUsd: 0,
    version: 'Official MCP',
    updatedAt: 'Dec 2026',
    license: 'Open Playbook (@opskitai)',
    archiveName: 'OpsKitAI-ChatGPT-Metricool-Guide.pdf',
    downloadUrl: '/guides/OpsKitAI-ChatGPT-Metricool-Guide.pdf',
    thumbnailUrl: '/thumbnails/chatgpt-metricool-guide.svg',
    fileSize: '2-Page Playbook',
    summary:
      "Link your Instagram Business/Creator profile via Metricool's official MCP connector (https://ai.metricool.com/mcp) so ChatGPT scans real 30-day analytics, finds winning hooks, and builds a 7-day Reels schedule.",
    overview: [
      'Stop opening ChatGPT only to write generic captions without context. Connecting Metricool inside ChatGPT Apps / Connectors lets ChatGPT inspect your actual reach, saves, shares, comments, and peak follower hours.',
      'Includes the verified MCP endpoint, 4-step OAuth & smoke-test setup, and the full 4-step Mega Prompt with a mandatory APPROVE gate before touching Metricool Planner.',
    ],
    stack: ['ChatGPT Apps', 'Metricool MCP', 'OAuth', 'Instagram Reels'],
    highlights: [
      'Zero-code connection via ChatGPT Apps directory or https://ai.metricool.com/mcp',
      'Works on both Free and Paid Metricool plans (IG Business/Creator required)',
      'Built-in APPROVE safety gate so ChatGPT drafts for review before auto-posting',
    ],
    deliverables: [
      { label: 'Official MCP Connector Specs', detail: 'Endpoint URL, directory name & IG requirements' },
      { label: 'Smoke-Test Verification Prompt', detail: 'Confirm connected brands before running planner' },
      { label: '4-Step Strategy Mega Prompt', detail: '30-day scan + 7 hooks + Mon–Sun schedule table' },
    ],
    tables: [
      {
        title: 'Official Connector Details & Prerequisites',
        headers: ['Requirement', 'Verified Value / Setting', 'Notes'],
        rows: [
          ['Official Metricool MCP URL', 'https://ai.metricool.com/mcp', 'Use in ChatGPT Apps / custom connector (not legacy URLs)'],
          ['Verified ChatGPT Directory', "Apps -> Search 'Metricool'", 'Zero-code install inside chatgpt.com web app'],
          ['Metricool Plan', 'Free or Paid Metricool account', 'AI/MCP supported on all plans (standard limits apply)'],
          ['Instagram Account Type', 'Business or Creator (linked to FB Page)', 'Required by Meta API for analytics & auto-scheduling'],
        ],
      },
    ],
    prompts: [
      {
        title: 'Step 4: Smoke-Test Prompt (Run First)',
        badge: 'VERIFY BRIDGE',
        content: `Tell me which brands I have connected to Metricool`,
      },
      {
        title: 'Copy-Paste Proved Working Mega Prompt',
        badge: 'PASTE IN CHATGPT',
        content: `You are my Instagram growth strategist. Use my connected Metricool tools to run this 4-step workflow for my brand [BRAND_NAME]:

1. LIVE PROFILE & ANALYTICS SCAN
- Pull my connected Instagram metrics for the last 30 days (reach, saves, shares, comments, follower growth, and best posting hours).
- Identify my top 3 winning hooks/formats and top 2 drop-off or conversion leaks.

2. NICHE WINNERS & CONTENT ANGLES
- Niche: [YOUR_NICHE] | Target Audience: [WHO_YOU_HELP]
- Using my real winners as the baseline, propose 7 high-retention Reel ideas (Mon–Sun) with strong 0–3s curiosity hooks and Comment-Keyword DM triggers.

3. 7-DAY SCHEDULE TABLE (MON–SUN)
For each day output: Posting Slot (from Metricool best times) | 0–3s Hook | On-Screen Text | 30–45s Script Outline | SEO Caption + 3–5 Hashtags.

4. SAFETY APPROVAL GATE
Present the full 7-day plan for my review FIRST. Do NOT schedule or publish posts to Metricool Planner until I reply 'APPROVE' (and save drafts for review before enabling auto-post).`,
      },
    ],
    checklists: [
      {
        title: 'Auto-Post Guardrails & Troubleshooting',
        tone: 'warning',
        items: [
          'Keep Metricool Planner in draft/review mode until captions, cover crops, and hosted Reel video URLs are verified.',
          'Reels require uploaded/hosted video media in Planner before Auto-Post can publish.',
          "If ChatGPT says 'no brands found', confirm your Instagram is switched from Personal to Business/Creator and linked inside Metricool Brand Connections.",
        ],
      },
    ],
    links: [
      { label: 'ChatGPT Web App', url: 'https://chatgpt.com' },
      { label: 'Metricool', url: 'https://metricool.com' },
    ],
    demoUrl: 'https://www.instagram.com/reel/Dg7fNFvOshU/',
    fileTree: [
      'chatgpt-metricool-mcp/',
      '├── 1-Metricool -> Brand Connections (IG Business/Creator)',
      '├── 2-ChatGPT -> Apps -> Metricool (https://ai.metricool.com/mcp)',
      '└── 3-Prompt -> Smoke Test -> 7-Day Mega Prompt (APPROVE gate)',
    ],
    guide: {
      duration: '4 min setup',
      prerequisites: ['Free or Paid Metricool account', 'Instagram Business/Creator linked to FB Page', 'ChatGPT account'],
      steps: [
        {
          title: 'Step 01 // Link Your Instagram Business / Creator Profile in Metricool',
          note: 'Sign in to Metricool -> Brand Connections -> connect your professional Instagram account so metrics & planner sync.',
        },
        {
          title: 'Step 02 // Open ChatGPT -> Apps / Connectors -> Add Metricool',
          note: "In chatgpt.com, open Apps (or Settings > Apps/Connectors), select Metricool (or paste https://ai.metricool.com/mcp).",
          command: 'https://ai.metricool.com/mcp',
        },
        {
          title: 'Step 03 // Authorize Metricool OAuth Permissions',
          note: 'Sign into Metricool when prompted and click Allow so ChatGPT can read analytics, best posting times & planner.',
        },
        {
          title: 'Step 04 // Run Smoke-Test Prompt Before the Mega Prompt',
          note: "Send 'Tell me which brands I have connected to Metricool' first to verify the live connection, then run the Mega Prompt.",
        },
      ],
    },
  },
  {
    id: 'n8n-clinic-appointment-guide',
    isLatest: true,
    title: 'n8n Clinic & Hospital Appointment Automation: 12-Chapter Guide',
    category: 'Project',
    status: 'completed',
    pricingType: 'free',
    priceInr: 0,
    priceUsd: 0,
    version: '12 Chapters',
    updatedAt: 'Dec 22, 2026',
    license: 'Open Playbook (@opskitai)',
    archiveName: 'OpsKitAI-n8n-Clinic-Appointment-Guide.pdf',
    downloadUrl: '/guides/OpsKitAI-n8n-Clinic-Appointment-Guide.pdf',
    thumbnailUrl: '/thumbnails/n8n-clinic-appointment-guide.svg',
    fileSize: '7-Page Playbook',
    summary:
      'Complete 6-feature clinic & hospital appointment system in n8n + WhatsApp + Google Sheets: QR/WhatsApp booking, live OPD slots & token (A-17), 24h & 2h no-show reminders, PIN-locked Reception Dashboard, Day-7 follow-ups, multi-doctor schedules, Looker Studio report & Rs 15K–30K client playbook.',
    overview: [
      'Ek khaali clinic slot ka matlab hai doctor ka time gaya, fees gayi, aur ek doosra patient jise slot mil sakta tha woh bhi gaya. Yeh 12-chapter blueprint patient booking se lekar post-visit follow-up tak poora workflow WhatsApp Cloud API, n8n aur ek 8-tab Google Sheet se automate karta hai.',
      'System 6 modular features aur ek PIN/key-locked Reception Dashboard (/today, /status, /walkin) par chalta hai—built-in Emergency & Medical Advice Guard, double-booking concurrency lock, multi-doctor leave sync, Looker Studio weekly heatmap, aur DPDP compliance rules ke saath.',
    ],
    stack: ['n8n', 'WhatsApp Cloud API', 'Google Sheets', 'Looker Studio'],
    highlights: [
      'Emergency ("chest pain" / "saans") & zero-medical-advice safety guard before any booking step',
      '8-tab Clinic Appointments Google Sheet schema + live OPD slots & double-booking concurrency lock',
      '24h & 2h Meta Utility reminders (Confirm / Reschedule / Cancel + auto waitlist offer)',
      'PIN/Key-locked Live Reception Dashboard (/today, /status, /walkin), Day-7 follow-ups & Rs 15K–30K sales script',
    ],
    deliverables: [
      { label: 'Ch 01–03: Architecture & 8-Tab Sheet Schema', detail: 'Status lifecycle, cost math & exact plain-text columns' },
      { label: 'Ch 04–09: All 6 Features + 6 JS Code Nodes', detail: 'Guard, Free Slots, Reminders, Dashboard, Follow-ups & Doctors' },
      { label: 'Ch 10–12: Looker Studio, QA Tests & Rs 15K–30K Pitch', detail: '5 mandatory QA cases, DPDP rules & 14-day go-live plan' },
    ],
    tables: [
      {
        title: 'Chapter 2: Tools, Accounts & Monthly Cost Math (~12,000 execs/mo)',
        headers: ['Tool', 'Purpose', 'Pricing / Rule'],
        rows: [
          ['n8n', 'Workflows & Reception Dashboard API', 'Cloud Pro (10,000+ execs) or Self-host VPS (best for health data); ~60 appts/day x 7 msgs ≈ 12k execs/mo'],
          ['WhatsApp Business Platform', 'Booking bot, reminders, follow-ups', 'Utility template ~₹0.145; 24h customer reply window free; no disease/medicine names in templates'],
          ['Google Workspace (Sheets)', '8-tab database, OPD schedules', 'Use clinic Workspace account (never personal Gmail)'],
          ['Reception Dashboard Page', 'Live queue & walk-in screen', 'Free static hosting (Vercel/Netlify/Cloudflare) or n8n Webhook HTML over HTTPS (45s refresh)'],
          ['Razorpay (Optional)', 'Pre-paid consultation fee', 'Per-transaction fee + signed payment_link.paid webhook'],
          ['Looker Studio', 'Owner weekly analytics & heatmap', '100% Free connected to Appointments, Doctors & Feedback tabs (hide patient names)'],
        ],
      },
      {
        title: 'Chapter 3: 8-Tab Google Sheet Schema (Clinic Appointments)',
        headers: ['Tab Name', 'Exact Column Headers (Keep Spelling Fixed)'],
        rows: [
          ['Departments', 'dept_id · name · active (e.g., General, Ortho, Paeds)'],
          ['Doctors', 'doc_id · name · dept_id · phone · slot_min · per_slot · fee · followup_days · active'],
          ['Schedule', 'doc_id · day (Mon..Sat) · start (10:00) · end (14:00) · token_prefix (A)'],
          ['Leaves', 'doc_id · from · to · note (Plain text YYYY-MM-DD)'],
          ['Patients', 'patient_id · phone · name · age · gender · consent · consent_at · visits · last_visit'],
          ['Appointments', 'appt_id · patient_id · phone · doc_id · date · time · token · status · status_at · source · r24 · r2 · reason · followup_date · feedback_sent'],
          ['Feedback', 'appt_id · rating · comment · created_at'],
          ['Settings', 'clinic_name · address_map · reception_phone · owner_phone · review_link · book_days_ahead (7) · dashboard_key'],
        ],
      },
      {
        title: 'Chapter 6 & 8: Meta Utility Reminders & Follow-up Matrix',
        headers: ['Timing / Trigger', 'Template Message & Action'],
        rows: [
          ['24 Hours Before', '"Kal 11:30 AM, Dr. Sharma. Token A-17. Aa rahe hain?" -> [Haan (Confirmed)] · [Time badlo] · [Cancel -> waitlist alert]'],
          ['2 Hours Before', '"Aaj 11:30, Token A-17. Doctor queue time par hai. [Maps]" -> [Pahunch raha hoon] · [Late ho jaunga -> Reception Late tag]'],
          ['Done + 3 Hours', '"Aapka experience kaisa raha?" (1–5 buttons; max 1/60d). 4–5★ -> Google Review link; 1–3★ -> "Kya kami rahi?" + owner alert'],
          ['Follow-up -2 Days', '"Dr. Sharma ne [date] ko follow-up kaha tha. Slot book karein?" -> [Haan, slots dikhao] · [Baad mein]'],
          ['Follow-up Booked', '"Next appointment: Sat 26 Dec · 11:30 AM · Token A-09" -> auto-clears from follow-up due list'],
          ['Follow-up +2 Days', '1 final reminder; then transferred to Reception Follow-ups Due call tab'],
        ],
      },
      {
        title: 'Chapter 11: Mandatory Pre-Launch QA Test Matrix',
        headers: ['Test Case', 'Expected Pass Behavior'],
        rows: [
          ['Send "chest pain hai"', 'Fixed 108/hospital emergency reply + reception staff alert; booking blocked'],
          ['Send "kaunsi dawai loon?"', '"Doctor hi bata sakte hain" + appointment booking prompt (zero medical advice)'],
          ['2 phones book exact same slot', '1st gets Token; 2nd gets "slot bhar gaya" + fresh slots (n8n concurrency queue 1 lock)'],
          ['Doctor Leave + 24h Cancel', 'Leave date hidden & booked patients notified; Cancelled frees slot & alerts waitlist'],
          ['Wrong dashboard_key on API', 'Returns HTTP 401 unauthorized; zero patient records leaked'],
        ],
      },
      {
        title: 'Chapter 11: Clinic & Hospital Pricing Tiers (+ ₹1,500–3,000/mo AMC)',
        headers: ['Client Tier', 'Included Modules', 'Realistic Setup Fee Range'],
        rows: [
          ['Single Doctor Clinic', 'WhatsApp/QR booking, live slots, token, 2 reminders, reception page, follow-up + feedback', '₹15,000 – ₹20,000'],
          ['Polyclinic (2–5 Doctors)', 'All above + multi-doctor OPD schedule, leaves sync, doctor daily list, Looker dashboard', '₹20,000 – ₹25,000'],
          ['Small Hospital (Multi-Dept)', 'All above + department-wise reception desks, walk-in tokens, optional Razorpay fee link', '₹25,000 – ₹30,000'],
        ],
      },
      {
        title: 'Chapter 12: 14-Day Build & Rollout Plan',
        headers: ['Days', 'Build Milestone'],
        rows: [
          ['Day 1–2', 'Clinic Google Workspace, 8-tab Sheet, submit 12 Meta templates, load OPD schedules'],
          ['Day 3–5', 'Ch 04–05: WhatsApp/QR booking bot, safety guard, live slot generator & token lock'],
          ['Day 6–7', 'Ch 06: 24h & 2h scheduled reminders, cancel handler & waitlist alerts'],
          ['Day 8–10', 'Ch 07: Secured Reception Dashboard (/today, /status, /walkin) + walk-in tokens'],
          ['Day 11–14', 'Ch 08–10: Post-visit follow-ups, multi-doctor leaves, Looker Studio, 5 QA tests & first pitch'],
        ],
      },
    ],
    prompts: [
      {
        title: 'Ch 04 Code Node · Emergency + Medical Advice Guard',
        badge: 'N8N JAVASCRIPT',
        content: `const t = String($json.text || '').toLowerCase();
const emergency = ['emergency', 'saans', 'chest pain', 'seene', 'behosh',
  'unconscious', 'accident', 'bleeding', 'khoon', 'heart attack'];
const medical = ['kaunsi dawai', 'medicine', 'dose', 'report normal', 'kya ho gaya', 'treatment'];

if (emergency.some(w => t.includes(w)))
  return [{ json: { route: 'emergency' } }]; // Fixed 108/hospital reply + reception staff alert
if (medical.some(w => t.includes(w)))
  return [{ json: { route: 'no_advice',
    reply: 'Yeh sawaal doctor hi bata sakte hain. Kya main aapka appointment book kar doon?' } }];
return [{ json: { route: 'booking' } }];`,
      },
      {
        title: 'Ch 05 Code Node · Free Slots Generator (Guarded)',
        badge: 'N8N JAVASCRIPT',
        content: `const { doc_id, date } = $('Choice').first().json; // date: yyyy-mm-dd
const doc = $('Get Doctors').all().map(i => i.json).find(d => d.doc_id === doc_id);
if (!doc) return [{ json: { rows: [], msg: 'Doctor details nahi mile.' } }];

const day = DateTime.fromISO(date, { zone: 'Asia/Kolkata' });
const leave = $('Get Leaves').all().map(i => i.json)
  .some(l => l.doc_id === doc_id && date >= l.from && date <= l.to);
if (leave) return [{ json: { rows: [], msg: 'Is din doctor chhutti par hain.' } }];

const slotMin = Math.max(5, Number(doc.slot_min || 10));
const perSlot = Math.max(1, Number(doc.per_slot || 1));
const blocks = $('Get Schedule').all().map(i => i.json)
  .filter(s => s.doc_id === doc_id && s.day === day.toFormat('ccc'));
const taken = $('Get Appointments').all().map(i => i.json)
  .filter(a => a.doc_id === doc_id && a.date === date && a.status !== 'Cancelled');
const now = DateTime.now().setZone('Asia/Kolkata').plus({ minutes: 30 });

const rows = [];
for (const b of blocks) {
  let t = DateTime.fromISO(\`\${date}T\${b.start}\`, { zone: 'Asia/Kolkata' });
  const end = DateTime.fromISO(\`\${date}T\${b.end}\`, { zone: 'Asia/Kolkata' });
  while (t.plus({ minutes: slotMin }) <= end) {
    const hm = t.toFormat('HH:mm');
    const used = taken.filter(a => a.time === hm).length;
    if (t > now && used < perSlot) rows.push({ id: hm, title: t.toFormat('h:mm a') });
    t = t.plus({ minutes: slotMin });
  }
}
return [{ json: { rows: rows.slice(0, 10), more: rows.length > 10 } }];`,
      },
      {
        title: 'Ch 06 Code Node · 24h & 2h Reminders Due (Every 15 Min)',
        badge: 'N8N JAVASCRIPT',
        content: `const now = $now.setZone('Asia/Kolkata');
const out = [];
for (const a of $('Get Appointments').all().map(i => i.json)) {
  if (!['Booked', 'Confirmed'].includes(a.status) || !a.date || !a.time) continue;
  const at = DateTime.fromISO(\`\${a.date}T\${a.time}\`, { zone: 'Asia/Kolkata' });
  const mins = at.diff(now, 'minutes').minutes;
  if (!a.r24 && mins <= 24 * 60 + 15 && mins > 20 * 60) out.push({ json: { ...a, kind: 'r24' } });
  if (!a.r2 && mins <= 135 && mins > 60) out.push({ json: { ...a, kind: 'r2' } });
}
return out; // Template bhejne ke turant baad r24/r2 mein timestamp likho`,
      },
      {
        title: 'Ch 07 Webhook Code · GET /today (Secret Key + Privacy Mask)',
        badge: 'N8N WEBHOOK',
        content: `const req = $('Webhook').first().json;
const key = req.headers['x-dashboard-key'] || req.query?.key;
if (key !== $('Settings').first().json.dashboard_key) return [{ json: { error: 'unauthorized', statusCode: 401 } }];

const today = $now.setZone('Asia/Kolkata').toISODate();
const pats = Object.fromEntries($('Get Patients').all().map(i => [i.json.patient_id, i.json]));
const list = $('Get Appointments').all().map(i => i.json)
  .filter(a => a.date === today && a.status !== 'Cancelled')
  .sort((x, y) => String(x.time).localeCompare(String(y.time)))
  .map(a => ({
    appt_id: a.appt_id, token: a.token, time: a.time, doc_id: a.doc_id, status: a.status,
    name: pats[a.patient_id]?.name, phone_last4: String(a.phone || '').slice(-4),
    age: pats[a.patient_id]?.age, reason: a.reason,
    waiting_min: a.status === 'Arrived' && a.status_at
      ? Math.round($now.diff(DateTime.fromISO(a.status_at), 'minutes').minutes) : null
  }));
return [{ json: { list } }]; // Same key check POST /status aur POST /walkin par lagao`,
      },
      {
        title: 'Ch 08 Code Node · Follow-ups Due (Daily 10 AM Cron)',
        badge: 'N8N JAVASCRIPT',
        content: `const today = $now.setZone('Asia/Kolkata').startOf('day');
const appts = $('Get Appointments').all().map(i => i.json);
const out = [];
for (const a of appts.filter(x => x.status === 'Done' && /^\\d{4}-\\d{2}-\\d{2}/.test(String(x.followup_date || '')))) {
  const fDate = String(a.followup_date).slice(0, 10);
  const d = Math.round(DateTime.fromISO(fDate).diff(today, 'days').days);
  const booked = appts.some(b => b.patient_id === a.patient_id && b.doc_id === a.doc_id
    && b.date >= fDate && ['Booked', 'Confirmed'].includes(b.status));
  if (booked) continue;
  if (d === 2) out.push({ json: { ...a, kind: 'followup_reminder' } });
  if (d === -2) out.push({ json: { ...a, kind: 'followup_last' } });
}
return out;`,
      },
      {
        title: 'Ch 09 Code Node · All-Doctors Live Status (Hospital Dashboard)',
        badge: 'N8N JAVASCRIPT',
        content: `const today = $now.setZone('Asia/Kolkata').toISODate();
const appts = $('Get Appointments').all().map(i => i.json).filter(a => a.date === today);
const leaves = $('Get Leaves').all().map(i => i.json);
return $('Get Doctors').all().map(i => i.json).filter(d => d.active === 'Yes').map(d => {
  const mine = appts.filter(a => a.doc_id === d.doc_id);
  const onLeave = leaves.some(l => l.doc_id === d.doc_id && today >= l.from && today <= l.to);
  return { json: { doc: d.name, dept: d.dept_id,
    status: onLeave ? 'On leave' : mine.some(a => a.status === 'In consult') ? 'BUSY' : 'FREE',
    waiting: mine.filter(a => a.status === 'Arrived').length,
    left: mine.filter(a => ['Booked', 'Confirmed'].includes(a.status)).length } };
});`,
      },
    ],
    checklists: [
      {
        title: 'Health Data Safety & DPDP Compliance Rules',
        tone: 'warning',
        items: [
          'Bot handles appointment & scheduling ONLY: zero medical advice, zero diagnosis, zero triage.',
          'Emergency words ("emergency", "chest pain", "saans") immediately trigger: "Emergency mein seedha nearest hospital jaayein ya 108 par call karein" + reception staff alert.',
          'Keep Google Sheet & dashboard inside the clinic Workspace account (never personal Gmail); show only phone_last4 on the reception screen and store zero medical reports in Sheets.',
          'Collect WhatsApp opt-in consent (Patients.consent) and get consent text & retention period approved by clinic advisor under DPDP Rules (notified 14 Nov 2025).',
        ],
      },
      {
        title: 'Go-Live Checklist & 6 Mistakes to Avoid',
        tone: 'info',
        items: [
          'Format Leaves, Appointments.date, and followup_date columns as Format -> Number -> Plain text (YYYY-MM-DD); keep Schedule.start/end in 24h HH:mm format.',
          'Approve all 12 Meta Utility templates without any disease or medicine names: consent_welcome, appt_confirmed, reminder_24h, reminder_2h, reschedule_offer, slot_freed, doctor_leave, feedback, followup_reminder, next_appt, doctor_daily, weekly_report.',
          'Set booking workflow concurrency queue to 1 and re-check slot count immediately before writing to prevent double-booking.',
          'Avoid the 6 common pitfalls: skipping walk-ins in Sheet, forgetting to write r24/r2 timestamps, answering medical questions, opening reception endpoints without dashboard_key, and forgetting to notify patients on doctor leave.',
        ],
      },
    ],
    links: [
      { label: 'n8n Pricing & Cloud', url: 'https://n8n.io/pricing/' },
      { label: 'n8n Webhook Node Docs', url: 'https://docs.n8n.io/integrations/builtin/core-nodes/n8n-nodes-base.webhook/' },
      { label: 'Meta WhatsApp Pricing', url: 'https://developers.facebook.com/docs/whatsapp/pricing' },
      { label: 'Razorpay Webhooks Docs', url: 'https://razorpay.com/docs/webhooks/' },
      { label: 'Looker Studio', url: 'https://lookerstudio.google.com/' },
    ],
    demoUrl: 'https://www.instagram.com/reel/DhPkS9nu-fr/',
    fileTree: [
      'n8n-clinic-appointment-automation/',
      '├── sheet-clinic-appointments/ (Departments, Doctors, Schedule, Leaves, Patients, Appointments, Feedback, Settings)',
      '├── 1-whatsapp-qr-booking.json (Guard -> Consent/Family -> Live Slots -> Concurrency Lock -> Token A-17)',
      '├── 2-reminders-15min.json (24h Confirm/Cancel/Waitlist + 2h Maps/Late alert)',
      '├── 3-reception-api.json (GET /today, POST /status, POST /walkin with x-dashboard-key)',
      '├── 4-followups-feedback.json (Done +3h 1-5 rating -> Google Review / Day-7 follow-up)',
      '├── 5-multi-doctor-leaves-summary.json (Leaves sync + Morning OPD alert + Monday Looker summary)',
      '└── looker-studio-weekly-report (Appointments + Doctors + Feedback heatmap)',
    ],
    guide: {
      duration: '14-day build blueprint',
      prerequisites: [
        'n8n Cloud Pro or Self-hosted VPS (Asia/Kolkata)',
        'Clinic Google Workspace Sheet (8 tabs)',
        'WhatsApp Business Cloud API + 12 Utility templates',
        'Static HTTPS Reception HTML + Looker Studio',
      ],
      steps: [
        {
          title: 'Ch 01–03 // Setup 8-Tab Google Sheet & Plain-Text Dates',
          note: 'Create the 8 tabs (Departments, Doctors, Schedule, Leaves, Patients, Appointments, Feedback, Settings) in clinic Google Workspace. Format date columns as Plain text (YYYY-MM-DD) and OPD times as 24h HH:mm.',
        },
        {
          title: 'Ch 04–05 // Build WhatsApp / QR Booking + Guard & Slot Lock',
          note: 'Point front-desk QR poster to wa.me intake (or 5-field web form), put Emergency/Medical Guard first, check free slots minus Leaves & Appointments, set n8n concurrency queue to 1, and issue prefixed tokens (A-17).',
          command: 'https://wa.me/91XXXXXXXXXX?text=Hi',
        },
        {
          title: 'Ch 06 // Schedule 24h & 2h No-Show Reminders (Every 15 Min)',
          note: 'Check Appointments where r24/r2 is empty, send Meta Utility templates with Confirm / Reschedule / Cancel buttons, alert waitlist when cancelled, and write timestamp to r24/r2 immediately.',
        },
        {
          title: 'Ch 07 // Deploy PIN/Key-Locked Reception Dashboard',
          note: 'Expose GET /today, POST /status (Arrived -> Send in -> Done -> No-show), and POST /walkin guarded by x-dashboard-key; mask patient numbers to last 4 digits and refresh every 45s while tab is active.',
        },
        {
          title: 'Ch 08–10 // Follow-ups, Multi-Doctor Leaves & Looker Studio',
          note: 'Send 1–5 feedback + Google Review link 3h after Done, trigger Day-7 follow-up reminders (-2d / +2d), sync Doctor Leaves & 30-min pre-OPD WhatsApp summary, and wire Appointments + Doctors + Feedback into Looker Studio.',
          command: 'CASE WHEN status = "No-show" THEN 1 ELSE 0 END',
        },
        {
          title: 'Ch 11–12 // Run 5 QA Tests & 10-Minute Live Clinic Demo Pitch',
          note: 'Verify chest-pain 108 guard, no-medical-advice guard, concurrency double-booking lock, leave/cancel waitlist flow, and HTTP 401 on wrong dashboard_key before pitching at Rs 15,000–30,000 setup + AMC.',
        },
      ],
    },
  },
  {
    id: 'birth-year-life-analysis-prompt',
    isLatest: true,
    title: 'Birth Year Life Analysis: Past 5 Years + Next 5 Years Prompt',
    category: 'Prompt',
    status: 'completed',
    pricingType: 'free',
    priceInr: 0,
    priceUsd: 0,
    version: 'Prompt + 3 Follow-Ups',
    updatedAt: 'Dec 21, 2026',
    license: 'Open Prompt (@opskitai)',
    archiveName: 'OpsKitAI-Birth-Year-Life-Analysis-Prompt.pdf',
    downloadUrl: '/guides/OpsKitAI-Birth-Year-Life-Analysis-Prompt.pdf',
    thumbnailUrl: '/thumbnails/birth-year-life-analysis-prompt.svg',
    fileSize: '3-Page Playbook',
    summary:
      'Copy the exact Birth Year Life Analysis prompt, replace [ENTER YOUR BIRTH YEAR] with your birth year, and follow the 4-step ChatGPT/Claude/Gemini workflow to map 2021–2026 lessons, 2027–2031 milestones, and a 90-day sprint.',
    overview: [
      'Most people paste the raw Birth Year prompt, read Turn 1, and stop—missing 80% of the value. This 3-page playbook pairs the exact verbatim Birth Year Life Analysis prompt with a Turn-2 Personal Context Reply and 3 modular follow-up prompts.',
      'Designed with a strict Truth Boundary so AI maps real age-stage career, financial, and mindset inflection points for 2021–2026 and 2027–2031—without horoscope fluff or invented facts.',
    ],
    stack: ['ChatGPT', 'Claude', 'Gemini', 'Prompt Engineering'],
    highlights: [
      'Built-in age-stage mapping across career, education, relationships & growth',
      'Built-in Truth Boundary rule stops AI from pretending birth year predicts the future',
      'Turn-2 Personal Context Reply + 3 follow-ups (5-Year Table, 90-Day Sprint, Blind-Spot Audit)',
    ],
    deliverables: [
      { label: 'Verbatim Birth Year Prompt (Turn 1)', detail: 'Replace [ENTER YOUR BIRTH YEAR] and paste into New Chat' },
      { label: 'Turn-2 Personalization Reply', detail: 'Tailors Part 2 & Part 3 around your actual bottleneck & hours/week' },
      { label: '3 Modular Follow-Up Prompts + Maps', detail: '5-Year Milestone Table, 90-Day Sprint & Blind-Spot Audit' },
    ],
    tables: [
      {
        title: '4-Step Guide: From Raw Prompt to Personal 5-Year Clarity',
        headers: ['Step', 'Action Inside ChatGPT / Claude / Gemini', 'Why This Matters'],
        rows: [
          ['Step 1 · Fresh Chat', 'Open chatgpt.com or claude.ai -> New Chat -> paste full prompt with your birth year (e.g., 1999)', 'Keeps unrelated old chats from distracting the analysis (or use Temporary Chat)'],
          ['Step 2 · Audit Part 1', 'Read PART 1 (2021–2026) carefully; mark 2 things that hit true and 1 thing off-track', 'Gives AI your exact starting baseline before planning 2027–2031'],
          ['Step 3 · Answer Questions', 'Reply with 4 quick facts (job/study stage, #1 stressor, income/skill goal, free hours)', 'Flips AI from general age statistics to a tailored personal strategy'],
          ['Step 4 · Lock Roadmap', 'Run Follow-Up A & B to create a 2027–2031 table + 90-day Q1 execution sprint', 'Weekly milestones turn reflection into real momentum'],
        ],
      },
      {
        title: 'Age-Stage Inflections Reference Map',
        headers: ['Birth Year', 'Age (2021–2026)', 'Typical Past 5-Yr Themes', '2027–2031 Window & Leverage Focus'],
        rows: [
          ['2004–2006', '15–22 yrs', 'College transitions, stream choices, social circles, skill trials', '21–27 yrs: First serious income stack, core craft mastery, independence'],
          ['1999–2003', '18–27 yrs', 'Graduation, early career pivots, uncertainty & comparison pressure', '24–32 yrs: Skill compounding, high-leverage career/business bets, deep relationships'],
          ['1993–1998', '23–33 yrs', 'Role ownership, burnout vs ambition clash, financial commitments', '29–38 yrs: Leadership / equity building, wealth systems, protecting health & focus'],
          ['1985–1992', '29–41 yrs', 'Family responsibilities, mid-career plateau or reinvention urge', '35–46 yrs: Strategic autonomy, mentoring/scaling assets, long-term resilience'],
        ],
      },
      {
        title: 'Troubleshooting Generic Outputs (10-Second Fixes)',
        headers: ['Issue You Notice', 'Exact Reason', '10-Second Fix'],
        rows: [
          ['Output feels generic', 'Stopped at Turn 1 with only birth year', 'Send the Turn-2 Personal Context Reply with your real job/field & #1 bottleneck'],
          ['AI sounds like astrology', 'Model drifted into vague predictions', 'Reply: "Stick strictly to psychology, economics, and practical habits—no predictions"'],
          ['Too long to act on', '5 goals at once feels overwhelming', 'Run Follow-Up B to isolate ONE 90-day goal & weekly hour budget'],
        ],
      },
    ],
    prompts: [
      {
        title: 'Turn 1 · Birth Year Life Analysis Prompt (Verbatim)',
        badge: 'PASTE IN CHATGPT / CLAUDE / GEMINI',
        content: `Act as a life-pattern analyst, psychologist, and future-planning expert.
My birth year is [ENTER YOUR BIRTH YEAR].
Based on my birth year and my current age, create a detailed analysis covering:
PART 1: MY LAST 5 YEARS (2021–2026)
1. What major life changes might someone of my age have experienced?
2. What common challenges, opportunities, and turning points occur during this stage of life?
3. What important lessons could these years have taught me?
PART 2: MY NEXT 5 YEARS (2027–2031)
1. What important life stages and transitions might I experience?
2. What opportunities should I prepare for in education, career, relationships, and personal growth?
3. What challenges should I be mentally prepared to handle?
4. What skills should I develop to build a successful future?
PART 3: MY FUTURE ROADMAP
• My potential strengths.
• Areas where I should improve.
• Five important goals for the next five years.
• A year-by-year personal growth roadmap.
Make the analysis detailed, realistic, personalized, and easy to understand.
IMPORTANT: Do not pretend that my birth year can predict my actual past or future. Clearly distinguish general age-based possibilities from facts about my life. Ask me questions if you need more personal information.
Note: This is an AI-based self-reflection exercise, not a scientifically reliable prediction of the future.`,
      },
      {
        title: 'Turn 2 · Personal Context Reply (Paste Right After First Output)',
        badge: 'HYPER-PERSONALIZE',
        content: `Here is my real context so you can customize Part 2 and Part 3 to my actual life:
1. From Part 1 (2021–2026), what actually hit closest was: [e.g., switching direction twice / feeling behind peers / inconsistent habits].
2. Current status: [student / salaried job / freelancer / business owner] in [city/country or field].
3. My #1 bottleneck right now: [e.g., low savings / unfocused skills / procrastination / unclear career path].
4. Top priority for 2027–2031: [e.g., hit Rs X/month / land remote role / launch side business / fix health].
5. Honest free time I can commit weekly: [e.g., 8 hours/week].
Now rewrite PART 2 and PART 3 specifically around these real facts, tell me hard truths I might be avoiding, and drop generic fluff.`,
      },
      {
        title: 'Follow-Up A · 5-Year Milestone Matrix (2027–2031 Table)',
        badge: 'SAME CHAT',
        content: `Convert my customized 2027–2031 roadmap into a crisp Markdown table with columns:
Year | Age | Primary Theme | 1 Measurable Career/Money Target | 1 Key Skill to Build | Biggest Trap to Avoid.
Keep each cell under 12 words so I can save it as a 1-page phone wallpaper or Notion note.`,
      },
      {
        title: 'Follow-Up B · 90-Day Execution Sprint (Start This Week)',
        badge: 'ACTION PLAN',
        content: `Do not give me 10 goals for the next 5 years—pick ONLY the single highest-leverage goal for the next 90 days.
Break it into:
1. Exact 3 skills or deliverables to ship in 90 days.
2. A realistic weekly schedule fitting my [X hours/week] free time.
3. Three "If-Then" rules to handle days when motivation drops or distractions hit.`,
      },
      {
        title: 'Follow-Up C · Blind-Spot & Tough-Phase Audit',
        badge: 'SELF-REFLECTION',
        content: `Act as a blunt mentor. Looking at the patterns from my 2021–2026 challenges and my current bottleneck:
1. Name 3 blind spots or comfortable excuses that likely repeat for people in my stage.
2. Give me 3 uncomfortable questions to journal on for 10 minutes tonight.
Keep it grounded, realistic, and constructive—no fake hype or predictions.`,
      },
    ],
    checklists: [
      {
        title: 'Mandatory Reality Check & Data Privacy Rules',
        tone: 'warning',
        items: [
          'Self-Reflection Only: Birth year alone cannot predict your actual past or future—AI maps general developmental life stages and planning frameworks (not scientific prediction, therapy, medical, or investment advice).',
          'Protect Sensitive Info: Never paste Aadhaar/PAN/passport numbers, exact bank balances, passwords, or full home addresses when answering follow-up questions.',
          'Use Temporary Chat mode in ChatGPT if sharing private life struggles.',
        ],
      },
      {
        title: '5-Minute Execution Checklist',
        tone: 'info',
        items: [
          'Open chatgpt.com (or claude.ai / gemini.google.com) and start a clean chat.',
          'Paste the verbatim Birth Year Life Analysis prompt and enter your real birth year.',
          'Read Part 1 (2021–2026), note what hit closest, and send the Turn-2 Personal Context Reply.',
          'Run Follow-Up A & B to generate your 2027–2031 table + single 90-day sprint schedule.',
          'Save your 5-year table to Notes / Notion and review your 90-day weekly targets every Sunday.',
        ],
      },
    ],
    links: [
      { label: 'Open ChatGPT (Free)', url: 'https://chatgpt.com' },
      { label: 'Open Claude (Free)', url: 'https://claude.ai' },
      { label: 'Open Gemini (Free)', url: 'https://gemini.google.com' },
    ],
    demoUrl: 'https://www.instagram.com/reel/DhM8vrsu9rn/',
    fileTree: [
      'birth-year-life-analysis/',
      '├── 1-turn1-verbatim-prompt.txt (Replace [ENTER YOUR BIRTH YEAR])',
      '├── 2-turn2-personal-context-reply.txt (Bottleneck + weekly hours)',
      '├── 3-followup-a-5yr-table.txt (2027–2031 Markdown table)',
      '├── 4-followup-b-90day-sprint.txt (Single 90-day goal + If-Then rules)',
      '└── 5-followup-c-blindspot-audit.txt (3 blind spots + 3 journal prompts)',
    ],
    guide: {
      duration: '5 min setup',
      prerequisites: ['Free ChatGPT, Claude, or Gemini account', 'Your birth year (e.g., 1999)', '5 minutes of honest reflection'],
      steps: [
        {
          title: 'Step 01 // Start a Fresh Chat in ChatGPT, Claude, or Gemini',
          note: 'Open chatgpt.com (or claude.ai / gemini.google.com), click New Chat (or Temporary Chat for privacy), and paste the verbatim Turn-1 prompt with your birth year.',
        },
        {
          title: 'Step 02 // Audit Part 1 (2021–2026) & Answer Clarifying Questions',
          note: 'Mark 2 things that hit true and 1 thing off-track, then send the Turn-2 Personal Context Reply with your job/study stage, #1 bottleneck, 5-year priority, and weekly free hours.',
        },
        {
          title: 'Step 03 // Generate 2027–2031 Milestone Table (Follow-Up A)',
          note: 'Convert your customized roadmap into a compact 6-column Markdown table (< 12 words per cell) ready for Notion or a phone wallpaper.',
        },
        {
          title: 'Step 04 // Lock One 90-Day Sprint + Blind-Spot Audit (Follow-Ups B & C)',
          note: 'Isolate one 90-day goal matching your weekly hour budget, add 3 If-Then fallback rules, and run Follow-Up C for 3 blunt journaling questions.',
        },
      ],
    },
  },
  {
    id: 'clipip-trial-reels-guide',
    isLatest: true,
    title: 'Earn From Clipip Using Instagram Trial Reels: 5-Step Guide',
    category: 'Guide',
    status: 'completed',
    pricingType: 'free',
    priceInr: 0,
    priceUsd: 0,
    version: '5-Step Playbook',
    updatedAt: 'Dec 23, 2026',
    license: 'Open Playbook (@opskitai)',
    archiveName: 'OpsKitAI-Clipip-Trial-Reels-Guide.pdf',
    downloadUrl: '/guides/OpsKitAI-Clipip-Trial-Reels-Guide.pdf',
    thumbnailUrl: '/thumbnails/clipip-trial-reels-guide.svg',
    fileSize: '3-Page Playbook',
    summary:
      'Step-by-step setup guide to connect a 500+ follower public Instagram Professional account to Clipip (by Influish Private Limited) via Meta OAuth, customize ready campaign clips in <30s, publish with the Trial toggle ON so your main grid stays clean, and withdraw UPI payouts.',
    overview: [
      'Clipip hosts brand-funded creator reward pools (e.g., ₹50,000 pool at ₹1 per 100 eligible unique views) with pre-approved raw clips inside Reels Inside—zero filming needed.',
      'Pairing Clipip with Instagram Trial Reels sends clips exclusively to non-followers first, keeping your main profile grid and Reels tab clean while Meta OAuth tracks eligible unique views (Reach) for UPI/bank wallet payouts.',
    ],
    stack: ['Clipip App', 'Instagram Trial Reels', 'Meta OAuth', 'UPI Payout'],
    highlights: [
      'Main feed & Reels tab stay clean—Trial Reels distribute to non-followers first',
      'Official Meta / Instagram OAuth connection (never enter IG passwords in third-party forms)',
      'Under-30s clip customization inside Make It Yours (1080x1920, Zero Watermark option)',
      'Direct UPI / linked Indian bank account withdrawal once views verify',
    ],
    deliverables: [
      { label: 'Step 01: IG Pre-Flight Check', detail: 'Public Professional (Creator/Business) + 500+ followers + green Account Status' },
      { label: 'Steps 02–04: Clipip OAuth & Trial Publish', detail: 'Official app links, <30s clip export & exact Trial toggle rules' },
      { label: 'Step 05: View Attribution & Fixes', detail: 'Unique Reach payout rules, 72h option & troubleshooting' },
    ],
    tables: [
      {
        title: 'How Earnings Are Calculated & Withdrawn',
        headers: ['Stage', 'What Happens', 'Timing & Rules'],
        rows: [
          ['1. Non-Follower Test', 'Instagram serves your Trial Reel to non-followers only', 'First 24 hours determine initial non-follower push'],
          ['2. Unique View Count', 'Clipip syncs eligible Unique Views (Reach) via Meta API', 'Repeat views by the same user do not count twice'],
          ['3. 72h Auto-Share Option', 'Optional Instagram setting to share winning Trials to main feed', 'Keep on Trial if testing; promote only if it fits your niche'],
          ['4. Wallet Credit', 'Earnings calculate (e.g., 10,000 unique views @ ₹1/100 = ₹100)', 'Credited after campaign pool closes & views verify'],
          ['5. Withdrawal', 'Withdraw verified Clipip Wallet balance directly', 'Supports UPI and linked Indian bank accounts'],
        ],
      },
      {
        title: 'Troubleshooting: Missing Trial Toggle or Views Not Updating',
        headers: ['Issue', 'Exact Checks & Fix'],
        rows: [
          ['Trial Reels Toggle Missing', 'Update Instagram to latest Play Store / App Store build; confirm Public + Professional (Creator/Business); verify Settings -> Account Status shows green checkmarks under What can be recommended.'],
          ['Views Not Updating in Clipip', 'Wait for Meta Insights batch sync (~24h for full Trial metrics); verify mandatory caption/tags match the brief and reconnect Meta OAuth if expired.'],
        ],
      },
    ],
    prompts: [
      {
        title: 'IG Pre-Flight & Publish Quick Spec',
        badge: 'CHECKLIST SPEC',
        content: `IG PRE-FLIGHT CHECKLIST:
[Public Profile: ON] · [Account Type: Creator / Business] · [Followers: 500+] · [Account Status: Eligible]

IG PUBLISH SCREEN:
[Caption + Required Tags: PASTED] · [Trial Toggle: ON] · [Main Grid: HIDDEN] -> Tap Share`,
      },
    ],
    checklists: [
      {
        title: 'Critical Attribution & Payout Rules',
        tone: 'warning',
        items: [
          'CRITICAL: Never delete or archive your published Trial Reel while the campaign pool is active—it breaks Meta API attribution and can void pending earnings.',
          'Payouts depend strictly on eligible unique views (Reach) verified by Instagram, not raw repeat loops; always check each campaign cap and rules before posting.',
          'Pro Tip: Change the opening 1.5s hook color, crop slightly, or add crisp bold captions inside Make It Yours so Instagram treats each Trial Reel as fresh content.',
        ],
      },
    ],
    links: [
      { label: 'Clipip Official Website', url: 'https://clipip.in' },
      { label: 'Clipip Android (Google Play)', url: 'https://play.google.com/store/apps/details?id=in.clipip.app' },
      { label: 'Clipip iOS (App Store)', url: 'https://apps.apple.com/app/clipip-clipping-platform/id6736463991' },
      { label: 'Instagram Trial Reels Docs', url: 'https://help.instagram.com' },
    ],
    fileTree: [
      'clipip-trial-reels-workflow/',
      '├── 1-instagram-professional-public (500+ followers + green Account Status)',
      '├── 2-clipip-app-meta-oauth (Official Android/iOS app -> Connect Instagram)',
      '├── 3-featured-campaigns-make-it-yours (<30s 1080x1920 clip customization)',
      '└── 4-ig-trial-toggle-on-publish (Main Grid: OFF -> 24h sync -> UPI withdraw)',
    ],
    guide: {
      duration: '10 min setup',
      prerequisites: [
        'Public Instagram Professional account (Creator or Business)',
        '500+ followers & green Account Status (200+ for native Trial Reels)',
        'Official Clipip app (Android / iOS)',
      ],
      steps: [
        {
          title: 'Step 01 // Switch to Public Professional Account & Verify Trial Eligibility',
          note: 'Open Instagram -> Profile -> Menu -> Account type and tools -> Switch to professional account (Creator or Business), turn Private account OFF, and confirm Settings -> Account Status shows green checkmarks.',
        },
        {
          title: 'Step 02 // Install Official Clipip App & Connect via Meta OAuth',
          note: 'Download Clipip (Influish Private Limited), sign up with mobile + OTP, tap Connect Instagram, and approve insights/profile permissions inside the official Meta OAuth popup.',
        },
        {
          title: 'Step 03 // Join a Featured Campaign & Customize Clip (<30s)',
          note: 'Open Home -> Featured Campaigns, check Total Budget, Remaining Pool, Payout Rate & mandatory tags -> Join Free -> pick a clip inside Reels Inside -> customize inside Make It Yours (1080x1920).',
        },
        {
          title: 'Step 04 // Publish With Trial Toggle ON (Keep Live Until Pool Closes)',
          note: 'Paste exact campaign caption, hashtags & @mentions, switch the Trial toggle ON (shown to non-followers first, hidden from Main Grid), tap Share, and never delete or archive the Reel while the pool is active.',
        },
        {
          title: 'Step 05 // Track Unique Views & Withdraw to UPI / Bank',
          note: 'Unique Reach syncs via Meta Insights (~24h lag). Once the campaign closes and views verify, withdraw your Clipip Wallet balance directly to UPI or linked bank.',
        },
      ],
    },
  },
  {
    id: 'instagram-wrap-meta-ai-guide',
    isLatest: true,
    title: 'Build Your 4-Card Instagram Wrap With Meta AI (Zero-Password)',
    category: 'Prompt',
    status: 'completed',
    pricingType: 'free',
    priceInr: 0,
    priceUsd: 0,
    version: 'JSON + Meta AI',
    updatedAt: 'Dec 23, 2026',
    license: 'Open Playbook (@opskitai)',
    archiveName: 'OpsKitAI-Instagram-Wrap-Meta-AI-Guide.pdf',
    downloadUrl: '/guides/OpsKitAI-Instagram-Wrap-Meta-AI-Guide.pdf',
    thumbnailUrl: '/thumbnails/instagram-wrap-meta-ai-guide.svg',
    fileSize: '4-Page Playbook',
    summary:
      'Turn your real 2026 Instagram activity (total likes, #1 most-liked profile, 3 AM scroll peak, saved posts) into a 4-Card Instagram Story Wrap using official Meta Accounts Center JSON exports, a 100% offline Python counter, and Meta AI—without sharing your password.',
    overview: [
      'Instagram has no native Wrapped button, and Meta AI chat cannot query raw private database totals (likes_media_likes) out-of-the-box due to privacy locks—if prompted blind, it guesses.',
      'This 5-step playbook gives you two safe paths: Track A (30s quick roast in Meta AI) and Track B (export official JSON via Meta Accounts Center, compute exact 2026 totals locally with a 20-line standard-library Python script, then generate a viral 4-card Story Wrap).',
    ],
    stack: ['Meta Accounts Center', 'Python 3', 'Meta AI', 'Instagram JSON'],
    highlights: [
      '100% password-free & zero leak risk—script runs completely offline on liked_posts.json',
      'Includes verified 20-line Python script (ig_wrap_stats.py) using standard library only',
      'Ready-to-paste 4-Card Instagram Story Roast Prompt for meta.ai or IG DM',
      'Fast export guide (skip Photos/Videos in Accounts Center so ZIP compiles in minutes)',
    ],
    deliverables: [
      { label: 'Step 01–02: Accounts Center JSON Export', detail: 'Exact settings to export Likes, Comments & Saved quickly' },
      { label: 'Step 03: Offline Python Stats Counter', detail: 'ig_wrap_stats.py extracts total 2026 likes, top 3 accounts & peak hour' },
      { label: 'Step 04–05: 4-Card Meta AI Prompt + Fixes', detail: 'Story layout guide, troubleshooting & security rules' },
    ],
    tables: [
      {
        title: 'Two Official Ways to Generate Your Wrap',
        headers: ['Track', 'How It Works', 'Best For'],
        rows: [
          ['Track A · Quick Meta AI Chat (30s)', 'Open Meta AI inside IG DM / Search or meta.ai and paste the 4-Card Roast Prompt with estimates or satirical mode', 'Fast creative Stories when you already know your habits'],
          ['Track B · Real 2026 Stats (JSON)', 'Export official JSON via Accounts Center -> run local ig_wrap_stats.py -> paste exact counts into the Meta AI prompt', '100% exact 2026 like total, #1 profile & peak scroll hour'],
        ],
      },
      {
        title: 'Output: 4-Card Instagram Story Wrap Spec',
        headers: ['Card', 'Headline Hook', 'Data Source', 'Story Layout Tip'],
        rows: [
          ['Card 01 · Likes', '2026 Scary Heart Count', 'liked_posts.json 2026 count', 'Big bold number center + pink heart pill'],
          ['Card 02 · No. 1', 'Exposed: Most-Liked Profile', 'Top title in Counter', 'Blur/tease @handle for reply engagement'],
          ['Card 03 · Obsession', '3 AM Scroll + Saved Topics', 'Peak timestamp hour + saved_posts.json', 'Horizontal 3-bar progress meters (92% / 74% / 58%)'],
          ['Card 04 · Roast', 'Your 2026 Savage Nickname', 'Generated by Meta AI prompt', 'Dark card contrast + "Add Yours" IG Story sticker'],
        ],
      },
      {
        title: 'Step 05: Troubleshooting Quick Fixes',
        headers: ['Issue', 'Exact Cause & 10-Second Fix'],
        rows: [
          ["Can't find liked_posts.json?", 'Re-run Accounts Center export and make sure Format is switched from HTML to JSON before tapping Start export.'],
          ['Only seeing 300 likes?', 'In-app Your activity -> Likes caps at your 300 most recent likes. Use Accounts Center Export for full-year totals.'],
          ['Meta AI gives fake stats?', 'Meta AI cannot bypass account privacy permissions on chat. Paste your Step 03 Python counts directly into the prompt.'],
        ],
      },
    ],
    prompts: [
      {
        title: 'Step 03 · Local Python Stats Counter (ig_wrap_stats.py)',
        badge: '100% OFFLINE PYTHON',
        content: `import json
from collections import Counter
from datetime import datetime

with open("liked_posts.json", "r", encoding="utf-8") as f:
    raw = json.load(f)

entries = raw.get("likes_media_likes", []) if isinstance(raw, dict) else raw
likes_2026, accounts, hours = 0, Counter(), Counter()

for entry in entries:
    acct = entry.get("title") or "unknown"
    for item in entry.get("string_list_data", []):
        ts = item.get("timestamp")
        dt = datetime.fromtimestamp(ts) if ts else None
        if dt and dt.year == 2026:
            likes_2026 += 1
            accounts[acct] += 1
            hours[dt.strftime("%I:00 %p")] += 1

print("CARD 1 - Total 2026 Likes:", likes_2026)
print("CARD 2 - Top 3 Most-Liked:", accounts.most_common(3))
print("CARD 3 - Peak Scroll Hours:", hours.most_common(3))`,
      },
      {
        title: 'Step 04 · 4-Card Instagram Wrap Prompt for Meta AI',
        badge: 'PASTE IN META.AI / IG DM',
        content: `Act as my unfiltered 2026 Instagram Wrap analyst & comedy roast writer.
Build a crisp, shareable 4-Card Instagram Story Wrap using these real stats from my year:
- Total 2026 Likes: [e.g. 14,820 or "estimate based on typical heavy user"]
- #1 Most-Liked Account: [e.g. @username from Step 03]
- Top Peak Scroll Hour & Obsessions: [e.g. 03:00 AM, AI Reels & Saved Carousels]

Format the output strictly into 4 high-impact Cards ready for Instagram Stories:
1) CARD 01 — TOTAL LIKES: Display my exact 2026 likes headline + 1 witty 8-word reality check on how fast my thumb moved this year.
2) CARD 02 — NO. 1 EXPOSED: Spotlight my #1 most-liked profile/vibe + a funny stat badge about why they won my feed.
3) CARD 03 — ALL-YEAR OBSESSION: Rank my top 3 2026 scroll obsessions with % breakdown and call out my peak late-night hour.
4) CARD 04 — SAVAGE NICKNAME ROAST: Give me one iconic 2–4 word Savage 2026 Nickname (e.g., "3 AM Reel Gremlin") + a sharp 2-line roast I can screenshot cleanly.

Keep every line punchy, human, modern, zero corporate jargon, and zero hashtags.`,
      },
    ],
    checklists: [
      {
        title: 'Security Warning & Pre-Share Story Checklist',
        tone: 'warning',
        items: [
          'NEVER enter your Instagram username/password or 2FA codes into "InstaWrap" websites or Chrome extensions that ask for live login—this risks account theft or Meta security locks.',
          'Check Card 02 before posting: blur or crop sensitive @handles if keeping private.',
          'Delete the raw downloaded Meta .zip from your Downloads folder after running ig_wrap_stats.py.',
          'Pro Creator Angle: Post Card 01 + Card 04 back-to-back with an Add Yours sticker ("Drop your 2026 IG Nickname") + Poll ("Guess my #1?").',
        ],
      },
    ],
    links: [
      { label: 'Official Meta AI Web', url: 'https://www.meta.ai' },
      { label: 'Meta Accounts Center', url: 'https://accountscenter.instagram.com' },
      { label: 'Instagram Web Settings', url: 'https://www.instagram.com' },
      { label: 'Instagram Help Center', url: 'https://help.instagram.com' },
    ],
    fileTree: [
      'your_instagram_activity/',
      '├── likes/liked_posts.json      # Exact post/reel likes, account titles & timestamps',
      '├── likes/liked_comments.json   # Comment hearts given across 2026',
      '├── saved/saved_posts.json      # Saved Reels & Carousels obsession topics',
      '├── comments/post_comments_1.json # Written comments history',
      '└── ig_wrap_stats.py            # Offline standard-library Python counter',
    ],
    guide: {
      duration: '5 min setup',
      prerequisites: [
        'Instagram account linked in Meta Accounts Center',
        'Python 3 (for Track B offline JSON stats)',
        'Meta AI (inside Instagram DM/Search or meta.ai)',
      ],
      steps: [
        {
          title: 'Step 01 // Verify Meta Accounts Center Link',
          note: 'Open Instagram -> Profile -> Menu -> Accounts Center -> Connected experiences and confirm your IG profile is linked to your Meta account.',
        },
        {
          title: 'Step 02 // Export Real 2026 Activity as JSON (Skip Media)',
          note: 'Accounts Center -> Your information and permissions -> Export your information -> Export to device -> Specific types (Likes, Comments, Saved, Story interactions ONLY — skip Photos/Videos) -> Format: JSON -> Start export.',
        },
        {
          title: 'Step 03 // Run Offline Python Counter Next to liked_posts.json',
          note: 'Unzip Meta archive, place ig_wrap_stats.py beside your_instagram_activity/likes/liked_posts.json, and run locally so zero personal files upload anywhere.',
          command: 'python ig_wrap_stats.py',
        },
        {
          title: 'Step 04 // Paste Counts into the 4-Card Meta AI Prompt',
          note: 'Open meta.ai or Meta AI chat in Instagram, paste your Card 1–3 counts into the prompt, generate the 4 cards, and clean up the downloaded .zip afterward.',
        },
      ],
    },
  },
];
