# 13.777 Sort direction label wording (detailed entries)

Header: generated topic stub (spec batch 1, commit 026c3f7). Template: `../00-entry-template.md`. Entry ids: NVR-002. The four stock behaviors (style choices, scope, reset, screen readers) are defined once in `../00-standard-behaviors.md`; ids keep their batch-1 numbers, so gaps are expected.

This file details the NVR block: how sort direction is worded. Every entry follows the entry template.
This file is one topic from a generated list, not a baselined work item. `../manifest.json` carries its section, type, coverage and disposition; `../README.md` says what the folder is.

### NVR-002 Not alone

- **Parent / sub-features:** Settings -> Home -> Sort direction label wording
- **What it does:** direction is not shown by an arrow alone.
- **Rules and edge cases:**
  1. A word is always available, tested.
  2. Tests cover each, tested.
  3. Tests cover each, tested.
  4. Preview shows each, tested.
  5. Help text explains, tested.
- **Data:** None.
- **API and events:** Local persistence; no network calls.
- **UI:** None.
- **Repo placement:** Settings -> Home; lists.
- **Dependencies:** , the Settings interface options.
- **Acceptance:**
  - [ ] Not alone behavior (unit tests).
  - [ ] Not alone display (UI test).
- **Test plan:** Unit; UI.
- **Sources:** Platform and typography knowledge.
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Direction independent.
