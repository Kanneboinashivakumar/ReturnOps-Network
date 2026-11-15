> **Status update 2026-11-15:** The sequential phases below are superseded for deadline day by D-014. Current milestone tracking:
>
> | Milestone | Status |
> |---|---|
> | Phase 0 audit, provider smoke tests (Prisma, Timbre, Gemini) | DONE |
> | Foundation: Next.js 16, Tailwind 4, Supabase schema/RLS/storage/realtime migration | DONE (applied to hosted Supabase via SQL editor) |
> | Customer Workspace (all reference screens + search, schedule, notifications) | DONE — browser E2E passing |
> | Technician Workspace (dashboard, jobs, case brief, work log w/ Prisma voice notes, QC, verified completion, briefs, history, performance, notifications, profile) | DONE — E2E passing. Not built: Expert Assistance, Parts & Inventory |
> | Institution/Admin Workspace (dashboard, requests + assign/reassign, request history, technicians, assets, quality/SLA/AI health, notifications, profile) | DONE — E2E passing. Not built: Expert Network, Inventory, Analytics export |
> | Expert consultation inbox | NOT STARTED |
>
> **Next:** record demo video from a clean state (`npm run reset:demo`) → deploy to Vercel → expert inbox / inventory if time permits.

# Implementation Plan and Phase Gates

This plan is intentionally sequential. Do not build all screens before proving the AI pipeline.

## Phase 0 — Context, product and UI discovery
**Status:** IN PROGRESS

Tasks:
- Establish repository and documentation.
- Confirm current official Gnani docs and challenge rules.
- Check Prisma/Timbre account access without sharing secrets.
- Request/verify Evon access and determine inference hosting.
- Receive and catalogue UI reference images.
- Confirm first demo languages and product/manual source.
- Create initial decision log.

Exit criteria:
- Repository exists.
- Required context docs are committed.
- Model access blockers are understood.
- UI references are documented or explicitly marked pending.
- No unresolved blocker is hidden.

## Phase 1 — Provider smoke tests
**Status:** NOT STARTED

Tasks:
1. Prisma short audio transcription test.
2. Timbre text-to-speech test.
3. Evon model loading/inference test.
4. Test English, Hindi, Telugu, and Telugu-English inputs where provider capabilities permit.
5. Capture exact request/response schemas, limits, voice IDs, language codes, versions, latency, and errors.
6. Record test fixtures and results without secrets.

Exit criteria:
- Each provider has a reproducible successful test or a documented blocker.
- Evon serving cost and hardware are understood.
- Supported language matrix is evidence-based.
- No placeholder integration is represented as live.

## Phase 2 — Voice conversation vertical slice
Tasks:
- Implement server-side provider adapters.
- Build audio upload and text fallback.
- Add transcript display/correction.
- Implement Evon structured extraction and follow-up schema.
- Implement Timbre playback.
- Add multi-turn state with a maximum of five follow-up rounds.
- Add retry, timeout, and provider-failure handling.

Exit criteria:
- At least two complete follow-up rounds work end-to-end.
- User can correct transcript.
- Provider failures preserve case/session data.
- Schema validation and tests pass.

## Phase 3 — Case persistence and identity
Tasks:
- Supabase project and migrations.
- Profiles and roles.
- Repair cases, conversations, evidence metadata.
- Storage buckets and access policies.
- RLS policies and negative authorization tests.
- Case status transition service.

Exit criteria:
- A voice conversation becomes a persistent case.
- Role boundaries pass tests.
- Evidence is private and access-controlled.

## Phase 4 — Technician investigation and grounded knowledge
Tasks:
- Technician investigation screen.
- Manual ingestion with permission/source tracking.
- Chunking, embeddings, pgvector retrieval.
- Source-grounded Evon prompts.
- Human accept/reject/edit workflow.
- Technician observation and test records.

Exit criteria:
- Evon receives relevant retrieved excerpts.
- UI displays traceable source references.
- Unsupported claims are labelled uncertain.
- Technician edits never get overwritten by model output.

## Phase 5 — Expert Connect
Tasks:
- Expert request and assignment.
- Permissioned case brief.
- Text response.
- Voice response pipeline if validated.
- Technician acknowledgement and provenance.

Exit criteria:
- Expert only sees assigned/shared cases.
- Guidance is attributed and acknowledged.
- Expert advice is not treated as verified repair.

## Phase 6 — Repair Passport and Quality Guardian
Tasks:
- Repair action and part records.
- Product repair timeline.
- QR/shareable read-only view with revocation.
- Quality checklist and test evidence.
- Technician and customer confirmations.
- Provenance labels.

Exit criteria:
- Passport is built from real stored events.
- Private notes are excluded from shared view.
- Completion requires human verification.

## Phase 7 — Six-screen UI implementation and polish
This can proceed incrementally as UI references arrive, but final visual fidelity work should follow the supplied references.

Tasks:
- Workspace/Home.
- Voice Case Creation.
- Investigation Room.
- Expert Connect.
- Repair Passport.
- Quality & Learning Centre.
- Responsive behavior, empty/loading/error states, accessibility.

Exit criteria:
- Each screen matches approved reference or approved specification.
- Role-specific visibility works.
- No fake metrics or nonfunctional controls.

## Phase 8 — Evaluation, deployment and challenge demo
Tasks:
- Multilingual test set and evaluation.
- Latency/error measurements.
- Security review and secret scan.
- Production environment setup.
- Deploy frontend/backend.
- Confirm Evon inference endpoint availability and monitoring.
- Prepare honest demo data and 60-second video.
- Prepare architecture explanation and individual technical interview notes.

Exit criteria:
- Public demo is reproducible.
- All claims in video are demonstrably true.
- API usage and hosting costs are understood.
- Submission follows current official challenge rules.

## Scope control

Initial demo must prioritize:
1. Prisma → Evon → Timbre connected conversation.
2. Persistent repair case.
3. Technician review with source-backed suggestions.
4. Repair record and a minimal passport/quality record.

Expert Connect can be a simplified request/response flow if time is constrained. Parts network, SkillBridge, aggregate observatory, reminders, payments, supplier integrations, and manufacturer integrations are later scope.

## Blocker policy

If Evon cannot be hosted affordably or accessed in time:
- Do not silently replace Evon with another model.
- Document the blocker and evidence.
- Ask the project owner to approve a changed demo scope or a clearly labelled mock for UI development.
- Never claim a mock is a real Evon integration.
