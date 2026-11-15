# Test and Evaluation Plan

## 1. Provider smoke tests

### Prisma
- Valid WAV/MP3 sample.
- Unsupported file format.
- File exceeding documented limit.
- Telugu, Hindi, English, code-mixed samples where supported.
- Noisy sample.
- Empty/corrupt audio.
- Provider timeout and invalid credentials.

### Timbre
- Each selected language/voice pair.
- Product names and error-code pronunciation.
- Empty text.
- Unsupported voice/language pair.
- Provider timeout and audio playback failure.

### Evon
- Clear English case.
- Telugu/Hindi input if model supports it.
- Code-mixed input.
- Missing product model.
- Contradictory user statements.
- Prompt-injection text inside user/document content.
- JSON schema failure.
- Unsupported repair question.
- Safety-sensitive request.

## 2. Workflow tests
- Complete voice intake.
- Transcript correction.
- Two or more follow-up rounds.
- Five-round cap.
- Text fallback.
- Provider failure after transcript save.
- Resume session.
- Duplicate request/idempotency.
- Technician handoff.

## 3. Authorization tests
- Customer cannot read another customer's case.
- Technician cannot read unrelated workshop cases.
- Expert cannot access unassigned case.
- Public passport hides private notes.
- Revoked share token no longer works.
- Private evidence cannot be fetched without authorization.

## 4. Quality metrics
- Word error rate where reference transcript exists.
- Important entity/error-code preservation.
- Schema-valid response rate.
- Human-rated follow-up relevance.
- Source-grounded suggestion rate.
- Unsupported claim rate.
- TTS intelligibility rating.
- Provider latency and end-to-end latency.
- Successful case completion rate.

## 5. Release checklist
- No secrets in repository or client bundle.
- Migrations applied and RLS enabled.
- Error and empty states tested.
- Mobile and desktop tested against approved references.
- All demo data clearly synthetic.
- Provider capabilities and language claims verified.
- README and changelog updated.

---

## Executed results — 2026-11-15 (hosted Supabase, live Gnani + Gemini)

| Suite | Command | Result |
|---|---|---|
| Provider smoke tests (Prisma, Timbre en/hi/te; Gemini) | curl (see API_CONTRACTS §4) | PASS |
| API journey: auth 401, appliance, Prisma transcription, non-WAV 415, idempotent repair, 5 Gemini turns with Timbre audio each, case brief, signed audio URL, technician + admin visibility | `npm run test:api` | PASS (≈145 s; includes one live 429 → fallback model) |
| Browser journey (Chromium fake mic → real recorder → WAV → Prisma): landing, login, add-appliance wizard, voice report, investigation room, tracking, schedule, all customer screens, support ticket, technician accept → diagnose → root cause → repair → 5 QC → verified complete, customer review, Passport shows technician-verified entries | `npm run test:ui` | PASS (≈160 s) |
| Admin: 7 pages render; assign case; technician sees it | `npm run test:admin` | PASS |
| Negative authorization (18 checks: tables, API, pages, storage, role escalation) | `npm run test:rls` | PASS |
| `tsc --noEmit`, `eslint`, `next build` | — | PASS |

Bugs found and fixed by these tests:
- The Add-Appliance wizard submitted from step 2, skipping the Review step.
- Repair insert failed RLS RETURNING.
- Passport summary had double punctuation.

Not yet tested:
- Real human (non-synthetic) Telugu / code-mixed audio.
- Network-failure UI states in the browser.
- Realtime disconnect.
- Mobile viewport visual review.
- Concurrent accept by two technicians (guarded in code by a conditional update, but not exercised).
