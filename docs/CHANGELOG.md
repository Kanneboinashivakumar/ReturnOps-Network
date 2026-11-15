# Changelog

## 2026-11-13 — Documentation foundation v0.1
- Established RepairOps Network project context.
- Added authoritative AI coding-agent instructions.
- Added draft PRD with user roles, journeys, requirements, six-screen inventory, status model, risks, and acceptance criteria.
- Added phased implementation plan with exit gates.
- Added provisional architecture, AI orchestration, API contracts, logical data model, UI-reference intake guide, security/safety policy, and test plan.
- Recorded initial product and technical decisions.
- No application code or live Gnani integration is included in this documentation package.

## 2026-11-15 — Customer Workspace build (deadline day)
- Verified Prisma v3.0 STT and Timbre v2.5/v3.0 TTS in en-IN, hi-IN, te-IN with live smoke tests; Gemini `gemini-3-flash-preview` verified as reasoning model (Evon not available — D-011).
- Scaffolded Next.js 16 + Tailwind 4 + Supabase app inside `repairops-network/`; git initialised.
- Added full schema migration: profiles/roles, institutions, appliances + documents, repair requests + status history (trigger), evidence, reviews, AI conversations/messages/investigations/model runs, passport events, notifications, support tickets, audit logs; RLS on every table; private storage buckets; realtime publication.
- Server-side provider adapters, Zod-validated investigation + technician case brief, 5-turn cap, idempotent repair creation, retry after provider failure without data loss.
- Customer Workspace screens: Landing, Login, Signup (role selection), Dashboard, Report a Repair (voice/text), AI Investigation Room, My Repairs, Repair Tracking (realtime), Schedule a Visit, Repair Passport, Saved Appliances, Add Appliance → Purchase & Warranty → Review & Add → Registration Success, Notifications (realtime badge), Help & Support (tickets), Profile & Settings, Search.
- Docs: decisions D-009…D-016, project memory, verified API contracts.

## 2026-11-15 (afternoon) — Technician + Admin workspaces, live E2E
- Applied schema to hosted Supabase; seeded demo accounts; added reset script.
- Technician workspace + atomic job accept, server-enforced status transitions, work log (Prisma voice notes), quality checklist, verified completion → Passport.
- Admin workspace: dashboard, requests with assign/reassign, request history incl. AI model calls, technicians, assets, quality/SLA/AI-health, notifications, profile.
- Gemini low thinking level, no-repeat prompt rule (prompt v2), model fallback chain.
- Test suites: test:api, test:ui, test:admin, test:rls — all passing (see TEST_PLAN).

## 2026-11-15 (14:40) — Visual pass + realistic demo data
- Landing page rebuilt to the owner's screenshots (REF-023/020/040).
  - Sharper workflow cards cropped from REF-020.
  - "Trusted by" stats are labelled as targets; testimonials are labelled as illustrative personas.
- Login and signup rebuilt to REF-013/012. The speech bubble is pinned in image coordinates so it never covers the face.
- Added forgot-password, reset-password and terms pages.
- Real appliance photos: 18 types cut from the owner's appliance sheet. They are used everywhere an appliance is shown, and the picker covers all 18 types.
- Profile & Settings redesigned after REF-031 and shared by all workspaces. Every field maps to a real column.
- Dashboards:
  - Customer: "Your Repair Journey" progress computed from data, plus a live Recent Activity feed.
  - Technician: Latest Updates.
  - Admin: Live Operations feed of status history.
- `scripts/seed-rich-demo.mjs` creates the demo dataset with synthetic identities. Its AI content is generated through the real Gemini and Timbre pipeline. It contains:
  - 5 appliances
  - 1 completed and verified refrigerator repair
  - 1 AC repair reported in Telugu, assigned, with a visit tomorrow

## 2026-11-15 (16:20): technician depth, scheduling, tracking, evidence
- Migration 3, applied through the SQL editor:
  - Technician profile fields: avatar, specialty, experience, service area.
  - `inventory_items` and `repair_parts`.
  - `expert_consultations` and `expert_messages`, with RLS.
  - Experts can view repairs they are consulted on.
- New Technician screens:
  - Parts & Inventory: stock status and an atomic reserve, use or release flow.
  - Expert Assistance: real consultation threads, kept live with Supabase Realtime.
  - Expert inbox for the `expert` role.
- Schedule a Visit (REF-042): the customer picks a technician (real profiles, ratings aggregated from reviews), a date, a slot and an address. The choice is applied only before work starts.
- Repair Tracking (REF-017):
  - Technician card with photo, call and SMS buttons.
  - Route-preview map, labelled as not live GPS, with an "Open in Maps" link.
  - Customer photo gallery.
- Customer evidence photos:
  - `POST /api/repairs/:id/evidence` with magic-byte type check, a 5 MB limit and private storage.
  - Up to 3 photos on Report a Repair; shown to the technician.
- Technician dashboard (REF-055): queue with photos, selected-job brief and appliance details, checklist derived from status, performance strip, quick actions.
- Service History (REF-030) now has a detail panel. Performance (REF-025) shows monthly, category and rating distributions with computed insights.
- Repair Passport: Appliance Health card, estimated from records and labelled as such.
- Customer dashboard rebalanced into two columns.
- Timbre empty-clip guard: reject clips under 2 KB, retry, fall back to v2.5; the player re-generates broken clips on demand.
- Demo seeds: `seed-tech-extra.mjs` (4 technicians, more jobs, evidence) and `seed-parts-experts.mjs`.
- Tests re-run: `tsc`, `eslint`, the RLS suite (18/18) and the evidence route (200 for a valid image, 415 for a disguised text file).
