# Project Memory — RepairOps Network

Durable handoff for future sessions. Keep concise and factual. Older context: see git history.

## Identity
- RepairOps Network: multilingual repair intelligence + collaboration platform (customers, technicians, experts, institutions). Complements, does not replace, repair people/systems.
- Built solo for the Gnani AI Great Indian AI Internship Challenge 2026 (official page: final submissions close **18:00 IST, 15 Nov 2026**; requires a live LinkedIn/X post, demo/video, written explanation, list of models used).

## Current state (2026-11-15)
- Next.js 16.4 (App Router, Turbopack, `src/proxy.ts` instead of middleware), React 19, Tailwind v4, Zod 4, Supabase JS + SSR.
- Schema + RLS + storage + realtime: `supabase/migrations/20261115000001_core_schema.sql`.
- Hosted Supabase project (ref kept in local .env only); all migrations applied via SQL editor (DB password for `supabase db push` was rejected — owner to reset if CLI pushes are wanted).
- Customer, Technician and Admin workspaces implemented and E2E-tested (see TEST_PLAN “Executed results”). Expert inbox, parts/inventory, analytics export not built.
- Demo accounts (synthetic): customer/technician/admin `.demo@repairops.test`, password in `scripts/seed-demo.mjs`. `npm run reset:demo` clears their data.
- Email confirmation is ON in Supabase Auth — UI self-signup needs it turned off for live demos.

## AI integration (verified facts)
- Prisma STT: `POST https://api.vachana.ai/stt/v3`, header `X-API-Key-ID`, multipart `audio_file`, `model=prisma-v3.0`, `language_code`, `format=transcribe`. ≤30 s; WAV/MP3/OGG/FLAC/AAC/M4A. Browser WebM is converted to 16 kHz mono WAV client-side.
- Timbre TTS: `POST https://api.vachana.ai/api/v1/tts/inference`, JSON `{text, voice, model, language, speed, audio_config}` → `audio/wav`.
- Reasoning: **Google Gemini** (`gemini-3-flash-preview` via `generativelanguage.googleapis.com/v1beta`, `responseJsonSchema`). **Evon is NOT used** (D-011). Never label Gemini as Evon.
- All provider calls server-side (`src/lib/ai/providers.ts`), outputs Zod-validated (`src/lib/ai/investigation.ts`), every call logged in `ai_model_runs` (metadata only).

## Open blockers
- Gemini free tier hits per-minute 429s — fallback chain D-017 handles it.
- Docker/local Supabase unavailable (VM Platform disabled) → hosted Supabase (D-012).
- Keys were pasted into chat on 2026-11-15 → **rotate GNANI and GEMINI keys after the deadline.**
- Technician/Admin workspaces outstanding; RLS negative tests not yet automated.

## Next exact action
- See IMPLEMENTATION_PLAN.md "Next".
