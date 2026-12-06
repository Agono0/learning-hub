# 13.355 Relative time wording (detailed entries)

Header: generated topic stub (spec batch 1, commit 026c3f7). Template: `../00-entry-template.md`. Entry ids: HBV-002, HBV-003, HBV-004. The four stock behaviors (style choices, scope, reset, screen readers) are defined once in `../00-standard-behaviors.md`; ids keep their batch-1 numbers, so gaps are expected.

This file details the HBV block: how ago and in wording is written. Every entry follows the entry template.
This file is one topic from a generated list, not a baselined work item. `../manifest.json` carries its section, type, coverage and disposition; `../README.md` says what the folder is.

### HBV-002 Wording

- **Parent / sub-features:** Settings -> Language -> Relative times
- **What it does:** relative words are plain.
- **Rules and edge cases:**
  1. Words localize, tested.
  2. Plural forms follow the platform rules [unverified], tested.
  3. Tests cover each, tested.
  4. Old items switch to dates, tested.
  5. Preview shows each, tested.
- **Data:** None.
- **API and events:** Local persistence; no network calls.
- **UI:** None.
- **Repo placement:** Settings -> Language; time.
- **Dependencies:** , the Settings interface options.
- **Acceptance:**
  - [ ] Wording behavior (unit tests).
  - [ ] Wording display (UI test).
- **Test plan:** Unit; UI.
- **Sources:** Platform and typography knowledge.
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Text localizes.

### HBV-003 Exact time on demand

- **Parent / sub-features:** Settings -> Language -> Relative times
- **What it does:** exact time is always reachable.
- **Rules and edge cases:**
  1. Hover, focus or a tap shows it, tested.
  2. Screen readers hear both, tested.
  3. Tests cover each, tested.
  4. Format follows the time format setting, tested.
  5. Help text explains, tested.
- **Data:** None.
- **API and events:** Local persistence; no network calls.
- **UI:** None.
- **Repo placement:** Settings -> Language; time.
- **Dependencies:** , the Settings interface options.
- **Acceptance:**
  - [ ] Exact time on demand behavior (unit tests).
  - [ ] Exact time on demand display (UI test).
- **Test plan:** Unit; UI.
- **Sources:** Platform and typography knowledge.
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Text localizes.

### HBV-004 Update rate

- **Parent / sub-features:** Settings -> Language -> Relative times
- **What it does:** relative text updates slowly.
- **Rules and edge cases:**
  1. Updates do not steal focus, tested.
  2. No flashing, tested.
  3. Tests cover each, tested.
  4. Reduced motion is respected, tested.
  5. Spoken once, tested.
- **Data:** None.
- **API and events:** Local persistence; no network calls.
- **UI:** None.
- **Repo placement:** Settings -> Language; time.
- **Dependencies:** , the Settings interface options.
- **Acceptance:**
  - [ ] Update rate behavior (unit tests).
  - [ ] Update rate display (UI test).
- **Test plan:** Unit; UI.
- **Sources:** Platform and typography knowledge.
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Text localizes.
