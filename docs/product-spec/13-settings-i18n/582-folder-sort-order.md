# 13.582 Folder sort order (detailed entries)

Header: generated topic stub (spec batch 1, commit 026c3f7). Template: `../00-entry-template.md`. Entry ids: JZS-002, JZS-003, JZS-004. The four stock behaviors (style choices, scope, reset, screen readers) are defined once in `../00-standard-behaviors.md`; ids keep their batch-1 numbers, so gaps are expected.

This file details the JZS block: how folders are ordered. Every entry follows the entry template.
This file is one topic from a generated list, not a baselined work item. `../manifest.json` carries its section, type, coverage and disposition; `../README.md` says what the folder is.

### JZS-002 Arabic names

- **Parent / sub-features:** Settings -> Reading -> Folder sort order
- **What it does:** sorting follows the Arabic sort rule.
- **Rules and edge cases:**
  1. The collation setting applies, tested.
  2. Tests cover each, tested.
  3. Tests cover each, tested.
  4. Preview shows each, tested.
  5. Help text explains, tested.
- **Data:** None.
- **API and events:** Local persistence; no network calls.
- **UI:** None.
- **Repo placement:** Settings -> Reading; navigation.
- **Dependencies:** , the Settings interface options.
- **Acceptance:**
  - [ ] Arabic names behavior (unit tests).
  - [ ] Arabic names display (UI test).
- **Test plan:** Unit; UI.
- **Sources:** Platform and typography knowledge.
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Order follows the locale [unverified].

### JZS-003 By hand

- **Parent / sub-features:** Settings -> Reading -> Folder sort order
- **What it does:** manual order has a keyboard route.
- **Rules and edge cases:**
  1. Move up and down actions exist, tested.
  2. Tests cover each, tested.
  3. Tests cover each, tested.
  4. Preview shows each, tested.
  5. Help text explains, tested.
- **Data:** None.
- **API and events:** Local persistence; no network calls.
- **UI:** None.
- **Repo placement:** Settings -> Reading; navigation.
- **Dependencies:** , the Settings interface options.
- **Acceptance:**
  - [ ] By hand behavior (unit tests).
  - [ ] By hand display (UI test).
- **Test plan:** Unit; UI.
- **Sources:** Platform and typography knowledge.
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Order follows the locale [unverified].

### JZS-004 Memory

- **Parent / sub-features:** Settings -> Reading -> Folder sort order
- **What it does:** order is remembered per device.
- **Rules and edge cases:**
  1. Reset restores the default, tested.
  2. Tests cover each, tested.
  3. Tests cover each, tested.
  4. Preview shows each, tested.
  5. Help text explains, tested.
- **Data:** None.
- **API and events:** Local persistence; no network calls.
- **UI:** None.
- **Repo placement:** Settings -> Reading; navigation.
- **Dependencies:** , the Settings interface options.
- **Acceptance:**
  - [ ] Memory behavior (unit tests).
  - [ ] Memory display (UI test).
- **Test plan:** Unit; UI.
- **Sources:** Platform and typography knowledge.
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Order follows the locale [unverified].
