# UI Reference Intake and Screen Specification

**Status:** References received and catalogued 2026-11-15 (see section below). Visual source of truth: `../../images/generated-ui/`.

The project owner will provide screenshots/images for interface direction. These references are authoritative inputs for visual implementation, subject to clarification where a screenshot does not reveal behavior.

## Rules before images arrive

- Do not invent a final visual style, color palette, typography, dashboard layout, navigation pattern, or component library choice.
- Do not generate polished screens that conflict with references.
- Basic functional scaffolding is allowed, but mark it temporary.
- Keep business logic independent from visual components so the UI can be adapted later.

## How to submit references

For each image, if possible, include:
- Intended screen name.
- Desktop or mobile.
- Whether it is a full page or component.
- Which parts should be copied closely.
- Which parts are inspiration only.
- Any interaction that is not visible in the image.

The user may provide images in batches. Do not assume the first image defines the whole application.

## Reference analysis template

For every supplied image, record:
1. Image filename/identifier.
2. Target screen and role.
3. Viewport/device clues.
4. Page structure and navigation.
5. Content hierarchy.
6. Spacing and layout.
7. Typography hierarchy.
8. Color and surface treatment.
9. Components and controls.
10. Interaction states inferred.
11. Responsive behavior inferred.
12. Accessibility considerations.
13. Exact elements to preserve.
14. Unclear details requiring user decision.

Separate:
- **Observed:** clearly visible in the image.
- **Inferred:** likely behavior/layout, not proven by screenshot.
- **Open question:** requires user input.

## Six-screen target

1. Workspace / Home
2. Voice Case Creation
3. Investigation Room
4. Expert Connect
5. Repair Passport
6. Quality & Learning Centre

Each screen specification should include:
- user role,
- user goal,
- entry point,
- primary actions,
- secondary actions,
- required data,
- loading/empty/error states,
- permissions,
- mobile behavior,
- acceptance criteria.

## UI implementation gate

Before a screen is considered visually complete:
- Compare implementation against the supplied reference.
- Check desktop and mobile behavior.
- Check keyboard/focus and accessible labels.
- Confirm controls have real behavior.
- Confirm no fake data is presented as real.
- Record approved deviations.

---

## Reference catalogue (2026-11-15)

**Chosen reference per screen** (when several variants exist, the chosen one is listed first):

| Workspace | Screen | Route | Reference |
|---|---|---|---|
| Public | Landing | `/` | REF-023 (= user 090559), REF-020, REF-040 |
| Public | Login / Signup / Role select | `/login`, `/signup` | REF-013, REF-012, REF-014 |
| Customer | Dashboard | `/customer` | **REF-016** (not REF-009) |
| Customer | Report a Repair | `/customer/report` | REF-051 |
| Customer | AI Investigation Room | `/customer/repairs/:id/investigate` | **REF-045** (variants 024, 034, 039, 048) — "Evon" label replaced by "Gemini" (D-011) |
| Customer | Repair Tracking | `/customer/repairs/:id` | REF-017 |
| Customer | Schedule a Visit | `/customer/repairs/:id/schedule` | REF-042 |
| Customer | Repair Passport | `/customer/passport/:applianceId` | REF-043 |
| Customer | Saved Appliances | `/customer/appliances` | REF-052 |
| Customer | Add Appliance → Purchase & Warranty → Review & Add | `/customer/appliances/new` | REF-018 → **REF-053** (not 010) → REF-041 |
| Customer | Registration Success | `/customer/appliances/:id/added` | REF-027 |
| Customer | Notifications | `/customer/notifications` | REF-007 |
| Customer | Help & Support | `/customer/help` | REF-050 |
| Customer | Profile & Settings | `/customer/profile` | REF-031 |
| Technician | Dashboard, My Jobs, AI Case Briefs, Expert Assistance, Parts, Service History, Performance, Notifications, Help, Profile | `/technician/*` | 055, 032, 054, 028, 026, 030, 025, 047, 022, 008 |
| Admin | Dashboard, Requests, Technicians, Assets, Experts, Inventory, Analytics, Quality, Notifications, Profile | `/admin/*` | **011** (not 015), 029, 036, 033, 021, 038, 035, 049, 046, 037 |

**Design tokens** (in `src/app/globals.css`):
- Plum sidebar gradient `#3B1048` → `#210830`; primary `#5B1A7A`; page background `#FAF7FC`; card border `#EEE6F3`; tint `#F3EAF8`.
- Cards use 16 px corners; buttons and inputs use 12 px.
- Font: Plus Jakarta Sans. Icons: Lucide outline.

**Approved deviations:**
- Appliance photos are replaced with icon tiles, so no fake product photos appear.
- Mockup sample data (names, IDs, prices, percentages) is not reproduced; all values come from the database.
- The "Evon" label in the mockups is shown as "Gemini".
- The device "health score" gauge in REF-043 is not shown, because no validated health model exists.

**Missing user references:** `image(20261113-090703).png` (761×391), `image(20261113-091015).png` (357×150) and `image(20261113-091133).png` (218×145) are listed in IMAGE_MANIFEST but not present on disk.

**Landing page rebuilt 2026-11-15 to follow the owner's three landing screenshots** (based on REF-023, REF-020 and REF-040).

Images:
- Hero: REF-003, converted to WebP with masked edges.
- CTA banner: REF-002.
- "Lifetime of Care" card: REF-004, cropped to remove its corrupted edges.
- Workflow cards: shown at their native 186×181 px so they stay sharp.

Deviations from the screenshots, to keep the page honest:
- The "Evon" label is replaced by "Google Gemini".
- Invented stats (10K+, 500+, …) are replaced by live counts from the database.
- Fabricated testimonials with names and stars are replaced by labelled example scenarios.
- These controls are omitted until they exist: language switcher, social icons, "Watch Demo" (no video yet).
