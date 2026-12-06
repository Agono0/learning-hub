# 13.576 Comment density choice (detailed entries)

Header: generated topic stub (spec batch 1, commit 026c3f7). Template: `../00-entry-template.md`. Entry ids: BSL-002, BSL-003, BSL-004. The four stock behaviors (style choices, scope, reset, screen readers) are defined once in `../00-standard-behaviors.md`; ids keep their batch-1 numbers, so gaps are expected.

This file details the BSL block: how tightly comments are packed. Every entry follows the entry template.
This file is one topic from a generated list, not a baselined work item. `../manifest.json` carries its section, type, coverage and disposition; `../README.md` says what the folder is.

### BSL-002 Touch

- **Parent / sub-features:** Settings -> Appearance -> Comment density choice
- **What it does:** compact keeps targets apart.
- **Rules and edge cases:**
  1. The minimum target gap holds, tested.
  2. Tests cover each, tested.
  3. Tests cover each, tested.
  4. Preview shows each, tested.
  5. Help text explains, tested.
- **Data:** None.
- **API and events:** Local persistence; no network calls.
- **UI:** None.
- **Repo placement:** Settings -> Appearance; comments.
- **Dependencies:** , the Settings interface options.
- **Acceptance:**
  - [ ] Touch behavior (unit tests).
  - [ ] Touch display (UI test).
- **Test plan:** Unit; UI.
- **Sources:** Platform and typography knowledge.
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Direction independent.

### BSL-003 Large text

- **Parent / sub-features:** Settings -> Appearance -> Comment density choice
- **What it does:** text size grows each comment.
- **Rules and edge cases:**
  1. No clipped text, tested.
  2. Zoom keeps it usable, tested.
  3. Tests cover each, tested.
  4. Preview shows each, tested.
  5. Help text explains, tested.
- **Data:** None.
- **API and events:** Local persistence; no network calls.
- **UI:** None.
- **Repo placement:** Settings -> Appearance; comments.
- **Dependencies:** , the Settings interface options.
- **Acceptance:**
  - [ ] Large text behavior (unit tests).
  - [ ] Large text display (UI test).
- **Test plan:** Unit; UI.
- **Sources:** Platform and typography knowledge.
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Direction independent.

### BSL-004 Separate

- **Parent / sub-features:** Settings -> Appearance -> Comment density choice
- **What it does:** the setting is not row density.
- **Rules and edge cases:**
  1. Row density stays unchanged, tested.
  2. Help text explains, tested.
  3. Tests cover each, tested.
  4. Preview shows each, tested.
  5. Help text explains, tested.
- **Data:** None.
- **API and events:** Local persistence; no network calls.
- **UI:** None.
- **Repo placement:** Settings -> Appearance; comments.
- **Dependencies:** , the Settings interface options.
- **Acceptance:**
  - [ ] Separate behavior (unit tests).
  - [ ] Separate display (UI test).
- **Test plan:** Unit; UI.
- **Sources:** Platform and typography knowledge.
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Direction independent.
