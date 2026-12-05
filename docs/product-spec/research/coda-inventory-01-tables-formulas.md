# Chunk 39 — Coda: tables, views, and the formula language

Scope: Coda's table model (base tables vs views, relations), view types, and formula language fundamentals. Source: help.coda.io (official, primary). Retrieved 2026-11-29 (freshness metadata, not a version pin). Tags: [V] source-verified, [D] dated, [I] inferred, [U] unknown.

## 1. Tables, grids, base tables, views

- Tables are the central building block: rows = things, columns = attributes. Tables differ from grids: grids are layout-only, with no structured data, filters, sorts, views, or names. [V]
- Base table vs view: a view is a connected "mirror" of a base table with its own formatting/filtering; data changes propagate between base and all views; views can be standalone or tabs on an existing table. Deleting a base table deletes all connected views and breaks formulas/automations referencing them (with a warning). [V]
- Creation via `/table`: Start blank, Import data, or Connect to a table (creates a connected view). [V]
- Display: view types include table, cards, calendar, timeline, charts, forms, and more; display elements (title, gridlines, new-row buttons) customizable per view; table locking prevents accidental edits across a table and its views. [V]
- Filter (per view; dynamic filters can vary by viewer), group, summarize (in-canvas and in-table), multi-column sort with ordered rules (sort within groups unless ungrouped). [V]
- Relations: relation columns reference rows of another table; linked relations make the relationship bidirectional. [V]
- Doc map: visualizes which tables/views are connected and which are base vs view. [V]
- Combining two tables: no built-in merge; the docs recommend one base table + filtered views instead (schema smell guidance). [V]

## 2. Formula language fundamentals

- Positioned as a language, not a function list; objects (nouns: table, column, row — all named, no cell coordinates) and functions (verbs: Filter(), Count(), ToText()). [V]
- Formula chips: object references render as chips; chip color encodes which table the object belongs to; icons encode data type and cardinality (single value vs list/array). [V]
- Two syntaxes: wrapping (Excel-style `Modified(thisDocument)`) and chaining (JavaScript-style `thisDocument.Modified()` via the dot operator); both valid, interchangeable. [V]
- Parentheses group evaluation; clickable paired-parenthesis highlighting; left-to-right logic by default. [V]
- Formula builder: opens on canvas with `=` (Esc keeps a literal =), per column via Calculate > f; the italic f appears wherever formulas are accepted (buttons, filters, automations, conditional formatting); Point & Compose clicks to insert references; auto-suggestions with per-formula details (inputs, outputs, examples); inline error squiggles with codes; expandable modal with auto-format. [V]
- Canonical five: `Table.Filter(criteria).action`, `User()` (name/email/photo; powers "My Tasks" views and button-click assignment), `thisRow` (row as smallest unit carrying all column context), `Contains()` (multi-select testing, composes with Filter), `If()` / `SwitchIf()` (conditional with fallback). [V]
- Formulas live on the canvas, in columns, in buttons, in automations, in controls. [V]

## 3. Proposal-marked Learning Hub hints

- (proposal) Base-table/connected-view separation with per-view filters (including per-viewer dynamic filters) is a mature single-source-of-truth pattern.
- (proposal) Named objects instead of cell coordinates, plus chips color-coded by source table, make formulas legible to non-programmers.
- (proposal) "Two tables to combine = schema smell, use one base + filtered views" is opinionated teaching embedded in the product docs.
- (proposal) `User()` as a formula primitive turns identity into a view-personalization mechanism.

## 4. Proposed acceptance checks

- [ ] Editing a value in a view updates the base table and sibling views.
- [ ] Deleting a base table warns about connected views and references.
- [ ] A `User()`-filtered view shows different rows per viewer.
- [ ] A grid offers no filter/sort controls while a table does.

## 5. Overlap with delivered chunks

- Duplicates: views-over-base overlap Capacities queries/dashboards (31) and Airtable-style views; relation columns overlap Capacities object select (29) and Tana reference fields (24); canvas formulas overlap Tana title expressions (24) only loosely. Distinct semantics counted: table-vs-grid distinction, dynamic per-viewer filters, chip color/cardinality encoding, dual wrapping/chaining syntax, thisRow row-context model, doc map, formula-everywhere surface (canvas/buttons/controls).

## 6. Sources

- https://help.coda.io/hc/en-us/articles/39555768266893-Overview-Tables [V]
- https://help.coda.io/hc/en-us/articles/39555858394637-Basics-of-Coda-formulas [V]
