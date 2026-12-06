# 13.485 Input error icon (detailed entries)

Header: generated topic stub (spec batch 1, commit 026c3f7). Template: `../00-entry-template.md`. Entry ids: HJT-002, HJT-004. The four stock behaviors (style choices, scope, reset, screen readers) are defined once in `../00-standard-behaviors.md`; ids keep their batch-1 numbers, so gaps are expected.

This file details the HJT block: whether field errors show an icon. Every entry follows the entry template.
This file is one topic from a generated list, not a baselined work item. `../manifest.json` carries its section, type, coverage and disposition; `../README.md` says what the folder is.

### HJT-002 Not color alone

- **Parent / sub-features:** Settings -> Accessibility -> Input error icon
- **What it does:** the error never relies on color.
- **Rules and edge cases:**
  1. Text always explains the problem, tested.
  2. Tests cover each, tested.
  3. Tests cover each, tested.
  4. Preview shows each, tested.
  5. Help text explains, tested.
- **Data:** None.
- **API and events:** Local persistence; no network calls.
- **UI:** None.
- **Repo placement:** Settings -> Accessibility; forms.
- **Dependencies:** , the Settings interface options.
- **Acceptance:**
  - [ ] Not color alone behavior (unit tests).
  - [ ] Not color alone display (UI test).
- **Test plan:** Unit; UI.
- **Sources:** Platform and typography knowledge.
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Icon sits on the end side.

### HJT-004 Placement

- **Parent / sub-features:** Settings -> Accessibility -> Input error icon
- **What it does:** the icon sits beside the message.
- **Rules and edge cases:**
  1. It never overlaps input text, tested.
  2. Zoom keeps it usable, tested.
  3. Tests cover each, tested.
  4. Preview shows each, tested.
  5. Help text explains, tested.
- **Data:** None.
- **API and events:** Local persistence; no network calls.
- **UI:** None.
- **Repo placement:** Settings -> Accessibility; forms.
- **Dependencies:** , the Settings interface options.
- **Acceptance:**
  - [ ] Placement behavior (unit tests).
  - [ ] Placement display (UI test).
- **Test plan:** Unit; UI.
- **Sources:** Platform and typography knowledge.
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Icon sits on the end side.
