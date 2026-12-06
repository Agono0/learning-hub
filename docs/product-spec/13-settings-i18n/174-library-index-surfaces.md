# 13.174 Library index surfaces (detailed entries)

Header: generated topic stub (spec batch 1, commit 026c3f7). Template: `../00-entry-template.md`. Entry ids: IDX-001, IDX-002, IDX-003, IDX-004, IDX-005. The four stock behaviors (style choices, scope, reset, screen readers) are defined once in `../00-standard-behaviors.md`; ids keep their batch-1 numbers, so gaps are expected.

This file details the IDX block: index-style browsing surfaces (A-Z lists, grouped indexes) for large libraries, their collation and performance rules. Every entry follows the entry template.
This file is one topic from a generated list, not a baselined work item. `../manifest.json` carries its section, type, coverage and disposition; `../README.md` says what the folder is.

### IDX-001 Index collation rules

- **Parent / sub-features:** Parent surface: Settings -> Library -> Index.
- **What it does:** index surfaces sort by locale collation: Arabic content sorts by Arabic collation, Latin by Latin, mixed lists group by script with a documented order.
- **Rules and edge cases:**
  1. The collation follows the record's content locale, detected per record, documented.
  2. Mixed-script lists group by script with the interface-locale script first, stated.
  3. Diacritic-insensitive grouping applies to Arabic indexes (bare letters group their diacritic variants), per the Arabic matching rules.
  4. Numbers sort numerically within their group, not lexically.
  5. The rules document with examples in help.
- **Data:** None; rendering rules.
- **API and events:** Library reads.
- **UI:** Index surfaces.
- **Repo placement:** Library surfaces.
- **Dependencies:** ARE-018, FMT-001, SRH-004.
- **Acceptance:**
  - [ ] Arabic collation correctness (unit test with fixtures).
  - [ ] Script grouping (UI test).
- **Test plan:** Unit; UI.
- **Sources:** cldr-arabic-numbers-dates-bidi-04 and icu-cldr-plurals-inventory-l10n-03 (raw credit only).
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Arabic collation is the core of this entry.

### IDX-002 Section headers and jump rail

- **Parent / sub-features:** Parent surface: Settings -> Library -> Index.
- **What it does:** long indexes offer section headers (per letter) and a jump rail; the learner toggles the rail and chooses its side.
- **Rules and edge cases:**
  1. The rail renders the index's letters in the interface locale's script order.
  2. The rail side follows the trailing edge per ARE-033; a manual override exists per device.
  3. Rail targets scroll to the section header, with the header announced to screen readers.
  4. The rail hides on short lists (under a documented threshold), stated.
  5. The choice persists per device.
- **Data:** Per-device rail flags.
- **API and events:** Library reads.
- **UI:** Jump rail.
- **Repo placement:** Library surfaces.
- **Dependencies:** ACC-002, ARE-033, IDX-001.
- **Acceptance:**
  - [ ] Threshold hiding (UI test).
  - [ ] Announcement behavior (manual scripted pass).
- **Test plan:** UI; manual.
- **Sources:** Platform conventions.
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Rail letters render in Arabic script order for Arabic indexes.

### IDX-003 Index virtualization contract

- **Parent / sub-features:** Parent surface: Settings -> Library -> Index.
- **What it does:** index surfaces virtualize for large libraries with the TVW-005 contract; section headers and the jump rail work against data, not rendered rows.
- **Rules and edge cases:**
  1. The performance target matches TVW-005 (10,000 nodes `proposal`).
  2. Jump-to-letter computes from data indexes, never from scroll estimation, tested.
  3. Assistive technologies receive the full structure (TVW-005 rule).
  4. Counts per section render from data, exact.
  5. The contract documents in help.
- **Data:** None.
- **API and events:** Library reads.
- **UI:** Index rendering.
- **Repo placement:** Library surfaces.
- **Dependencies:** IDX-002, TVW-005.
- **Acceptance:**
  - [ ] Jump accuracy (unit test).
  - [ ] Performance target (performance test).
- **Test plan:** Unit; performance.
- **Sources:** Our design.
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Strings are catalog entries.

### IDX-004 Index filtering and saved filters

- **Parent / sub-features:** Parent surface: Settings -> Library -> Index.
- **What it does:** index surfaces filter by type, tag and workspace; the learner saves filter combinations as named views.
- **Rules and edge cases:**
  1. Saved views store filter state, named by the learner, per device with a sync opt-in.
  2. The active filter state renders as removable chips above the list.
  3. Saved views never include the search text; they store structure filters only, documented.
  4. Views apply instantly and list in the index toolbar.
  5. Deleting a view confirms per DLG rules.
- **Data:** Saved view rows.
- **API and events:** Local persistence; sync envelope when enabled.
- **UI:** Filter bar; saved views.
- **Repo placement:** Library surfaces.
- **Dependencies:** DLG-002, IDX-001, SYN-001, TAG-002.
- **Acceptance:**
  - [ ] Chip accuracy (UI test).
  - [ ] Structure-only storage (unit test).
- **Test plan:** UI; unit.
- **Sources:** Our design.
- **Baseline:** [ ] not built.
- **Arabic and RTL:** View names accept Arabic.

### IDX-005 Index print and export

- **Parent / sub-features:** Parent surface: Settings -> Library -> Index.
- **What it does:** an index exports as a simple list document (titles grouped per the current grouping); the export states what it excludes (no content, no counts unless chosen).
- **Rules and edge cases:**
  1. The export respects the active filter, stated in the export header.
  2. Counts per section include as an option, default on.
  3. Locked records export as type-only rows (LCK rules).
  4. The document renders in the interface locale with RTL layout per ARE-037.
  5. The export states its generation date and the library scope.
- **Data:** Export document.
- **API and events:** Library reads.
- **UI:** Export action.
- **Repo placement:** Library surfaces.
- **Dependencies:** ARE-037, DTM-001, IDX-001, LCK-001.
- **Acceptance:**
  - [ ] Filter honoring (unit test).
  - [ ] Locked masking (unit test).
- **Test plan:** Unit.
- **Sources:** Our design.
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Arabic exports render RTL with correct collation groups.
