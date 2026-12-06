# 13.617 Beta channel opt in (detailed entries)

Header: generated topic stub (spec batch 1, commit 026c3f7). Template: `../00-entry-template.md`. Entry ids: RLF-002, RLF-003. The four stock behaviors (style choices, scope, reset, screen readers) are defined once in `../00-standard-behaviors.md`; ids keep their batch-1 numbers, so gaps are expected.

This file details the RLF block: whether early versions are offered. Every entry follows the entry template.
This file is one topic from a generated list, not a baselined work item. `../manifest.json` carries its section, type, coverage and disposition; `../README.md` says what the folder is.

### RLF-002 Risk

- **Parent / sub-features:** Settings -> Help -> Beta channel opt in
- **What it does:** a plain note names the risk.
- **Rules and edge cases:**
  1. Switching back is one action, tested.
  2. Tests cover each, tested.
  3. Tests cover each, tested.
  4. Preview shows each, tested.
  5. Help text explains, tested.
- **Data:** None.
- **API and events:** Local persistence; no network calls.
- **UI:** None.
- **Repo placement:** Settings -> Help; updates.
- **Dependencies:** , the Settings interface options.
- **Acceptance:**
  - [ ] Risk behavior (unit tests).
  - [ ] Risk display (UI test).
- **Test plan:** Unit; UI.
- **Sources:** Platform and typography knowledge.
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Direction independent.

### RLF-003 Data

- **Parent / sub-features:** Settings -> Help -> Beta channel opt in
- **What it does:** data stays safe across channels.
- **Rules and edge cases:**
  1. Backups are suggested before switching, tested.
  2. The note is plain text, tested.
  3. Tests cover each, tested.
  4. Preview shows each, tested.
  5. Help text explains, tested.
- **Data:** None.
- **API and events:** Local persistence; no network calls.
- **UI:** None.
- **Repo placement:** Settings -> Help; updates.
- **Dependencies:** , the Settings interface options.
- **Acceptance:**
  - [ ] Data behavior (unit tests).
  - [ ] Data display (UI test).
- **Test plan:** Unit; UI.
- **Sources:** Platform and typography knowledge.
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Direction independent.
