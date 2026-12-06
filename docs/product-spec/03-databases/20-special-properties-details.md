# 03.20 Special property details (full template entries)

Header: repo checked at commit 37105ab. Template: `../00-entry-template.md`. Research: `../research/appflowy-inventory-02-databases-views.md` (field behaviors, verified where cited), `../research/notion-inventory-01-databases.md` (property concepts).

These entries expand DBS-015 (checkbox and checklist), DBS-016 (URL, email, phone), DBS-019 (created and edited stamps) and DBS-024 (unique id and auto-number).

### DBS-285 Checkbox property details

- **Parent / sub-features:** DBS-015, DBS-015.1. Children: DBS-150 (count-checked rollups), BLK-226 (editor todo cousin).
- **What it does:** the boolean property: display, toggling, and aggregation semantics.
- **Rules and edge cases:**
  1. Value is a true boolean; the empty state does not exist (a new row's checkbox is false, proposal; no tri-state).
  2. Toggling from the grid is one click on the checkbox, not entering edit mode (proposal).
  3. Display variants: checkbox (default), switch (proposal; a display config, same data).
  4. Aggregations: count-checked and percent-checked treat false and absent identically (DBS-150 family; the value is always present per rule 1).
  5. Sort puts unchecked before checked by default (proposal); filter operators are `is checked` and `is unchecked` only (no is-not, DBS-124 emptiness does not apply).
- **Data:** boolean value on the row.
- **API and events:** standard row write path (DBS-220).
- **UI:** checkbox and switch variants.
- **Repo placement:** core property module `packages/core/src/databases/properties/checkbox.ts` (new), tests (new).
- **Dependencies:** DBS-010, DBS-015, DBS-150, DBS-220.
- **Acceptance:**
  - [ ] One-click toggle tested (no edit mode).
  - [ ] Aggregation and sort semantics tested.
- **Test plan:** unit; UI.
- **Sources:** checkbox per DBS-015 (short entry citing Notion and AppFlowy, verified as concepts); rules proposal.
- **Baseline:** [x] `checkbox` is a property type with `apps/web/src/components/databases/DatabaseCheckbox.tsx` and `checkbox.is` in `packages/core/src/databases/operators.ts:633`; covered by `packages/core/tests/database-cell-semantics.test.ts` and `database-filters.test.ts`.
- **Arabic and RTL:** the control sits inline-start.

### DBS-286 Checklist property details

- **Parent / sub-features:** DBS-015, DBS-015.2. Children: DBS-150 (progress rollup source).
- **What it does:** a list of checkable items as one property value, with a progress display.
- **Rules and edge cases:**
  1. Value: ordered list of `{ id, text, done }` (pinned from DBS-015); ids are stable per item so history shows item-level changes (proposal).
  2. Progress display: "done over total" (pinned from DBS-015 acceptance) rendered as "3/5" text and an optional mini bar (proposal).
  3. Reorder by drag (pinned from DBS-015 acceptance); keyboard reorder via item menu (BLK-107 requirement, proposal).
  4. Rollups over checklists aggregate item counts (total, done, percent) across linked rows (DBS-150 family, proposal mapping).
  5. Empty checklist (zero items) is a valid value, distinct from no checklist (proposal; the progress display shows nothing for zero items, never "0/0").
  6. Item text is plain (no marks, DBS-180 rule 4 pattern), 200 characters max (proposal).
- **Data:** checklist value on the row.
- **API and events:** standard row write path.
- **UI:** checklist editor in the cell and row panel; progress display.
- **Repo placement:** core `packages/core/src/databases/properties/checklist.ts` (new), tests (new).
- **Dependencies:** BLK-107, DBS-010, DBS-015, DBS-150.
- **Acceptance:**
  - [ ] Item-level history with stable ids tested.
  - [ ] Zero-items display tested.
  - [ ] Rollup aggregation mapping tested.
- **Test plan:** unit; UI.
- **Sources:** checklist per DBS-015 (short entry citing AppFlowy, verified as a concept); details proposal.
- **Baseline:** [ ] no checklist property: `PROPERTY_TYPES` in `packages/core/src/databases/types.ts:28` has none, and `packages/core/src/databases/checklist-value.ts` only parses checklist text on import.
- **Arabic and RTL:** item text `dir="auto"`; drag and menu reorder mirror.

### DBS-287 URL property details

- **Parent / sub-features:** DBS-016, DBS-016.1. Children: BLK-201 (link safety shared).
- **What it does:** validated URL cells with click actions and optional title display.
- **Rules and edge cases:**
  1. Schemes: http and https only for the URL property (mailto and tel belong to DBS-288, DBS-289); unsafe schemes are rejected (DBS-016 acceptance pins rejection, referencing BLK-023.3).
  2. Invalid values store as text with a warning chip, never dropped (DBS-016 acceptance, pinned).
  3. Display options: raw URL, or fetched page title via the BLK-051 fetcher (DBS-016 summary, pinned); the fetched title is a display cache, the stored value stays the URL (proposal).
  4. Click opens with the safe-link flow (DBS-185 rule 3); Ctrl+click copies instead (proposal).
  5. A missing scheme (`example.com`) is accepted and normalized to `https://` with a notice on edit (proposal).
- **Data:** string value; title cache (per BLK-051's cache, coordinate 02 lane).
- **API and events:** none new.
- **UI:** cell link, warning chip, title display.
- **Repo placement:** core `packages/core/src/databases/properties/url.ts` (new), tests (new).
- **Dependencies:** BLK-023, BLK-051, BLK-201, DBS-016, DBS-185.
- **Acceptance:**
  - [ ] Scheme matrix tested (http, https, rejected schemes, scheme-less normalization).
  - [ ] Warning-chip storage rule tested.
- **Test plan:** unit.
- **Sources:** URL property per DBS-016 (short entry, authority LANES and parent); normalization proposal.
- **Baseline:** [x] `url` is a property type validated in `packages/core/src/databases/properties.ts`; covered by `apps/web/tests/database-url-email-api.test.ts`.
- **Arabic and RTL:** URLs render LTR inside RTL cells (BLK-117 pattern).

### DBS-288 Email and phone property details

- **Parent / sub-features:** DBS-016, DBS-016.2, DBS-016.3. Children: none.
- **What it does:** validated email and phone cells with mail and call actions.
- **Rules and edge cases:**
  1. Email validation: single address, trimmed, ASCII domain check with a warning chip for invalid values stored as text (DBS-016 acceptance pattern, pinned); plus-sign and internationalized local parts are accepted (proposal).
  2. Email action composes via the user's mail client (`mailto:`), never sends in-app (proposal; nothing-paid, no mail service).
  3. Phone: stored as typed; display formats country-aware when the number parses with a country code (DBS-016.3 summary, pinned); unparseable numbers show as typed with the warning chip (proposal).
  4. Phone action offers call (`tel:`) and copy; messaging-app links are not generated (proposal; which app handles tel: is the device's choice).
  5. Filter operators: text operators (DBS-100 family) apply to the stored string; no semantic email or phone operators in v1 (proposal).
- **Data:** string values.
- **API and events:** none new.
- **UI:** cell actions, warning chips.
- **Repo placement:** core `packages/core/src/databases/properties/contact.ts` (new), tests (new) with an international phone fixture set.
- **Dependencies:** DBS-016, DBS-100.
- **Acceptance:**
  - [ ] Email edge cases (plus, internationalized) tested.
  - [ ] Phone fixtures for EG, US, DE formats tested.
- **Test plan:** unit fixtures.
- **Sources:** phone with country-aware formatting per DBS-016.3 (short entry, authority LANES and parent); rules proposal.
- **Baseline:** [~] `email` is a property type validated in `packages/core/src/databases/properties.ts` (`apps/web/tests/database-url-email-api.test.ts`); there is no phone type.
- **Arabic and RTL:** numbers render LTR (phone numbers are always LTR, BLK-117 pattern).

### DBS-289 Created and edited stamp details

- **Parent / sub-features:** DBS-019. Children: DBS-019.1 to DBS-019.3.
- **What it does:** the four computed stamp properties: what counts as an edit, who counts as the editor.
- **Rules and edge cases:**
  1. Stamps are computed from row metadata, never stored as values (DBS-019 summary, pinned).
  2. Last edited changes when any other property or the row body changes (DBS-019 acceptance, pinned); it does not change on view setting changes (pinned), on computed-property recomputation with an equal value (DBS-265 rule 4, pinned), or on relation backlink maintenance (DBS-261; the pair write attributes to the user whose edit caused it, proposal).
  3. Automation edits stamp the automation as actor ("Automation: <rule name>", DBS-244 rule 5); the last-edited-by shows that attribution (proposal).
  4. Created stamps fill once at row creation and never change (DBS-019 summary citing AppFlowy, verified concept); imported rows get their import time, not the source's times, unless the source format carries them and the import mapping assigns them explicitly (proposal).
  5. Filter and sort support (DBS-019.3) uses the date operators (DBS-112 family) and person operators (DBS-118) respectively.
- **Data:** row metadata fields (created_at, created_by, edited_at, edited_by on the row record; schema in `packages/db/src/schema.ts`, verified anchor, extended by migration if missing, `unknown` until implementation checks).
- **API and events:** stamps in row reads.
- **UI:** stamp cells are read-only with the person chip or automation attribution.
- **Repo placement:** db repo row writes `packages/db/src/repos/rows.ts` (new), core property adapters (new), tests (new).
- **Dependencies:** DBS-019, DBS-112, DBS-118, DBS-170, DBS-244, DBS-261, DBS-265, `packages/db/src/schema.ts`.
- **Acceptance:**
  - [ ] Each edit-kind attribution and non-bump rule tested.
  - [ ] Import timestamp rule tested.
- **Test plan:** unit; integration.
- **Sources:** stamp behaviors per DBS-019 (short entry citing AppFlowy, verified as concepts); attribution rules proposal.
- **Baseline:** [x] `created_time` and `edited_time` are property types computed in `packages/core/src/databases/query.ts` (`computeCells`) and matched by the date operators (`DATE_TYPES` in `operators.ts:73`); covered by `packages/core/tests/database-filters.test.ts`.
- **Arabic and RTL:** stamps format per the viewer's locale (CAL-004 family).

### DBS-290 Unique id and auto-number details

- **Parent / sub-features:** DBS-024. Children: DBS-024.1, DBS-024.2.
- **What it does:** per-database human-friendly ids (`TASK-12`) with offline-safe allocation.
- **Rules and edge cases:**
  1. Config: `{ prefix?: string, nextNumber: int }` per database (DBS-024.1, expanded); prefix is uppercase letters and digits, 1 to 8 characters (proposal).
  2. Gaps are allowed, duplicates never (DBS-024 summary, pinned): deleted rows do not free numbers.
  3. Offline allocation uses device-scoped blocks (DBS-024 acceptance option, pinned as the chosen design: each device takes blocks of 100, proposal size); the reconcile step is unnecessary with blocks, and the alias path exists only for legacy conflicts (proposal; blocks chosen over renumbering because renumbering breaks external references, decision recorded).
  4. The id is assigned at row creation and never changes; import assigns new ids unless the source ids are free in the target's space and the mapping keeps them (proposal; keeping aids migration traceability).
  5. Display is `PREFIX-N` with the prefix; sorting and filtering treat N numerically (proposal); search matches the full string (DBS-277 quick filter includes it, proposal).
- **Data:** counter row per database (new migration, number assigned at implementation); allocated blocks table for offline (same migration).
- **API and events:** id in row reads.
- **UI:** id chip on rows; config in property settings.
- **Repo placement:** core `packages/core/src/databases/properties/autonumber.ts` (new), db counters (new), tests (new) with a two-device fixture.
- **Dependencies:** DBS-024, DBS-277, 08-sync lane (offline blocks, coordinate).
- **Acceptance:**
  - [ ] Two-offline-device distinctness tested (DBS-024 acceptance).
  - [ ] Import keep-or-assign rule tested.
  - [ ] Numeric sort and search match tested.
- **Test plan:** unit; two-device integration fixture.
- **Sources:** unique id per DBS-024 (short entry, authority LANES and parent); block size and import rules proposal.
- **Baseline:** [x] `unique_id` and `auto_number` with `packages/core/src/databases/autonumber.ts` and the `db_auto_counters` table; covered by `packages/core/tests/database-autonumber.test.ts`.
- **Arabic and RTL:** the id chip is LTR always (prefix is ASCII per rule 1); numerals in it stay Latin (identifier, not prose, proposal decision recorded).

### DBS-291 Property default values

- **Parent / sub-features:** DBS-010 (property registry). Children: DBS-077 (template defaults are a separate mechanism).
- **What it does:** a property can declare a default applied to new rows.
- **Rules and edge cases:**
  1. Defaults per type: static values for text, number, select, checkbox, URL; dynamic defaults `today` and `now` for dates; `me` for people (proposal set).
  2. Defaults apply only at row creation through the UI and API; import and automation `create_row` set values explicitly and never silently get defaults for mapped properties (proposal; unmapped properties do get defaults, recorded).
  3. A default never overrides a template value (DBS-076 applies first, default fills the rest, proposal; precedence: explicit value, template, default, empty).
  4. Changing a default affects only future rows (proposal).
- **Data:** `defaultValue` on the property config.
- **API and events:** none new.
- **UI:** default setting per property in settings.
- **Repo placement:** core in the property registry module (new), tests (new).
- **Dependencies:** DBS-010, DBS-076, DBS-077, DBS-170, DBS-244.
- **Acceptance:**
  - [ ] Precedence chain tested (explicit over template over default over empty).
  - [ ] Import default behavior tested.
- **Test plan:** unit.
- **Sources:** proposal.
- **Baseline:** [ ] no property default values: no property config key carries a default and row creation takes values only.
- **Arabic and RTL:** settings localize.

### DBS-292 Property descriptions and help text

- **Parent / sub-features:** DBS-010. Children: DBS-208 (form field help reuses it).
- **What it does:** each property can carry a description shown where the property is edited.
- **Rules and edge cases:**
  1. One plain-text description per property, 280 characters max (proposal); no marks (DBS-180 rule 4 pattern).
  2. Surfaces: grid header hover, row panel label info icon, form field help text (DBS-208 reuses the same text, proposal; one source).
  3. Localized descriptions are v2; v1 stores one string (proposal, recorded).
  4. The description never renders in cells, exports, or API values (metadata only, proposal).
- **Data:** `description` on the property config.
- **API and events:** none.
- **UI:** hover and info surfaces.
- **Repo placement:** core registry (new), web surfaces (new), tests (new).
- **Dependencies:** DBS-010, DBS-208.
- **Acceptance:**
  - [ ] Surface coverage test (header, panel, form).
  - [ ] Metadata-only rule tested (not in exports).
- **Test plan:** UI; unit.
- **Sources:** proposal.
- **Baseline:** [ ] no property descriptions or help text: `DatabaseProperty` in `packages/core/src/databases/types.ts` has no description field and `properties.ts` validates none.
- **Arabic and RTL:** descriptions `dir="auto"`.

### DBS-293 Property width and visibility per view

- **Parent / sub-features:** DBS-010, DBS-040. Children: DBS-200 (grid).
- **What it does:** view-local presentation of properties: widths, hidden state, order.
- **Rules and edge cases:**
  1. Widths, hidden state and property order are per view, never per database (proposal; the same database shows differently in two views).
  2. Hidden properties remain in the row page (DBS-231 shows all properties in its own order, which is the database order, proposal).
  3. Width changes apply on drag-end, not continuously (proposal; live drag would thrash layout).
  4. Minimum column width 80 px, maximum 600 px (proposal); text wraps per DBS-200's density setting.
  5. Reset-to-default per view restores database order, all visible, default widths (proposal).
- **Data:** per-view property presentation map on the view config.
- **API and events:** none.
- **UI:** column drag-resize, hide menu, reset action.
- **Repo placement:** web grid (new), core view config (DBS-278 validation covers the new fields), tests (new).
- **Dependencies:** DBS-040, DBS-200, DBS-231, DBS-278.
- **Acceptance:**
  - [ ] Per-view isolation tested (change in one view invisible in another).
  - [ ] Reset action tested.
- **Test plan:** UI.
- **Sources:** proposal.
- **Baseline:** [~] per-view visibility exists (`visiblePropertyIds` in `packages/core/src/databases/view-config.ts` and `apps/web/src/components/databases/DatabasePropertyVisibility.tsx`); there is no per-view column width in the config.
- **Arabic and RTL:** resize handles mirror; RTL grid scrolls inline-start first.

### DBS-294 Property change propagation to dependent surfaces

- **Parent / sub-features:** DBS-010. Children: DBS-273, DBS-274, DBS-150, DBS-240.
- **What it does:** renaming, retyping, or deleting a property ripples to filters, sorts, rollups, formulas, automations, forms and templates, with one consistent notice story.
- **Rules and edge cases:**
  1. Rename: safe everywhere (id references, DBS-273 rule 1); no notices.
  2. Retype: filters and sorts migrate or drop per DBS-273; formulas referencing the property re-validate and mark type errors (DBS-060 family); rollups re-validate their aggregation against the new type (DBS-150 family); automations with actions writing the property re-validate values (DBS-244) (proposal; one propagation pass with a collected report).
  3. Delete: every dependent surface gets its drop path (DBS-273 for filters and sorts; formulas show unknown-property errors per their entries; automations fail validation and pause, DBS-249 rule 4 pattern) with one combined notice listing all affected surfaces (proposal; ten small toasts are worse than one report).
  4. The propagation report is in the database activity view (DBS-247 pattern) and undoing the property change restores the dependents (DBS-273 rule 5 pattern, extended to all surfaces, proposal).
  5. Forms using the property drop the field with a notice to the form's editors (DBS-208 family, proposal).
- **Data:** none new.
- **API and events:** `property.changed` with the propagation report.
- **UI:** combined notice, activity entry.
- **Repo placement:** core orchestrator `packages/core/src/databases/property-changes.ts` (new), tests with a multi-surface fixture (new).
- **Dependencies:** DBS-060, DBS-150, DBS-208, DBS-240, DBS-244, DBS-247, DBS-249, DBS-273.
- **Acceptance:**
  - [ ] One combined notice across surfaces tested.
  - [ ] Undo-restores-dependents tested.
- **Test plan:** unit; integration.
- **Sources:** proposal; grounded on the per-surface entries.
- **Baseline:** [~] a property rename rewrites formula references (`renameFormulaReferences` in `packages/core/src/databases/formula-bridge.ts`); filters, sorts and rollups are not rewritten and are re-validated on load instead.
- **Arabic and RTL:** the report localizes and mirrors.
