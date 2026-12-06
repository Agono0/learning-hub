# 13.132 Table rendering preferences (detailed entries)

Header: generated topic stub (spec batch 1, commit 026c3f7). Template: `../00-entry-template.md`. Entry ids: TBL-001, TBL-002, TBL-003, TBL-004, TBL-005. The four stock behaviors (style choices, scope, reset, screen readers) are defined once in `../00-standard-behaviors.md`; ids keep their batch-1 numbers, so gaps are expected.
This file is one topic from a generated list, not a baselined work item. `../manifest.json` carries its section, type, coverage and disposition; `../README.md` says what the folder is.

### TBL-001 Table layout engine behavior

- **Parent / sub-features:** BRW-001.
- **What it does:** tables size columns by stated rules (content-based with caps); the rules document with their overflow behavior.
- **Rules and edge cases:**
  1. Column caps list per table type; overflow truncates with expansion affordances, never mid-grapheme (GLY-004).
  2. Header pinning behavior states per table.
  3. The engine's rules render in the docs with examples.
  4. RTL tables mirror column order per RTL-001.
  5. Layout passes the screenshot suite at extremes (RTL-005).
- **Data:** None.
- **API and events:** Layout system.
- **UI:** All table surfaces.
- **Repo placement:** Global.
- **Dependencies:** BRW-001, GLY-004, RTL-001, RTL-005.
- **Acceptance:**
  - [ ] Truncation at grapheme boundary (unit test).
  - [ ] RTL column order (UI test).
- **Test plan:** Unit; UI.
- **Sources:** Repo code (design tokens verified).
- **Baseline:** [ ] not built.
- **Arabic and RTL:** RTL tables tested.

### TBL-002 Column configuration persistence

- **Parent / sub-features:** TBL-001.
- **What it does:** per-table column choices (order, visibility, width) persist per device per table; a reset restores defaults.
- **Rules and edge cases:**
  1. The settings list which tables carry custom configurations.
  2. Reset per table exists beside a reset-all.
  3. Width changes drag with minimum-width floors (EGN-003 target rules).
  4. Hidden columns' data remains accessible in row details, stated.
  5. Configs never sync (device-specific layouts), stated.
- **Data:** Table config rows on device.
- **API and events:** Layout system.
- **UI:** Column config.
- **Repo placement:** Table surfaces; settings.
- **Dependencies:** BRW-001, EGN-003, TBL-001.
- **Acceptance:**
  - [ ] Persistence (UI test).
  - [ ] Reset works (UI test).
- **Test plan:** UI.
- **Sources:** Our design.
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Strings are catalog entries.

### TBL-003 Table accessibility contract

- **Parent / sub-features:** TBL-001.
- **What it does:** tables expose proper structure to screen readers: headers, row identity and sorted state announce correctly.
- **Rules and edge cases:**
  1. Sort state announces with its column and direction.
  2. Row actions are reachable by keyboard with the shortcuts listed (KBD-004).
  3. Tables offer a list-mode alternative for reader users where tables are wide, stated.
  4. The contract documents in the accessibility docs (ACC block).
  5. Contract conformance tests run in CI.
- **Data:** None.
- **API and events:** Layout system.
- **UI:** Table surfaces.
- **Repo placement:** Global.
- **Dependencies:** ACC-002, KBD-004, TBL-001.
- **Acceptance:**
  - [ ] Structure announced (manual pass).
  - [ ] List-mode alternative (UI test).
- **Test plan:** Manual; UI.
- **Sources:** WCAG knowledge.
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Arabic announcements localize.

### TBL-004 Large-table performance

- **Parent / sub-features:** TBL-001.
- **What it does:** large tables virtualize; the docs state row limits for smooth rendering per device class with fallback pagination.
- **Rules and edge cases:**
  1. Virtualization keeps scroll position stable during edits, tested.
  2. The fallback threshold lists in the docs per device class (HDW-004 profile).
  3. Selection across virtualized ranges works with the selection model (BRW-003).
  4. The behavior has performance tests with fixture data.
  5. Low-memory devices paginate by default, stated.
- **Data:** None.
- **API and events:** Layout system.
- **UI:** Large tables.
- **Repo placement:** Browser; global.
- **Dependencies:** BRW-003, BRW-004, HDW-004, TBL-001.
- **Acceptance:**
  - [ ] Scroll stability (UI test).
  - [ ] Cross-range selection (unit test).
- **Test plan:** UI; unit.
- **Sources:** Our design.
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Strings are catalog entries.

### TBL-005 Table export fidelity

- **Parent / sub-features:** TBL-001.
- **What it does:** table exports (CSV-style, RWS block) carry all columns, not just visible ones; the export screen states this.
- **Rules and edge cases:**
  1. The export lists its columns before generating.
  2. Hidden-column inclusion is the default with an option to export visible-only, stated.
  3. Exported values render locale-neutral (ISO dates) with a note, distinct from display formatting.
  4. The export states row counts and filter state applied.
  5. The behavior matches the export docs (RWS-004).
- **Data:** Export files.
- **API and events:** Export paths.
- **UI:** Table export flow.
- **Repo placement:** Table surfaces; settings; data.
- **Dependencies:** DTM-001, RWS-004, TBL-002.
- **Acceptance:**
  - [ ] All-column default (unit test).
  - [ ] Locale-neutral values (unit test).
- **Test plan:** Unit.
- **Sources:** Our design.
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Strings are catalog entries.
