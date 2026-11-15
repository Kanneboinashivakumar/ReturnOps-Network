# API Contracts

This document describes proposed RepairOps application endpoints. It is not a copy of Gnani's provider API specification. Exact provider request/response contracts must be verified from current official documentation and smoke tests before implementation.

## 1. Application endpoints

### `POST /api/voice/transcribe`
Purpose: accept audio and return a Prisma transcript.

Request: multipart form data
- `audio`: file
- `language`: optional validated language code
- `sessionId`: optional existing session ID

Response (normalized internal contract):
```json
{
  "transcriptId": "uuid",
  "text": "transcribed words",
  "language": "te",
  "provider": "prisma",
  "modelVersion": "verified-model-version",
  "status": "completed"
}
```

### `POST /api/voice/reason`
Purpose: run Evon reasoning on confirmed text and authorized context.

Request:
```json
{
  "sessionId": "uuid",
  "transcriptId": "uuid",
  "confirmedText": "customer-confirmed transcript",
  "product": {
    "category": "washing_machine",
    "brand": null,
    "model": null
  },
  "conversationTurn": 1
}
```

Response:
```json
{
  "reasoningId": "uuid",
  "caseExtraction": {},
  "nextQuestion": {
    "text": "What model is the appliance?",
    "language": "en"
  },
  "readyForTechnician": false
}
```

### `POST /api/voice/speak`
Purpose: generate Timbre audio for an approved text response.

Request:
```json
{
  "text": "Please tell me the model number.",
  "language": "en",
  "voiceId": "verified-voice-id"
}
```

Response:
```json
{
  "audioId": "uuid",
  "audioUrl": "short-lived-authorized-url",
  "contentType": "audio/mpeg",
  "provider": "timbre",
  "modelVersion": "verified-model-version"
}
```

### `POST /api/repair/session`
Purpose: create or update the multi-turn repair intake session.

Request:
```json
{
  "sessionId": null,
  "language": "te",
  "productCategory": "washing_machine",
  "inputMode": "voice"
}
```

Response:
```json
{
  "sessionId": "uuid",
  "status": "awaiting_audio",
  "maxFollowUpRounds": 5
}
```

### Later endpoints
- `POST /api/cases`
- `GET /api/cases/:id`
- `POST /api/cases/:id/evidence`
- `POST /api/cases/:id/investigate`
- `POST /api/cases/:id/expert-request`
- `POST /api/cases/:id/expert-response`
- `POST /api/cases/:id/repair-record`
- `POST /api/cases/:id/verify`
- `GET /api/products/:id/passport`

## 2. Common response and error conventions

Use consistent error responses:
```json
{
  "error": {
    "code": "PROVIDER_TIMEOUT",
    "message": "Speech processing took too long. Your recording is محفوظ; please retry.",
    "requestId": "uuid",
    "retryable": true
  }
}
```

Replace the illustrative message above with approved localized copy. Never return provider secrets or raw internal stack traces.

Suggested error codes:
- `INVALID_INPUT`
- `UNSUPPORTED_AUDIO`
- `FILE_TOO_LARGE`
- `UNAUTHORIZED`
- `FORBIDDEN`
- `PROVIDER_TIMEOUT`
- `PROVIDER_UNAVAILABLE`
- `PROVIDER_BAD_RESPONSE`
- `MODEL_OUTPUT_INVALID`
- `RATE_LIMITED`
- `SESSION_NOT_FOUND`
- `INVALID_STATE_TRANSITION`

## 3. Provider integration verification checklist

Before implementation, record:
- exact URL and HTTP method,
- authentication header and credential type,
- multipart/JSON schema,
- supported audio formats and limits,
- language codes and model IDs,
- response schema and binary/JSON behavior,
- timeout/streaming behavior,
- rate limits and pricing/credits,
- error response examples,
- data retention/processing terms.

Do not infer provider contract details from old code snippets or secondary articles when official docs are available.

---

## 4. Verified provider contracts & smoke tests (2026-11-15)

Executed with curl against the live API using the owner's key (key never logged).

| Test | Request | Result |
|---|---|---|
| Timbre en-IN | `timbre-v2.5`, voice Nalini, 16 kHz WAV | **200**, `audio/wav`, 112 KB, 3.2 s |
| Timbre hi-IN / te-IN (first attempt) | inline shell JSON | 500 "No audio generated" — caused by Windows shell text encoding, **not** the API |
| Timbre hi-IN | `timbre-v2.5`, Nalini, UTF-8 file body | **200**, 92 KB, 2.7 s |
| Timbre te-IN | `timbre-v2.5`, Lavanya | **200**, 97 KB, 2.9 s |
| Timbre te-IN / en-IN | `timbre-v3.0`, Lakshmi / Shivani | **200**, 3.1–3.7 s |
| Prisma en-IN (Timbre audio round-trip) | `prisma-v3.0`, `format=transcribe` | **200**, exact transcript, server latency 0.27 s, total 2.0 s |
| Prisma hi-IN round-trip | `prisma-v3.0` | **200**, "मेरी washing machine से पानी बाहर नहीं निकल रहा है।" (English words kept Latin) |
| Prisma te-IN round-trip | `prisma-v3.0` | **200**, correct Telugu transcript, detected `te-IN` |
| Prisma on invalid body | non-audio bytes | 400 `AUDIO_CONVERSION_ERROR` (mapped to `UNSUPPORTED_AUDIO`) |
| Gemini `gemini-2.5-flash` | generateContent | 404 "no longer available to new users" |
| Gemini `gemini-3-flash-preview` | JSON mode | **200**, valid JSON |

Not yet verified: Prisma on real human (non-synthetic) Telugu-English code-mixed speech; rate limits and credit cost per call (not documented).

### Application endpoints as implemented
- `POST /api/ai/transcribe` (multipart `audio` WAV ≤5 MB, `language`, optional `repairId`) → `{transcript, detectedLanguage, audioPath, model}`. WAV header is inspected server-side.
- `POST /api/repairs` (JSON, `idempotencyKey` required) → `{id, code}`; duplicate key returns the existing repair.
- `POST /api/repairs/:id/turn` (`{text?, originalTranscript?, audioPath?, inputMode, finish?}`) → runs one Gemini turn + Timbre; `{}` retries reasoning on the saved last customer message; `finish:true` builds the case brief now.
- `POST /api/ai/speak` (`{text ≤600, language, repairId?}`) → `audio/wav` (Timbre read-aloud).
- `GET /api/audio?path=` → 302 to a 5-minute signed URL after an RLS access check.
Error envelope: `{error:{code,message,retryable,requestId}}` as in §2.
