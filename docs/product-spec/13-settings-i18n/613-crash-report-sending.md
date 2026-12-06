# 13.613 Crash report sending (detailed entries)

Header: generated topic stub (spec batch 1, commit 026c3f7). Template: `../00-entry-template.md`. Entry ids: MGZ-002, MGZ-003, MGZ-004. The four stock behaviors (style choices, scope, reset, screen readers) are defined once in `../00-standard-behaviors.md`; ids keep their batch-1 numbers, so gaps are expected.

This file details the MGZ block: whether crash details are sent. Every entry follows the entry template.
This file is one topic from a generated list, not a baselined work item. `../manifest.json` carries its section, type, coverage and disposition; `../README.md` says what the folder is.

### MGZ-002 Choice

- **Parent / sub-features:** Settings -> Privacy -> Crash report sending
- **What it does:** sending is opt in.
- **Rules and edge cases:**
  1. Ask each time is the default, tested.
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

### MGZ-003 Content

- **Parent / sub-features:** Settings -> Privacy -> Crash report sending
- **What it does:** the report holds no user content.
- **Rules and edge cases:**
  1. The list of fields is shown, tested.
  2. The scope is stated in text, tested.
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

### MGZ-004 Recovery

- **Parent / sub-features:** Settings -> Privacy -> Crash report sending
- **What it does:** the app recovers either way.
- **Rules and edge cases:**
  1. Drafts are kept, tested.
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
  - [ ] Recovery behavior (unit tests).
  - [ ] Recovery display (UI test).
- **Test plan:** Unit; UI.
- **Sources:** Platform and typography knowledge.
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Direction independent.
