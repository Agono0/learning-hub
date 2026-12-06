# 13.561 Unread marker style (detailed entries)

Header: generated topic stub (spec batch 1, commit 026c3f7). Template: `../00-entry-template.md`. Entry ids: BRK-002, BRK-004. The four stock behaviors (style choices, scope, reset, screen readers) are defined once in `../00-standard-behaviors.md`; ids keep their batch-1 numbers, so gaps are expected.

This file details the BRK block: how unread items are marked. Every entry follows the entry template.
This file is one topic from a generated list, not a baselined work item. `../manifest.json` carries its section, type, coverage and disposition; `../README.md` says what the folder is.

### BRK-002 Not color alone

- **Parent / sub-features:** Settings -> Appearance -> Unread marker style
- **What it does:** the marker has a shape or weight.
- **Rules and edge cases:**
  1. Contrast is kept, tested.
  2. Tests cover each, tested.
  3. Tests cover each, tested.
  4. Preview shows each, tested.
  5. Help text explains, tested.
- **Data:** None.
- **API and events:** Local persistence; no network calls.
- **UI:** None.
- **Repo placement:** Settings -> Appearance; lists.
- **Dependencies:** , the Settings interface options.
- **Acceptance:**
  - [ ] Not color alone behavior (unit tests).
  - [ ] Not color alone display (UI test).
- **Test plan:** Unit; UI.
- **Sources:** Platform and typography knowledge.
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Marker sits on the start side.

### BRK-004 Clearing

- **Parent / sub-features:** Settings -> Appearance -> Unread marker style
- **What it does:** items clear when opened.
- **Rules and edge cases:**
  1. A manual mark action exists, tested.
  2. Tests cover each, tested.
  3. Tests cover each, tested.
  4. Preview shows each, tested.
  5. Help text explains, tested.
- **Data:** None.
- **API and events:** Local persistence; no network calls.
- **UI:** None.
- **Repo placement:** Settings -> Appearance; lists.
- **Dependencies:** , the Settings interface options.
- **Acceptance:**
  - [ ] Clearing behavior (unit tests).
  - [ ] Clearing display (UI test).
- **Test plan:** Unit; UI.
- **Sources:** Platform and typography knowledge.
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Marker sits on the start side.
