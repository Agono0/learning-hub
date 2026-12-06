# 13.313 Required field marker (detailed entries)

Header: generated topic stub (spec batch 1, commit 026c3f7). Template: `../00-entry-template.md`. Entry ids: SNW-002, SNW-003, SNW-004. The four stock behaviors (style choices, scope, reset, screen readers) are defined once in `../00-standard-behaviors.md`; ids keep their batch-1 numbers, so gaps are expected.

This file details the SNW block: how required fields are marked. Every entry follows the entry template.
This file is one topic from a generated list, not a baselined work item. `../manifest.json` carries its section, type, coverage and disposition; `../README.md` says what the folder is.

### SNW-002 Spoken form

- **Parent / sub-features:** Settings -> Interface -> Required fields
- **What it does:** the marker is spoken.
- **Rules and edge cases:**
  1. Required is spoken with the label, tested.
  2. The star has a text name, tested.
  3. Tests cover each, tested.
  4. Optional fields are not noisy, tested.
  5. Help text explains, tested.
- **Data:** None.
- **API and events:** Local persistence; no network calls.
- **UI:** None.
- **Repo placement:** Settings -> Interface; forms.
- **Dependencies:** , the Settings interface options.
- **Acceptance:**
  - [ ] Spoken form behavior (unit tests).
  - [ ] Spoken form display (UI test).
- **Test plan:** Unit; UI.
- **Sources:** Platform and typography knowledge.
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Text localizes.

### SNW-003 Marker placement

- **Parent / sub-features:** Settings -> Interface -> Required fields
- **What it does:** the marker sits by the label.
- **Rules and edge cases:**
  1. It follows the reading direction, tested.
  2. It never replaces the label, tested.
  3. Tests cover each, tested.
  4. It is visible at large text, tested.
  5. Contrast is kept, tested.
- **Data:** None.
- **API and events:** Local persistence; no network calls.
- **UI:** None.
- **Repo placement:** Settings -> Interface; forms.
- **Dependencies:** , the Settings interface options.
- **Acceptance:**
  - [ ] Marker placement behavior (unit tests).
  - [ ] Marker placement display (UI test).
- **Test plan:** Unit; UI.
- **Sources:** Platform and typography knowledge.
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Placement follows the reading direction.

### SNW-004 Form legend

- **Parent / sub-features:** Settings -> Interface -> Required fields
- **What it does:** forms explain the marker once.
- **Rules and edge cases:**
  1. A short legend is at the top, tested.
  2. The legend localizes, tested.
  3. Tests cover each, tested.
  4. The legend is text, tested.
  5. It can be hidden after the first view, tested.
- **Data:** None.
- **API and events:** Local persistence; no network calls.
- **UI:** None.
- **Repo placement:** Settings -> Interface; forms.
- **Dependencies:** , the Settings interface options.
- **Acceptance:**
  - [ ] Form legend behavior (unit tests).
  - [ ] Form legend display (UI test).
- **Test plan:** Unit; UI.
- **Sources:** Platform and typography knowledge.
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Legend localizes.
