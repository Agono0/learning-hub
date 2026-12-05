# 13.459 Animation easing style (detailed entries)

Header: generated topic stub (spec batch 1, commit 026c3f7). Template: `../00-entry-template.md`. Entry ids: WSN-002, WSN-004. The four stock behaviors (style choices, scope, reset, screen readers) are defined once in `../00-standard-behaviors.md`; ids keep their batch-1 numbers, so gaps are expected.

This file details the WSN block: how movement speeds up and slows down. Every entry follows the entry template.
This file is one topic from a generated list, not a baselined work item. `../manifest.json` carries its section, type, coverage and disposition; `../README.md` says what the folder is.

### WSN-002 Reduced motion

- **Parent / sub-features:** Settings -> Appearance -> Animation easing style
- **What it does:** reduced motion removes easing effects.
- **Rules and edge cases:**
  1. Instant changes replace motion, tested.
  2. Tests cover each, tested.
  3. Tests cover each, tested.
  4. Preview shows each, tested.
  5. Help text explains, tested.
- **Data:** None.
- **API and events:** Local persistence; no network calls.
- **UI:** None.
- **Repo placement:** Settings -> Appearance; motion.
- **Dependencies:** , the Settings interface options.
- **Acceptance:**
  - [ ] Reduced motion behavior (unit tests).
  - [ ] Reduced motion display (UI test).
- **Test plan:** Unit; UI.
- **Sources:** Platform and typography knowledge.
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Motion direction follows the reading direction.

### WSN-004 Timing

- **Parent / sub-features:** Settings -> Appearance -> Animation easing style
- **What it does:** duration is a separate setting.
- **Rules and edge cases:**
  1. Duration is not changed here, tested.
  2. Help text explains, tested.
  3. Tests cover each, tested.
  4. Preview shows each, tested.
  5. Help text explains, tested.
- **Data:** None.
- **API and events:** Local persistence; no network calls.
- **UI:** None.
- **Repo placement:** Settings -> Appearance; motion.
- **Dependencies:** , the Settings interface options.
- **Acceptance:**
  - [ ] Timing behavior (unit tests).
  - [ ] Timing display (UI test).
- **Test plan:** Unit; UI.
- **Sources:** Platform and typography knowledge.
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Motion direction follows the reading direction.
