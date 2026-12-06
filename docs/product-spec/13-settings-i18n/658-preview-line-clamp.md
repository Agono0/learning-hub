# 13.658 Preview line clamp (detailed entries)

Header: generated topic stub (spec batch 1, commit 026c3f7). Template: `../00-entry-template.md`. Entry ids: LGZ-002, LGZ-003, LGZ-004. The four stock behaviors (style choices, scope, reset, screen readers) are defined once in `../00-standard-behaviors.md`; ids keep their batch-1 numbers, so gaps are expected.

This file details the LGZ block: how many lines a list preview shows. Every entry follows the entry template.
This file is one topic from a generated list, not a baselined work item. `../manifest.json` carries its section, type, coverage and disposition; `../README.md` says what the folder is.

### LGZ-002 Cuts

- **Parent / sub-features:** Settings -> Reading -> Preview line clamp
- **What it does:** cuts end with a plain mark.
- **Rules and edge cases:**
  1. The truncation setting applies, tested.
  2. Tests cover each, tested.
  3. Tests cover each, tested.
  4. Preview shows each, tested.
  5. Help text explains, tested.
- **Data:** None.
- **API and events:** Local persistence; no network calls.
- **UI:** None.
- **Repo placement:** Settings -> Reading; lists.
- **Dependencies:** , the Settings interface options.
- **Acceptance:**
  - [ ] Cuts behavior (unit tests).
  - [ ] Cuts display (UI test).
- **Test plan:** Unit; UI.
- **Sources:** Platform and typography knowledge.
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Cuts happen at the end of the line in reading order.

### LGZ-003 Large text

- **Parent / sub-features:** Settings -> Reading -> Preview line clamp
- **What it does:** large text may show fewer words.
- **Rules and edge cases:**
  1. No clipped lines, tested.
  2. Zoom keeps it usable, tested.
  3. Tests cover each, tested.
  4. Preview shows each, tested.
  5. Help text explains, tested.
- **Data:** None.
- **API and events:** Local persistence; no network calls.
- **UI:** None.
- **Repo placement:** Settings -> Reading; lists.
- **Dependencies:** , the Settings interface options.
- **Acceptance:**
  - [ ] Large text behavior (unit tests).
  - [ ] Large text display (UI test).
- **Test plan:** Unit; UI.
- **Sources:** Platform and typography knowledge.
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Cuts happen at the end of the line in reading order.

### LGZ-004 Arabic text

- **Parent / sub-features:** Settings -> Reading -> Preview line clamp
- **What it does:** cuts never split letters.
- **Rules and edge cases:**
  1. Cuts happen at word ends, tested.
  2. Tests cover each, tested.
  3. Tests cover each, tested.
  4. Preview shows each, tested.
  5. Help text explains, tested.
- **Data:** None.
- **API and events:** Local persistence; no network calls.
- **UI:** None.
- **Repo placement:** Settings -> Reading; lists.
- **Dependencies:** , the Settings interface options.
- **Acceptance:**
  - [ ] Arabic text behavior (unit tests).
  - [ ] Arabic text display (UI test).
- **Test plan:** Unit; UI.
- **Sources:** Platform and typography knowledge.
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Cuts happen at the end of the line in reading order.
