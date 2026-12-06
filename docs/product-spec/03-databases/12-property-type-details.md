# 03.12 Property type details (full template entries)

**Status:** reachable - `packages/core/src/databases/button.ts` exists and the import graph reaches it; `packages/core/tests/database-button.test.ts` imports it; not driven in a browser.

Header: repo checked at commit 37105ab. Template: `../00-entry-template.md`. Research: `../research/notion-inventory-01-databases.md` (property types, verified), `../research/appflowy-inventory-02-databases-views.md` (field type options, verified), `../research/obsidian-inventory-07-bases.md` (property types in Bases, docs only).

These entries deepen the short entries DBS-010 to DBS-024 with per-type configuration, validation, display and conversion rules. The conversion matrix is DBS-192; per-type entries link there instead of repeating it.

### DBS-180 Text and title property details

- **Parent / sub-features:** DBS-011. Children: none.
- **What it does:** free text values; the title property is the row's name and is special: always first, never deletable.
- **Rules and edge cases:**
  1. Config: none for text. The title property has `required: true` always; it cannot be hidden in the row detail page, only in views (proposal).
  2. Validation: text length cap 10,000 characters per cell (proposal, matches DBS-176 cell cap); longer input refuses with a count.
  3. An empty title displays as "Untitled" localized; the stored value stays empty (never stores the placeholder).
  4. Rich text in the title is not supported; pasting rich text into a title flattens to plain text (BLK-100).
  5. Text cells support inline rich text (marks per BLK-021); the grid shows plain text, the cell editor shows formatting (proposal).
  6. Duplicate titles are allowed; identity is the row id (DBS-001).
- **Data:** value JSON `{ text: string, rich?: Run[] }` (proposal shape); title is a property with `isTitle: true`.
- **API and events:** cell write route validates the cap.
- **UI:** grid cell, cell editor popover with the formatting toolbar (BLK-036), row detail title field.
- **Repo placement:** core `packages/core/src/databases/props/text.ts` (new), tests `packages/core/tests/props-text.test.ts` (new).
- **Dependencies:** DBS-001, DBS-010, DBS-011, BLK-021, BLK-036, BLK-100.
- **Acceptance:**
  - [ ] Cap refusal and count message tested.
  - [ ] Untitled display versus storage tested.
  - [ ] Title undeletable and unhideable-in-detail tested.
- **Test plan:** unit; UI cell editing test.
- **Sources:** title as the row identity in `appflowy-inventory-02-databases-views.md` (verified row model); caps proposal.
- **Baseline:** [x] `propertySpec`, `validatePropertyConfig`, `validateCell` and `cellText` in `packages/core/src/databases/properties.ts`, with the editor at `apps/web/src/components/databases/DatabaseCellEditor.tsx`; covered by `packages/core/tests/database-cell-semantics.test.ts` and `database-properties.test.ts`.
- **Arabic and RTL:** cell text direction per BLK-108; "Untitled" localizes ("بدون عنوان").

### DBS-181 Number property formats

- **Parent / sub-features:** DBS-012. Children: none.
- **What it does:** one numeric property type with a format: plain number, percent, currency, or a custom unit suffix.
- **Rules and edge cases:**
  1. Config: `{ format: 'number' | 'percent' | 'currency' | 'unit', decimals: 0..6 (default 0 for percent, 2 for currency, 0 for number, proposal), currencyCode?: string, unitLabel?: string, showThousands: bool (default per locale) }`.
  2. Percent stores a fraction (DBS-104 rule 2); display multiplies and appends the sign; editing accepts both "42" and "0.42" and normalizes (proposal).
  3. Currency: one currency per property (the code is config, not per cell); mixed-currency cells come only from imports and follow the junk rules (DBS-124 rule 4) until DBS-012's conversion rule lands `[unverified]`.
  4. Changing format number to percent reinterprets stored values as already-fractions and shows a preview of 5 sample conversions before applying (proposal; no silent reinterpretation).
  5. Decimals change display rounding only; stored values keep full precision.
  6. Input accepts the locale's decimal separator and digit set; both "1.5" and "1,5" and "١٫٥" parse to the same value (LAN-006).
- **Data:** config in property `config` JSON; value JSON `{ number: number }`.
- **API and events:** config validation on the property update route.
- **UI:** format picker with per-format options; conversion preview dialog.
- **Repo placement:** core `packages/core/src/databases/props/number.ts` (new), tests `packages/core/tests/props-number.test.ts` (new).
- **Dependencies:** DBS-001, DBS-012, DBS-104, LAN-006.
- **Acceptance:**
  - [ ] Per-format parsing fixtures (all three notations in rule 6) tested.
  - [ ] Format-change preview tested.
  - [ ] Display rounding versus storage tested.
- **Test plan:** unit fixtures; UI config test.
- **Sources:** number formats in `notion-inventory-01-databases.md` (verified as concept); percent storage and preview rules proposal.
- **Baseline:** [x] `config.format` of `plain`, `percent` or `currency` with an ISO code is validated at `packages/core/src/databases/properties.ts:286-295` and formatted through `packages/core/src/databases/formula/result-display.ts`; covered by `packages/core/tests/database-properties.test.ts`.
- **Arabic and RTL:** numerals and decimal separators follow LAN-006; currency symbols position per locale (٪ and ر.س on the correct side in Arabic).

### DBS-182 Select and multi-select option management

- **Parent / sub-features:** DBS-013. Children: DBS-108 to DBS-112 (filters), DBS-134, DBS-141.
- **What it does:** options are managed objects with id, label, color and order; the property config carries them, and every consumer references ids.
- **Rules and edge cases:**
  1. Config: `{ options: [{ id, label, color }], allowCreate: bool (default on), maxOptions: number (default 100, proposal cap) }`.
  2. Option colors come from a 10-color palette shared with callouts (BLK-142 rule 6 contrast applies); custom colors are not supported in v1 (proposal).
  3. Creating an option from the cell editor (typing a new label) is one step when `allowCreate` is on; off means the picker shows "no options match" with no create action.
  4. Deleting an option soft-deletes it for 30 days (DBS-001 rule); cells keep the id and show the "missing option" style until restore or permanent deletion, when cells are cleaned (proposal).
  5. Merging two options rewrites all cells to the surviving id in one transaction, recorded in history (HIS area); merge is an explicit menu action, not drag-based (proposal).
  6. Duplicate labels are allowed; identity is the id (tested, because it surprises).
- **Data:** options in property `config` JSON; cell value `{ optionId }` or `{ optionIds: [] }`.
- **API and events:** property update and cell write routes; events db.option.created, merged, deleted.
- **UI:** option editor (label, color swatch, drag order), merge dialog, missing-option styles.
- **Repo placement:** core `packages/core/src/databases/props/select.ts` (new), tests `packages/core/tests/props-select.test.ts` (new).
- **Dependencies:** DBS-001, DBS-013, BLK-142, HIS entries.
- **Acceptance:**
  - [ ] Merge rewrite and history record tested.
  - [ ] Soft-delete lifecycle tested (delete, cells keep id, restore, permanent clean).
  - [ ] Duplicate labels test.
  - [ ] allowCreate off behavior tested.
- **Test plan:** unit; UI option editor test.
- **Sources:** type options per field in `appflowy-inventory-02-databases-views.md` (verified); merge and lifecycle proposal.
- **Baseline:** [~] select options are stored as `{id,label,color}` and validated with the 1000-option cap (`packages/core/src/databases/properties.ts`, `types.ts:51`), and rendered by `apps/web/src/components/databases/PropertyTypeOptions.tsx`; there is no add, rename or reorder option function in core, so option management is a config edit.
- **Arabic and RTL:** option labels use `dir="auto"`; palette contrast rule covers Arabic text equally.

### DBS-183 Date property details

- **Parent / sub-features:** DBS-014. Children: DBS-113 to DBS-115 (filters), DBS-133, DBS-142.
- **What it does:** dates, datetimes and ranges with format, reminder and end-date options.
- **Rules and edge cases:**
  1. Config: `{ format: 'date' | 'datetime' | 'relative' (display choice, default date), reminderDefault: 'none' | 'same_day' | 'day_before' (default none, proposal) }`.
  2. A cell holds `{ start: ISO, end?: ISO }`; `end` present makes it a range (DBS-115); clearing `end` returns to a single date without touching `start`.
  3. Relative display ("in 3 days", "yesterday") recomputes at render and follows the view's time zone; the stored value never changes (CAL-004).
  4. The `reminderDefault` applies to newly set dates only and creates a reminder per RMD-010; existing cells are untouched when the config changes (proposal).
  5. Input parsing accepts locale date orders and both digit sets; ambiguous orders (01/02) follow the locale setting, never guess per cell (LAN-006, proposal).
  6. Year bounds: 1 to 9999; out-of-range refuses with a message (proposal).
- **Data:** config JSON; cell value `{ start, end? }` ISO strings.
- **API and events:** cell write validation; reminder events per RMD-010.
- **UI:** date picker per CAL-003 (week start, Hijri display), format choice in property settings.
- **Repo placement:** core `packages/core/src/databases/props/date.ts` (new), tests `packages/core/tests/props-date.test.ts` (new).
- **Dependencies:** DBS-001, DBS-014, CAL-003, CAL-004, RMD-010.
- **Acceptance:**
  - [ ] Range add and clear tested.
  - [ ] Ambiguous-order parsing per locale tested.
  - [ ] Reminder default on new values only, tested.
  - [ ] Year bounds tested.
- **Test plan:** unit parsing fixtures; UI picker test.
- **Sources:** date property in `notion-inventory-01-databases.md` (verified as concept); parsing and reminder rules proposal.
- **Baseline:** [x] `DateValue` with `start`, `end`, `hasTime` and `tz` (`packages/core/src/databases/types.ts:142`), `dateCellText` in `properties.ts` and time-zone limits in `packages/core/src/databases/calendar.ts`; covered by `packages/core/tests/database-range-and-minutes-messages.test.ts` and `database-calendar-zone-limits.test.ts`.
- **Arabic and RTL:** Hijri display when enabled (CAL-003); relative labels localize with Arabic plural forms.

### DBS-184 Checkbox and checklist property details

- **Parent / sub-features:** DBS-015. Children: DBS-116, DBS-160.
- **What it does:** a boolean per row; the checklist variant tracks a fixed list of sub-checks per row (proposal variant).
- **Rules and edge cases:**
  1. Checkbox config: none. Value `true` or `false`; missing equals false (DBS-116 rule 1).
  2. Checklist config: `{ items: [{ id, label }] }`; the value maps item ids to booleans; labels edit without losing checks (ids stable, DBS-182 rule pattern).
  3. Removing a checklist item soft-deletes it; restoring brings back its checks (proposal, mirrors DBS-182 rule 4).
  4. The checklist cell displays "2 of 5" with a mini progress bar; the popover edits the checks (proposal).
  5. Column calculations treat checklist values by their checked fraction (DBS-050 mapping, proposal).
- **Data:** config JSON; value `{ checked: bool }` or `{ checks: Record<itemId, bool> }`.
- **API and events:** cell write validation.
- **UI:** checkbox cell, checklist popover, progress display.
- **Repo placement:** core `packages/core/src/databases/props/checkbox.ts` (new), tests `packages/core/tests/props-checkbox.test.ts` (new).
- **Dependencies:** DBS-001, DBS-015, DBS-050.
- **Acceptance:**
  - [ ] Checklist label-edit stability tested.
  - [ ] Item soft-delete and restore tested.
  - [ ] Fraction calculation mapping tested.
- **Test plan:** unit; UI popover test.
- **Sources:** checklist variant is our proposal; checkbox as a type verified in `appflowy-inventory-02-databases-views.md`.
- **Baseline:** [~] `checkbox` is a property type with `apps/web/src/components/databases/DatabaseCheckbox.tsx` and a boolean operand in filters; there is no checklist property type, and `packages/core/src/databases/checklist-value.ts` only parses checklist text on import.
- **Arabic and RTL:** "2 of 5" localizes with Arabic numerals and word order; progress bar mirrors (DBS-160 visual rule).

### DBS-185 URL, email and phone property details

- **Parent / sub-features:** DBS-016. Children: DBS-117 (filters).
- **What it does:** contact-shaped values with one-tap actions (open, compose, call) and validation.
- **Rules and edge cases:**
  1. Config: none. Validation on write: URL needs a scheme or gets `https://` prefixed (proposal); email needs one `@` and a dot after it; phone keeps digits, spaces, dashes, parentheses and a leading plus only.
  2. Invalid values are refused on manual entry but imported junk is kept with the data issue badge (DBS-124 rule 4); the two paths differ deliberately (proposal).
  3. Actions: URL opens in a new tab after a safe-link check against the security fetch rules (BLK-144 rule 4); email opens the mail client; phone offers call on devices that support it and copy otherwise.
  4. Display shows the raw stored string; normalization (DBS-117 rules 1 to 3) applies only to matching, never to display.
  5. The cell's copy action copies the raw string.
- **Data:** value `{ text: string }` per type; the type marker lives on the property.
- **API and events:** cell write validation route.
- **UI:** cell with action icon, invalid-value badge, copy action.
- **Repo placement:** core `packages/core/src/databases/props/contact.ts` (new), tests `packages/core/tests/props-contact.test.ts` (new).
- **Dependencies:** DBS-001, DBS-016, DBS-117, security fetch rules.
- **Acceptance:**
  - [ ] Validation fixtures per type (valid, refused, imported-junk paths).
  - [ ] Action availability per platform capability tested with mocks.
- **Test plan:** unit fixtures; UI action tests.
- **Sources:** proposal.
- **Baseline:** [~] `url` and `email` are property types (`packages/core/src/databases/types.ts:44-45`) validated in `properties.ts` and tested by `apps/web/tests/database-url-email-api.test.ts`; there is no phone property type.
- **Arabic and RTL:** values are LTR runs (BLK-117 rule); action labels localize.

### DBS-186 People property details

- **Parent / sub-features:** DBS-017. Children: DBS-118, DBS-135, DBS-143.
- **What it does:** references workspace members (or workspace-scoped guest persons) in cells.
- **Rules and edge cases:**
  1. Config: `{ multiple: bool (default true), limit?: number (proposal, unset means no limit) }`.
  2. With `multiple: false`, setting a person replaces; with a `limit`, adding beyond it refuses with the limit named.
  3. People are referenced by stable person id (DBS-118 rule 1); removing a member keeps their id and name snapshot (DBS-118 rule 3).
  4. Guests: a person entry can be created from an email without an account; it upgrades to the member id when that email joins (proposal; PRM lane owns identity, coordinate).
  5. The picker searches names and emails with locale collation (DBS-131); "me" is pinned at the top.
  6. Notifications on assignment are off by default and configured per database (proposal; NTF area owns delivery).
- **Data:** config JSON; value `{ personIds: string[] }`.
- **API and events:** people search route (PRM area, `unknown`); events db.people.assigned (proposal).
- **UI:** avatar stack cell, picker with "me" pin, guest-create row.
- **Repo placement:** core `packages/core/src/databases/props/people.ts` (new), tests `packages/core/tests/props-people.test.ts` (new).
- **Dependencies:** DBS-001, DBS-017, DBS-118, PRM entries, NTF entries.
- **Acceptance:**
  - [ ] Single versus multiple semantics tested.
  - [ ] Limit refusal tested.
  - [ ] Guest upgrade path tested with a mocked identity join.
- **Test plan:** unit; UI picker test.
- **Sources:** proposal; people property verified as a concept in `notion-inventory-01-databases.md`.
- **Baseline:** [ ] no people property: `PROPERTY_TYPES` in `packages/core/src/databases/types.ts:28` has no person or member type.
- **Arabic and RTL:** Arabic names collate per DBS-131; avatar stack mirrors in RTL.

### DBS-187 Files and media property details

- **Parent / sub-features:** DBS-018. Children: DBS-119.
- **What it does:** an ordered list of asset references per cell, with upload, link and reorder.
- **Rules and edge cases:**
  1. Config: `{ maxFiles?: number (proposal, unset means 20) }`.
  2. Each entry is `{ assetId }` or `{ url }`; URL entries follow the bookmark fetch rules (BLK-144 rules 3 and 4) for their preview.
  3. Reordering is drag or keyboard; order is the stored array order.
  4. Removing an entry detaches it; the asset itself follows asset garbage collection (BLK-056), never deleted at cell edit time (proposal).
  5. The cell shows the first file's thumbnail and a count; the popover lists all with per-file actions (open, download, remove).
  6. Duplicate asset references in one cell are allowed (proposal; dedup would surprise more than help).
- **Data:** config JSON; value `{ files: [{ assetId? , url? }] }`.
- **API and events:** asset API (BLK-056).
- **UI:** cell thumbnail and count, popover list, upload and link actions.
- **Repo placement:** core `packages/core/src/databases/props/files.ts` (new), tests `packages/core/tests/props-files.test.ts` (new).
- **Dependencies:** DBS-001, DBS-018, BLK-056, BLK-144.
- **Acceptance:**
  - [ ] Reorder persistence tested.
  - [ ] Detach-versus-delete rule tested.
  - [ ] maxFiles refusal tested.
- **Test plan:** unit; UI popover test.
- **Sources:** proposal.
- **Baseline:** [ ] no files or media property: `PROPERTY_TYPES` in `packages/core/src/databases/types.ts:28` has no attachment type and `db_values` stores JSON text only.
- **Arabic and RTL:** file names `dir="auto"`; count localizes.

### DBS-188 Relation property configuration

- **Parent / sub-features:** DBS-020. Children: DBS-120, DBS-145, DBS-150 to DBS-164 (rollups).
- **What it does:** links rows of two databases; optionally two-way with a mirrored property on the target.
- **Rules and edge cases:**
  1. Config: `{ targetDatabaseId, twoWay: bool, mirrorPropertyId?, limit?: number }`.
  2. With `twoWay`, adding a link writes both sides in one transaction; removing writes both; a partial failure rolls back (test).
  3. Deleting a two-way property asks what to do with the mirror: delete it or convert it to a plain relation-less text list of titles (proposal; never silently deleted).
  4. `limit: 1` models many-to-one; the cell then replaces on set (like DBS-186 rule 2).
  5. Cross-workspace relations are refused at config time (proposal).
  6. Changing the target database is not allowed after creation; create a new property instead (proposal, because every value would dangle).
- **Data:** config JSON; value `{ rowIds: string[] }`.
- **API and events:** relation write route with two-way transaction; events db.relation.changed.
- **UI:** database picker at creation, mirror name field, cell picker (DBS-120), limit setting.
- **Repo placement:** core `packages/core/src/databases/props/relation.ts` (new), db two-way writes in `packages/db/src/repos/db-rows.ts` (new), tests `packages/core/tests/props-relation.test.ts` (new).
- **Dependencies:** DBS-001, DBS-020, DBS-120.
- **Acceptance:**
  - [ ] Two-way atomic write and rollback tested.
  - [ ] Mirror deletion choices tested.
  - [ ] Target-change refusal tested.
- **Test plan:** unit and db integration tests.
- **Sources:** relations and two-way sync as concepts in `notion-inventory-01-databases.md` and `appflowy-inventory-02-databases-views.md` (verified); policies proposal.
- **Baseline:** [x] `packages/core/src/databases/relation.ts` with repository `packages/db/src/repos/database-relations.ts` and the picker at `apps/web/src/components/databases/DatabaseRelationSources.tsx`; covered by `packages/core/tests/database-relation-write.test.ts` and `apps/web/tests/database-relations-api.test.ts`.
- **Arabic and RTL:** related row titles `dir="auto"`; no direction-specific logic.

### DBS-189 Formula property editor states

- **Parent / sub-features:** DBS-022, DBS-065. Children: DBS-122.
- **What it does:** the formula property's edit experience: expression editing, live type inference, error surfacing and result formatting.
- **Rules and edge cases:**
  1. The editor shows the inferred result type live as the user types (DBS-063); unparseable input shows "cannot infer type" without refusing to save as draft (proposal: draft formulas save with a `draft` flag and compute as `#error: draft` until valid).
  2. Errors in cells are values (DBS-061); the cell shows the error chip, and the tooltip shows the message and the failing argument position when known.
  3. Result formatting config: `{ decimals?, dateFormat?, asProgressBar?: bool }` applied to number, date and percent-typed results (proposal).
  4. Renaming a property used in the expression rewrites the expression's reference automatically (references are by id, display by name; BLK-023-analogue, proposal).
  5. Deleting a referenced property turns the formula into `#error: missing property <name>` at eval time, and the editor lists the missing names (mirrors DBS-108 rule 2).
  6. The editor offers the function reference (06-formula-function-reference.md) as inline help filtered to the caret position's expected argument type (proposal).
- **Data:** config `{ expression, draft?: bool, format?: {...} }`; no stored results (DBS-001 rule: computed types are derived).
- **API and events:** parse and infer endpoint for the editor (local in core, no server); events none.
- **UI:** expression editor with syntax highlighting, type badge, error list, format options, function help panel.
- **Repo placement:** core `packages/core/src/formula/` (parser exists per DBS-060 short entry, verify), web `apps/web/src/components/database/FormulaEditor.tsx` (new), tests `packages/core/tests/formula-editor.test.ts` (new).
- **Dependencies:** DBS-022, DBS-060, DBS-061, DBS-063, DBS-065, DBS-122.
- **Acceptance:**
  - [ ] Draft save and draft error display tested.
  - [ ] Rename rewrite and missing-property error tested.
  - [ ] Live inference tested per result type.
- **Test plan:** unit; UI editor test.
- **Sources:** formula editor in `notion-inventory-01-databases.md` (concept verified); draft and help behaviors proposal.
- **Baseline:** [ ] no formula property editor: `apps/web/src/components/databases/DatabaseCellEditor.tsx` returns null for a formula cell, and a formula is written as JSON in the property config.
- **Arabic and RTL:** expressions are LTR (function names are English); the editor is an LTR island in RTL UI with localized help text.

### DBS-190 Button property

- **Parent / sub-features:** DBS-023. Children: DBS-073 (automations).
- **What it does:** a per-row button that runs a configured action: open a URL template, run an automation rule, or create a row elsewhere from a template (proposal set).
- **Rules and edge cases:**
  1. Config: `{ label, action: 'open_url' | 'run_automation' | 'create_row', urlTemplate?, automationId?, templateId? , confirm?: string }`.
  2. `urlTemplate` interpolates cell values (`{Title}`, `{Number:Progress}`); missing values interpolate as empty, never as the literal placeholder (proposal).
  3. `confirm` text, when set, gates the action behind a confirm dialog.
  4. The button is disabled in read-only and locked databases (DBS-071) and in exports.
  5. Every run writes an execution record (who, when, action, result) visible in row history (proposal; H IS area owns history retention).
  6. URL opens follow the safe-link rule (DBS-185 rule 3).
- **Data:** config JSON; execution records in history storage.
- **API and events:** button run route; events db.button.run with result.
- **UI:** cell button with label, confirm dialog, run feedback (success or error toast).
- **Repo placement:** core `packages/core/src/databases/button.ts` (new; the `props/` folder in this line never existed, the databases modules are flat), route under database handlers (not built, see the divergences), tests `packages/core/tests/database-button.test.ts` (new, matching the flat test naming). Landed: the type in `PROPERTY_TYPES`, its config fields on `PropertyConfig`, config validation in `properties.ts`, `interpolateUrlTemplate`, `resolveButtonRun` and `buttonBlocked`.
- **Divergences, recorded rather than half-built:** rule 5's execution record needs history storage, which is a new table, and this push carries no new migrations; the entry already hands retention to the HIS area, so a run is not recorded yet. The run route is not built either: there is no cell button to call it, and a route with no caller is dead surface that would need its own auth review. The cell button has since landed in the grid, in `DatabaseTable.tsx`: it resolves the address at render time and shows a disabled button when the template is unsafe or the action needs an automation or a row template, rather than a control that fails on click. The run route is still the remaining half, and it belongs with the automation and template actions so it lands with something that can actually run.
- **Dependencies:** DBS-001, DBS-023, DBS-071, DBS-073, DBS-185, HIS entries.
- **Acceptance:**
  - [ ] Interpolation with missing values tested.
  - [ ] Confirm gate tested.
  - [ ] Disabled contexts tested.
  - [ ] Execution record written (test).
- **Test plan:** unit; handler test.
- **Sources:** button property in `notion-inventory-01-databases.md` (concept verified); actions proposal.
- **Baseline:** [x] `button` type with `BUTTON_ACTIONS` (`open_url`, `run_automation`, `create_row`) in `packages/core/src/databases/types.ts:49` and `packages/core/src/databases/button.ts`; covered by `packages/core/tests/database-button.test.ts`.
- **Arabic and RTL:** labels localize; interpolated Arabic values keep direction per BLK-108.

### DBS-191 Unique id and auto-number property details

- **Parent / sub-features:** DBS-024. Children: none.
- **What it does:** an immutable per-row id, formatted with an optional prefix, assigned at row creation and never reused.
- **Rules and edge cases:**
  1. Config: `{ prefix?: string (up to 10 chars), digits: 3 to 8 (default 4, proposal) }`; display "TASK-0042".
  2. Numbers assign from a per-database counter in one transaction; a failed insert never consumes a number (no gaps from failures, proposal; gaps from deleted rows remain).
  3. Deleted rows' numbers are never reused; restoring a row keeps its number.
  4. Changing the prefix re-displays existing ids with the new prefix; the numeric part never changes (proposal, pinned because the alternative breaks links).
  5. Import: a CSV column mapped to the id property is ignored with a notice; ids always assign fresh on import (proposal).
  6. The id is searchable (DBS-003 rule 6 search includes it).
- **Data:** config JSON; counter column on the database record; value stored per row (immutable).
- **API and events:** assignment inside the row create route.
- **UI:** id chip in cells and on the row detail page; copy action.
- **Repo placement:** core `packages/core/src/databases/props/autonumber.ts` (new), db counter in `packages/db/src/repos/db-rows.ts` (new), tests `packages/core/tests/props-autonumber.test.ts` (new).
- **Dependencies:** DBS-001, DBS-003, DBS-024, DBS-170.
- **Acceptance:**
  - [ ] No-gap-on-failure and no-reuse-on-delete tested.
  - [ ] Prefix-change display rule tested.
  - [ ] Import-ignore notice tested.
- **Test plan:** unit; concurrency test with parallel creates asserting unique assignment.
- **Sources:** proposal.
- **Baseline:** [x] `packages/core/src/databases/autonumber.ts` (`formatAutoNumber`) over the `db_auto_counters` table in `packages/db/src/schema.ts`; covered by `packages/core/tests/database-autonumber.test.ts`.
- **Arabic and RTL:** the prefix is user text with `dir="auto"`; the digits follow LAN-006 only in display, never in storage or search keys (search matches both digit sets, LAN-006).

### DBS-192 Property type conversion matrix

- **Parent / sub-features:** DBS-010. Children: per-type detail entries.
- **What it does:** defines what happens to existing values when a property's type changes, per source and target pair.
- **Rules and edge cases:**
  1. Lossless conversions apply directly: text to title, text to url/email/phone (validation per target, invalid kept as text with badge), number to text (formatted canonical), select to multi-select, single people to multiple.
  2. Parsing conversions: text to number (parse, failures to empty with badge), text to date (parse per DBS-183 rule 5, failures to empty with badge), text to select (distinct values become options, capped at `maxOptions`, overflow listed in the result notice).
  3. Lossy conversions ask for confirmation with a sample of 5 converted values: number to select (values become option labels), date to text (ISO), relation to text (titles joined), files to text (names joined), formula to text (computed values frozen).
  4. Forbidden conversions refuse with a reason: anything to formula, rollup, created/edited time, auto-number (computed or system), and select to relation (needs a target database, offered through "create database from options" instead, proposal).
  5. Every conversion records an undo entry that restores type and values (HIS area); undo is available for 30 days (proposal).
  6. Views referencing the property keep working: filters and sorts re-validate; invalid clauses become "missing property" warnings (DBS-108 rule 2 pattern), never silent changes.
- **Data:** no fields; conversion runs as one transaction with a recorded undo entry.
- **API and events:** property update route with `convert` payload; events db.property.converted with loss report.
- **UI:** type picker with per-target labels ("keeps values", "converts with losses", "not available"), confirm dialog with samples, result notice.
- **Repo placement:** core `packages/core/src/databases/convert.ts` (new) with one tested function per allowed pair, tests `packages/core/tests/convert.test.ts` (new).
- **Dependencies:** DBS-001, DBS-010, DBS-108, HIS entries.
- **Acceptance:**
  - [ ] Every allowed pair has a conversion test with fixtures.
  - [ ] Every forbidden pair has a refusal test with reason.
  - [ ] Undo restores byte-equal config and values (test).
  - [ ] View re-validation warning path tested.
- **Test plan:** pair matrix tests generated from the registry (conformance style, DBS-124 acceptance pattern).
- **Sources:** type change behavior exists in similar products per `appflowy-inventory-02-databases-views.md` (concept); the matrix is our design.
- **Baseline:** [x] `packages/core/src/databases/convert.ts` (`ConversionKind` of `direct`/`parse`/`lossy`, `ConversionRefusal`, `planConversion`, `convertProperty`) with route `[id]/properties/convert` and `apps/web/src/components/databases/DatabasePropertyConvert.tsx`; covered by `apps/web/tests/database-convert-api.test.ts`.
- **Arabic and RTL:** sample previews render Arabic values correctly; conversion notices localize.

### DBS-193 Property defaults for new rows

- **Parent / sub-features:** DBS-010, DBS-005. Children: none.
- **What it does:** each property can define a default value applied to new rows, per database or per template (DBS-005).
- **Rules and edge cases:**
  1. Config per property: `{ default?: <typed value> }` validated against the property type.
  2. Template defaults override database defaults; an unset template default falls back to the database default, not to empty (proposal).
  3. Computed and system properties (formula, rollup, created times, auto-number) cannot have defaults; the setting is hidden for them.
  4. Changing a default never touches existing rows.
  5. Date defaults support "today" and "now" as dynamic values resolved at row creation in the database's zone (CAL-004, proposal).
- **Data:** `default` in the property config JSON; template overrides in the template record (DBS-005).
- **API and events:** applied in the row create path.
- **UI:** default editor per property type in property settings.
- **Repo placement:** core default application in `packages/core/src/databases/defaults.ts` (new), tests `packages/core/tests/defaults.test.ts` (new).
- **Dependencies:** DBS-001, DBS-005, DBS-010, CAL-004.
- **Acceptance:**
  - [ ] Per-type default validation tested.
  - [ ] Template-over-database precedence tested.
  - [ ] Dynamic date default resolution tested with a fixed clock.
- **Test plan:** unit.
- **Sources:** proposal.
- **Baseline:** [ ] no property default values: no property config key carries a default and `createRow` takes values only.
- **Arabic and RTL:** dynamic labels localize ("اليوم", "الآن").
