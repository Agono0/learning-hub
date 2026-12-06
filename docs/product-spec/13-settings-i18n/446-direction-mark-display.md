# 13.446 Direction mark display (detailed entries)

Header: generated topic stub (spec batch 1, commit 026c3f7). Template: `../00-entry-template.md`. Entry ids: GBT-002, GBT-003. The four stock behaviors (style choices, scope, reset, screen readers) are defined once in `../00-standard-behaviors.md`; ids keep their batch-1 numbers, so gaps are expected.

This file details the GBT block: whether hidden direction marks in text are shown. Every entry follows the entry template.
This file is one topic from a generated list, not a baselined work item. `../manifest.json` carries its section, type, coverage and disposition; `../README.md` says what the folder is.

### GBT-002 Editing aid

- **Parent / sub-features:** Settings -> Language -> Direction marks
- **What it does:** shown marks help fix mixed lines.
- **Rules and edge cases:**
  1. Marks are never saved by display, tested.
  2. Showing is local, tested.
  3. Tests cover each, tested.
  4. Preview shows each, tested.
  5. Help text explains, tested.
- **Data:** None.
- **API and events:** Local persistence; no network calls.
- **UI:** None.
- **Repo placement:** Settings -> Language; text.
- **Dependencies:** , the Settings interface options.
- **Acceptance:**
  - [ ] Editing aid behavior (unit tests).
  - [ ] Editing aid display (UI test).
- **Test plan:** Unit; UI.
- **Sources:** Platform and typography knowledge.
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Marks follow the Unicode direction rules [unverified].

### GBT-003 Copy and search

- **Parent / sub-features:** Settings -> Language -> Direction marks
- **What it does:** marks do not break search.
- **Rules and edge cases:**
  1. Search ignores marks, tested.
  2. Copy keeps typed marks, tested.
  3. Tests cover each, tested.
  4. Preview shows each, tested.
  5. Help text explains, tested.
- **Data:** None.
- **API and events:** Local persistence; no network calls.
- **UI:** None.
- **Repo placement:** Settings -> Language; text.
- **Dependencies:** , the Settings interface options.
- **Acceptance:**
  - [ ] Copy and search behavior (unit tests).
  - [ ] Copy and search display (UI test).
- **Test plan:** Unit; UI.
- **Sources:** Platform and typography knowledge.
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Marks follow the Unicode direction rules [unverified].
