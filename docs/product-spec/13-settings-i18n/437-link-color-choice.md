# 13.437 Link color choice (detailed entries)

Header: generated topic stub (spec batch 1, commit 026c3f7). Template: `../00-entry-template.md`. Entry ids: RHM-002, RHM-003, RHM-004. The four stock behaviors (style choices, scope, reset, screen readers) are defined once in `../00-standard-behaviors.md`; ids keep their batch-1 numbers, so gaps are expected.

This file details the RHM block: which color links use. Every entry follows the entry template.
This file is one topic from a generated list, not a baselined work item. `../manifest.json` carries its section, type, coverage and disposition; `../README.md` says what the folder is.

### RHM-002 Not color alone

- **Parent / sub-features:** Settings -> Accessibility -> Link colors
- **What it does:** links are not shown by color alone.
- **Rules and edge cases:**
  1. An underline or mark is always present, tested.
  2. Contrast is kept, tested.
  3. Tests cover each, tested.
  4. Preview shows each, tested.
  5. Help text explains, tested.
- **Data:** None.
- **API and events:** Local persistence; no network calls.
- **UI:** None.
- **Repo placement:** Settings -> Accessibility; color.
- **Dependencies:** , the Settings interface options.
- **Acceptance:**
  - [ ] Not color alone behavior (unit tests).
  - [ ] Not color alone display (UI test).
- **Test plan:** Unit; UI.
- **Sources:** Platform and typography knowledge.
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Direction independent.

### RHM-003 Themes

- **Parent / sub-features:** Settings -> Accessibility -> Link colors
- **What it does:** every theme passes contrast checks.
- **Rules and edge cases:**
  1. Checks are listed in text, tested.
  2. Pairs keep contrast, tested.
  3. Tests cover each, tested.
  4. Preview shows each, tested.
  5. Help text explains, tested.
- **Data:** None.
- **API and events:** Local persistence; no network calls.
- **UI:** None.
- **Repo placement:** Settings -> Accessibility; color.
- **Dependencies:** , the Settings interface options.
- **Acceptance:**
  - [ ] Themes behavior (unit tests).
  - [ ] Themes display (UI test).
- **Test plan:** Unit; UI.
- **Sources:** Platform and typography knowledge.
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Direction independent.

### RHM-004 Visited

- **Parent / sub-features:** Settings -> Accessibility -> Link colors
- **What it does:** visited links follow the visited link setting.
- **Rules and edge cases:**
  1. The two settings agree, tested.
  2. Tests cover each, tested.
  3. Preview shows each, tested.
  4. Reset restores each, tested.
  5. Help text explains, tested.
- **Data:** None.
- **API and events:** Local persistence; no network calls.
- **UI:** None.
- **Repo placement:** Settings -> Accessibility; color.
- **Dependencies:** , the Settings interface options.
- **Acceptance:**
  - [ ] Visited behavior (unit tests).
  - [ ] Visited display (UI test).
- **Test plan:** Unit; UI.
- **Sources:** Platform and typography knowledge.
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Direction independent.
