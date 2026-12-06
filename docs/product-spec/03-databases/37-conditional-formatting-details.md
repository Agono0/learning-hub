# 03.37 Conditional formatting details (full template entries)

**Status:** reachable - `packages/core/src/design-tokens.ts` exists and the import graph reaches it; `packages/core/tests/design-tokens-harness.test.ts` imports it; not driven in a browser.

Header: repo checked at commit 48995ae. Repo anchor: `packages/core/src/design-tokens.ts` (verified). Template: `../00-entry-template.md`. Research: `../research/airtable-inventory-01-views-automations-interfaces.md` (record coloring by conditions, ideas), `../research/appflowy-inventory-02-databases-views.md` (view configuration concepts, ideas).

New theme: conditional formatting (record and cell coloring by rules). No existing full entry covers it; it composes the filter engine (DBS-270 family, pinned) with the view rendering.

### DBS-454 Conditional formatting model

- **Parent / sub-features:** DBS-003 (view config). Children: DBS-455, DBS-456, DBS-457.
- **What it does:** per view, an ordered list of rules: when rows match a condition, apply a format.
- **Rules and edge cases:**
  1. A rule is `{ condition (a filter group, DBS-270 family reused), target (DBS-456), color (DBS-458) }` (proposal; no new condition language, the filter engine is the condition language).
  2. Rules attach to the view, not the database (proposal; formatting is presentation, per the DBS-206 grouping-color precedent).
  3. A view holds at most 20 rules (proposal; pinned cap, beyond which readability and performance both degrade).
  4. Rules are off nowhere: a rule with an empty condition matches nothing and is flagged in the editor as "no condition" (proposal; never silently matches everything).
  5. Duplicating a view copies its rules (DBS-003 family semantics); templates carry them (DBS-288 family, proposal).
- **Data:** the rule list in view config (new migration, number assigned at implementation).
- **API and events:** rule changed events feed live view updates (the DBS-272 family).
- **UI:** the rules editor (DBS-462).
- **Repo placement:** core rule model `packages/core/src/databases/conditional-format.ts` (new), tests (new).
- **Dependencies:** DBS-003, DBS-020, DBS-206, DBS-270, DBS-272, DBS-288.
- **Acceptance:**
  - [ ] Rule model round-trip test.
  - [ ] Empty-condition flag test.
  - [ ] Template carry test.
- **Test plan:** unit.
- **Sources:** record coloring concept per `airtable-inventory-01-views-automations-interfaces.md` (verified file, ideas only); rules proposal.
- **Baseline:** [ ] no conditional formatting model: nothing in `packages/core/src/databases/view-config.ts` carries formatting rules.
- **Arabic and RTL:** none (data layer).

### DBS-455 Condition definitions

- **Parent / sub-features:** DBS-454. Children: DBS-270 (engine pinned).
- **What it does:** what a rule's condition can express.
- **Rules and edge cases:**
  1. Any filter the view supports is a valid condition, including nested groups and per-type operators (DBS-270 family, pinned; a conformance test asserts the condition editor and the filter editor share the operator table).
  2. Conditions may reference computed properties (formula results, rollups) (proposal; "overdue" as a formula, colored by a rule, is the canonical composition).
  3. Relative-date conditions ("due within 3 days") re-evaluate on view load and on a daily tick (proposal; pinned semantics matching the DBS-242 family date handling).
  4. Conditions never reference the row's formatted state: no "rows colored red" conditions (proposal; formatting is not queryable state, that way lies loops).
  5. Condition evaluation errors (a deleted property in the condition) deactivate the rule with a visible "broken" badge, never an error thrown at the user (proposal; the DBS-394 family invalidation posture).
- **Data:** the condition AST (shared filter schema).
- **API and events:** none.
- **UI:** the condition editor (the filter builder, DBS-420 family, reused).
- **Repo placement:** core (new), tests (new).
- **Dependencies:** DBS-242, DBS-270, DBS-394, DBS-420, DBS-454.
- **Acceptance:**
  - [ ] Operator-table conformance test.
  - [ ] Broken-rule badge test.
  - [ ] Relative-date re-evaluation test.
- **Test plan:** unit.
- **Sources:** proposal reusing DBS-270.
- **Baseline:** [ ] no condition definitions for formatting: the filter model is used for filtering only.
- **Arabic and RTL:** the editor localizes per the filter builder.

### DBS-456 Format targets

- **Parent / sub-features:** DBS-454. Children: DBS-459.
- **What it does:** what a rule paints.
- **Rules and edge cases:**
  1. Targets: whole row background, a single property's cell background, or text color of a single property (proposal; pinned target set for v1; no borders, no fonts, no icons).
  2. Cell-target rules name the property; deleting that property deactivates the rule per DBS-455 rule 5 (pinned posture).
  3. Row background and cell background compose: the cell color wins inside its cell (proposal; the layering is row, then cell, then text).
  4. Formats apply on top of selection and hover states without hiding them: selected rows tint the rule color, never replace it (proposal; selection must stay visible, a11y requirement per BLK-107 posture).
  5. The format is view-local rendering: it never touches stored values, exports, or API payloads (proposal; a red row exports as plain data).
- **Data:** none.
- **API and events:** none.
- **UI:** the painted states.
- **Repo placement:** web rendering (new), tests (new).
- **Dependencies:** BLK-107, DBS-454, DBS-455, DBS-459.
- **Acceptance:**
  - [ ] Layering test (row, cell, text).
  - [ ] Selection-composition test.
  - [ ] Export-unaffected test.
- **Test plan:** unit; visual.
- **Sources:** proposal.
- **Baseline:** [ ] no formatting targets: there is no formatting model.
- **Arabic and RTL:** painting is direction-neutral.

### DBS-457 Rule ordering and conflicts

- **Parent / sub-features:** DBS-454. Children: none.
- **What it does:** many rules, one row.
- **Rules and edge cases:**
  1. Rules evaluate in list order; for a given target, the first matching rule wins (proposal; pinned, same mental model as CSS source order, stated in the editor).
  2. Different targets never conflict: a row-background rule and a cell rule on the same row both apply (proposal; only same-target rules compete).
  3. The editor supports drag-to-reorder with immediate preview (proposal; order is semantics, so reordering shows its effect live).
  4. The editor shows per-rule match counts on the current filtered set ("matches 12 rows") (proposal; dead rules and greedy rules are visible).
  5. A rule matching every row is flagged "matches everything" as a warning, not an error (proposal; sometimes intended, usually a mistake).
- **Data:** rule order in the config.
- **API and events:** none.
- **UI:** reorder, counts, flags.
- **Repo placement:** core evaluation (new), web editor (new), tests (new).
- **Dependencies:** DBS-454, DBS-455, DBS-456, DBS-462.
- **Acceptance:**
  - [ ] First-match-wins test.
  - [ ] Live-reorder preview test.
  - [ ] Match-count test.
- **Test plan:** unit; UI.
- **Sources:** proposal.
- **Baseline:** [ ] no rule ordering or conflicts: there is no formatting model.
- **Arabic and RTL:** the editor mirrors.

### DBS-458 Colors and the palette

- **Parent / sub-features:** DBS-454. Children: BLK-364 (contrast family pinned).
- **What it does:** which colors rules can use.
- **Rules and edge cases:**
  1. The palette is the design-token set (`packages/core/src/design-tokens.ts`, verified): the ten semantic background tints and ten text colors, each with a dark-theme counterpart (proposal; the DBS-206 rule 4 palette, reused, no custom hex in v1).
  2. Token-based colors re-theme automatically: a "red tint" rule renders correctly in light and dark (proposal; hardcoded hex would break dark themes, the BLK-364 lesson).
  3. Text-color rules guarantee contrast: the editor refuses text color choices whose contrast against the row background (rule-colored or default) falls below the BLK-364 matrix thresholds (proposal; refusal at authoring, not a runtime surprise).
  4. Background tints are muted by design: full-saturation backgrounds are excluded from the palette (proposal; the grid must remain a reading surface).
  5. The palette's accessibility pairs are documented per token (proposal; the matrix ships as data, and a test asserts every tint-token pair passes).
- **Data:** token references in rules.
- **API and events:** none.
- **UI:** the color picker (tokens only).
- **Repo placement:** core palette data (new), web picker (new), tests (new).
- **Dependencies:** BLK-364, DBS-206, DBS-454, DBS-456.
- **Acceptance:**
  - [ ] Token-pair contrast conformance test.
  - [ ] Dark-theme rendering test.
  - [ ] Authoring-time refusal test.
- **Test plan:** unit; visual.
- **Sources:** proposal implementing BLK-364.
- **Baseline:** [ ] no formatting palette: select options carry colors (`packages/core/src/databases/types.ts:51`), which is a different feature.
- **Arabic and RTL:** none.

### DBS-459 Conditional formatting per view type

- **Parent / sub-features:** DBS-456. Children: DBS-202, DBS-203, DBS-323, DBS-321 (view families pinned).
- **What it does:** how formats appear in each view type.
- **Rules and edge cases:**
  1. Grid: row and cell backgrounds and text colors render inline (proposal; the primary surface).
  2. Board: row-background rules color the card's side border or a tint strip (proposal; full card backgrounds fight the card metaphor; the strip is the compromise, pinned choice).
  3. Gallery: the strip per rule 2 on cards (DBS-323 family, proposal).
  4. Calendar: row-background rules tint the event chip (DBS-321 family, proposal; the chip is small, tinting works there).
  5. Timeline, feed, chart, map and mind-map views: no conditional formatting in v1 (proposal; documented per view, the formats menu hides there with an explanation).
- **Data:** none.
- **API and events:** none.
- **UI:** per-view renderings.
- **Repo placement:** web views (new), tests (new).
- **Dependencies:** DBS-202, DBS-203, DBS-321, DBS-323, DBS-454, DBS-456.
- **Acceptance:**
  - [ ] Per-view rendering tests for the supported four.
  - [ ] Hidden-menu test on the unsupported five.
- **Test plan:** visual; UI.
- **Sources:** proposal.
- **Baseline:** [ ] no conditional formatting in any view: there is no formatting model.
- **Arabic and RTL:** strips mirror to the inline-start side.

### DBS-460 Conditional formatting performance

- **Parent / sub-features:** DBS-276 (budget family). Children: DBS-454.
- **What it does:** rule evaluation never slows the grid.
- **Rules and edge cases:**
  1. Rule evaluation shares the filter engine's indexes and caching (DBS-270 family, pinned); a rule's match set is a cached filter result keyed by condition hash (proposal).
  2. Twenty rules on a 10,000-row view add under 50 ms to first paint on the reference machine (proposal; CI-measured per BLK-115's philosophy).
  3. Cell edits re-evaluate only rules whose conditions touch the edited property (proposal; dependency analysis per condition, the DBS-265 family idea).
  4. Painting is CSS classes, not inline styles: the match set maps to class toggles (proposal; 10,000 style recalcs is how grids die).
  5. Match counts (DBS-457 rule 4) compute lazily when the editor opens, never during grid scrolling (proposal).
- **Data:** the match cache.
- **API and events:** none.
- **UI:** none.
- **Repo placement:** core evaluation (new), performance tests (new).
- **Dependencies:** BLK-115, DBS-265, DBS-270, DBS-276, DBS-454, DBS-457.
- **Acceptance:**
  - [ ] First-paint budget test.
  - [ ] Dependency-scoped re-evaluation test.
  - [ ] Class-based painting test.
- **Test plan:** performance tests.
- **Sources:** proposal.
- **Baseline:** [ ] no conditional formatting performance work: there is no formatting model.
- **Arabic and RTL:** none.

### DBS-461 Conditional formatting accessibility

- **Parent / sub-features:** BLK-107. Children: DBS-458.
- **What it does:** color-coded information survives without color.
- **Rules and edge cases:**
  1. Color is never the only carrier: the view settings list the active rules in text ("High priority rows are tinted red") and the grid offers a "show rule badges" mode adding a text chip to matching rows (proposal; the chip names the rule).
  2. Rule badges are off by default, per view, remembered (proposal; the option exists where the need does, without cluttering everyone).
  3. Screen readers announce matched rules on row focus when badges are on ("row 12, matches: overdue") (proposal; BLK-358 catalog row).
  4. High-contrast mode swaps tints for patterns or outlines per the BLK-364 family matrix (pinned approach; the token data carries the pattern mapping).
  5. The rules list in settings is fully keyboard operable, including reorder (proposal; reorder by keyboard moves with arrow keys after a "grab", the DBS-334 family pattern).
- **Data:** the badges toggle in view config.
- **API and events:** none.
- **UI:** badges, the settings list.
- **Repo placement:** web (new), tests (new).
- **Dependencies:** BLK-107, BLK-358, BLK-364, DBS-334, DBS-454, DBS-458.
- **Acceptance:**
  - [ ] Badge rendering and announcement test.
  - [ ] High-contrast pattern test.
  - [ ] Keyboard reorder test.
- **Test plan:** UI tests; axe per BLK-367.
- **Sources:** proposal implementing BLK-107.
- **Baseline:** [ ] no conditional formatting accessibility work: there is no formatting model.
- **Arabic and RTL:** badges mirror and localize.

### DBS-462 The rules editor

- **Parent / sub-features:** DBS-454. Children: DBS-420 (filter builder family pinned).
- **What it does:** where users author rules.
- **Rules and edge cases:**
  1. Entry point: the view settings panel, "color rules" section (proposal; the DBS-030 family home).
  2. Each rule row shows: condition summary (the DBS-420 chip rendering, reused), target picker, color picker, match count, reorder grip, delete (proposal; one row, everything visible).
  3. Adding a rule starts from a template: "overdue dates red", "done items gray", "high priority amber", or blank (proposal; the three templates cover the observed common cases, stated as hypothesis [unverified]).
  4. The editor previews live on the grid behind it (proposal; DBS-457 rule 3's preview, modal-free editing).
  5. Editing requires edit-view permission (DBS-253 family); read-only users see the rules list read-only (proposal).
- **Data:** none beyond the rule list.
- **API and events:** none.
- **UI:** the section, rule rows.
- **Repo placement:** web `apps/web/src/components/database/ColorRulesEditor.tsx` (new), tests (new).
- **Dependencies:** DBS-030, DBS-253, DBS-420, DBS-454, DBS-457, DBS-458.
- **Acceptance:**
  - [ ] Template insertion test.
  - [ ] Live preview test.
  - [ ] Read-only rendering test.
- **Test plan:** UI tests.
- **Sources:** proposal.
- **Baseline:** [ ] no rules editor: there is no formatting model.
- **Arabic and RTL:** the editor mirrors; templates localize.

### DBS-463 Conditional formatting in export and print

- **Parent / sub-features:** DBS-456. Children: DBS-176, BLK-169 (export families pinned).
- **What it does:** formats in exported output.
- **Rules and edge cases:**
  1. Data exports (CSV, JSON, Markdown) never carry formats (DBS-456 rule 5, pinned; formats are not data).
  2. PDF and print render the rule colors (proposal; a printed board review wants its colors) with a print-safe palette mapping (proposal; tints darken for paper per the BLK-424 family print adjustments).
  3. Print honors the badges toggle: badges on screen print as badges (proposal; the accessible copy prints accessibly).
  4. The export manifest notes that the view had color rules (proposal; the DBS-176 family's honesty about what export drops).
  5. Shared-view snapshots (public links, the DBS-299 family) render formats as of the snapshot (proposal; viewers see what the author saw).
- **Data:** none.
- **API and events:** none.
- **UI:** print rendering.
- **Repo placement:** print stylesheet (new), serializers (new), tests (new).
- **Dependencies:** BLK-169, DBS-176, DBS-299, DBS-454, DBS-456, DBS-461.
- **Acceptance:**
  - [ ] Data-export exclusion test.
  - [ ] Print palette test.
  - [ ] Snapshot fidelity test.
- **Test plan:** golden-file; print tests.
- **Sources:** proposal.
- **Baseline:** [ ] no conditional formatting in export or print: there is no formatting model.
- **Arabic and RTL:** print mirrors per the view direction.
