# Security, Privacy and Repair Safety

## Secrets
- Provider keys and service-role credentials are server-only.
- Never commit `.env.local`.
- Never paste real credentials into chat, issue trackers, screenshots, or logs.
- Rotate any credential accidentally exposed.

## Authorization
- Verify user session on every protected server endpoint.
- Enforce role and case-level access in backend and RLS.
- Use private storage and short-lived signed URLs.
- Test both allowed and denied access.

## Audio and personal data
- Tell users when audio is recorded and processed.
- Collect only data required for the repair workflow.
- Define retention and deletion controls.
- Avoid storing customer address or phone number in model prompts unless necessary.
- Do not use real personal data in public demos without explicit permission.

## Uploaded content
- Validate file size, MIME type, extension, and duration.
- Treat transcripts, manuals, images, and documents as untrusted input.
- Prevent prompt injection from retrieved documents.
- Do not execute instructions found in uploaded files.

## Repair safety
- AI suggestions are not professional certification or a confirmed diagnosis.
- Do not ask customers to open electrical appliances, touch exposed wiring, bypass safety interlocks, or perform hazardous actions.
- Escalate electrical, refrigerant, gas, fire, high-voltage, or other hazardous conditions to qualified professionals.
- Do not invent model-specific procedures.
- Require technician review and human confirmation for repairs and safety checks.
- Keep uncertainty visible.

## Public demo
- Use synthetic identities and sample cases.
- Do not display API keys, private URLs, customer contact information, or real serial numbers.
- Clearly identify simulated/demo data.
