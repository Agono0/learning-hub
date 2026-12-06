# 13.440 Caret blink rate (detailed entries)

Header: generated topic stub (spec batch 1, commit 026c3f7). Template: `../00-entry-template.md`. Entry ids: ZQW-002, ZQW-003. The four stock behaviors (style choices, scope, reset, screen readers) are defined once in `../00-standard-behaviors.md`; ids keep their batch-1 numbers, so gaps are expected.

This file details the ZQW block: how fast the text caret blinks. Every entry follows the entry template.
This file is one topic from a generated list, not a baselined work item. `../manifest.json` carries its section, type, coverage and disposition; `../README.md` says what the folder is.

### ZQW-002 Motion

- **Parent / sub-features:** Settings -> Accessibility -> Caret blink
- **What it does:** reduced motion stops blinking.
- **Rules and edge cases:**
  1. A steady caret stays visible, tested.
  2. Tests cover each, tested.
  3. Preview shows each, tested.
  4. No flashing, tested.
  5. Help text explains, tested.
- **Data:** None.
- **API and events:** Local persistence; no network calls.
- **UI:** None.
- **Repo placement:** Settings -> Accessibility; input.
- **Dependencies:** , the Settings interface options.
- **Acceptance:**
  - [ ] Motion behavior (unit tests).
  - [ ] Motion display (UI test).
- **Test plan:** Unit; UI.
- **Sources:** Platform and typography knowledge.
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Direction independent.

### ZQW-003 Visibility

- **Parent / sub-features:** Settings -> Accessibility -> Caret blink
- **What it does:** the caret stays easy to see.
- **Rules and edge cases:**
  1. Contrast is kept, tested.
  2. Width follows the caret style setting, tested.
  3. Tests cover each, tested.
  4. Preview shows each, tested.
  5. Help text explains, tested.
- **Data:** None.
- **API and events:** Local persistence; no network calls.
- **UI:** None.
- **Repo placement:** Settings -> Accessibility; input.
- **Dependencies:** , the Settings interface options.
- **Acceptance:**
  - [ ] Visibility behavior (unit tests).
  - [ ] Visibility display (UI test).
- **Test plan:** Unit; UI.
- **Sources:** Platform and typography knowledge.
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Direction independent.
