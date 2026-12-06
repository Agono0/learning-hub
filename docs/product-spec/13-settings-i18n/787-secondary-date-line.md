# 13.787 Secondary date line (detailed entries)

Header: generated topic stub (spec batch 1, commit 026c3f7). Template: `../00-entry-template.md`. Entry ids: BSO-002. The four stock behaviors (style choices, scope, reset, screen readers) are defined once in `../00-standard-behaviors.md`; ids keep their batch-1 numbers, so gaps are expected.

This file details the BSO block: whether a second calendar date shows under dates. Every entry follows the entry template.
This file is one topic from a generated list, not a baselined work item. `../manifest.json` carries its section, type, coverage and disposition; `../README.md` says what the folder is.

### BSO-002 Opt in

- **Parent / sub-features:** Settings -> Dates -> Secondary date line
- **What it does:** the second line is off until chosen.
- **Rules and edge cases:**
  1. Dates for religious calendars are proposals [unverified], tested.
  2. Tests cover each, tested.
  3. Tests cover each, tested.
  4. Preview shows each, tested.
  5. Help text explains, tested.
- **Data:** None.
- **API and events:** Local persistence; no network calls.
- **UI:** None.
- **Repo placement:** Settings -> Dates; calendars.
- **Dependencies:** , the Settings interface options.
- **Acceptance:**
  - [ ] Opt in behavior (unit tests).
  - [ ] Opt in display (UI test).
- **Test plan:** Unit; UI.
- **Sources:** Platform and typography knowledge.
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Dates keep their own direction.
