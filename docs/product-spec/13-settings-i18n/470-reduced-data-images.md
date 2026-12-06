# 13.470 Reduced data images (detailed entries)

Header: generated topic stub (spec batch 1, commit 026c3f7). Template: `../00-entry-template.md`. Entry ids: KMA-002, KMA-003. The four stock behaviors (style choices, scope, reset, screen readers) are defined once in `../00-standard-behaviors.md`; ids keep their batch-1 numbers, so gaps are expected.

This file details the KMA block: whether images load smaller on slow or metered data. Every entry follows the entry template.
This file is one topic from a generated list, not a baselined work item. `../manifest.json` carries its section, type, coverage and disposition; `../README.md` says what the folder is.

### KMA-002 Choice

- **Parent / sub-features:** Settings -> Performance -> Reduced data images
- **What it does:** the user chooses, not the app.
- **Rules and edge cases:**
  1. No silent downgrade, tested.
  2. Tests cover each, tested.
  3. Tests cover each, tested.
  4. Preview shows each, tested.
  5. Help text explains, tested.
- **Data:** None.
- **API and events:** Local persistence; no network calls.
- **UI:** None.
- **Repo placement:** Settings -> Performance; images.
- **Dependencies:** , the Settings interface options.
- **Acceptance:**
  - [ ] Choice behavior (unit tests).
  - [ ] Choice display (UI test).
- **Test plan:** Unit; UI.
- **Sources:** Platform and typography knowledge.
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Direction independent.

### KMA-003 Tap to load

- **Parent / sub-features:** Settings -> Performance -> Reduced data images
- **What it does:** a placeholder says what will load.
- **Rules and edge cases:**
  1. Size is shown in plain units, tested.
  2. Alt text stays visible, tested.
  3. Tests cover each, tested.
  4. Preview shows each, tested.
  5. Help text explains, tested.
- **Data:** None.
- **API and events:** Local persistence; no network calls.
- **UI:** None.
- **Repo placement:** Settings -> Performance; images.
- **Dependencies:** , the Settings interface options.
- **Acceptance:**
  - [ ] Tap to load behavior (unit tests).
  - [ ] Tap to load display (UI test).
- **Test plan:** Unit; UI.
- **Sources:** Platform and typography knowledge.
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Direction independent.
