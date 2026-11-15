> **2026-11-15:** The implemented schema is `supabase/migrations/20261115000001_core_schema.sql` and is authoritative. Mapping from this logical draft: profiles (+role customer|technician|expert|admin), workshops→`institutions`, products→`appliances` (+`appliance_documents`), repair_cases→`repair_requests` (+`repair_status_history`, human-readable `code` RP-10001…), case_conversations→`ai_conversations` + `ai_messages`, investigations→`ai_investigations` (+`ai_model_runs` for every provider call), case_evidence→`repair_evidence`, product_passport_events→`passport_events`, audit_events→`audit_logs`; added `repair_reviews`, `notifications`, `support_tickets`. Not yet implemented: expert_requests/responses, repair_records, quality_checks, inventory, knowledge_sources/chunks.

# Data Model — Initial Logical Schema

This is a logical design. Final SQL migrations must be written and reviewed before deployment.

## Core entities

### `profiles`
- `id` (auth user ID)
- `display_name`
- `role` (`customer`, `technician`, `expert`, `workshop_owner`)
- `preferred_language`
- `created_at`, `updated_at`

### `workshops`
- `id`
- `name`
- `owner_profile_id`
- `created_at`

### `workshop_members`
- `workshop_id`
- `profile_id`
- `role`
- `status`

### `products`
- `id`
- `owner_profile_id`
- `category`
- `brand`
- `model`
- `serial_identifier` (optional; minimize/secure)
- `purchase_date` (optional)
- `created_at`

### `repair_cases`
- `id`
- `product_id`
- `customer_profile_id`
- `workshop_id` (nullable until assigned)
- `assigned_technician_id`
- `status`
- `preferred_language`
- `intake_summary`
- `created_at`, `updated_at`

### `case_conversations`
- `id`
- `case_id`
- `speaker_profile_id` (nullable for system-generated)
- `speaker_role`
- `input_mode` (`voice`, `text`)
- `original_transcript`
- `corrected_transcript`
- `language`
- `provider`
- `model_version`
- `created_at`

### `case_evidence`
- `id`
- `case_id`
- `uploaded_by`
- `storage_path`
- `media_type`
- `file_size`
- `description`
- `consent_status`
- `created_at`

### `investigations`
- `id`
- `case_id`
- `prompt_version`
- `model_version`
- `structured_output`
- `status`
- `created_at`

### `knowledge_sources`
- `id`
- `title`
- `manufacturer`
- `product_category`
- `model_scope`
- `source_uri_or_reference`
- `permission_basis`
- `version`
- `ingested_at`

### `knowledge_chunks`
- `id`
- `source_id`
- `chunk_text`
- `page_or_section`
- `embedding`
- `metadata`

### `expert_requests`
- `id`
- `case_id`
- `requested_by`
- `assigned_expert_id`
- `question`
- `status`
- `created_at`

### `expert_responses`
- `id`
- `request_id`
- `expert_id`
- `text`
- `audio_evidence_id` (nullable)
- `acknowledged_by_technician_at`
- `created_at`

### `repair_records`
- `id`
- `case_id`
- `technician_id`
- `findings`
- `actions`
- `parts_used`
- `test_results`
- `status`
- `created_at`

### `quality_checks`
- `id`
- `repair_record_id`
- `check_name`
- `result`
- `evidence_id`
- `confirmed_by`
- `confirmed_at`

### `product_passport_events`
- `id`
- `product_id`
- `case_id`
- `event_type`
- `event_summary`
- `provenance_type`
- `source_record_id`
- `visibility`
- `created_at`

### `audit_events`
- `id`
- `actor_profile_id`
- `case_id`
- `action`
- `entity_type`
- `entity_id`
- `metadata_redacted`
- `created_at`

## Provenance values

Use explicit provenance:
- `customer_reported`
- `customer_confirmed`
- `technician_observed`
- `technician_confirmed`
- `expert_advice`
- `ai_generated`
- `source_document`
- `system_event`

Do not collapse these into a generic `verified` boolean.

## Data lifecycle and privacy

- Audio retention must be explicit and consent-based.
- Store private evidence in private buckets.
- Shared passport events must exclude internal notes and personal contact details.
- Provide revocable share tokens.
- Do not put raw transcripts or audio in analytics events.
- Define deletion/export behavior before production release.
