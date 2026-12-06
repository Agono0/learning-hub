# 13.441 Code tab size (detailed entries)

Header: generated topic stub (spec batch 1, commit 026c3f7). Template: `../00-entry-template.md`. Entry ids: BXN-002, BXN-003, BXN-004. The four stock behaviors (style choices, scope, reset, screen readers) are defined once in `../00-standard-behaviors.md`; ids keep their batch-1 numbers, so gaps are expected.

This file details the BXN block: how wide a tab looks in code text. Every entry follows the entry template.
This file is one topic from a generated list, not a baselined work item. `../manifest.json` carries its section, type, coverage and disposition; `../README.md` says what the folder is.

### BXN-002 Display only

- **Parent / sub-features:** Settings -> Reading -> Code tab size
- **What it does:** the setting changes display, not the text.
- **Rules and edge cases:**
  1. Stored text keeps its tab characters, tested.
  2. Copy gives the original text, tested.
  3. Tests cover each, tested.
  4. Preview shows each, tested.
  5. Help text explains, tested.
- **Data:** None.
- **API and events:** Local persistence; no network calls.
- **UI:** None.
- **Repo placement:** Settings -> Reading; code.
- **Dependencies:** , the Settings interface options.
- **Acceptance:**
  - [ ] Display only behavior (unit tests).
  - [ ] Display only display (UI test).
- **Test plan:** Unit; UI.
- **Sources:** Platform and typography knowledge.
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Code stays left to right [unverified].

### BXN-003 Mixed text

- **Parent / sub-features:** Settings -> Reading -> Code tab size
- **What it does:** tabs inside Arabic comments keep order.
- **Rules and edge cases:**
  1. Direction marks are not added, tested.
  2. Alignment holds per line, tested.
  3. Tests cover each, tested.
  4. Preview shows each, tested.
  5. Help text explains, tested.
- **Data:** None.
- **API and events:** Local persistence; no network calls.
- **UI:** None.
- **Repo placement:** Settings -> Reading; code.
- **Dependencies:** , the Settings interface options.
- **Acceptance:**
  - [ ] Mixed text behavior (unit tests).
  - [ ] Mixed text display (UI test).
- **Test plan:** Unit; UI.
- **Sources:** Platform and typography knowledge.
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Code stays left to right [unverified].

### BXN-004 Narrow screens

- **Parent / sub-features:** Settings -> Reading -> Code tab size
- **What it does:** wide tabs never force sideways paging.
- **Rules and edge cases:**
  1. Scrolling follows the wrap setting, tested.
  2. Zoom keeps it usable, tested.
  3. Tests cover each, tested.
  4. Preview shows each, tested.
  5. Help text explains, tested.
- **Data:** None.
- **API and events:** Local persistence; no network calls.
- **UI:** None.
- **Repo placement:** Settings -> Reading; code.
- **Dependencies:** , the Settings interface options.
- **Acceptance:**
  - [ ] Narrow screens behavior (unit tests).
  - [ ] Narrow screens display (UI test).
- **Test plan:** Unit; UI.
- **Sources:** Platform and typography knowledge.
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Code stays left to right [unverified].
