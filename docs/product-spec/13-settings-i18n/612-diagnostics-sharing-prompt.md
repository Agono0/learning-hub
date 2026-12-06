# 13.612 Diagnostics sharing prompt (detailed entries)

Header: generated topic stub (spec batch 1, commit 026c3f7). Template: `../00-entry-template.md`. Entry ids: LFY-002, LFY-003, LFY-004. The four stock behaviors (style choices, scope, reset, screen readers) are defined once in `../00-standard-behaviors.md`; ids keep their batch-1 numbers, so gaps are expected.

This file details the LFY block: whether the app asks to share technical details. Every entry follows the entry template.
This file is one topic from a generated list, not a baselined work item. `../manifest.json` carries its section, type, coverage and disposition; `../README.md` says what the folder is.

### LFY-002 Choice

- **Parent / sub-features:** Settings -> Privacy -> Diagnostics sharing prompt
- **What it does:** sharing is opt in.
- **Rules and edge cases:**
  1. Off is the default, tested.
  2. Tests cover each, tested.
  3. Tests cover each, tested.
  4. Preview shows each, tested.
  5. Help text explains, tested.
- **Data:** None.
- **API and events:** Local persistence; no network calls.
- **UI:** None.
- **Repo placement:** Settings -> Privacy; diagnostics.
- **Dependencies:** , the Settings interface options.
- **Acceptance:**
  - [ ] Choice behavior (unit tests).
  - [ ] Choice display (UI test).
- **Test plan:** Unit; UI.
- **Sources:** Platform and typography knowledge.
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Direction independent.

### LFY-003 Content

- **Parent / sub-features:** Settings -> Privacy -> Diagnostics sharing prompt
- **What it does:** the prompt lists what would be sent.
- **Rules and edge cases:**
  1. No account content is included, tested.
  2. The note is plain text, tested.
  3. Tests cover each, tested.
  4. Preview shows each, tested.
  5. Help text explains, tested.
- **Data:** None.
- **API and events:** Local persistence; no network calls.
- **UI:** None.
- **Repo placement:** Settings -> Privacy; diagnostics.
- **Dependencies:** , the Settings interface options.
- **Acceptance:**
  - [ ] Content behavior (unit tests).
  - [ ] Content display (UI test).
- **Test plan:** Unit; UI.
- **Sources:** Platform and typography knowledge.
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Direction independent.

### LFY-004 Control

- **Parent / sub-features:** Settings -> Privacy -> Diagnostics sharing prompt
- **What it does:** one action turns sharing off.
- **Rules and edge cases:**
  1. Past data handling is stated, tested.
  2. Tests cover each, tested.
  3. Tests cover each, tested.
  4. Preview shows each, tested.
  5. Help text explains, tested.
- **Data:** None.
- **API and events:** Local persistence; no network calls.
- **UI:** None.
- **Repo placement:** Settings -> Privacy; diagnostics.
- **Dependencies:** , the Settings interface options.
- **Acceptance:**
  - [ ] Control behavior (unit tests).
  - [ ] Control display (UI test).
- **Test plan:** Unit; UI.
- **Sources:** Platform and typography knowledge.
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Direction independent.
