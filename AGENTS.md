# AGENTS.md — Authoritative Instructions for AI Coding Agents

Read this file and the linked project documents before changing this repository.

## Authority and precedence

1. Explicit, current user instructions.
2. Approved decisions recorded in `docs/DECISIONS.md`.
3. Product requirements in `docs/PRD.md`.
4. Architecture and contracts in `docs/ARCHITECTURE.md`, `docs/API_CONTRACTS.md`, `docs/DATA_MODEL.md`, and `docs/AI_ORCHESTRATION.md`.
5. Phase scope in `docs/IMPLEMENTATION_PLAN.md`.
6. UI screenshots and annotations supplied by the user, interpreted using `docs/UI_REFERENCE_GUIDE.md`.

If documents conflict, do not silently choose. Identify the conflict, explain its impact, and ask for a decision. Update the decision log and relevant documents after approval.

## Product invariants

- RepairOps is a collaboration/intelligence layer; it does not replace technicians, repair businesses, manufacturers, existing systems, or official channels.
- Humans remain responsible for diagnosis, repair decisions, safety checks, parts replacement, and repair verification.
- AI-generated suggestions must be labelled as suggestions, include evidence/references where available, and require appropriate human confirmation.
- Do not fabricate manuals, compatibility, error-code meanings, repair outcomes, warranty status, availability, pricing, or integrations.
- A case's source evidence and provenance must remain traceable.
- Customer-private data and internal workshop/expert data must be protected by role-based authorization.
- Model failures must not erase user input or corrupt the repair case.

## Gnani model responsibilities

- **Prisma:** Speech-to-text only. Do not assume all languages, audio formats, durations, streaming modes, or code-mixed combinations are supported until verified against current documentation and tested.
- **Evon:** Reasoning and structured text generation. Use only an accessible, properly hosted inference endpoint. Do not assume it is available as a standard speech-dashboard API. Validate the actual model card, licensing/usage terms, hardware requirements, and serving interface before integration.
- **Timbre:** Text-to-speech only. Voice IDs, language compatibility, audio formats, request schema, and response behavior must be confirmed from current official documentation and tested.

Never substitute another provider for a Gnani model without explicit user approval. A temporary mock may be used in development only when clearly labelled and must not be represented as a real Gnani integration.

## Engineering rules

- Keep the initial implementation modular within one application; avoid microservices unless an approved technical need emerges.
- Keep all provider calls in server-side modules/routes.
- Never expose API keys, Supabase service-role keys, private inference tokens, or secrets in client bundles, logs, screenshots, or committed files.
- Use environment variables and provide `.env.example` with names only.
- Validate inbound requests and model responses with Zod or equivalent schemas.
- Add timeouts, bounded retries where safe, useful error states, request IDs, and observability.
- Avoid logging raw personal audio/transcripts unless necessary and consented. Prefer redacted metadata.
- Use database migrations for schema changes. Do not make undocumented manual production schema changes.
- Enforce Supabase Row Level Security (RLS) and test access boundaries.
- Use accessible controls, keyboard navigation, visible focus states, and responsive layouts.
- Do not add fake metrics, fake activity, fake reviews, fake users, fake repair records, or pretend integrations to production UI. Clearly labelled demo fixtures are allowed.
- Do not store or expose real customer information in demo data.

## UI reference workflow

When the user provides interface screenshots:
1. Catalogue each image and identify its intended screen/state.
2. Inspect layout, hierarchy, spacing, typography, colors, controls, navigation, and responsive clues.
3. Separate visible requirements from inferred behavior.
4. Record unknowns and ask only essential clarification questions.
5. Update `docs/UI_REFERENCE_GUIDE.md` and the screen specifications.
6. Implement the approved references faithfully; do not redesign them without permission.
7. Do not use screenshots as evidence that backend functionality exists.

## Phase discipline

Follow `docs/IMPLEMENTATION_PLAN.md`. Complete the acceptance criteria for a phase before starting dependent phases. Do not skip model-access validation. If a blocker appears, document it and propose a fallback without silently changing the product.

## Persistent context protocol

At the end of each substantial work session:
- Update `docs/PROJECT_MEMORY.md` with current status, verified facts, open blockers, and next action.
- Update `docs/DECISIONS.md` for approved changes to scope, architecture, provider choices, or behavior.
- Update `docs/IMPLEMENTATION_PLAN.md` when phase status changes.
- Update `docs/CHANGELOG.md` with completed work.
- Keep unresolved assumptions explicitly marked `UNVERIFIED`.
- Never overwrite a prior decision without recording why it changed.
- In a new conversation or coding session, read this file and the project memory before continuing.

## Definition of done

A feature is done only when:
- It matches the approved requirement and UI reference.
- Happy path and relevant failure paths are tested.
- Authorization and data handling are checked.
- Loading, empty, error, and retry states are handled.
- No secrets or private test data are exposed.
- Documentation and tests are updated.
- The implementation is actually run or tested; do not claim success based only on code inspection.

<!-- BEGIN:nextjs-agent-rules -->

## This is NOT the Next.js you know

This version has breaking changes — APIs, conventions, and file structure may all differ from your training data. Read the relevant guide in `node_modules/next/dist/docs/` (resolved from this file's directory; in monorepos the `next` package may not be visible from the repo root) before writing any code. Heed deprecation notices.

This block is written and re-added by `next dev` — verify at `node_modules/next/dist/server/lib/generate-agent-files.js`. Removing it from a diff only re-creates the uncommitted change; committing it with your work keeps the tree clean.

<!-- END:nextjs-agent-rules -->
