# 13.428 Bold text preference (detailed entries)

Header: generated topic stub (spec batch 1, commit 026c3f7). Template: `../00-entry-template.md`. Entry ids: GWB-002, GWB-003, GWB-004. The four stock behaviors (style choices, scope, reset, screen readers) are defined once in `../00-standard-behaviors.md`; ids keep their batch-1 numbers, so gaps are expected.

This file details the GWB block: whether body text is heavier. Every entry follows the entry template.
This file is one topic from a generated list, not a baselined work item. `../manifest.json` carries its section, type, coverage and disposition; `../README.md` says what the folder is.

### GWB-002 System setting

- **Parent / sub-features:** Settings -> Accessibility -> Bold text
- **What it does:** the system bold setting is followed.
- **Rules and edge cases:**
  1. The app can override, tested.
  2. The rule is stated in text, tested.
  3. Tests cover each, tested.
  4. Preview shows each, tested.
  5. Help text explains, tested.
- **Data:** None.
- **API and events:** Local persistence; no network calls.
- **UI:** None.
- **Repo placement:** Settings -> Accessibility; text.
- **Dependencies:** , the Settings interface options.
- **Acceptance:**
  - [ ] System setting behavior (unit tests).
  - [ ] System setting display (UI test).
- **Test plan:** Unit; UI.
- **Sources:** Platform and typography knowledge.
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Direction independent.

### GWB-003 Arabic weights

- **Parent / sub-features:** Settings -> Accessibility -> Bold text
- **What it does:** Arabic faces have fewer weights.
- **Rules and edge cases:**
  1. Fallback weights are tested [unverified], tested.
  2. Marks stay readable, tested.
  3. Tests cover each, tested.
  4. Preview shows each, tested.
  5. Help text explains, tested.
- **Data:** None.
- **API and events:** Local persistence; no network calls.
- **UI:** None.
- **Repo placement:** Settings -> Accessibility; text.
- **Dependencies:** , the Settings interface options.
- **Acceptance:**
  - [ ] Arabic weights behavior (unit tests).
  - [ ] Arabic weights display (UI test).
- **Test plan:** Unit; UI.
- **Sources:** Platform and typography knowledge.
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Weights suit Arabic faces.

### GWB-004 Layout

- **Parent / sub-features:** Settings -> Accessibility -> Bold text
- **What it does:** heavier text never clips.
- **Rules and edge cases:**
  1. Widths grow, tested.
  2. Tests cover each, tested.
  3. Zoom keeps it usable, tested.
  4. Truncation is the last resort, tested.
  5. Help text explains, tested.
- **Data:** None.
- **API and events:** Local persistence; no network calls.
- **UI:** None.
- **Repo placement:** Settings -> Accessibility; text.
- **Dependencies:** , the Settings interface options.
- **Acceptance:**
  - [ ] Layout behavior (unit tests).
  - [ ] Layout display (UI test).
- **Test plan:** Unit; UI.
- **Sources:** Platform and typography knowledge.
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Direction independent.
