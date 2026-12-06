# 13.1022 Email digest frequency choice (detailed entries)

Header: generated topic stub (spec batch 1, commit 026c3f7). Template: `../00-entry-template.md`. Entry ids: OVF-002. The four stock behaviors (style choices, scope, reset, screen readers) are defined once in `../00-standard-behaviors.md`; ids keep their batch-1 numbers, so gaps are expected.

This file details the OVF block: how often digests are sent. Every entry follows the entry template.
This file is one topic from a generated list, not a baselined work item. `../manifest.json` carries its section, type, coverage and disposition; `../README.md` says what the folder is.

### OVF-002 Control

- **Parent / sub-features:** Settings -> Interface -> Email digest frequency choice
- **What it does:** digests are off by default.
- **Rules and edge cases:**
  1. Unsubscribe is one action, tested.
  2. Labels localize, tested.
  3. Tests cover each, tested.
  4. Preview shows each, tested.
  5. Help text explains, tested.
- **Data:** None.
- **API and events:** Local persistence; no network calls.
- **UI:** None.
- **Repo placement:** Settings -> Interface; display.
- **Dependencies:** , the Settings interface options.
- **Acceptance:**
  - [ ] Control behavior (unit tests).
  - [ ] Control display (UI test).
- **Test plan:** Unit; UI.
- **Sources:** Platform and typography knowledge.
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Direction independent.
