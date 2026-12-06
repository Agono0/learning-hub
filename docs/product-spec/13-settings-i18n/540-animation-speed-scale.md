# 13.540 Animation speed scale (detailed entries)

Header: generated topic stub (spec batch 1, commit 026c3f7). Template: `../00-entry-template.md`. Entry ids: NCW-002, NCW-004. The four stock behaviors (style choices, scope, reset, screen readers) are defined once in `../00-standard-behaviors.md`; ids keep their batch-1 numbers, so gaps are expected.

This file details the NCW block: how fast interface animation runs. Every entry follows the entry template.
This file is one topic from a generated list, not a baselined work item. `../manifest.json` carries its section, type, coverage and disposition; `../README.md` says what the folder is.

### NCW-002 Reduced motion

- **Parent / sub-features:** Settings -> Accessibility -> Animation speed scale
- **What it does:** reduced motion overrides speed.
- **Rules and edge cases:**
  1. Instant changes replace motion, tested.
  2. Tests cover each, tested.
  3. Tests cover each, tested.
  4. Preview shows each, tested.
  5. Help text explains, tested.
- **Data:** None.
- **API and events:** Local persistence; no network calls.
- **UI:** None.
- **Repo placement:** Settings -> Accessibility; motion.
- **Dependencies:** , the Settings interface options.
- **Acceptance:**
  - [ ] Reduced motion behavior (unit tests).
  - [ ] Reduced motion display (UI test).
- **Test plan:** Unit; UI.
- **Sources:** Platform and typography knowledge.
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Motion direction follows the reading direction.

### NCW-004 Easing

- **Parent / sub-features:** Settings -> Accessibility -> Animation speed scale
- **What it does:** easing style stays separate.
- **Rules and edge cases:**
  1. Style is not changed here, tested.
  2. Help text explains, tested.
  3. Tests cover each, tested.
  4. Preview shows each, tested.
  5. Help text explains, tested.
- **Data:** None.
- **API and events:** Local persistence; no network calls.
- **UI:** None.
- **Repo placement:** Settings -> Accessibility; motion.
- **Dependencies:** , the Settings interface options.
- **Acceptance:**
  - [ ] Easing behavior (unit tests).
  - [ ] Easing display (UI test).
- **Test plan:** Unit; UI.
- **Sources:** Platform and typography knowledge.
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Motion direction follows the reading direction.
