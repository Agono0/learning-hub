# 13.567 Tatweel insert shortcut (detailed entries)

Header: generated topic stub (spec batch 1, commit 026c3f7). Template: `../00-entry-template.md`. Entry ids: KZS-002, KZS-003, KZS-004. The four stock behaviors (style choices, scope, reset, screen readers) are defined once in `../00-standard-behaviors.md`; ids keep their batch-1 numbers, so gaps are expected.

This file details the KZS block: whether a key inserts a letter extender while typing. Every entry follows the entry template.
This file is one topic from a generated list, not a baselined work item. `../manifest.json` carries its section, type, coverage and disposition; `../README.md` says what the folder is.

### KZS-002 Meaning

- **Parent / sub-features:** Settings -> Language -> Tatweel insert shortcut
- **What it does:** the extender is a typed character.
- **Rules and edge cases:**
  1. It is stored as typed, tested.
  2. Search ignores it, tested.
  3. Tests cover each, tested.
  4. Preview shows each, tested.
  5. Help text explains, tested.
- **Data:** None.
- **API and events:** Local persistence; no network calls.
- **UI:** None.
- **Repo placement:** Settings -> Language; input.
- **Dependencies:** , the Settings interface options.
- **Acceptance:**
  - [ ] Meaning behavior (unit tests).
  - [ ] Meaning display (UI test).
- **Test plan:** Unit; UI.
- **Sources:** Platform and typography knowledge.
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Letter joins stay intact.

### KZS-003 Conflicts

- **Parent / sub-features:** Settings -> Language -> Tatweel insert shortcut
- **What it does:** keys never clash with assistive tools.
- **Rules and edge cases:**
  1. Screen reader keys win, tested.
  2. Tests cover each, tested.
  3. Tests cover each, tested.
  4. Preview shows each, tested.
  5. Help text explains, tested.
- **Data:** None.
- **API and events:** Local persistence; no network calls.
- **UI:** None.
- **Repo placement:** Settings -> Language; input.
- **Dependencies:** , the Settings interface options.
- **Acceptance:**
  - [ ] Conflicts behavior (unit tests).
  - [ ] Conflicts display (UI test).
- **Test plan:** Unit; UI.
- **Sources:** Platform and typography knowledge.
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Letter joins stay intact.

### KZS-004 Display

- **Parent / sub-features:** Settings -> Language -> Tatweel insert shortcut
- **What it does:** display follows the kashida setting.
- **Rules and edge cases:**
  1. Display is not changed here, tested.
  2. Tests cover each, tested.
  3. Tests cover each, tested.
  4. Preview shows each, tested.
  5. Help text explains, tested.
- **Data:** None.
- **API and events:** Local persistence; no network calls.
- **UI:** None.
- **Repo placement:** Settings -> Language; input.
- **Dependencies:** , the Settings interface options.
- **Acceptance:**
  - [ ] Display behavior (unit tests).
  - [ ] Display display (UI test).
- **Test plan:** Unit; UI.
- **Sources:** Platform and typography knowledge.
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Letter joins stay intact.
