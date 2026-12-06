# 13.250 Reading resume prompt (detailed entries)

Header: generated topic stub (spec batch 1, commit 026c3f7). Template: `../00-entry-template.md`. Entry ids: XLH-001, XLH-002, XLH-003, XLH-004, XLH-005. The four stock behaviors (style choices, scope, reset, screen readers) are defined once in `../00-standard-behaviors.md`; ids keep their batch-1 numbers, so gaps are expected.

This file details the XLH block: whether reopening a document offers to continue where the learner stopped. Every entry follows the entry template.
This file is one topic from a generated list, not a baselined work item. `../manifest.json` carries its section, type, coverage and disposition; `../README.md` says what the folder is.

### XLH-001 Resume behavior

- **Parent / sub-features:** Settings -> Reading -> Resume
- **What it does:** the app resumes silently, asks, or starts at the top.
- **Rules and edge cases:**
  1. Ask is the default, tested.
  2. Silent resume jumps to the saved place, tested.
  3. Top ignores saved places, tested.
  4. The choice persists per device, tested.
  5. A preview explains each, tested.
- **Data:** Per-device choice.
- **API and events:** Local persistence; no network calls.
- **UI:** Picker with preview.
- **Repo placement:** Settings -> Reading; document surfaces.
- **Dependencies:** the Settings reading options.
- **Acceptance:**
  - [ ] Resume behavior behavior (unit tests).
  - [ ] Resume behavior display (UI test).
- **Test plan:** Unit; UI.
- **Sources:** Platform and typography knowledge.
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Direction independent.

### XLH-002 Resume place

- **Parent / sub-features:** Settings -> Reading -> Resume
- **What it does:** the saved place is a section and offset.
- **Rules and edge cases:**
  1. Places survive small edits by section, tested.
  2. A removed section falls back to the top, tested.
  3. Places stay on the device, tested.
  4. A cap evicts the oldest, tested.
  5. Tests cover edits, tested.
- **Data:** Local places with cap.
- **API and events:** Local persistence; no network calls.
- **UI:** None.
- **Repo placement:** Settings -> Reading; document surfaces.
- **Dependencies:** XLH-001, the Settings reading options.
- **Acceptance:**
  - [ ] Resume place behavior (unit tests).
  - [ ] Resume place display (UI test).
- **Test plan:** Unit; UI.
- **Sources:** Platform and typography knowledge.
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Offsets are logical so RTL works.

### XLH-003 Resume prompt text

- **Parent / sub-features:** Settings -> Reading -> Resume
- **What it does:** the prompt names the section in plain words.
- **Rules and edge cases:**
  1. The prompt shows the section title, tested.
  2. It offers continue and start over, tested.
  3. It dismisses after ten seconds, a proposal [unverified], tested.
  4. It never blocks reading, tested.
  5. Tests cover long titles, tested.
- **Data:** None.
- **API and events:** Local persistence; no network calls.
- **UI:** Prompt.
- **Repo placement:** Settings -> Reading; document surfaces.
- **Dependencies:** XLH-001, the Settings reading options.
- **Acceptance:**
  - [ ] Resume prompt text behavior (unit tests).
  - [ ] Resume prompt text display (UI test).
- **Test plan:** Unit; UI.
- **Sources:** Platform and typography knowledge.
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Prompt mirrors in RTL.

### XLH-004 Resume across devices

- **Parent / sub-features:** Settings -> Reading -> Resume
- **What it does:** places never sync in this entry.
- **Rules and edge cases:**
  1. No place leaves the device, tested.
  2. No server holds places, tested.
  3. Help text says so, tested.
  4. Clearing data clears places, tested.
  5. Tests assert no network use, tested.
- **Data:** None.
- **API and events:** Local persistence; no network calls.
- **UI:** Help text.
- **Repo placement:** Settings -> Reading; document surfaces.
- **Dependencies:** XLH-001, the Settings reading options.
- **Acceptance:**
  - [ ] Resume across devices behavior (unit tests).
  - [ ] Resume across devices display (UI test).
- **Test plan:** Unit; UI.
- **Sources:** Platform and typography knowledge.
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Help text localizes.

### XLH-005 Resume reset

- **Parent / sub-features:** Settings -> Reading -> Resume
- **What it does:** one action clears saved places and restores the default.
- **Rules and edge cases:**
  1. Reset is a labeled button, tested.
  2. It asks once because places are lost, tested.
  3. Other options stay unchanged, tested.
  4. Reset is local, tested.
  5. The preview updates, tested.
- **Data:** Defaults.
- **API and events:** Local persistence; no network calls.
- **UI:** Button.
- **Repo placement:** Settings -> Reading; document surfaces.
- **Dependencies:** XLH-001, the Settings reading options.
- **Acceptance:**
  - [ ] Resume reset behavior (unit tests).
  - [ ] Resume reset display (UI test).
- **Test plan:** Unit; UI.
- **Sources:** Platform and typography knowledge.
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Label localizes.
