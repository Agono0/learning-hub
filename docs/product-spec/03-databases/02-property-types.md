# 03.02 Property types

**Status:** reachable - `packages/core/src/events.ts` exists and the import graph reaches it; `packages/core/tests/events.test.ts` imports it; not driven in a browser.

Each property type has a value shape, a config shape, an editor, a filter condition set, a sort rule, and an export form. The registry mirrors the block registry (BLK-003): one registration object per type.

Research labels follow `../research/appflowy-inventory-02-databases-views.md`. The research notes that the complete current property picker is not listed on one official page (unknown), so the list here is built from the union of documented types plus Notion's types and our own needs. Behavior only, no AppFlowy code.

### DBS-010 [x] Property registry

Source: Notion (property types), AppFlowy (each field type maps to a type option; several types can share one; verified as documented)
Priority: P0 Effort: M Depends on: DBS-001
Existing code: none
Summary: `PropertySpec { type, label, icon, valueSchema, configSchema, defaultConfig, editor, display, filterConditions[], compare, toText, fromText, toExport, fromImport, isComputed }`.
Acceptance:

- Adding a spec in a test makes the type appear in the picker, the filter menu, CSV export and the formula type system.
- Types that share config (created time and last edited time reuse the date config) share code, not copies.
  Sub-features:
- [ ] DBS-010.1 Registry and the `PropertySpec` contract.
- [ ] DBS-010.2 Plugin registration under a namespaced type for plugin-defined properties.
- [ ] DBS-010.3 Type conversion table: converting a property keeps values when possible (text to number parses, select to text writes labels) and previews data loss first.
- **Baseline:** [x] `PROPERTY_TYPES` in `packages/core/src/databases/types.ts:28` is the registry and `packages/core/src/databases/properties.ts` validates the config of each type (`validateProperty`). Tests `packages/core/tests/database-properties.test.ts`.

### DBS-011 [~] Text, title and rich text

Source: Notion (title, text), AppFlowy (text)
Priority: P0 Effort: S Depends on: DBS-010
Existing code: none
Summary: Every database has exactly one `title` property (the row's page title). `text` is a single or multi-line plain value. `rich_text` uses runs (BLK-020) and is optional.
Value: `title`: string. `text`: string up to 100 KB. `rich_text`: `Run[]`.
Acceptance: title cannot be deleted or converted; empty title shows a localized "Untitled"; text sorts by locale.
Sub-features:

- [ ] DBS-011.1 Title.
- [ ] DBS-011.2 Text with multi-line option.
- [ ] DBS-011.3 Rich text.
- **Baseline:** [~] title and text exist as `PROPERTY_TYPES` entries in `packages/core/src/databases/types.ts:28` with their validation in `properties.ts`; a cell value is a plain string (`CellValue` in `types.ts:148`), so the rich-text half of this entry is missing.

### DBS-012 [x] Number, percent and currency

Source: Notion (number formats), AppFlowy (comma separated, percent that multiplies by 100 for display; format lives in config and the stored value is raw; verified)
Priority: P0 Effort: M Depends on: DBS-010
Existing code: none
Summary: Numbers store a double. Display formats: plain, comma, percent, currency with an ISO code, scientific, Arabic-Indic digits. Optional progress-bar or ring display.
Value: `number | null`. Config: `{ format, decimals, currency?, digits: 'latin' | 'arabic-indic', display: 'number' | 'bar' | 'ring', max? }`.
Acceptance:

- 0.85 with percent shows 85% and sorts as 0.85.
- Currency uses locale grouping and the right symbol position for EGP and USD.
- Parsing accepts Arabic-Indic digits and the Arabic decimal separator.
  Sub-features:
- [ ] DBS-012.1 Number editor with validation.
- [ ] DBS-012.2 Formats and rendering.
- [ ] DBS-012.3 Bar and ring displays with accessible text values.
- [ ] DBS-012.4 Locale parsing tests.
- **Baseline:** [x] `number` with `config.format` of `plain`, `percent` or `currency` and an ISO code for currency, validated at `packages/core/src/databases/properties.ts:286-295`; number formatting is shared with `formula/result-display.ts`. Tests `packages/core/tests/database-properties.test.ts`.

### DBS-013 [x] Select and multi-select

Source: Notion, AppFlowy (options with colors, premium colors on a paid plan; one option list shared by all rows; verified)
Priority: P0 Effort: M Depends on: DBS-010
Existing code: none
Summary: Options are `{ id, label, color }` in config. Cells store option ids, so renames and recolors apply everywhere.
Value: select `string | null`, multi-select `string[]`.
UX: type to filter or create; drag to reorder options; option color from the token palette (same tokens as BLK-022).
Acceptance:

- Renaming an option updates every cell with no cell writes.
- Deleting an option clears it from cells after a confirmation that says how many rows use it.
- Option colors pass AA against their background in all palettes.
  Sub-features:
- [ ] DBS-013.1 Option editor and picker.
- [ ] DBS-013.2 Create-on-type and merge duplicates.
- [ ] DBS-013.3 Reorder and color.
- [ ] DBS-013.4 Status property: select with groups (To do, In progress, Done) used by boards and progress rollups.
- **Baseline:** [x] `select` and `multi_select` with `{id,label,color}` options (`SelectOption` in `packages/core/src/databases/types.ts:51`) and the 1000-option cap from `DATABASE_LIMITS`. Tests `packages/core/tests/database-select-option-cap.test.ts` and `database-import-select-config.test.ts`.

### DBS-014 [x] Date and date range

Source: Notion (date, range, reminders), AppFlowy (date and time formats, timestamps formatted by type option; verified)
Priority: P0 Effort: M Depends on: DBS-010, BLK-025
Existing code: `packages/core/src/ics.ts`
Summary: Stores a start, optional end, optional time and timezone. Config sets date and time format and whether to show the Hijri date.
Value: `{ start: string, end?: string, hasTime: boolean, tz?: string }`.
Acceptance:

- All-day dates do not shift across timezone changes.
- Ranges validate end >= start.
- Hijri display never changes the stored value.
  Sub-features:
- [ ] DBS-014.1 Date and range editor.
- [ ] DBS-014.2 Formats and Hijri option.
- [ ] DBS-014.3 Reminders from date cells (uses BLK-025.3).
- [ ] DBS-014.4 Relative filters (see DBS-031).
- **Baseline:** [x] `DateValue {start, end?, hasTime, tz?}` in `packages/core/src/databases/types.ts:142` carries ranges, validated in `properties.ts` and read by the calendar and timeline code. Tests `packages/core/tests/database-calendar.test.ts` and `database-range-and-minutes-messages.test.ts`.

### DBS-015 [~] Checkbox and checklist

Source: Notion (checkbox), AppFlowy (checkbox and checklist field types; verified in the older field list)
Priority: P1 Effort: S Depends on: DBS-010
Existing code: none
Summary: `checkbox` is boolean. `checklist` is a list of `{ id, text, done }` with a progress display.
Acceptance: checklist progress shows done over total and works as a rollup source; reorder by drag.
Sub-features:

- [ ] DBS-015.1 Checkbox.
- [ ] DBS-015.2 Checklist with progress.
- **Baseline:** [~] `checkbox` is a property type with its cell editor (`apps/web/src/components/databases/DatabaseCheckbox.tsx`); there is no checklist type, and `packages/core/src/databases/checklist-value.ts` parses checklist text for import rather than modelling one.

### DBS-016 [~] URL, email, phone

Source: Notion, AppFlowy (URL)
Priority: P1 Effort: S Depends on: DBS-010
Existing code: none
Summary: Validated link types with click actions (open, mail, call). URL cells can show the page title (BLK-051 fetcher) as an option.
Acceptance: unsafe schemes are rejected (see BLK-023.3); invalid values are stored as text with a warning chip, not dropped.
Sub-features:

- [ ] DBS-016.1 URL.
- [ ] DBS-016.2 Email.
- [ ] DBS-016.3 Phone with country-aware formatting.
- **Baseline:** [~] `url` and `email` are property types (`packages/core/src/databases/types.ts:44-45`) with validation in `properties.ts`; there is no `phone` type in the registry.

### DBS-017 [ ] People

Source: Notion (person), AppFlowy (person assigns a row to collaborators; verified)
Priority: P2 Effort: M Depends on: DBS-010, COL members
Existing code: `OnlineIdentityLabel.tsx` for display names.
Summary: One or more workspace members. Without collaboration it shows the local profile only and is hidden from the picker by default.
Acceptance: person values hold user ids not emails; removed members show as "Former member".
Sub-features:

- [ ] DBS-017.1 Person editor and display.
- [ ] DBS-017.2 Notifications on assignment (opt-in, COL area).
- **Baseline:** [ ] no people property: `PROPERTY_TYPES` in `packages/core/src/databases/types.ts:28` has no person or member type, and nothing in `packages/core/src/databases` resolves a cell to a workspace member.

### DBS-018 [ ] Files and media

Source: Notion (files and media). The research marks a files property as unknown for AppFlowy.
Priority: P2 Effort: M Depends on: BLK-056
Existing code: none
Summary: A list of assets with thumbnails.
Acceptance: shares the asset store and quota rules of BLK-056; gallery views use the first image as cover by default.
Sub-features:

- [ ] DBS-018.1 Files property and thumbnails.
- [ ] DBS-018.2 Use as gallery cover (DBS-043).
- **Baseline:** [ ] no files or media property: `PROPERTY_TYPES` in `packages/core/src/databases/types.ts:28` has no attachment type and `db_values` stores JSON text only (`packages/db/src/migrations/047-databases.ts`).

### DBS-019 [~] Created time, last edited time, created by, last edited by

Source: Notion, AppFlowy (created time fills on row creation, last modified updates when another cell changes; they reuse the date type option; verified)
Priority: P1 Effort: S Depends on: DBS-001
Existing code: none
Summary: Computed from row metadata. Never stored as values.
Acceptance: last edited time changes when any other property or the row body changes, and not when only a view setting changes.
Sub-features:

- [ ] DBS-019.1 Created time and created by.
- [ ] DBS-019.2 Last edited time and last edited by.
- [ ] DBS-019.3 Filter and sort support.
- **Baseline:** [~] `created_time` and `edited_time` exist and are computed in `packages/core/src/databases/query.ts` (`computeCells`); `created_by` and `last_edited_by` are not in `PROPERTY_TYPES` (`packages/core/src/databases/types.ts:28`).

### DBS-020 [x] Relation

Source: Notion (relation, two-way), AppFlowy (picker sorted by recently used with create-new; two-way relations sync both sides; filter by relation; verified)
Priority: P1 Effort: L Depends on: DBS-001
Existing code: none
Summary: Links rows to rows of another database. Two-way relations maintain a paired property.
Value: `string[]` of row ids. Config: `{ targetDatabaseId, twoWay: boolean, pairedPropertyId?, limit?: 'one' | 'many' }`.
Acceptance:

- Adding a link on one side creates the paired link in the same transaction.
- Deleting a target row removes its id from referencing cells.
- Creating a page from the picker links it at once.
- Self relations (parent and sub-items) work and cycles are allowed but detected for rollups (DBS-021 stops at depth 5).
  Sub-features:
- [ ] DBS-020.1 One-way relation and picker.
- [ ] DBS-020.2 Two-way pairing and repair job for broken pairs.
- [ ] DBS-020.3 Create-and-link from the picker.
- [ ] DBS-020.4 Relation filter by chosen pages.
- [ ] DBS-020.5 Sub-items view and parent property (Notion style, built on self relation).
- **Baseline:** [x] `packages/core/src/databases/relation.ts` plus repository `packages/db/src/repos/database-relations.ts` and route `apps/web/src/server/handlers/databases/[id]/relations/route.ts`. Tests `packages/core/tests/database-relation-write.test.ts`, `database-relation-dangling.test.ts`, `database-relation-caps.test.ts`.

### DBS-021 [x] Rollup

Source: Notion (rollup), AppFlowy (relation, target property and a calculation; examples: count checked, sum amount; verified)
Priority: P1 Effort: L Depends on: DBS-020, DBS-022
Existing code: none
Summary: Aggregates a property across related rows. Computed, not stored.
Config: `{ relationId, targetPropertyId, calculation }`. Calculations match DBS-050 (count, unique, empty, percent, sum, average, median, min, max, range, earliest, latest, date range, show original).
Acceptance:

- Checking a done box on a linked task updates the project's progress without refresh.
- A rollup over 5,000 related rows computes in under 100 ms using a cached index invalidated by writes.
  Sub-features:
- [ ] DBS-021.1 Computation and dependency tracking.
- [ ] DBS-021.2 Cache and invalidation.
- [ ] DBS-021.3 Editor UI.
- **Baseline:** [x] `packages/core/src/databases/rollup.ts` (`computeRollupTable`, `validateRollup`) over `ROLLUP_AGGREGATIONS` in `types.ts:57`. Tests `packages/core/tests/database-rollup-validation.test.ts`, `database-rollup-aggregation-type.test.ts`, `database-rollup-menu.test.ts` and three more `database-rollup-*` files.

### DBS-022 [x] Formula

Source: Notion (formulas 2.0), AppFlowy (property reads, arithmetic, comparisons, if and ifs, today, empty, format, toNumber, list functions; editor with catalogue and preview row; formula cannot read related rows' properties directly, use a rollup; verified)
Priority: P1 Effort: L Depends on: DBS-010
Existing code: none
Summary: Our own expression language, specified in `04-formulas.md`. Computed per row, never stored.
Acceptance: see DBS-060 to DBS-066.
Sub-features:

- [ ] DBS-022.1 Parser and type checker (DBS-060).
- [ ] DBS-022.2 Evaluator and function library (DBS-061, DBS-062).
- [ ] DBS-022.3 Editor with catalogue and preview (DBS-065).
- **Baseline:** [x] `formula` is a property type wired through `packages/core/src/databases/formula-bridge.ts` into the formula engine in `packages/core/src/databases/formula/`. Tests `packages/core/tests/database-formula-property.test.ts`.

### DBS-023 [x] Button and automation property

Source: Notion (button property), our own need for learning actions
Priority: P3 Effort: M Depends on: DBS-010, plugin event bus
Existing code: `packages/core/src/events.ts`
Summary: A cell that runs an action on its row: set properties, create a card, start a focus session on this row, open a link. Actions are declarative, no scripts.
Acceptance: an action list is validated against a registry, and every action is previewed in a confirm dialog the first time it runs.
Sub-features:

- [ ] DBS-023.1 Action registry (set property, create card, start timer, open page).
- [ ] DBS-023.2 Button editor and run history.
- **Baseline:** [x] `button` is a property type with `BUTTON_ACTIONS` (`open_url`, `run_automation`, `create_row`) in `packages/core/src/databases/types.ts:49` and its behaviour in `packages/core/src/databases/button.ts`. Tests `packages/core/tests/database-button.test.ts`.

### DBS-024 [x] Unique id and auto-number

Source: Notion (unique ID)
Priority: P2 Effort: S Depends on: DBS-010
Existing code: none
Summary: A per-database counter with an optional prefix (`TASK-12`). Gaps are allowed, duplicates never.
Acceptance: two offline devices creating rows get distinct ids after sync (device-scoped blocks of numbers or a reconcile step that renumbers deterministically and keeps old ids as aliases).
Sub-features:

- [ ] DBS-024.1 Counter and prefix.
- [ ] DBS-024.2 Offline reconcile rule and alias lookup.

## Research input

`../research/obsidian-inventory-06-properties.md` (Obsidian Properties) is a source for DBS-010 to DBS-024 and for page frontmatter (PGS). The `tags` serialization stays distinct from the Tags editor type, and the List and Tags type taxonomy there is not proof of a schema conflict.
- **Baseline:** [x] `unique_id` and `auto_number` are property types with `packages/core/src/databases/autonumber.ts` and the `db_auto_counters` table in `packages/db/src/schema.ts`. Tests `packages/core/tests/database-autonumber.test.ts`.
