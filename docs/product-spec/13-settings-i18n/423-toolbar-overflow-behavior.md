# 13.423 Toolbar overflow behavior (detailed entries)

Header: generated topic stub (spec batch 1, commit 026c3f7). Template: `../00-entry-template.md`. Entry ids: XGM-002, XGM-003, XGM-004. The four stock behaviors (style choices, scope, reset, screen readers) are defined once in `../00-standard-behaviors.md`; ids keep their batch-1 numbers, so gaps are expected.

This file details the XGM block: what happens when a toolbar runs out of space. Every entry follows the entry template.
This file is one topic from a generated list, not a baselined work item. `../manifest.json` carries its section, type, coverage and disposition; `../README.md` says what the folder is.

### XGM-002 Menu

- **Parent / sub-features:** Settings -> Interface -> Toolbars
- **What it does:** the menu is a text list.
- **Rules and edge cases:**
  1. Order is kept, tested.
  2. Labels are text, tested.
  3. Tests cover each, tested.
  4. Keyboard use is complete, tested.
  5. Help text explains, tested.
- **Data:** None.
- **API and events:** Local persistence; no network calls.
- **UI:** None.
- **Repo placement:** Settings -> Interface; layout.
- **Dependencies:** , the Settings interface options.
- **Acceptance:**
  - [ ] Menu behavior (unit tests).
  - [ ] Menu display (UI test).
- **Test plan:** Unit; UI.
- **Sources:** Platform and typography knowledge.
- **Baseline:** [ ] not built.
- **Arabic and RTL:** The menu opens on the reading end side.

### XGM-003 Priority

- **Parent / sub-features:** Settings -> Interface -> Toolbars
- **What it does:** the most used tools stay visible.
- **Rules and edge cases:**
  1. The list is the product default, tested.
  2. Learners can pin tools, tested.
  3. Tests cover each, tested.
  4. Reset restores the default, tested.
  5. Help text explains, tested.
- **Data:** None.
- **API and events:** Local persistence; no network calls.
- **UI:** None.
- **Repo placement:** Settings -> Interface; layout.
- **Dependencies:** , the Settings interface options.
- **Acceptance:**
  - [ ] Priority behavior (unit tests).
  - [ ] Priority display (UI test).
- **Test plan:** Unit; UI.
- **Sources:** Platform and typography knowledge.
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Text localizes.

### XGM-004 Zoom

- **Parent / sub-features:** Settings -> Interface -> Toolbars
- **What it does:** zoom never hides tools.
- **Rules and edge cases:**
  1. Everything stays reachable, tested.
  2. Tests cover each, tested.
  3. Preview shows each, tested.
  4. No clipping, tested.
  5. Help text explains, tested.
- **Data:** None.
- **API and events:** Local persistence; no network calls.
- **UI:** None.
- **Repo placement:** Settings -> Interface; layout.
- **Dependencies:** , the Settings interface options.
- **Acceptance:**
  - [ ] Zoom behavior (unit tests).
  - [ ] Zoom display (UI test).
- **Test plan:** Unit; UI.
- **Sources:** Platform and typography knowledge.
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Direction independent.
