# 03.38 Data quality details: validation, required fields, duplicates (full template entries)

Header: repo checked at commit 48995ae. Template: `../00-entry-template.md`. Research: `../research/airtable-inventory-01-views-automations-interfaces.md` (field validation concepts, ideas), `../research/appflowy-inventory-10-import-export.md` (import validation concepts, ideas).

New theme: database-level data quality. No existing full entry covers required properties, uniqueness, validation rules or duplicate handling; forms have their own required-field concept (21 lane file, pinned where relevant).

### DBS-464 Required properties

- **Parent / sub-features:** DBS-003 (config). Children: DBS-471 (error UX).
- **What it does:** a property can require a value before a row is considered complete.
- **Rules and edge cases:**
  1. Any non-computed property can be marked required (proposal; computed properties derive, they are never required).
  2. Required is enforced softly in the grid: a row with empty required cells shows a marker and counts in the incomplete filter, but saves anyway (proposal; pinned decision: databases are drafts-first, hard enforcement lives in forms and the API per DBS-472; blocking grid edits mid-typing is hostile).
  3. The incomplete state is queryable: a built-in "missing required values" filter preset per database (proposal; the DBS-420 family chip, system-provided).
  4. Marking a property required on a database with existing rows never rewrites data: existing incomplete rows just show the marker (proposal; the DBS-394 family no-destructive-change posture).
  5. The title property is always effectively required and cannot be marked otherwise (proposal; a row without a title is a navigation dead end, DBS-306's family assumes titles).
- **Data:** the required flag in property config. Divergence from the earlier reading of this line: no migration is needed and no number is assigned. Property definitions already live in a JSON column, so the flag rides in `PropertyConfig.required` and reaches storage with the definition it belongs to. The lane's no-migration rule holds, and existing rows are untouched, which is rule 4 for free.
- **API and events:** config events.
- **UI:** the marker, the preset filter.
- **Repo placement:** core config and query (new), web indicators (new), tests (new). Landed: `packages/core/src/databases/required.ts` with the flag and its validation in `types.ts` and `properties.ts`, and `packages/core/tests/database-required.test.ts`. The preset's clause list includes the title: rule 5 makes it required, so a row with an empty title is incomplete, and a filter over property values that skipped it would miss exactly the rows rule 5 exists to catch.
- **Dependencies:** DBS-003, DBS-020, DBS-306, DBS-394, DBS-420, DBS-471, DBS-472.
- **Acceptance:**
  - [ ] Soft-enforcement test (saves allowed, marker shown).
  - [ ] Preset filter test.
  - [ ] Title-always-required test.
- **Test plan:** unit; UI.
- **Sources:** proposal; forms' hard-required concept per the 21 lane file (verified file exists).
- **Baseline:** [x] required properties are `isRequired`, `validateRules` and `missingRequired` in `packages/core/src/databases/rules.ts`; covered by `packages/core/tests/database-rules.test.ts`.
- **Arabic and RTL:** markers and filter names localize.

### DBS-465 Unique value constraints

- **Parent / sub-features:** DBS-464. Children: DBS-191 (auto-number family).
- **What it does:** a property can require distinct values across the database.
- **Rules and edge cases:**
  1. Text, number, URL, email, phone and unique-id properties support the unique flag (proposal; pinned type list; multi-value types excluded).
  2. Uniqueness compares normalized values: trimmed, case-folded text; canonical URLs per DBS-287's normalization; E.164 phone per DBS-288's (proposal; "Ada" and "ada " collide, correctly).
  3. Enforcement is hard at commit: a colliding value is rejected with a typed error naming the colliding row (proposal; one of the few hard rejections, because silent duplicates corrupt identity).
  4. Enabling the flag with existing duplicates is refused until resolved; the refusal lists the duplicate groups with links (proposal; the DBS-468 detection, reused).
  5. Import and paste respect the flag per DBS-467's staging rules (pinned there).
- **Data:** the unique flag; a uniqueness index per flagged property (new migration, number assigned at implementation).
- **API and events:** typed conflict error.
- **UI:** the error with the colliding-row link.
- **Repo placement:** db index and constraint (new), core normalization (new), tests (new).
- **Dependencies:** DBS-191, DBS-287, DBS-288, DBS-464, DBS-467, DBS-468.
- **Acceptance:**
  - [ ] Normalized-collision test.
  - [ ] Enable-with-duplicates refusal test.
  - [ ] Error link test.
- **Test plan:** unit; db tests.
- **Sources:** proposal.
- **Baseline:** [x] `packages/core/src/databases/uniqueness.ts` (`UNIQUE_TYPES`, `duplicateGroups`, `uniqueConflict`, `assertUniqueConfig`); covered by `packages/core/tests/database-uniqueness.test.ts`.
- **Arabic and RTL:** errors localize; Arabic case-folding is identity (no case), documented.

### DBS-466 Property-level validation rules

- **Parent / sub-features:** DBS-464. Children: DBS-181 (number formats), DBS-185 (URL, email, phone families).
- **What it does:** per-property custom validation beyond type checks.
- **Rules and edge cases:**
  1. Rule kinds by type: text gets min and max length and a regex; numbers get min and max; dates get earliest and latest; URLs get a domain allowlist (proposal; pinned kind set for v1).
  2. Regex rules run in the safe evaluator with a length and time cap (the DBS-062 family posture, proposal; no catastrophic backtracking hangs).
  3. Rules carry an author-written error message per locale the workspace uses, falling back to English (proposal; "must be a 10-digit ID" beats "regex failed").
  4. Violations behave per surface: hard rejection in API and forms, soft marker in the grid (DBS-464 rule 2's split, pinned).
  5. Rules validate on every write path: grid, row page, paste, import, API, automation (proposal; the DBS-472 matrix, one evaluator).
- **Data:** the rule config in property config (new migration, number assigned at implementation).
- **API and events:** typed validation errors with the author message.
- **UI:** the rule editor section in property settings.
- **Repo placement:** core evaluator `packages/core/src/databases/validation.ts` (new), web editor (new), tests (new).
- **Dependencies:** DBS-062, DBS-181, DBS-185, DBS-287, DBS-288, DBS-464, DBS-472.
- **Acceptance:**
  - [ ] Per-kind rule tests.
  - [ ] Regex safety cap test.
  - [ ] All-write-path conformance test.
- **Test plan:** unit; fuzz the regex cap.
- **Sources:** proposal.
- **Baseline:** [x] property-level rules are `validateRuleConfig` and `ruleMessage` in `packages/core/src/databases/rules.ts` with `rulesPerProperty` 10, `rulePatternChars` 200 and `ruleInputChars` 10000 (`DATABASE_LIMITS`); covered by `packages/core/tests/database-rules.test.ts`.
- **Arabic and RTL:** author messages localize; regex syntax stays LTR.

### DBS-467 Validation on import and paste

- **Parent / sub-features:** DBS-175 (import family), DBS-278 (paste family). Children: DBS-465, DBS-466.
- **What it does:** bulk writes meet the same rules.
- **Rules and edge cases:**
  1. Import stages violations: the preview shows per-row, per-cell errors before commit (proposal; the DBS-175 family staging, extended with DBS-466 errors).
  2. The importer chooses per file: skip violating rows, import anyway (soft rules only), or abort (proposal; hard rules like uniqueness always skip-or-abort, never import-anyway).
  3. Paste follows the same staging at smaller scale: violating cells highlight in the paste preview with messages (proposal; the DBS-278 family preview).
  4. A violations report downloads as CSV after import (proposal; the row, the property, the message, the value; fixing source data needs the list).
  5. Violations never write partial cells: a row that commits commits whole (proposal; atomicity per row, pinned).
- **Data:** staging artifacts (import session).
- **API and events:** violation report artifact.
- **UI:** the staging preview, the report download.
- **Repo placement:** core import pipeline (new), web (new), tests (new).
- **Dependencies:** DBS-175, DBS-278, DBS-464, DBS-465, DBS-466.
- **Acceptance:**
  - [ ] Staging error display test.
  - [ ] Mode test (skip, abort).
  - [ ] Report content test.
- **Test plan:** unit; fixtures.
- **Sources:** import validation concepts per `appflowy-inventory-10-import-export.md` (verified file, ideas only); rules proposal.
- **Baseline:** [x] import and paste are validated before writing: `import-staging.ts` (`violations`, `skipped`, `aborted`) and `validateCell` in `packages/core/src/databases/properties.ts`; covered by `packages/core/tests/database-import-staging.test.ts` and `database-csv-import-limits.test.ts`.
- **Arabic and RTL:** the report headers localize; messages per DBS-466 rule 3.

### DBS-468 Duplicate row detection

- **Parent / sub-features:** DBS-470. Children: DBS-465 (constraint cousin).
- **What it does:** finding rows that probably describe the same thing.
- **Rules and edge cases:**
  1. Detection is on-demand per database, never continuous background scanning (proposal; a user-invoked sweep with progress, no surprise CPU).
  2. Match keys: exact on a chosen property (email, unique id), or fuzzy on the title (normalized, token-overlap threshold 0.8, proposal; the algorithm and threshold are documented, tunable per sweep).
  3. Results present as groups with the match reason shown ("same email", "titles 92% similar") (proposal; never an unexplained pair list).
  4. False positives dismiss per pair and stay dismissed for that pair (proposal; dismissed pairs record in database config, new migration, number assigned at implementation).
  5. Detection respects permissions: it only compares rows the requesting user can read (proposal; the DBS-343 family, no cross-scope leakage through match hints).
- **Data:** dismissed-pair records.
- **API and events:** sweep started, completed events.
- **UI:** the sweep dialog, group list.
- **Repo placement:** core detection (new), web UI (new), tests (new).
- **Dependencies:** DBS-191, DBS-343, DBS-465, DBS-469, DBS-470.
- **Acceptance:**
  - [ ] Match-reason display test.
  - [ ] Dismissal persistence test.
  - [ ] Permission scoping test.
- **Test plan:** unit; fixtures.
- **Sources:** proposal.
- **Baseline:** [x] `packages/core/src/databases/duplicates.ts` and `import-duplicates.ts` with `duplicateGroups` in `uniqueness.ts`; covered by `packages/core/tests/database-duplicates.test.ts` and `database-import-duplicates.test.ts`.
- **Arabic and RTL:** title normalization handles Arabic (diacritic-insensitive, per BLK-431's family posture).

### DBS-469 Duplicate merge flows

- **Parent / sub-features:** DBS-468. Children: DBS-267 (deletion with relations, pinned).
- **What it does:** combining duplicate rows into one.
- **Rules and edge cases:**
  1. Merging picks a survivor per group, then per property picks the kept value (default: the survivor's, overridable per cell) (proposal; the merge screen is a two-column compare with pickers).
  2. Relations retarget: incoming relations to non-survivors point at the survivor (proposal; the DBS-267 family retarget rules apply, pinned).
  3. Multi-value properties (multi-select, files, people) union rather than pick (proposal; merging two rows' file lists loses nothing).
  4. The merge is one undoable operation (the DBS-446 family; non-survivors go to trash, restorable within the window, proposal).
  5. History: the survivor's log records the merge with the absorbed row ids (proposal; DBS-444 family record, source `manual`).
- **Data:** none beyond the merge write.
- **API and events:** rows merged event.
- **UI:** the compare screen.
- **Repo placement:** core merge (new), web (new), tests (new).
- **Dependencies:** DBS-267, DBS-444, DBS-446, DBS-468.
- **Acceptance:**
  - [ ] Retarget test.
  - [ ] Union semantics test.
  - [ ] Undo-restores-group test.
- **Test plan:** unit; UI.
- **Sources:** proposal.
- **Baseline:** [x] `mergeRows` and `undoMerge` in `packages/core/src/databases/merge.ts` with the panel `apps/web/src/components/databases/DatabaseMergePanel.tsx` and route `[id]/merge`; covered by `packages/core/tests/database-merge.test.ts` and `packages/db/tests/database-merge.test.ts`.
- **Arabic and RTL:** the compare screen mirrors.

### DBS-470 The data quality sweep

- **Parent / sub-features:** DBS-464, DBS-468. Children: DBS-391 (size indicators family).
- **What it does:** one report of a database's data health.
- **Rules and edge cases:**
  1. The sweep reports: incomplete rows (per DBS-464), unique-flag violations (should be none, asserted), validation violations (soft-marked cells), duplicate groups (DBS-468), and orphaned relations (targets in trash) (proposal; five sections, each with counts and drill-down).
  2. The sweep runs on demand with progress and caches its result for 1 hour (proposal; repeated opens are instant, staleness is stated).
  3. Every section links to a pre-filtered view of the affected rows (proposal; the report is a starting point, not a dead end).
  4. The sweep has no auto-fix beyond linking to the relevant tools (merge, filtered bulk edit) (proposal; bulk data changes stay user-driven, the DBS-403 family consent posture).
  5. Sweep results are per-user-permission-scoped like DBS-468 rule 5 (pinned).
- **Data:** the cached report.
- **API and events:** sweep events per DBS-468.
- **UI:** the report page.
- **Repo placement:** core (new), web (new), tests (new).
- **Dependencies:** DBS-343, DBS-391, DBS-403, DBS-464, DBS-466, DBS-468, DBS-469.
- **Acceptance:**
  - [ ] Five-section completeness test.
  - [ ] Cache and staleness test.
  - [ ] Drill-down link test.
- **Test plan:** unit; UI.
- **Sources:** proposal.
- **Baseline:** [~] `validateDatabase` in `packages/core/src/databases/integrity.ts` checks a whole database on demand; there is no scheduled sweep or repair job.
- **Arabic and RTL:** the report mirrors and localizes.

### DBS-471 Validation error UX

- **Parent / sub-features:** DBS-464, DBS-465, DBS-466. Children: DBS-334 (grid a11y family).
- **What it does:** how violations look and read.
- **Rules and edge cases:**
  1. Soft violations render as an amber corner marker on the cell with the message on hover and focus (proposal; not red: red is for hard rejections, a documented two-level color language).
  2. Hard rejections (uniqueness, API, forms) show the author message with the failing rule identified (proposal; "must be unique: 3 other rows use this value" with links where applicable).
  3. The grid's row header aggregates: a count badge of the row's violations (proposal; row-level scanning without opening cells).
  4. All violation states announce to readers: "cell has a validation warning: [message]" (proposal; BLK-358 catalog row).
  5. Markers never block editing or navigation (proposal; informational always, modal never, per DBS-464 rule 2's philosophy).
- **Data:** none.
- **API and events:** none.
- **UI:** markers, badges, messages.
- **Repo placement:** web (new), tests (new).
- **Dependencies:** BLK-358, DBS-334, DBS-464, DBS-465, DBS-466.
- **Acceptance:**
  - [ ] Two-level color language test.
  - [ ] Announcement test.
  - [ ] Non-blocking test.
- **Test plan:** UI tests.
- **Sources:** proposal.
- **Baseline:** [~] rule violations carry messages (`ruleMessage`, `ConversionRefusal` messages) and `assertRowValid` takes a `WriteSurface` of `draft` or `commit`; a dedicated error UI pass was not found.
- **Arabic and RTL:** markers mirror to the inline-end corner; messages localize.

### DBS-472 Validation across API, automations and sync

- **Parent / sub-features:** DBS-466. Children: DBS-247 (automation runs), DBS-452 (sync family).
- **What it does:** the write-path matrix outside the UI.
- **Rules and edge cases:**
  1. Public API writes face hard enforcement: violations reject with per-field error objects (proposal; API consumers get machine-readable rule ids and messages).
  2. Automation writes face hard enforcement: a failing write fails the action, the run records the failure (DBS-247's family, proposal; automations never bypass validation, that way lies corrupted data at scale).
  3. Sync-merged writes from other devices apply the current rules: a merged value violating a new rule lands soft-marked, never rejected (proposal; rejection of a sync write has nowhere to go, the DBS-452 family reality).
  4. Rule changes (tightening) never revalidate existing rows except to mark them at next sweep (proposal; the DBS-464 rule 4 posture).
  5. The matrix ships as a documented table with a conformance test over every write path (proposal; the DBS-447 rule 4 pattern).
- **Data:** none.
- **API and events:** API error schema (rule id, message, value).
- **UI:** none.
- **Repo placement:** core (new), API layer (new), tests (new).
- **Dependencies:** DBS-247, DBS-447, DBS-452, DBS-464, DBS-466.
- **Acceptance:**
  - [ ] API error schema test.
  - [ ] Automation failure recording test.
  - [ ] Sync soft-marking test.
- **Test plan:** unit; integration.
- **Sources:** proposal.
- **Baseline:** [~] validation runs on the write path shared by the API and the UI (`assertRowValid` in `packages/core/src/databases/rules.ts`, tested by `apps/web/tests/database-write-surface-api.test.ts`); automations do not exist to cover.
- **Arabic and RTL:** API messages ship English with locale keys (documented).

### DBS-473 Data quality limits and performance

- **Parent / sub-features:** DBS-276 (budget family). Children: DBS-468.
- **What it does:** quality features at scale.
- **Rules and edge cases:**
  1. Validation evaluation adds under 1 ms per cell write (proposal; compiled rules, cached per property version).
  2. Uniqueness checks are index lookups, never scans (proposal; DBS-465's index is load-bearing, a missing index fails startup checks loudly).
  3. Duplicate sweeps cap at 100,000 rows per run with a stated limit (proposal; over the cap, sweep by filtered segments, documented).
  4. The sweep's fuzzy matching samples pairs by blocking key, never full O(n^2) (proposal; blocking on normalized title prefix, documented algorithm).
  5. Violation markers virtualize with the grid (DBS-334's family; markers compute for rendered rows only, proposal).
- **Data:** the uniqueness index.
- **API and events:** none.
- **UI:** the sweep cap notice.
- **Repo placement:** core (new), performance tests (new).
- **Dependencies:** BLK-115, DBS-276, DBS-334, DBS-465, DBS-466, DBS-468.
- **Acceptance:**
  - [ ] Write-latency budget test.
  - [ ] Sweep cap test.
  - [ ] Blocking-algorithm pair-count test.
- **Test plan:** performance tests.
- **Sources:** proposal.
- **Baseline:** [x] `rulesPerProperty` 10, `rulePatternChars` 200 and `ruleInputChars` 10000 in `DATABASE_LIMITS` (`packages/core/src/databases/types.ts:7`); covered by `packages/core/tests/database-rules.test.ts`.
- **Arabic and RTL:** none.
