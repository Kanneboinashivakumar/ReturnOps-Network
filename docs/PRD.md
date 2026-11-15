# Product Requirements Document (PRD) — RepairOps Network

**Status:** Draft v0.1 — baseline for discovery and UI-reference alignment  
**Owner:** Project owner (solo builder)  
**Initial demonstration vertical:** Home-appliance repair  
**Primary demo case:** Washing machine does not drain water; customer reports symptoms in Telugu/Telugu-English.

## 1. Product vision

RepairOps Network is a multilingual repair intelligence and collaboration layer that helps customers communicate problems, helps technicians investigate with evidence and approved technical knowledge, connects technicians to experts, and creates a traceable record of human-confirmed repair work.

The product makes repair information more complete, understandable, reusable, and portable across a repair journey.

## 2. Problem statement

Repair information is often fragmented across phone calls, chat messages, paper notes, individual technician memory, product manuals, and separate workshop systems. Customers may struggle to explain symptoms in their preferred language. Technicians may receive incomplete case details. Difficult cases may require informal expert help. Repair histories and final test evidence may not travel with the product.

RepairOps aims to improve information capture, evidence-grounded investigation, collaboration, and continuity without replacing the people or systems already doing the work.

## 3. Product principles

1. Human-led repair: AI assists; qualified people decide and perform repairs.
2. Evidence before confidence: suggestions must be traceable to input evidence or retrieved references.
3. Honest uncertainty: distinguish unknown, possible, likely, and human-confirmed; never invent certainty.
4. Multilingual by design: language selection, transcript correction, and voice output are first-class.
5. Provenance: preserve who said or confirmed each important fact and when.
6. Portability: product repair history should be shareable with customer consent.
7. Complement, not replace: integrate through exports, links, and human workflows before claiming external system integrations.
8. Privacy and safety: least-privilege access, consent, retention controls, and careful handling of audio and personal data.

## 4. Target users and roles

### 4.1 Customer
- Reports a product issue.
- Provides product details, voice/text description, and optional evidence.
- Answers follow-up questions.
- Reviews progress and receives understandable updates.
- Views and shares their product repair passport.

### 4.2 Technician
- Reviews assigned cases.
- Corrects intake information.
- Records observations and tests.
- Reviews AI suggestions and source references.
- Requests expert assistance.
- Records actions, parts, and test results.
- Submits a repair for quality verification.

### 4.3 Expert
- Receives a structured escalation brief with permitted evidence.
- Asks clarifying questions.
- Responds by text or voice.
- Labels guidance as advice, not a verified repair outcome.

### 4.4 Workshop operator / owner
- Views cases and statuses within their workshop.
- Assigns technicians and experts.
- Reviews completion and quality records.
- Manages workshop knowledge and access.

## 5. Goals and non-goals

### Goals
- Make multilingual voice intake practical and correctable.
- Turn unstructured reports into structured repair cases.
- Use all three Gnani technologies in a connected, useful loop.
- Ground reasoning in approved manuals and verified repair history.
- Support technician/expert collaboration.
- Preserve human-confirmed repair history.
- Demonstrate secure, reliable engineering and measurable model behavior.

### Non-goals for initial release
- Replacing existing workshop ERP/service-management systems.
- Autonomous diagnosis or autonomous repair execution.
- Direct integration with manufacturers, suppliers, warranty providers, or government systems unless separately approved and technically verified.
- Payments, parts marketplace transactions, logistics, or appointment dispatch.
- Predictive maintenance claims without sufficient validated data.
- Medical, vehicle-safety, or other high-risk repair guidance.
- Universal support for every Indian language or every audio condition.
- Public social network or open expert marketplace.

## 6. Core end-to-end journey

1. Customer selects language and product category.
2. Customer enters brand/model and records or uploads a short voice complaint; text input is an alternative.
3. Backend sends supported audio to Prisma.
4. UI displays transcript and asks customer to correct it if necessary.
5. Backend sends confirmed transcript, product metadata, and relevant conversation state to Evon.
6. Evon returns structured symptoms, missing details, safe follow-up questions, and an uncertainty-aware preliminary investigation.
7. If more information is needed, the system asks one focused question. Timbre speaks it in a validated voice/language. Customer answers; the loop repeats within configured limits.
8. System creates a case brief and requests technician review.
9. Technician adds observations, images, audio, tests, and notes.
10. System retrieves relevant approved manual excerpts and verified case history; Evon generates evidence-linked suggestions.
11. Technician may request expert assistance. Expert reviews the permitted brief and responds.
12. Technician records the repair actions, parts used, and tests performed.
13. Quality checklist is completed; required evidence and human confirmations are collected.
14. Repair Passport is updated with provenance labels.
15. Customer receives a clear summary and can access/share the passport according to permissions.

## 7. Functional requirements

Priority meanings: P0 = required for first credible vertical slice; P1 = next release; P2 = later expansion.

### FR-01: Identity and role access (P0)
- Support customer, technician, expert, and workshop-owner roles.
- Enforce access at the server and database layers.
- Users must only access cases and evidence they are authorized to see.
- Demo may use seeded accounts, but seeded data must be clearly marked.

Acceptance:
- Customer A cannot read Customer B's case.
- Expert sees only cases explicitly assigned/shared with them.
- Technician sees only cases permitted by workshop assignment.
- Owner access is limited to their workshop.

### FR-02: Multilingual case intake (P0)
- Allow manual language selection.
- Accept supported audio uploads and, where browser recording format is compatible, in-browser recording.
- Provide text fallback.
- Capture product category, brand, model, age if known, symptom description, location/service area if needed, and contact preference only when necessary.
- Show upload/processing/error states.

Acceptance:
- User can create a case with audio or text.
- Unsupported formats/durations receive actionable errors.
- No audio is silently truncated.
- User can proceed if speech recognition fails by entering text.

### FR-03: Prisma transcription (P0)
- Call Prisma only from server-side code.
- Store transcript, language metadata, model/version, timestamps, and processing status.
- Preserve original audio only according to consent and retention policy.
- Allow transcript correction; preserve original and corrected versions.

Acceptance:
- A valid test clip produces a transcript or a clear provider error.
- Transcript correction is saved without destroying original output.
- Secrets never appear in browser/network client code or logs.

### FR-04: Evon case extraction and follow-up (P0)
- Use a versioned prompt and strict JSON schema.
- Extract product category, symptoms, error codes, stated facts, missing information, and one next question.
- Distinguish user-stated facts from model inferences.
- Limit follow-up turns and allow handoff to a human.
- Never present possible causes as confirmed diagnosis.

Acceptance:
- Valid outputs pass schema validation.
- Invalid outputs are retried safely or shown as a recoverable error.
- Model cannot mark repair complete or claim parts replaced.
- Every generated claim can be traced to input or retrieved source where applicable.

### FR-05: Timbre spoken response (P0)
- Generate spoken follow-up questions and approved explanations.
- Use only a voice/language combination confirmed by current documentation and testing.
- Provide text equivalent and audio playback controls.
- Handle audio generation failure with text fallback.

Acceptance:
- Generated audio plays successfully for validated test languages.
- User can read the text if audio fails.
- Voice ID and model version are recorded.

### FR-06: Multi-turn orchestration (P0)
- Maintain session state across Prisma → Evon → Timbre → customer response.
- Use a configurable maximum of five follow-up rounds for the initial demo.
- Prevent duplicate submissions and accidental repeated case creation.
- Preserve state if one provider fails.

Acceptance:
- At least two complete follow-up turns work in the demo.
- Provider failure does not erase transcript or session data.
- User can pause, resume, or hand off to technician.

### FR-07: Evidence management (P0)
- Support photos and documents in first release; audio evidence as supported.
- Store private objects with authorized access.
- Associate each evidence item with uploader, timestamp, case, and description.
- Do not infer that a photo proves a fault or repair without human review.

Acceptance:
- Authorized user can upload and view evidence.
- Unauthorized user cannot fetch private evidence.
- File type and size are validated.

### FR-08: Technician investigation workspace (P0)
- Display customer transcript, corrections, product data, evidence, missing details, and AI suggestions.
- Allow technician to add observations and mark diagnostic tests.
- Clearly label AI suggestions and sources.
- Technician can accept, reject, or edit suggestions.

Acceptance:
- Technician edits are attributed to the technician.
- AI output cannot overwrite technician-confirmed facts.
- Case status transitions are validated.

### FR-09: Approved knowledge retrieval (P0 for grounded investigation; UI can be P1)
- Ingest permitted repair manuals and curated verified cases.
- Retrieve relevant excerpts by product/model and symptom.
- Show document name, section/page when available, and excerpt.
- Evon must be given retrieved context and instructed to acknowledge insufficient evidence.

Acceptance:
- Every cited manual reference maps to a stored source.
- If no relevant source is retrieved, system says so.
- Do not fabricate manual citations or page numbers.

### FR-10: Expert Connect (P1)
- Technician can create an expert request with a concise case brief.
- Expert can ask questions and respond by text or supported voice.
- Voice response can pass through Prisma; approved response can be spoken using Timbre.
- Guidance is attributed to the expert and not treated as a confirmed outcome.

Acceptance:
- Only assigned experts can view the shared brief.
- Expert response is stored with author/time/provenance.
- Technician must acknowledge guidance before it becomes part of the work plan.

### FR-11: Repair record and passport (P1)
- Record findings, actions, parts, tests, technician, timestamps, and customer-facing summary.
- Product passport shows chronological human-confirmed events.
- Provide a shareable link/QR with explicit customer permission and revocation.
- Distinguish AI-generated, technician-confirmed, expert-provided, and customer-confirmed entries.

Acceptance:
- Passport timeline is derived from saved events, not fabricated summary text.
- Customer can revoke a share link.
- Shared view excludes private notes and sensitive contact data.

### FR-12: Quality verification (P1)
- Create a checklist based on product/fault and workshop policy.
- Record test result, evidence, and responsible person.
- Require human confirmation before case completion.
- Customer confirmation is separate from technician completion.

Acceptance:
- Case cannot reach verified-complete status while mandatory checks are incomplete.
- The UI shows who confirmed each check.
- No AI-only repair verification.

### FR-13: Workshop dashboard and analytics (P1)
- Show real case counts, status, and aging based on actual stored data.
- Do not fabricate activity or metrics.
- Provide filters and assignment views.

### FR-14: Parts intelligence (P2)
- Suggest required parts only from approved catalogues or technician-entered information.
- Show compatibility source and confidence.
- No purchasing or supplier availability claims without live verified integration.

### FR-15: SkillBridge learning (P2)
- Create training exercises from approved, anonymized, human-confirmed cases.
- Label simulated scenarios.
- Avoid unsafe procedural instructions.

### FR-16: Failure Pattern Observatory (P2)
- Aggregate anonymized cases only with suitable consent and minimum group thresholds.
- Do not expose customer or workshop-identifying data.
- Avoid unsupported product defect claims.

### FR-17: Follow-ups and maintenance reminders (P2)
- Reminders require user consent and clear controls.
- No spam or unsupported maintenance recommendations.

## 8. Screen inventory

> **Superseded 2026-11-15 (D-009):** scope is now three connected workspaces — Customer (12 screens), Technician (10), Institution/Admin (10) — plus a restricted Expert consultation inbox. See UI_REFERENCE_GUIDE.md for the screen ↔ reference mapping. Reasoning model is Google Gemini, not Evon (D-011).


Target initial product shell: six main screens. The final visual specification is pending user-provided UI images.

1. **Workspace / Home:** role-aware case overview, active cases, escalations, recent work.
2. **Voice Case Creation:** language selection, audio recording/upload, transcript correction, product details, evidence.
3. **Investigation Room:** transcript, case facts, missing information, source-backed suggestions, technician observations.
4. **Expert Connect:** escalation brief, conversation, voice/text responses, acknowledgement.
5. **Repair Passport:** product identity, chronological repair history, share controls, provenance.
6. **Quality & Learning Centre:** test checklist, before/after evidence, confirmations, verified learning cases.

Navigation and access are role-dependent. The six screens do not imply every role sees every feature.

## 9. Case status model

Proposed statuses:
- `draft`
- `intake_processing`
- `awaiting_customer_information`
- `ready_for_technician`
- `under_investigation`
- `awaiting_expert`
- `awaiting_parts` (only if parts workflow is later enabled)
- `repair_in_progress`
- `awaiting_quality_check`
- `awaiting_customer_confirmation`
- `completed_verified`
- `closed_unverified`
- `cancelled`

Transitions must be controlled by server-side business rules. `completed_verified` requires required human confirmations and quality checks. AI cannot independently transition a case to a verified-complete state.

## 10. Non-functional requirements

- Security: server-side provider calls, RLS, secure storage, input validation, least privilege.
- Reliability: provider timeouts, retry policy, idempotency, recoverable failures.
- Performance: measure each provider and end-to-end latency; do not promise unmeasured targets.
- Accessibility: keyboard support, visible focus, labels, captions/text alternatives, readable contrast.
- Responsiveness: desktop and mobile layouts based on supplied references.
- Observability: request/correlation IDs, provider latency/status, schema failures, safe error messages.
- Privacy: consent for recording and sharing, retention/deletion policy, data minimization.
- Maintainability: typed contracts, migrations, tests, prompt versioning, documentation.

## 11. Success metrics

Initial evaluation metrics:
- Transcription quality on a curated multilingual test set.
- Transcript correction rate.
- Structured extraction schema-validity rate.
- Relevance of follow-up questions, reviewed by humans.
- Groundedness of repair suggestions against retrieved sources.
- Timbre playback success and human-rated intelligibility.
- End-to-end completion rate for test cases.
- Median and percentile latency per model and complete workflow.
- Provider error/retry rate.
- Percentage of cases with complete provenance and human review.

Do not invent target scores before a baseline dataset is established. Record a baseline, then set targets.

## 12. Risks and mitigations

- **Evon access/hosting uncertain:** verify model access and serving cost before building dependent features; keep an adapter boundary.
- **Speech model language mismatch:** test every language across Prisma and Timbre; show only validated choices.
- **Noisy audio:** test realistic clips, offer text correction and re-recording.
- **Hallucinated repair advice:** RAG, source display, uncertainty labels, human review, safety restrictions.
- **Scope creep:** enforce phase gates; P2 features are not part of initial demo.
- **Privacy leakage:** RLS tests, private storage, consent and minimal logging.
- **Fake product completeness:** label mock/demo fixtures and never imply real integrations.

## 13. Open decisions

Track these in `DECISIONS.md`:
- Final brand/name and visual identity.
- Exact languages enabled in first demo.
- Final UI reference interpretation.
- Prisma/Timbre model versions and exact API contracts.
- Evon hosting/runtime and cost.
- Authentication/demo account approach.
- Initial approved manual sources.
- Audio retention and consent policy.
- Whether expert collaboration is implemented as live multi-user messaging or a simpler request/response workflow in the first release.
