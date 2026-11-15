> **2026-11-15:** Implemented as a Next.js 16 modular monolith with hosted Supabase (D-012). Provider adapters in `src/lib/ai/providers.ts`: Prisma + Timbre (Gnani) and **Gemini** for reasoning (D-011) — no Evon inference host. Auth gate in `src/proxy.ts`; role gate in workspace layouts; data access via RLS-scoped client, privileged writes via service role only after authorization checks. Realtime: `repair_requests`, `repair_status_history`, `notifications`, `ai_messages`.

# Technical Architecture

**Status:** Provisional; subject to provider smoke tests and UI references.

## 1. Recommended topology

A modular monolith is preferred for the first release:
- Next.js App Router application for UI and server-side API routes.
- Supabase for PostgreSQL, authentication, private object storage, and RLS.
- Server-side provider adapters for Prisma, Timbre, and Evon.
- Separate GPU inference service for Evon if required by the chosen official model distribution.
- pgvector for retrieval after knowledge ingestion is implemented.

Do not split into microservices for the initial solo build.

## 2. Logical components

### Web application
- Role-aware routes and layouts.
- Six main screens from PRD.
- Accessible audio recording/upload and playback.
- Transcript correction and evidence upload.
- Case timeline and status views.

### Application backend
- Authentication/session verification.
- Authorization and case access checks.
- Case lifecycle orchestration.
- Provider adapter calls.
- Zod validation.
- File upload authorization.
- Audit/provenance event creation.

### Gnani adapters
- `PrismaClient`: audio → transcript.
- `EvonClient`: messages/context → structured reasoning.
- `TimbreClient`: text + voice configuration → audio.
Each adapter hides provider-specific HTTP details and returns normalized internal types.

### Knowledge retrieval
- Source registry with document title, owner/license/permission, version, and ingestion date.
- Document extraction and chunking.
- Embeddings and vector search.
- Retrieval filters by product/model and permission.
- Source IDs passed to Evon and displayed in UI.

### Data layer
- PostgreSQL relational records.
- Supabase Storage for private evidence.
- RLS for tenant/workshop and case-level access.
- Append-only audit/provenance events for important actions.

## 3. Request flow

1. Browser uploads audio to an authorized server endpoint or obtains a short-lived signed upload path.
2. Backend validates user, file type, size, and case/session authorization.
3. Backend calls Prisma.
4. Transcript and provider metadata are saved.
5. User can correct transcript.
6. Backend constructs an Evon request from confirmed transcript, current case state, and permitted retrieved context.
7. Evon response is parsed and schema-validated.
8. Follow-up text is saved.
9. Backend calls Timbre using a validated voice/language mapping.
10. Browser receives audio or a short-lived authorized audio URL.
11. Customer responds; loop continues.
12. Technician handoff is created when sufficient information is gathered or follow-up limit is reached.

## 4. Deployment boundaries

- Vercel may host the Next.js application and server routes, subject to request-duration and payload limits.
- Do not host the large Evon model inside the Next.js/Vercel runtime.
- Evon runs on a separate inference host with authenticated private access.
- Supabase service-role key must only be used server-side and only where necessary.
- Use separate development and production environments.

## 5. Reliability

- Use request IDs and idempotency keys for uploads and case creation.
- Set provider timeouts based on measured latency.
- Retry only transient failures and only when operation is safe.
- Avoid duplicate TTS generation when the same response is retried.
- Preserve transcript and current case state if downstream provider fails.
- Expose retry and text fallback to the user.
- Record provider status, latency, model/version and error category without logging secrets or unnecessary raw content.

## 6. Security

- Validate MIME type using file inspection, not only browser-supplied filename.
- Enforce file size and duration limits.
- Store evidence in private buckets.
- Use short-lived signed URLs.
- Apply RLS and test unauthorized access.
- Sanitize rendered transcripts and document text.
- Rate-limit expensive model endpoints.
- Keep prompt and retrieved-document content clearly separated; treat uploaded documents and transcripts as untrusted data, not instructions.
- Never let model output invoke arbitrary tools or change permissions.
