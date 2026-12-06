# 03.39 Database limits and safety details (full template entries)

Header: repo checked at commit 48995ae. Repo anchor: `packages/db/src/limits.ts` (verified: today it holds a query row-limit guard, `MAX_ROW_LIMIT = 10_000`, defending against unvalidated `LIMIT` inputs; it is not yet a product-cap registry). Template: `../00-entry-template.md`. Research: none specific; general engineering per DBS-006.

These entries expand DBS-006 (database limits and safety, short entry, P1). The cap numbers (100 properties, 200,000 rows, 50 views, 1,000 select options, 100 KB text values) are the lane file's stated caps, pinned here; enforcement mechanics are proposal.

### DBS-474 The limits registry

- **Parent / sub-features:** DBS-006, DBS-006.1. Children: DBS-475 to DBS-479.
- **What it does:** one module owns every product cap.
- **Rules and edge cases:**
  1. All caps live in one core module as named constants with units and rationale comments (proposal; `packages/db/src/limits.ts` today holds only the query guard, verified; the registry extends it or adds a sibling, implementation choice).
  2. Every cap exports its typed error factory beside the constant (proposal; cap and error travel together, no drift between the number and its message).
  3. Enforcement happens at the repo layer, not the UI (proposal; the UI pre-checks for nicer messages, but the repo is the wall, matching the existing guard's philosophy, verified from the file's comment).
  4. A conformance test asserts every registry constant has an enforcement call site and a test (proposal; the DBS-447 rule 4 pattern).
  5. Caps are compile-time constants, not settings: no workspace overrides in v1 (proposal; self-hosters change code, documented).
- **Data:** none.
- **API and events:** typed errors per cap.
- **UI:** none directly.
- **Repo placement:** `packages/db/src/limits.ts` (extend, verified present) or `packages/core/src/databases/limits.ts` (new), tests (new).
- **Dependencies:** DBS-001, DBS-006.
- **Acceptance:**
  - [ ] Registry conformance test.
  - [ ] Repo-layer enforcement test per cap.
- **Test plan:** unit.
- **Sources:** registry proposal; the query-guard precedent per `packages/db/src/limits.ts` (verified).
- **Baseline:** [x] `DATABASE_LIMITS` in `packages/core/src/databases/types.ts:7` is the registry, with every cap this file names; covered by `packages/core/tests/database-integrity-caps.test.ts`.
- **Arabic and RTL:** none.

### DBS-475 Row count limits

- **Parent / sub-features:** DBS-474. Children: DBS-391 (size indicators).
- **What it does:** 200,000 rows per database, enforced kindly.
- **Rules and edge cases:**
  1. Cap: 200,000 rows per database (DBS-006 summary, pinned); the count includes trashed rows until purge (proposal; the cap guards storage, trash is storage).
  2. At 90 percent (180,000) the database shows a persistent warning banner with the DBS-481 guidance (proposal; DBS-006.2's "archive old rows" suggestion, pinned).
  3. At the cap, row creation returns the typed error: single adds, paste, import and API all face it (proposal; import reports it in staging per DBS-467's family).
  4. The error message names the count, the cap and the remedy ("archive or delete rows, or split the database") (proposal; DBS-481's message standard).
  5. The row count surfaces in the database's size indicator (DBS-391 family, proposal).
- **Data:** the count (derived).
- **API and events:** typed cap error.
- **UI:** the banner, the indicator.
- **Repo placement:** repo enforcement (new), web (new), tests (new).
- **Dependencies:** DBS-006, DBS-391, DBS-467, DBS-474, DBS-481.
- **Acceptance:**
  - [ ] Enforcement test at the cap on every write path.
  - [ ] 90 percent banner test.
  - [ ] Trash-inclusive count test.
- **Test plan:** unit; integration.
- **Sources:** the cap per DBS-006 summary (verified from the lane file); mechanics proposal.
- **Baseline:** [x] `rows: 200000` in `DATABASE_LIMITS`, enforced in `packages/core/src/databases/integrity.ts` and the import paths; covered by `packages/core/tests/database-integrity-caps.test.ts`.
- **Arabic and RTL:** the banner localizes.

### DBS-476 Property count limits

- **Parent / sub-features:** DBS-474. Children: DBS-424 (property management family).
- **What it does:** 100 properties per database.
- **Rules and edge cases:**
  1. Cap: 100 properties per database (DBS-006 summary, pinned); trashed properties do not exist as a concept, so the count is live properties only (proposal; property deletion is immediate per DBS-427's family).
  2. At 90 properties the property panel shows the count and the cap (proposal; quiet, in context, no banner for this one).
  3. At the cap, property creation (manual, duplication, import-driven) returns the typed error (proposal).
  4. The error message suggests remedies: reuse existing properties, split the database by domain (proposal; wide tables are usually two databases).
  5. The cap applies to hidden properties equally (proposal; hidden is a view setting per DBS-293, not a deletion).
- **Data:** the count (derived).
- **API and events:** typed cap error.
- **UI:** the count display.
- **Repo placement:** repo enforcement (new), tests (new).
- **Dependencies:** DBS-006, DBS-293, DBS-424, DBS-427, DBS-474, DBS-481.
- **Acceptance:**
  - [ ] Enforcement test.
  - [ ] Hidden-inclusion test.
  - [ ] Message remedy test.
- **Test plan:** unit.
- **Sources:** the cap per DBS-006 summary (verified); mechanics proposal.
- **Baseline:** [x] `properties: 100` in `DATABASE_LIMITS`, enforced in `packages/core/src/databases/properties.ts`; covered by `packages/core/tests/database-integrity-caps.test.ts`.
- **Arabic and RTL:** messages localize.

### DBS-477 View count limits

- **Parent / sub-features:** DBS-474. Children: DBS-402 (tab performance, pinned).
- **What it does:** 50 views per database.
- **Rules and edge cases:**
  1. Cap: 50 views per database (DBS-006 summary, pinned); linked views on other pages count toward their source database's cap (proposal; they are views of the database per DBS-335's model).
  2. The performance reasoning is pinned in DBS-402 (tab rendering); this entry owns the hard cap and its error only (proposal; no restating).
  3. At the cap, view creation (new, duplicate, template-applied) returns the typed error suggesting deletion or consolidation (proposal).
  4. The view manager shows the count when above 40 (proposal; the DBS-394 family panel context).
  5. Personal views, if the workspace has them (12 lane or PRM lane coordinate, unknown), count separately per user and cap at 50 per user [unverified; the personal-views concept needs the owning lane].
- **Data:** the count (derived).
- **API and events:** typed cap error.
- **UI:** the count display.
- **Repo placement:** repo enforcement (new), tests (new).
- **Dependencies:** DBS-006, DBS-335, DBS-394, DBS-402, DBS-474, DBS-481.
- **Acceptance:**
  - [ ] Linked-view counting test.
  - [ ] Enforcement test across creation paths.
- **Test plan:** unit.
- **Sources:** the cap per DBS-006 summary (verified); rule 5 unknown per the cross-lane note.
- **Baseline:** [x] `views: 50` in `DATABASE_LIMITS`, enforced in `packages/core/src/databases/views.ts`; covered by `packages/core/tests/database-view-config.test.ts`.
- **Arabic and RTL:** messages localize.

### DBS-478 Select option limits

- **Parent / sub-features:** DBS-474. Children: DBS-182 (option management, pinned).
- **What it does:** 1,000 options per select property.
- **Rules and edge cases:**
  1. Cap: 1,000 options per select or multi-select property (DBS-006 summary, pinned).
  2. At the cap, option creation (editor, cell auto-create, import) returns the typed error (proposal; cell auto-create failing mid-typing explains itself with the message inline).
  3. The option picker virtualizes regardless (proposal; 1,000 options render and search fine, the cap protects semantics, not rendering).
  4. The error suggests: merge similar options (the DBS-182 family management), or move to a relation (proposal; 1,000 options is a database asking to exist, the message says so kindly).
  5. Option counts show in the property's settings when above 800 (proposal).
- **Data:** the count (derived).
- **API and events:** typed cap error.
- **UI:** the inline message, the count.
- **Repo placement:** repo enforcement (new), web (new), tests (new).
- **Dependencies:** DBS-006, DBS-182, DBS-474, DBS-481.
- **Acceptance:**
  - [ ] Enforcement test per creation path.
  - [ ] Picker virtualization test at 1,000.
- **Test plan:** unit; UI.
- **Sources:** the cap per DBS-006 summary (verified); mechanics proposal.
- **Baseline:** [x] `options: 1000` in `DATABASE_LIMITS`, enforced in `packages/core/src/databases/properties.ts`; covered by `packages/core/tests/database-select-option-cap.test.ts`.
- **Arabic and RTL:** messages localize.

### DBS-479 Text value size limits

- **Parent / sub-features:** DBS-474. Children: DBS-180 (text property, pinned).
- **What it does:** 100 KB per text value.
- **Rules and edge cases:**
  1. Cap: 100 KB per single text property value (DBS-006 summary, pinned); measured as UTF-8 bytes, stated in the message as approximate characters for the current script (proposal; 100 KB is about 100,000 Latin or 33,000 Arabic characters, both stated).
  2. Typing stops at the cap with the message shown once per cell session (proposal; the BLK-374 family posture: the limit explains itself without nagging).
  3. Paste and import truncate nothing silently: over-cap values reject with the typed error (proposal; truncation destroys data invisibly, rejection is honest).
  4. Long-form content belongs in the row page's body blocks, not a text property (proposal; the message links to that guidance, DBS-347's row-page family).
  5. Rich text in cells, if introduced (unknown, not in DBS-180's model), shares the same byte cap on its serialized form [unverified; flagged as not part of the current model].
- **Data:** none.
- **API and events:** typed cap error.
- **UI:** the once-per-session message.
- **Repo placement:** repo enforcement (new), web (new), tests (new).
- **Dependencies:** DBS-006, DBS-180, DBS-347, DBS-474, DBS-481.
- **Acceptance:**
  - [ ] Byte-accurate enforcement test (multi-byte scripts).
  - [ ] No-silent-truncation test.
  - [ ] Message character guidance test.
- **Test plan:** unit.
- **Sources:** the cap per DBS-006 summary (verified); mechanics proposal.
- **Baseline:** [x] `textBytes: 100000` in `DATABASE_LIMITS`, enforced in `packages/core/src/databases/validation.ts` and `properties.ts`; covered by `packages/core/tests/database-integrity-caps.test.ts`.
- **Arabic and RTL:** the message states Arabic character guidance.

### DBS-480 Collection-level caps

- **Parent / sub-features:** DBS-474. Children: DBS-187 (files property), DBS-265 (upload family via BLK-265).
- **What it does:** caps on multi-value cells and per-database collections.
- **Rules and edge cases:**
  1. Files property: 100 files per cell, each under the asset size cap (BLK-056's family owns asset caps, coordinate; the per-cell count is this entry's, proposal).
  2. People property: 100 people per cell (proposal; beyond that the data model is wrong, use a group or a relation).
  3. Relation property: 10,000 linked rows per cell, soft-warned at 1,000 because pickers degrade (proposal; the DBS-269 fan-out limits own the performance side, pinned).
  4. Checklist property: 200 items per cell (DBS-286's family, proposal).
  5. All collection caps share the DBS-481 message standard and enforce at the repo layer per DBS-474 rule 3 (pinned pattern).
- **Data:** none.
- **API and events:** typed cap errors.
- **UI:** messages.
- **Repo placement:** repo enforcement (new), tests (new).
- **Dependencies:** BLK-056, BLK-265, DBS-187, DBS-269, DBS-286, DBS-474, DBS-481.
- **Acceptance:**
  - [ ] Per-collection enforcement tests.
  - [ ] Soft-warn test for relations.
- **Test plan:** unit.
- **Sources:** proposal; asset caps deferred to BLK-056's family.
- **Baseline:** [x] the collection-level caps are the same registry entries (`rows`, `properties`, `views`, `relations`, `filterConditions`), enforced by `validateDatabase` in `packages/core/src/databases/integrity.ts`; covered by `packages/core/tests/database-integrity-caps.test.ts`.
- **Arabic and RTL:** messages localize.

### DBS-481 Limit messages and the archive suggestion

- **Parent / sub-features:** DBS-006, DBS-006.2. Children: DBS-475 to DBS-480.
- **What it does:** the message standard every cap follows.
- **Rules and edge cases:**
  1. Every cap error carries: what was attempted, the current count, the cap, and a remedy (proposal; the four-part message, pinned as the standard, locale-keyed).
  2. Remedies are specific per cap (DBS-475 rule 4, DBS-476 rule 4, DBS-478 rule 4), never generic "contact support" (proposal; this is a self-serve product).
  3. The row-cap warning includes the "archive old rows" action (DBS-006.2, verified from the lane file): it opens a filtered view of rows not edited in a year, pre-selected for bulk archive (proposal; the DBS-403 family bulk flow, one confirm).
  4. Warnings are dismissible per database for 30 days; errors never dismiss (proposal; warnings nag, errors inform).
  5. All cap states announce to screen readers with their counts (proposal; BLK-358 catalog rows).
- **Data:** dismissal records (local).
- **API and events:** none.
- **UI:** banners, messages, the archive action.
- **Repo placement:** web (new), tests (new).
- **Dependencies:** BLK-358, DBS-006, DBS-403, DBS-474, DBS-475.
- **Acceptance:**
  - [ ] Four-part message conformance test.
  - [ ] Archive-action flow test.
  - [ ] Dismissal expiry test.
- **Test plan:** UI tests.
- **Sources:** the archive suggestion per DBS-006.2 (verified from the lane file); message standard proposal.
- **Baseline:** [~] caps fail with typed messages (`DatabaseError` codes and `CONVERSION_REFUSAL_MESSAGES` in `packages/core/src/databases/convert.ts`); there is no archive-old-rows suggestion.
- **Arabic and RTL:** messages and banners localize and mirror.

### DBS-482 Approaching-limit telemetry

- **Parent / sub-features:** DBS-474. Children: none.
- **What it does:** the product learns where caps bite.
- **Rules and edge cases:**
  1. Cap hits and 90-percent warnings emit telemetry events with the cap name and current count (proposal; no row content, no property values, per the BLK-256 family payload discipline).
  2. Events aggregate per workspace, never per user (proposal; capacity planning needs shapes, not surveillance).
  3. The telemetry feeds the caps' own review: each cap's rationale comment links its telemetry query (proposal; caps change on evidence).
  4. Self-hosted instances can disable telemetry entirely (proposal; the LANES privacy posture, 13 lane setting coordinate).
  5. No telemetry blocks or slows the write path (proposal; fire and forget, the DBS-473 budget family posture).
- **Data:** events.
- **API and events:** telemetry events.
- **UI:** none.
- **Repo placement:** core telemetry (new), tests (new).
- **Dependencies:** BLK-256, DBS-474, 13 lane.
- **Acceptance:**
  - [ ] Payload discipline test (no content).
  - [ ] Opt-out test.
- **Test plan:** unit.
- **Sources:** proposal.
- **Baseline:** [ ] no approaching-limit telemetry: nothing reports how close a database is to a cap.
- **Arabic and RTL:** none.

### DBS-483 Limits across import, API and sync

- **Parent / sub-features:** DBS-474. Children: DBS-467, DBS-472 (path matrices pinned).
- **What it does:** caps meet the non-UI write paths.
- **Rules and edge cases:**
  1. Import stages cap violations like validation violations (DBS-467's family, pinned): "rows 50,001 to 60,000 exceed the row cap" in the preview, before commit.
  2. The API returns cap errors with the same four-part structure in machine-readable form (proposal; cap name, current, max, remedy key, per the DBS-472 error schema).
  3. Sync-merged rows cannot be rejected at the cap: the merge lands and the database shows an "over capacity" state, blocking new local rows until resolved (proposal; the DBS-452 family reality: sync has nowhere to reject to; over-capacity is a visible, fixable state, never silent growth).
  4. Automation-created rows face the cap as a hard failure recorded on the run (DBS-247's family, proposal).
  5. A conformance test covers every write path per cap (proposal; the DBS-472 rule 5 pattern).
- **Data:** the over-capacity state.
- **API and events:** typed cap errors; over-capacity status.
- **UI:** the over-capacity banner.
- **Repo placement:** repo (new), API (new), tests (new).
- **Dependencies:** DBS-247, DBS-452, DBS-467, DBS-472, DBS-474, DBS-481.
- **Acceptance:**
  - [ ] Import staging test.
  - [ ] Sync over-capacity flow test.
  - [ ] Write-path conformance test.
- **Test plan:** unit; integration.
- **Sources:** proposal.
- **Baseline:** [x] the caps are applied on every write surface, including import (`packages/core/src/databases/csv-import.ts`, `import-xlsx.ts`) and the API routes under `apps/web/src/server/handlers/databases`; covered by `packages/core/tests/database-import-xlsx-limits.test.ts` and `apps/web/tests/database-write-surface-api.test.ts`.
- **Arabic and RTL:** the banner localizes.
