# 13.211 Reading column layout display (detailed entries)

Header: generated topic stub (spec batch 1, commit 026c3f7). Template: `../00-entry-template.md`. Entry ids: GVQ-001, GVQ-002, GVQ-003, GVQ-004, GVQ-005. The four stock behaviors (style choices, scope, reset, screen readers) are defined once in `../00-standard-behaviors.md`; ids keep their batch-1 numbers, so gaps are expected.

This file details the GVQ block: single- and multi-column reading layouts for long documents, the width rules, and how columns interact with type scaling and RTL. Every entry follows the entry template.
This file is one topic from a generated list, not a baselined work item. `../manifest.json` carries its section, type, coverage and disposition; `../README.md` says what the folder is.

### GVQ-001 Column layout choices

- **Parent / sub-features:** Parent surface: Settings -> Reading -> Columns.
- **What it does:** long documents can render in one column or two; the choice is per device and applies to reading surfaces.
- **Rules and edge cases:**
  1. Choices: single column (default) or two columns; two shows only at widths where columns stay readable, documented.
  2. The choice applies to document reading surfaces, not editors, stated.
  3. At narrow widths the two-column choice falls back to one column automatically, tested.
  4. The choice persists per device and never syncs, documented.
  5. The setting previews the effect inline on a sample paragraph, tested.
- **Data:** Per-device layout choice.
- **API and events:** Local persistence.
- **UI:** Layout picker with preview.
- **Repo placement:** Settings -> Reading; reading surfaces.
- **Dependencies:** the Settings reading options.
- **Acceptance:**
  - [ ] Width fallback (UI test).
  - [ ] Preview (UI test).
- **Test plan:** UI.
- **Sources:** Typography knowledge.
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Preview sample renders in both locales; column order follows reading direction.

### GVQ-002 Column flow and reading order

- **Parent / sub-features:** Parent surface: Settings -> Reading -> Columns.
- **What it does:** text flows down the first column then to the next, following the locale's reading direction; the flow order is testable and fixed.
- **Rules and edge cases:**
  1. Flow direction follows the locale: right column first in RTL, left in LTR, tested.
  2. Headings and figures can span columns where the layout marks them, documented.
  3. The flow never splits a word or an image across columns, tested.
  4. Page-size columns (paged mode) follow the same order per page, tested.
  5. The flow contract lists in the reading help article.
- **Data:** None.
- **API and events:** None.
- **UI:** Column layout.
- **Repo placement:** Reading surfaces.
- **Dependencies:** GVQ-001, RTL-001.
- **Acceptance:**
  - [ ] Flow order (UI tests, both locales).
  - [ ] No split elements (UI test).
- **Test plan:** UI.
- **Sources:** Typography and bidi knowledge.
- **Baseline:** [ ] not built.
- **Arabic and RTL:** RTL flow verified on device; spanning elements render correctly.

### GVQ-003 Columns and type scaling

- **Parent / sub-features:** Parent surface: Settings -> Reading -> Columns.
- **What it does:** type scaling reflows columns; at large text sizes the layout drops to one column to preserve readability.
- **Rules and edge cases:**
  1. Increasing type size reflows columns without horizontal scrolling, tested (TYP rules).
  2. Beyond a documented type size, the layout falls back to one column with a one-line note, tested.
  3. The note appears once per surface session, not on every reflow, tested.
  4. Column gaps scale with type size within documented bounds, documented.
  5. Maximum type scaling always yields a readable single column (TYP rules), tested.
- **Data:** None.
- **API and events:** None.
- **UI:** Column layout.
- **Repo placement:** Reading surfaces.
- **Dependencies:** GVQ-001, TYP-001.
- **Acceptance:**
  - [ ] Reflow (UI test).
  - [ ] Fallback note (UI test).
- **Test plan:** UI.
- **Sources:** Typography and accessibility knowledge.
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Note text localizes; Arabic text reflows correctly.

### GVQ-004 Column navigation and position memory

- **Parent / sub-features:** Parent surface: Settings -> Reading -> Columns.
- **What it does:** scroll position and column position restore per document; changing the layout keeps the reader at the same content position.
- **Rules and edge cases:**
  1. Position memory stores the content anchor, not a pixel offset, so layout changes re-anchor correctly, tested.
  2. Switching column count keeps the current paragraph in view, tested.
  3. A layout change never loses the reading position, enforced.
  4. Position memory follows the document memory rules, documented.
  5. Keyboard reading (page keys) moves by column page in two-column mode (KBD rules), tested.
- **Data:** Position anchors per document.
- **API and events:** Local persistence.
- **UI:** Reading surfaces.
- **Repo placement:** Reading surfaces.
- **Dependencies:** GVQ-001, KBD-001.
- **Acceptance:**
  - [ ] Re-anchor on layout change (UI test).
  - [ ] Keyboard paging (UI test).
- **Test plan:** UI.
- **Sources:** Our design.
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Anchor behavior identical in both locales.

### GVQ-005 Columns in exports and print

- **Parent / sub-features:** Parent surface: Settings -> Reading -> Columns.
- **What it does:** the on-screen column choice does not force exports; print and PDF use the print layout rules with their own column handling.
- **Rules and edge cases:**
  1. Print and PDF render single-column by default regardless of the screen choice, per the print rules, documented.
  2. A print option offers matching the screen layout where the format supports it, tested.
  3. Exports to text formats carry no column information, documented.
  4. The docs state columns are a reading comfort, not document structure.
  5. Shared documents render with the recipient's own column choice (SHS rules), enforced.
- **Data:** None.
- **API and events:** Export routes.
- **UI:** Print options.
- **Repo placement:** Export flows; print.
- **Dependencies:** GVQ-001, SHS-001.
- **Acceptance:**
  - [ ] Print default (manual print pass).
  - [ ] Recipient-side rendering (code review check).
- **Test plan:** Manual; code review.
- **Sources:** Our design.
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Print rendering correct in both locales.
