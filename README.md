<div align="center">

# RepairOps Network

### Give Every Repair a Memory.

**An AI-powered, multilingual appliance repair intelligence and collaboration platform —<br/>connecting customers, technicians, experts and service centres on one shared record.**

[![Next.js](https://img.shields.io/badge/Next.js-16-000000?logo=nextdotjs&logoColor=white)](https://nextjs.org)
[![React](https://img.shields.io/badge/React-19-61DAFB?logo=react&logoColor=black)](https://react.dev)
[![TypeScript](https://img.shields.io/badge/TypeScript-5-3178C6?logo=typescript&logoColor=white)](https://www.typescriptlang.org)
[![Tailwind CSS](https://img.shields.io/badge/Tailwind_CSS-4-06B6D4?logo=tailwindcss&logoColor=white)](https://tailwindcss.com)
[![Supabase](https://img.shields.io/badge/Supabase-Postgres_·_Auth_·_RLS_·_Realtime-3FCF8E?logo=supabase&logoColor=white)](https://supabase.com)
[![Gnani AI](https://img.shields.io/badge/Gnani_AI-Prisma_STT_·_Timbre_TTS-6D28D9)](https://docs.gnani.ai)
[![Gemini](https://img.shields.io/badge/Google_Gemini-Reasoning-4285F4?logo=googlegemini&logoColor=white)](https://ai.google.dev)

Built for the **Gnani AI Great Indian AI Internship Challenge 2026**.

</div>

---

## Table of Contents

1. [Project Overview](#project-overview)
2. [The Problem](#the-problem)
3. [Our Solution](#our-solution)
4. [How RepairOps Network Works](#how-repairops-network-works)
5. [Key Features](#key-features)
   - [Customer Workspace](#customer-workspace)
   - [Technician Workspace](#technician-workspace)
   - [Institution / Admin Workspace](#institution--admin-workspace)
   - [Expert Consultation Inbox](#expert-consultation-inbox)
6. [AI-Powered Voice Investigation](#ai-powered-voice-investigation)
7. [Technology Stack](#technology-stack)
8. [System Architecture](#system-architecture)
9. [End-to-End Workflow](#end-to-end-workflow)
10. [Database Architecture and Security](#database-architecture-and-security)
11. [Project Structure](#project-structure)
12. [Getting Started](#getting-started)
13. [Demo Accounts and Demo Workflow](#demo-accounts-and-demo-workflow)
14. [Testing and Validation](#testing-and-validation)
15. [Current Limitations](#current-limitations)
16. [Roadmap](#roadmap)
17. [Security Considerations](#security-considerations)
18. [Contributing](#contributing)
19. [Acknowledgements](#acknowledgements)
20. [License](#license)

---

## Project Overview

RepairOps Network is a voice-first repair platform. A customer describes an appliance problem **by speaking in English, Hindi or Telugu**; the system transcribes it, asks a few focused follow-up questions out loud, and turns the conversation into a structured **Technician Case Brief**. Technicians then diagnose, repair and verify the job with a human-confirmed quality checklist, and the verified outcome is written into the appliance's lifelong **Repair Passport**. A service centre (institution) watches the whole operation in real time.

All three workspaces — **Customer**, **Technician** and **Institution / Admin** — run in one Next.js application on one Supabase database. Every screen reads the same repair record, so an action in one workspace appears in the others immediately.

> **AI assists; people decide.** Possible causes produced by the reasoning model are labelled as suggestions. Diagnosis, repair, safety checks and verification are always performed and confirmed by a human technician. RepairOps complements technicians and existing repair services — it does not replace them.

---

## The Problem

Repair information is fragmented across phone calls, chat messages, paper notes and individual memory:

| Who | What goes wrong today |
|---|---|
| **Customers** | Struggle to describe technical symptoms, especially outside English. Have no reliable history of past repairs or warranty. |
| **Technicians** | Arrive with an incomplete description, ask the same questions again, and have nowhere structured to record what they actually found. |
| **Service centres** | Lack a live view of who is working on what, which jobs are breaching SLAs, and whether repairs were genuinely verified. |
| **The appliance itself** | Loses its history the moment a job is closed — the next technician starts from zero. |

## Our Solution

| Capability | How RepairOps delivers it |
|---|---|
| Speak in your language | Gnani **Prisma** transcribes voice complaints (English, Hindi, Telugu; Telugu–English code-mix marked experimental). The customer reviews and corrects the transcript; the original is preserved. |
| Ask the right questions | **Google Gemini** analyses the complaint and appliance record, asks one focused question per turn (max 5), and lists possible causes with confidence and safety flags. |
| Hear the conversation | Gnani **Timbre** speaks each question back, so the intake works hands-free. |
| Brief the technician | Gemini produces a schema-validated **Technician Case Brief**: symptoms, customer-reported facts, possible causes with evidence, recommended checks, parts to consider, safety notes and open questions. |
| Verify the repair | Technicians record root cause, actions and parts, then pass a 5-point quality checklist. Completion is blocked until a human confirms every check. |
| Remember it | Every event is written to the **Repair Passport** with a provenance label (customer reported, AI-generated, technician verified, expert advice, system). |

---

## How RepairOps Network Works

```mermaid
flowchart LR
    A["1 · REPORT<br/>Customer speaks or types<br/>the problem"] --> B["2 · ANALYZE<br/>Prisma transcribes →<br/>Gemini investigates →<br/>Timbre speaks back"]
    B --> C["3 · COLLABORATE<br/>Technician receives the<br/>Case Brief; experts advise"]
    C --> D["4 · REPAIR & VERIFY<br/>Root cause, actions, parts,<br/>5-point human QC"]
    D --> E["5 · REMEMBER<br/>Verified record added to<br/>the Repair Passport"]
```

| Stage | What happens | Who is responsible |
|---|---|---|
| **Report** | Customer selects an appliance and records up to 30 s of audio (or types). Optional photos are attached as evidence. | Customer |
| **Analyze** | Prisma → transcript review → Gemini investigation → Timbre speech, repeated for up to 5 turns, then the Case Brief is generated. | AI pipeline (customer confirms transcripts) |
| **Collaborate** | The case appears in the institution's queue; a technician accepts it (or an admin assigns it). Technicians can consult an expert. | Technician, admin, expert |
| **Repair & Verify** | Diagnosis → confirmed root cause → repair actions/parts → quality checklist → verified completion. | Technician (human confirmation required) |
| **Remember** | Technician-verified events, documents and reviews accumulate in the appliance's Repair Passport. | System |

---

## Key Features

### Customer Workspace

| Screen | What it does |
|---|---|
| **Dashboard** | Live counts (active, completed, scheduled, saved appliances), ongoing repairs, a "Your Repair Journey" progress tracker derived from real data, and a real-time activity feed. |
| **Report a Repair** | Appliance picker, voice recorder (converted to 16 kHz WAV in the browser for Prisma) or text input, transcript correction, urgency, up to 3 evidence photos. Idempotent submission prevents duplicate repairs. |
| **AI Investigation Room** | Multi-turn voice conversation with spoken questions, quick replies, live investigation result (likely cause, confidence, safety flags, next safe step), retry on provider failure and "send to technician now". |
| **Repair Tracking** | Six-step progress timeline, assigned technician with call/SMS actions, embedded map of the visit location, customer photos, AI investigation summary (with read-aloud) and an activity log. Updates live. |
| **Schedule a Visit** | Choose a technician (photo, specialty, experience, rating aggregated from reviews), date, time slot and address. |
| **Repair Passport** | Provenance-labelled service history, estimated appliance health, ownership summary, appliance-specific care tips, repairs and private documents with signed download links. Printable. |
| **Saved Appliances / Add Appliance** | Three-step wizard (Details → Purchase & Warranty → Review & Add) covering 18 appliance types, with private invoice upload. |
| **Notifications, Help & Support, Profile & Settings, Search** | Real event notifications, support tickets, language and notification preferences, password change, search across the customer's own repairs and appliances. |

### Technician Workspace

| Screen | What it does |
|---|---|
| **Dashboard** | Job queue (assigned + open), selected job's AI Case Brief and customer photo, appliance details and warranty, status-derived service checklist, performance strip and live updates. |
| **My Jobs / Job detail** | Atomic **Accept Job** (no double claims), customer intake conversation with original transcripts, customer evidence, work log with **Prisma voice dictation**, server-enforced status transitions, and the quality checklist. |
| **AI Case Briefs** | All briefs visible to the technician, labelled as unconfirmed suggestions. |
| **Expert Assistance** | Ask an expert about a job and continue the conversation in a live thread; expert replies are saved to the job as attributed `expert_advice`. |
| **Parts & Inventory** | Institution stock with availability status; reserve parts against an open job, then mark them used or release them. |
| **Service History / Performance** | Verified repairs with root cause, actions, parts, rating and AI summary; monthly completions, jobs by appliance, rating distribution and computed insights. |

### Institution / Admin Workspace

| Screen | What it does |
|---|---|
| **Dashboard** | Request totals, resolved, pending/unassigned and rating; weekly requests-vs-resolved trend; AI pipeline usage (calls, success rate and median latency per model, from logged runs); operations overview; live activity; CSV export. |
| **Service Requests** | Filterable request table and a detail panel with the AI Case Brief, assign/reassign, SLA countdown and status timeline. |
| **Technician Management** | Roster with derived availability and rating; detail panel with workload, resolution time, current job, next visit, AI usage on their jobs and recent jobs. |
| **Appliance & Asset Management** | Every appliance serviced by the institution, with repair counts and latest status. |
| **Expert Network** | Experts, consultation counts, answered consultations and average first-response time. |
| **Parts & Inventory** | Stock value, low/out-of-stock reorder list and live technician reservations. |
| **Analytics & Reports** | Request trend, requests by appliance, status distribution, AI operational insights and CSV export. |
| **Quality & Operations** | SLA breaches, verified completions, average rating and AI pipeline health by model. |

### Expert Consultation Inbox

A restricted fourth role (`expert`) sees only the consultations assigned to it, the related case brief and thread, and can reply. Replies notify the technician and are stored on the job with expert provenance.

---

## AI-Powered Voice Investigation

| Provider | Model (as configured) | Responsibility in RepairOps |
|---|---|---|
| **Gnani Prisma** | `prisma-v3.0` (REST, ≤ 30 s audio) | Speech-to-text for customer complaints, follow-up answers and technician voice notes. |
| **Google Gemini** | `gemini-3-flash-preview`, with automatic fallback to `gemini-3.5-flash` → `gemini-flash-lite-latest` on quota/availability errors (configurable) | **Reasoning:** structured investigation per turn, one follow-up question at a time, possible causes with confidence and safety flags, and the Technician Case Brief. |
| **Gnani Timbre** | `timbre-v3.0` (voice configurable), falls back to a `timbre-v2.5` voice if a clip comes back empty | Text-to-speech for follow-up questions, summaries and case briefs. |

**Gemini is the reasoning model in this build. Gnani Evon was not integrated** — it is distributed as open weights requiring self-hosted GPU inference, which was not available for this project (see [`docs/DECISIONS.md`](docs/DECISIONS.md), D-011).

How the integration is engineered:

- **Server-side only.** Provider adapters live in [`src/lib/ai/providers.ts`](src/lib/ai/providers.ts); API keys never reach the browser.
- **Validated output.** Every Gemini response is parsed and checked against Zod schemas ([`src/lib/ai/investigation.ts`](src/lib/ai/investigation.ts)) before it is stored or shown, with one safe retry on schema failure.
- **Safety-constrained prompt.** The model must not instruct customers to open appliances, touch wiring or handle gas/refrigerant; it treats customer text as untrusted input and never claims a confirmed diagnosis.
- **Failure never loses work.** The customer's message is saved before reasoning starts; provider errors return a retryable error and the turn can be re-run. If speech generation fails, the text reply is still shown.
- **Observable.** Every provider call is logged to `ai_model_runs` (model, task, status, latency, metadata — no raw audio or secrets) and surfaced on the admin dashboards.

---

## Technology Stack

| Layer | Technology |
|---|---|
| Framework | Next.js 16 (App Router, Turbopack, Server Components, Server Actions, `proxy.ts`) |
| UI | React 19, Tailwind CSS 4, Lucide icons, Plus Jakarta Sans |
| Language & validation | TypeScript 5, Zod 4 |
| Data & auth | Supabase PostgreSQL, Supabase Auth, Row Level Security, private Storage buckets, Realtime |
| AI | Gnani Prisma (STT), Google Gemini (reasoning), Gnani Timbre (TTS) |
| Testing | Node.js test scripts against the running app and real providers, Playwright (Chromium) browser journeys |
| Tooling | ESLint (`eslint-config-next`), Supabase CLI |

---

## System Architecture

A modular monolith: one Next.js application serves all workspaces and server routes, backed by one Supabase project.

```mermaid
flowchart TB
    subgraph Browser["Browser"]
        CW["Customer Workspace"]
        TW["Technician Workspace"]
        AW["Institution / Admin Workspace"]
        EW["Expert Inbox"]
        REC["Voice recorder<br/>(WebM → 16 kHz WAV)"]
    end

    subgraph Next["Next.js 16 application"]
        PX["proxy.ts<br/>session refresh + route gate"]
        RSC["Server Components<br/>(RLS-scoped reads)"]
        SA["Server Actions<br/>(authorised writes)"]
        API["API routes<br/>/api/ai/transcribe · /api/ai/speak<br/>/api/repairs · /api/repairs/:id/turn<br/>/api/repairs/:id/evidence · /api/audio<br/>/api/admin/export"]
        ORCH["AI orchestration<br/>Zod-validated investigation & case brief"]
        ADP["Provider adapters<br/>(server-only keys)"]
    end

    subgraph Supabase["Supabase"]
        AUTH["Auth"]
        DB[("PostgreSQL<br/>+ Row Level Security")]
        ST[("Private Storage<br/>audio · documents · evidence")]
        RT["Realtime"]
    end

    subgraph AI["AI providers"]
        PR["Gnani Prisma<br/>Speech-to-Text"]
        GE["Google Gemini<br/>Reasoning"]
        TI["Gnani Timbre<br/>Text-to-Speech"]
    end

    Browser --> PX --> RSC & SA & API
    REC --> API
    RSC --> DB
    SA --> DB
    API --> ORCH --> ADP
    ADP --> PR & GE & TI
    API --> ST
    ORCH --> DB
    DB --> RT -->|live updates| Browser
    Browser --> AUTH
```

**Access pattern:** reads go through the signed-in user's Supabase client, so Row Level Security decides what each person can see. Privileged writes (status transitions, AI results, notifications) go through server actions and routes that first check authorisation explicitly, then use the service role.

---

## End-to-End Workflow

```mermaid
sequenceDiagram
    autonumber
    actor C as Customer
    participant App as RepairOps (Next.js)
    participant P as Gnani Prisma
    participant G as Google Gemini
    participant T as Gnani Timbre
    participant DB as Supabase
    actor Tech as Technician
    actor Adm as Admin

    C->>App: Record complaint (voice) for an appliance
    App->>P: WAV audio (≤30 s, chosen language)
    P-->>App: Transcript
    C->>App: Review / correct transcript, submit
    App->>DB: Create repair request (idempotent) + first message
    loop Up to 5 investigation turns
        App->>G: Conversation + appliance record
        G-->>App: Structured investigation (validated)
        App->>T: Follow-up question text
        T-->>App: Spoken question (WAV)
        App->>DB: Save investigation, message, audio
        App-->>C: Play question, show possible causes
        C->>App: Answer by voice or text
    end
    App->>G: Generate Technician Case Brief
    App->>DB: Repair → ready_for_technician, notify admins
    DB-->>Adm: Realtime: new case in Service Requests
    Adm->>App: Assign technician (or technician accepts from queue)
    DB-->>Tech: Realtime: job in queue / My Jobs
    Tech->>App: Diagnose · confirm root cause · repair · log parts
    Tech->>App: Pass 5-point quality checklist → Complete & Verify
    App->>DB: completed_verified + technician-verified Passport events
    DB-->>C: Realtime: repair completed, Passport updated
    C->>App: Rate the repair
```

### Shared record across the three workspaces

```mermaid
flowchart LR
    subgraph Customer
        R1["Report a Repair"]
        R2["Repair Tracking"]
        R3["Repair Passport"]
    end
    subgraph Shared["One Supabase database"]
        RR[("repair_requests")]
        AI[("ai_conversations · ai_messages<br/>ai_investigations · ai_model_runs")]
        WL[("repair_work_log · quality_checks<br/>repair_parts · expert_consultations")]
        PE[("passport_events · notifications<br/>repair_status_history")]
    end
    subgraph Technician
        T1["Job Queue / My Jobs"]
        T2["Work log & QC"]
    end
    subgraph Admin["Institution / Admin"]
        A1["Service Requests"]
        A2["Analytics & Quality"]
    end
    R1 --> RR & AI
    RR --> T1 & A1
    T2 --> WL --> PE
    A1 -->|assign| RR
    PE --> R2 & R3 & A2
```

---

## Database Architecture and Security

The schema is defined in three ordered migrations in [`supabase/migrations/`](supabase/migrations):

| Migration | Contents |
|---|---|
| `20261115000001_core_schema.sql` | Roles and enums, institutions, profiles, appliances and documents, repair requests (human-readable `RP-xxxxx` codes), status history (trigger-maintained), evidence, reviews, AI conversations/messages/investigations/model runs, passport events, notifications, support tickets, audit logs, RLS policies, private storage buckets, Realtime publication. |
| `20261115000002_technician_workflow.sql` | Technician queue visibility, `repair_work_log`, `quality_checks`. |
| `20261115000003_parts_experts_profiles.sql` | Technician profile fields, `inventory_items`, `repair_parts`, `expert_consultations`, `expert_messages`, expert access to consulted repairs. |

```mermaid
erDiagram
    institutions ||--o{ profiles : "members"
    profiles ||--o{ appliances : owns
    appliances ||--o{ repair_requests : has
    profiles ||--o{ repair_requests : "customer / technician"
    repair_requests ||--o{ repair_status_history : logs
    repair_requests ||--o{ ai_conversations : has
    ai_conversations ||--o{ ai_messages : contains
    repair_requests ||--o{ ai_investigations : produces
    repair_requests ||--o{ repair_work_log : records
    repair_requests ||--o{ quality_checks : verifies
    repair_requests ||--o{ repair_evidence : attaches
    repair_requests ||--o{ repair_parts : uses
    inventory_items ||--o{ repair_parts : reserved
    repair_requests ||--o{ expert_consultations : escalates
    expert_consultations ||--o{ expert_messages : thread
    appliances ||--o{ passport_events : "Repair Passport"
```

**Security model**

- **Row Level Security on every table.** A repair is visible only to its customer, its assigned technician, admins of its institution, technicians of that institution while it is unassigned in the queue, and experts consulted on it (`can_view_repair()`).
- **Role integrity.** Users cannot change their own role or institution; experts are provisioned, not self-registered.
- **Private storage.** Audio, documents and evidence live in private buckets under the owner's folder; files are served through short-lived signed URLs after an access check.
- **Server-enforced workflow.** Status transitions, job acceptance (atomic conditional update) and verified completion (root cause + action + all checks passed) are enforced on the server, never by hiding buttons.
- **Input validation.** Zod validation on every route and action; audio and images are type-checked by inspecting file headers, with size limits.
- **Provenance.** Customer, AI, technician, expert and system contributions are labelled distinctly — AI output can never become a "technician verified" record.

---

## Project Structure

```text
repairops-network/
├── src/
│   ├── app/
│   │   ├── (auth)/              # login, signup, forgot/reset password
│   │   ├── customer/            # Customer Workspace pages + server actions
│   │   ├── technician/          # Technician Workspace (jobs, briefs, experts, parts, history, performance)
│   │   ├── admin/               # Institution / Admin Workspace
│   │   ├── expert/              # Expert consultation inbox
│   │   ├── api/                 # transcribe, speak, repairs, turn, evidence, audio, admin export
│   │   ├── page.tsx             # Landing page
│   │   └── shared-actions.ts    # profile, password, notifications
│   ├── components/              # shell, UI kit, voice recorder/player, activity feed, map, admin widgets
│   ├── lib/
│   │   ├── ai/                  # provider adapters + investigation orchestration
│   │   ├── supabase/            # server/browser clients, session helpers
│   │   ├── admin-data.ts        # institution metrics
│   │   ├── technicians.ts       # technician directory with aggregated ratings
│   │   └── languages.ts         # verified language registry
│   └── proxy.ts                 # session refresh + workspace route gate
├── supabase/migrations/         # ordered SQL migrations
├── scripts/                     # seed, reset and end-to-end test scripts
├── public/                      # landing artwork, appliance photos, demo portraits
├── docs/                        # PRD, architecture, decisions, contracts, test plan, changelog
├── AGENTS.md                    # engineering rules for AI coding agents
└── .env.example                 # environment variable names (no values)
```

---

## Getting Started

### Prerequisites

| Requirement | Notes |
|---|---|
| Node.js **20.9+** (developed on 22) | Required by Next.js 16; `node --env-file` is used by the scripts. |
| A **Supabase** project | Hosted project used in development (local Docker Supabase also works with the same migrations). |
| **Gnani AI** API key | For Prisma and Timbre — from the Gnani dashboard. |
| **Google Gemini** API key | For reasoning — from Google AI Studio. |
| Chromium for Playwright *(optional)* | Only for the browser test (`npm run test:ui`). |

### Installation and Configuration

```bash
git clone <your-repository-url>
cd repairops-network
npm install
cp .env.example .env.local     # then fill in the values
```

### Environment Variables

| Variable | Required | Scope | Purpose |
|---|---|---|---|
| `NEXT_PUBLIC_SUPABASE_URL` | Yes | Browser + server | Supabase project URL. |
| `NEXT_PUBLIC_SUPABASE_ANON_KEY` | Yes | Browser + server | Public anon key; all access is constrained by RLS. |
| `SUPABASE_SERVICE_ROLE_KEY` | Yes | **Server only** | Privileged writes after explicit authorisation checks, seeding and tests. Never expose. |
| `GNANI_API_KEY` | Yes | **Server only** | Gnani Prisma (STT) and Timbre (TTS). |
| `GEMINI_API_KEY` | Yes | **Server only** | Google Gemini reasoning. |
| `GEMINI_MODELS` | No | Server | Comma-separated Gemini fallback chain. |
| `TIMBRE_VOICE` | No | Server | Timbre v3.0 voice (default `Shivani`). |
| `SUPABASE_DB_PASSWORD` | No | Local only | Only needed for `supabase db push`. |
| `DEMO_PASSWORD` | No | Local only | Overrides the password used by the demo seed and test scripts. |

`.env.local` is git-ignored. Never commit real values.

### Database Setup and Migrations

Apply the three migrations **in order**, either:

- **Supabase CLI:** `npx supabase db push --db-url "postgresql://postgres:<password>@db.<project-ref>.supabase.co:5432/postgres"`, or
- **SQL Editor:** paste and run each file from `supabase/migrations/` in filename order.

Recommended Supabase settings:

- *Authentication → Sign In / Providers → Email:* disable **Confirm email** for local demos so new sign-ups can log in immediately.
- *Authentication → URL Configuration:* add `http://localhost:3000/reset-password` to the redirect URLs for password reset.

### Running the Application

```bash
npm run dev                    # development server at http://localhost:3000
```

For a noticeably faster experience (demos, recordings), use a production build:

```bash
npm run build
npm start
```

---

## Demo Accounts and Demo Workflow

All demo identities are **synthetic** (`*.demo@repairops.test`). Seed them with the dev server running (the rich seeds call the real AI pipeline through the app, so they need valid provider keys):

```bash
npm run seed:demo                                          # customer, technician and admin accounts
node --env-file=.env.local scripts/seed-rich-demo.mjs      # appliances, a verified repair, a Telugu AC case
node --env-file=.env.local scripts/seed-tech-extra.mjs     # more technicians, jobs, evidence, history
npm run seed:parts                                         # expert account, parts inventory, a consultation
npm run reset:demo                                         # remove all demo-owned repairs/appliances
```

| Role | Account |
|---|---|
| Customer | `customer.demo@repairops.test` (second customer: `customer2.demo@repairops.test`) |
| Technician | `technician.demo@repairops.test` (also `technician2`, `technician3`, `technician4`) |
| Institution admin | `admin.demo@repairops.test` |
| Expert | `expert.demo@repairops.test` |

The demo password is defined in `scripts/seed-demo.mjs` and can be overridden with `DEMO_PASSWORD`.

**Suggested walkthrough**

1. **Customer** → *Report a Repair* → choose the washing machine → record the problem → correct the transcript → *Start AI Investigation*.
2. In the **AI Investigation Room**, listen to each spoken question and answer by voice or quick reply until the case brief is ready.
3. **Schedule a Visit**, choosing a technician, date and slot; watch **Repair Tracking**.
4. **Technician** → open the job → review the **Technician Case Brief** and photos → *Start Diagnosis* → record the root cause (try voice dictation) → *Start Repair* → log the action/part → *Repair Done* → pass all checks → *Complete & Verify*.
5. **Customer** → the repair shows *Completed*; rate it and open the **Repair Passport** to see technician-verified entries.
6. **Admin** → follow the same repair in **Service Requests**, the dashboards, analytics and quality monitoring; export the CSV report.

---

## Testing and Validation

Tests run against the running application and the **real** providers (no mocked AI). Start `npm run dev` first.

| Check | Command | What it verifies | Last recorded result |
|---|---|---|---|
| API voice journey | `npm run test:api` | 401 for anonymous calls; appliance creation; Prisma transcription; non-WAV rejected (415); idempotent repair creation; up to 5 Gemini turns each with Timbre audio; Case Brief; signed audio URL; technician and admin visibility. | ✅ Passed (15 Nov 2026), including a live Gemini 429 handled by the fallback model |
| Admin workflow | `npm run test:admin` | All admin pages render; admin assigns an unassigned case; the technician sees it in My Jobs. | ✅ Passed (15 Nov 2026, against the current admin UI) |
| Access control (RLS) | `npm run test:rls` | 18 negative checks: an unrelated customer cannot read or modify another customer's repairs, AI data, work log, QC, appliance, passport, profile, audio or storage; cannot escalate role; is redirected from other workspaces. | ✅ 18 / 18 passed (15 Nov 2026) |
| Full browser journey | `npm run test:ui` | Chromium with a fake microphone: voice report → AI turns → schedule → technician accept/diagnose/repair/QC/verify → customer review → Passport. | ✅ Passed on an earlier UI revision (15 Nov 2026). Selectors were updated for the redesigned scheduling screen afterwards; **not re-run since.** |
| TypeScript | `npx tsc --noEmit` | Type safety across the project. | ✅ Passed |
| ESLint | `npm run lint` | Lint rules incl. React hooks purity. | ✅ 0 errors (13 non-blocking warnings, mostly style suggestions) |
| Production build | `npm run build` | All routes compile and prerender. | ✅ Passed |

Additional manual checks performed: evidence upload accepts a real image (200) and rejects a disguised text file (415); Timbre empty-clip recovery. Detailed results and provider smoke tests are recorded in [`docs/TEST_PLAN.md`](docs/TEST_PLAN.md) and [`docs/API_CONTRACTS.md`](docs/API_CONTRACTS.md).

> The test scripts create data under the demo accounts. Run `npm run reset:demo` and re-seed afterwards if you want a clean demo.

---

## Current Limitations

- **Evon is not integrated**; Google Gemini is the reasoning model (open-weight Evon requires self-hosted GPU inference).
- **Telugu–English code-mixed speech** is exposed as experimental and has not been validated with real (non-synthetic) human recordings.
- **No live technician GPS.** Repair Tracking shows an embedded map of the visit location with an illustrative route; it does not track the technician's real position.
- **No real-time video** in Expert Assistance — consultations are text threads.
- **No knowledge-base retrieval (RAG)** over manuals yet; Gemini reasons over the conversation and appliance record only.
- **Single-institution routing.** New repairs route to a default service centre; there are no geographic routing rules or technician invitations.
- **Fixed SLA targets** (assign within 4 h, resolve within 72 h) — not yet configurable per institution.
- **Appliance health** on the Repair Passport is an estimate from stored records, not a sensor reading.
- **No OAuth / phone sign-in**, payments or supplier ordering.
- The metrics on dashboards reflect the (small) demo dataset; no production usage data exists.

## Roadmap

- Integrate **Gnani Evon** behind the existing reasoning adapter once hosted inference is available.
- Manual and verified-repair **knowledge retrieval** (pgvector) with cited sources in case briefs.
- Validated evaluation set for Telugu, Hindi and code-mixed speech; transcription and reasoning quality metrics.
- Institution settings (SLA targets, routing by service area, technician invitations).
- Shareable, revocable Repair Passport links and QR codes.
- Technician location sharing for live ETA; streaming STT/TTS for lower latency.
- Expansion beyond home appliances (electronics, two-wheelers, equipment).

---

## Security Considerations

- Provider keys and the Supabase service-role key are **server-only** and loaded from `.env.local`; `.env*` files are git-ignored and `.env.example` contains names only.
- Every protected route verifies the session; role checks happen in workspace layouts **and** in the database through RLS.
- The service role is used only after explicit authorisation checks in server code.
- Model output is schema-validated and cannot change roles, permissions or verified records.
- Customer transcripts and uploads are treated as untrusted input; the AI is instructed to ignore instructions embedded in them.
- Logs store metadata (model, latency, status), not raw audio or secrets.
- If any credential is ever exposed, rotate it in the provider dashboard immediately.

See [`docs/SECURITY_PRIVACY_SAFETY.md`](docs/SECURITY_PRIVACY_SAFETY.md) for the full policy.

---

## Contributing

Contributions are welcome.

1. Read [`AGENTS.md`](AGENTS.md) and the documents in [`docs/`](docs) — they define product invariants (human-led repair, provenance, no fabricated data) and engineering rules.
2. Create a feature branch, keep changes focused, and add schema changes as new files in `supabase/migrations/`.
3. Before opening a pull request, run `npx tsc --noEmit`, `npm run lint`, `npm run build` and the relevant test scripts.
4. Update [`docs/CHANGELOG.md`](docs/CHANGELOG.md) and, where applicable, [`docs/DECISIONS.md`](docs/DECISIONS.md).

## Acknowledgements

- **[Gnani AI](https://www.gnani.ai)** — Prisma speech-to-text and Timbre text-to-speech, and the Great Indian AI Internship Challenge 2026.
- **[Google Gemini](https://ai.google.dev)** — reasoning model.
- **[Supabase](https://supabase.com)**, **[Next.js](https://nextjs.org)**, **[Tailwind CSS](https://tailwindcss.com)** and **[Lucide](https://lucide.dev)**.

## License

No license has been selected yet. Until a `LICENSE` file is added, all rights are reserved by the author.

---

<div align="center">
<sub><b>RepairOps Network</b> · Give Every Repair a Memory.</sub>
</div>
<p>5AZSP4</p>
