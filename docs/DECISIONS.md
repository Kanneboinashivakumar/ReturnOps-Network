# Architecture and Product Decision Log

Record decisions with date, status, rationale, and consequences. Do not silently overwrite decisions.

| ID | Date | Decision | Status | Notes |
|---|---|---|---|---|
| D-001 | 2026-11-13 | Start a completely new project named `repairops-network` | Approved direction | Repository URL not yet supplied |
| D-002 | 2026-11-13 | Build solo | Approved | Scope must be controlled |
| D-003 | 2026-11-13 | Initial demo language direction is multilingual | Approved direction | End-to-end language support must be validated model by model |
| D-004 | 2026-11-13 | Initial demonstration vertical is home-appliance repair, with washing-machine journey | Provisional | Reconfirm if product owner changes scope |
| D-005 | 2026-11-13 | Use Prisma for STT, Evon for reasoning, Timbre for TTS | Core product requirement | Access and working integrations not yet verified |
| D-006 | 2026-11-13 | Provisional stack: Next.js, TypeScript, Supabase, separate Evon inference host | Provisional | Revisit after UI references and model smoke tests |
| D-007 | 2026-11-13 | Target six main screens | Approved product direction | Visual details pending user screenshots |
| D-008 | 2026-11-13 | RepairOps complements existing repair systems and people; it does not replace them | Product invariant | Must be reflected in product copy and demo |

## New decision template

### ID and date
### Decision
### Status: Proposed / Approved / Rejected / Superseded
### Context
### Options considered
### Rationale
### Consequences
### Documents/code affected

## Decisions recorded 2026-11-15 (challenge deadline day)

| ID | Date | Decision | Status | Notes |
|---|---|---|---|---|
| D-009 | 2026-11-15 | Product scope = three connected workspaces (Customer, Technician, Institution/Admin) plus a restricted fourth **Expert** role with a consultation inbox | Approved (owner) | Supersedes the 6-screen target in D-007 / PRD §8 |
| D-010 | 2026-11-15 | "Workshop / workshop_owner" renamed to **Institution / admin** (`institutions`, role `admin`) | Approved | Data model updated accordingly |
| D-011 | 2026-11-15 | **Evon is not used.** The challenge provides no Evon API/GPU (official FAQ: self-host open weights); no local GPU. Reasoning uses **Google Gemini** (`gemini-3-flash-preview`) | Approved (owner): "use Gemini if Evon not works or expensive" | Gemini must never be labelled Evon in UI, docs, or submission. Gnani models in use: Prisma (STT) + Timbre (TTS). No GPU hosting purchased |
| D-012 | 2026-11-15 | Database: **hosted Supabase** instead of local Docker | Approved (owner) | Docker cannot start: Windows *Virtual Machine Platform* disabled. Migrations in `supabase/migrations/` are applied with `supabase db push`; the same SQL works for local Docker later |
| D-013 | 2026-11-15 | Languages exposed: en-IN, hi-IN, te-IN (verified by smoke test). Telugu-English code-mix exposed as **experimental** (Prisma `te-IN,en-IN`) | Approved | See API_CONTRACTS smoke-test table |
| D-014 | 2026-11-15 | Build priority on deadline day: (1) full Customer Workspace, (2) Technician, (3) Admin. Phase-by-phase approval gates replaced by short milestones | Approved (owner) | Supersedes the per-phase approval stop for today |
| D-015 | 2026-11-15 | Timbre model `timbre-v3.0`, voice `Shivani` for all three languages | Implemented | v3.0 voices speak all 10 languages; tested en/hi/te |
| D-016 | 2026-11-15 | Status transitions & AI writes go through server routes using the service role **after** an explicit authorization check; reads go through the user's RLS-scoped client | Implemented | Status history is written by a DB trigger (actor = auth.uid() or `updated_by`) |
| D-017 | 2026-11-15 | Gemini **fallback chain** `gemini-3-flash-preview → gemini-3.5-flash → gemini-flash-lite-latest` on 429/404/5xx/timeout; actual model stored per call | Implemented | Free-tier per-minute quota (429) observed during testing; fallback verified live |
| D-018 | 2026-11-15 | Demo routing: all customer repairs go to the single default institution; technician self-signup joins it; admin self-signup creates a separate institution | Implemented (demo) | Replace with routing rules / invitations before production |
| D-019 | 2026-11-15 | Expert role (D-009) deferred: technicians record expert guidance as attributed `expert_advice` work-log entries and can set status `awaiting_expert` | Interim | Consultation inbox not built yet |
