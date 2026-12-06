<div align="center">
  <img src="./public/icon.svg" width="88" height="88" alt="AnatoFlow Logo" />
  <h1>AnatoFlow · 肌动流</h1>
  <p><strong>Where muscles start, where they attach, and how human tissues move — easy to understand at a glance with real-time 60 FPS anatomical animations.</strong></p>
  <p>
    <a href="https://anatoflow.com"><strong>Explore Live Atlas</strong></a>
    · <a href="https://anatoflow.com/#studio">Interactive Tissue Studio</a>
    · <a href="https://anatoflow.com/#chapters">15-Chapter Curriculum</a>
    · <a href="https://anatoflow.com/api/health">API Health</a>
    · <a href="https://afdian.com/a/anatoflow">Afdian Sponsor (afdian.com/a/anatoflow)</a>
    · <a href="./docs/DEPLOYMENT_AND_GROWTH.md">China/Global &amp; BSU Growth Guide</a>
    · <a href="./supabase/schema.sql">Database Schema</a>
  </p>
  <p>
    <strong>English</strong> · <a href="./README.zh-CN.md">简体中文</a>
  </p>
  <p>
    <a href="https://github.com/computersciencefreshmen/kineatlas/actions/workflows/ci.yml"><img alt="CI" src="https://github.com/computersciencefreshmen/kineatlas/actions/workflows/ci.yml/badge.svg" /></a>
    <img alt="React 18" src="https://img.shields.io/badge/React-18-149ECA?style=flat-square&logo=react&logoColor=white" />
    <img alt="TypeScript Strict" src="https://img.shields.io/badge/TypeScript-strict-245A8D?style=flat-square&logo=typescript&logoColor=white" />
    <img alt="Vite 5" src="https://img.shields.io/badge/Vite-5-646CFF?style=flat-square&logo=vite&logoColor=white" />
    <img alt="Tailwind CSS" src="https://img.shields.io/badge/Tailwind_CSS-3-06B6D4?style=flat-square&logo=tailwindcss&logoColor=white" />
    <img alt="Supabase Postgres" src="https://img.shields.io/badge/Supabase-Postgres-3ECF8E?style=flat-square&logo=supabase&logoColor=white" />
    <img alt="Vercel Production" src="https://img.shields.io/badge/Vercel-production-111111?style=flat-square&logo=vercel&logoColor=white" />
    <img alt="License MIT" src="https://img.shields.io/badge/License-MIT-BB4D4D?style=flat-square" />
  </p>
</div>

> [!IMPORTANT]
> **Built for Seamless Mainland China & Global Access:** All UI, serif Latin, and monospace fonts are self-hosted via `@fontsource/*` inside the Vite bundle—zero external `fonts.googleapis.com` or `fonts.gstatic.com` dependencies. Database and billing calls proxy through same-origin `/api/*` Vercel Serverless Functions.

> [!NOTE]
> **Dual-Mode Backend (`Supabase` + Automatic `Demo` Fallback):** Configure `SUPABASE_URL`, `SUPABASE_SERVICE_ROLE_KEY`, and `JWT_SECRET` for full multi-device PostgreSQL persistence. When environment variables are not yet configured, AnatoFlow automatically runs in full-featured local Demo Mode (`src/services/demoStore.ts`) so authentication, campus discount codes (`BSU2026`), code redemption, and the Admin Dashboard work immediately out of the box.

---

## Choose Your Path

| Who you are | Start here | What you get |
| --- | --- | --- |
| **Figure & Anatomy Artist** | [Interactive Studio](https://anatoflow.com/#studio) · [4-Step Path](https://anatoflow.com/#learning-path) | Simplified geometric analogies (levers, pulleys, converging fans), 360° proportion intuition, and clean SVG / 2× PNG plates. |
| **Sports & Rehab Specialist** | [Mechanics → Motion](https://anatoflow.com/#mechanics-motion) · [Pro Studio](https://anatoflow.com/#plans) | Real-time Concentric / Eccentric / Isometric phases, tendon elastic recoil, synergist vs. antagonist vectors, and rehab/coaching cues. |
| **Medical & Kinesiology Student** | [15-Chapter Index](https://anatoflow.com/#chapters) · [Campus Code `BSU2026`](https://anatoflow.com/#plans) | Bilingual EN/中文 + italicized Latin nomenclature, origins (Royal Blue), insertions (Leaf Green), innervation, blood supply, and sarcomere cross-bridge physics. |
| **Campus Ambassador / Admin** | [Deployment & Growth Playbook](./docs/DEPLOYMENT_AND_GROWTH.md) | Admin invite codes (`BSU-FANJUNHUA-ADMIN`), 7-day trial & Pro code batch generator, `35%` referral attribution (`?ref=bsu-fjh`), and 1-click WeChat order approval. |
| **Full-Stack Engineer** | [API Reference](#api-endpoints) · [Supabase Schema](./supabase/schema.sql) | TypeScript strict frontend + NodeNext ESM Vercel Serverless API + atomic SQL code redemption + CI verification workflow. |

---

## System Architecture

```mermaid
flowchart TD
    User["Global & Mainland China Users (Custom Domain)"] --> DNS["GeoDNS Routing"]
    DNS -->|"Mainland China Traffic"| CN["Phase 0: Vercel China CNAME (cname-china.vercel-dns.com)<br/>Phase 1 (Post-ICP): Tencent EdgeOne Pages"]
    DNS -->|"Global Traffic"| Global["Vercel Global Edge Network"]
    CN --> Client["Vite React SPA + Self-Hosted @fontsource Fonts<br/>(60 FPS Parametric SVG Kinematics)"]
    Global --> Client
    Client -->|"Same-Origin /api/*"| API["Vercel Serverless Functions (api/*)"]
    API -->|"Supabase Configured"| DB[("Supabase PostgreSQL<br/>users · codes · redemptions · orders")]
    API -->|"Not Configured (503 DEMO_MODE)"| Demo["Automatic Local Demo Store<br/>(src/services/demoStore.ts)"]
    Pay["WeChat Manual / Afdian Webhook / Future LTZF & Stripe"] --> API
```

---

## Key Capabilities

### 1. 14 Live Parametric Tissue & Joint-Complex Rigs (`60 FPS` SVG Kinematics)

Every animation is mathematically driven in real time (`src/utils/kinematics.ts`) rather than pre-rendered video, allowing instant scrubbing across 60 frames, `0.25×`–`2×` playback speeds, and dynamic contraction modes (`3 Free + 11 Pro` rigs, paired with quick symptom search, a 6-region joint directory, 14 Training & Rehab Field Cards, and offline PWA support):

| Chapter | Specimen | Latin Nomenclature | System | Mechanical Analogy | Tier |
| --- | --- | --- | --- | --- | --- |
| `CH 07` | **Biceps Brachii** | *Musculus biceps brachii* | Skeletal Muscle | 3rd-class elbow lever + radioulnar supination torque | **Free** |
| `CH 06` | **Pectoralis Major** | *Musculus pectoralis major* | Skeletal Muscle | 3-head converging fan twisting into a 180° bilaminar tendon | **Free** |
| `CH 08` | **Forearm Pronation & Supination** | *Articulatio radioulnaris* | Joint Mechanics | Pivoting cylinder axis & folded-ribbon crossover over ulna | **Free** |
| `CH 05` | **Deltoid Shoulder Complex** | *Musculus deltoideus* | Skeletal Muscle | Humeral pulley wheel + supraspinatus 0–15° initiation | **Pro** |
| `CH 05` | **Scapulothoracic Complex** | *Articulatio scapulothoracica* | Joint Mechanics | 2:1 scapulohumeral rhythm, trap-serratus upward rotation couple & winged scapula | **Pro** |
| `CH 05` | **Rotator Cuff (4-Muscle Synergy)** | *Musculi cuff rotatoria (SITS)* | Skeletal Muscle | Humeral head depression centering force countering deltoid shear & impingement | **Pro** |
| `CH 11` | **Hamstrings & Posterior Chain** | *Musculi ischiocrurales* | Skeletal Muscle | Biarticular pliers lever driving hip extension & knee flexion | **Pro** |
| `CH 10` | **Hip Joint Complex** | *Articulatio coxae* | Joint Mechanics | Sagittal hip-hinge extension vs. coronal single-leg Trendelenburg balance | **Pro** |
| `CH 04` | **Core Cylinder & Spine Chain** | *Rectus abdominis & Columna vertebralis* | Spine & Core | Articulated vertebral blocks, disc wedging & 360° IAP cylinder bracing | **Pro** |
| `CH 12` | **Achilles Tendon & Triceps Surae** | *Tendo calcaneus* | Tendon & Fascia | Class-2 plantarflexion lever + collagen crimp elastic recoil | **Pro** |
| `CH 13` | **Ankle Joint Complex & Windlass** | *Articulatio talocruralis & subtalaris* | Joint Mechanics | Talocrural DF/PF, subtalar eversion & plantar fascia windlass arch lock | **Pro** |
| `CH 02` | **Thoracic Diaphragm & Ribcage** | *Diaphragma et Cavitas thoracis* | Organ System | Bucket-handle rib rotation + Boyle's Law piston (`ΔV ↑ → P ↓`) | **Pro** |
| `CH 02` | **Cardiac Myocardium & Valves** | *Myocardium et Valvae cordis* | Organ System | Dual-pump chamber cycle, helical LV thickening & Purkinje wave | **Pro** |
| `CH 01` | **Sarcomere Cross-Bridge Engine** | *Sarcomera · Myofilamentum* | Micro-Tissue | Ratchet tug-of-war: constant A-band, shrinking I-band & H-zone | **Pro** |

### 2. Semantic Anatomical Color System & 6 Dissection Layers

- **Origin Landmarks** (`#2E66B8` Royal Blue) & **Insertion Landmarks** (`#2E8B57` Leaf Green) mapped directly onto bones and fibrous rings
- **Force Vectors** (`#BB4D4D` Crimson prime mover, Blue synergist, Green antagonist directional arrows)
- **Onion-Skin Excursion Ghosts** (`Pro`) — translucent multi-frame range-of-motion arcs
- **Simplified Geometric Form** (`Pro`) — mechanical levers, pulleys, pistons, and ratchets overlaid on anatomy
- **Deep Layer Cutaway** (`Pro`) — translucent superficial fibers exposing joint capsules, deep muscles, nerves, and titin springs
- **Bilingual + Latin Callouts** (`EN / 简体中文`) — clean leader lines toggleable for uncluttered artwork export (`PNG 2×` & `SVG`)

---

## Commercialization, Pricing & Campus Ambassador System

| Tier | China (RMB) | Global (USD) | Included Access |
| --- | --- | --- | --- |
| **Free Explorer** | **¥0** | **$0** | 3 core rigs without login, Origin/Insertion & Force Vector layers, all 14 Training & Rehab Field Cards, watermarked PNG/SVG export |
| **Pro Lifetime** | **¥99** *(BSU code `BSU2026`: **¥69**)* | **$39** *(vs. $229 competitors)* | All 14 tissue & joint rigs (3 Free + 11 Pro), all 6 dissection layers, Eccentric/Isometric modes, clean watermark-free 2× PNG & SVG export, 3-discipline study notes |
| **Creator / Coach** | **¥249** | **$99** | All Pro features + classroom/lecture & social video commercial license + priority rig requests |
| **Campus / Lab Team (5+)** | **¥49 / seat** | **$25 / seat** | Bulk activation codes issued via Admin Dashboard for university labs, dorms, and training studios |

### Built-in Growth & Admin Workflows
- **Referral Attribution (`?ref=bsu-fjh`)**: Automatically captured in `localStorage` for 30 days and auto-switches campus referral traffic to `简体中文` + `CNY`.
- **Admin Invite Codes**: Registering with `BSU-FANJUNHUA-ADMIN` (BSU partner admin) or `ANATOFLOW-FOUNDER-ADMIN` (super admin) grants instant Admin Dashboard access without sharing plaintext credentials.
- **Admin Dashboard (`AdminDashboardModal`)**:
  - KPI overview & per-channel **35% ambassador commission** breakdown
  - One-click referral link & WeChat/Xiaohongshu copy generator
  - User role (`user` / `partner` / `admin` / `super_admin`) & plan management
  - Batch code studio (7-day trial, Pro/Creator activation, ¥30 campus discount codes)
  - One-click approval/rejection for manual WeChat transfer orders

---

## API Endpoints

| Method & Route | Auth | Purpose |
| --- | --- | --- |
| `GET /api/health` | Public | Reports runtime storage mode (`supabase` vs. `demo`) |
| `POST /api/auth/register` | Public | Registers user with `bcryptjs` hash, referral capture, & optional admin invite code |
| `POST /api/auth/login` | Public | Authenticates user and sets `HttpOnly` JWT session cookie |
| `POST /api/auth/logout` | Public | Clears session cookie |
| `GET /api/auth/me` | Session | Returns latest authenticated `UserProfile` |
| `POST /api/billing/redeem` | Auth | Atomically redeems an activation/trial code and upgrades `plan` |
| `GET /api/billing/checkout` | Public | Validates discount code (`?validateCode=BSU2026`) |
| `POST /api/billing/checkout` | Auth | Creates order, applies discount & 35% channel commission |
| `POST /api/webhooks/afdian` | Webhook | Handles Afdian payment callbacks idempotently |
| `GET /api/admin/overview` | Admin | Aggregates user/order KPIs and channel commission metrics |
| `GET, PATCH /api/admin/users` | Admin | Searches users and updates role or plan tier |
| `GET, POST, PATCH /api/admin/codes` | Admin | Lists, batch-generates, and toggles redemption/discount codes |
| `GET, PATCH /api/admin/orders` | Admin | Lists orders and approves/rejects manual WeChat orders |

---

## Tech Stack

| Layer | Technology |
| --- | --- |
| **Frontend** | React 18, TypeScript (strict), Vite 5, Tailwind CSS v3, Lucide React |
| **Fonts (Self-Hosted)** | `@fontsource/plus-jakarta-sans`, `@fontsource/newsreader`, `@fontsource/jetbrains-mono` |
| **Kinematics Engine** | Custom deterministic SVG path & vector math (`src/utils/kinematics.ts`) |
| **Serverless API** | Vercel Functions (`@vercel/node`, NodeNext ESM) |
| **Database & Auth** | Supabase PostgreSQL (`@supabase/supabase-js`), `bcryptjs`, `jsonwebtoken` |
| **CI/CD & Hosting** | GitHub Actions (`ci.yml`) + Vercel Production (EdgeOne Pages ready post-ICP) |

---

## Repository Structure

```text
anatoflow/
├── api/                         # Vercel Serverless Functions (ESM with .js imports)
│   ├── _lib/                    # Supabase client, row mappers, bcrypt/JWT auth helpers
│   ├── auth/                    # register, login, logout, me
│   ├── billing/                 # redeem, checkout & discount validation
│   ├── webhooks/                # afdian payment callback
│   ├── admin/                   # overview, users, codes, orders
│   └── health.ts                # Runtime mode & DB readiness check
├── docs/
│   └── DEPLOYMENT_AND_GROWTH.md # China/Global domain routing & BSU 4-week rollout guide
├── public/
│   └── icon.svg                 # AnatoFlow anatomical geometric emblem
├── src/
│   ├── components/
│   │   ├── admin/               # AdminDashboardModal (KPIs, users, codes, orders)
│   │   ├── animations/          # 14 live 60fps SVG tissue & joint rigs + TissueStageRenderer
│   │   ├── auth/                # AuthModal (login/register, referral & admin invite codes)
│   │   ├── billing/             # UpgradeModal (CNY/USD, BSU2026 discount, redeem, WeChat)
│   │   ├── sections/            # FieldManualDirectory, HeroStack, Crossroads, 15 Chapters, Plans
│   │   └── studio/              # TissueStudio, FieldCardPanel, StudioControls, AnatomyInspector
│   ├── context/                 # AuthContext (session, modals, ?ref= attribution)
│   ├── data/                    # Bilingual tissues.ts, chapters.ts, i18n.ts
│   ├── services/                # authApi.ts + automatic local demoStore.ts fallback
│   ├── types/                   # anatomy.ts & auth.ts shared contracts
│   └── utils/                   # kinematics.ts & watermark-aware exportSvg.ts
├── supabase/
│   └── schema.sql               # PostgreSQL DDL & initial BSU seed codes
├── .github/                     # CI workflow & issue templates
├── .env.example                 # Environment variable template
├── tsconfig.api.json            # Strict NodeNext check for api/
└── vercel.json                  # /api/* & SPA rewrites
```

---

## Local Development & Production Setup

### 1. Run Locally

```bash
git clone https://github.com/computersciencefreshmen/kineatlas.git
cd kineatlas
npm install
npm run dev
```

### 2. Verify Type Safety & Zero External Google Fonts

```bash
npx tsc -p tsconfig.app.json --noEmit
npx tsc -p tsconfig.api.json --noEmit
npm run build
```

### 3. Enable Cloud PostgreSQL (Supabase + Vercel)

1. Run [`supabase/schema.sql`](./supabase/schema.sql) inside your Supabase SQL Editor.
2. Add the environment variables from [`.env.example`](./.env.example) (`SUPABASE_URL`, `SUPABASE_SERVICE_ROLE_KEY`, `JWT_SECRET`, `ADMIN_INVITE_CODES`) in Vercel Project Settings → Environment Variables and redeploy.
3. For Mainland China acceleration without waiting for ICP filing, bind a custom domain in Vercel using `cname-china.vercel-dns.com`. See [`docs/DEPLOYMENT_AND_GROWTH.md`](./docs/DEPLOYMENT_AND_GROWTH.md) for full details.

[![Deploy with Vercel](https://vercel.com/button)](https://vercel.com/new/clone?repository-url=https://github.com/computersciencefreshmen/kineatlas)

---

## License

Released under the [MIT License](./LICENSE). Built for anatomical, artistic, sports-science, and medical education.
