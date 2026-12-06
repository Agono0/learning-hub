# 13.356 Long translation layout (detailed entries)

Header: generated topic stub (spec batch 1, commit 026c3f7). Template: `../00-entry-template.md`. Entry ids: JCN-002, JCN-003, JCN-004. The four stock behaviors (style choices, scope, reset, screen readers) are defined once in `../00-standard-behaviors.md`; ids keep their batch-1 numbers, so gaps are expected.

This file details the JCN block: how screens cope with longer wording. Every entry follows the entry template.
This file is one topic from a generated list, not a baselined work item. `../manifest.json` carries its section, type, coverage and disposition; `../README.md` says what the folder is.

### JCN-002 No clipped labels

- **Parent / sub-features:** Settings -> Language -> Layout
- **What it does:** labels are never clipped.
- **Rules and edge cases:**
  1. Buttons grow in height, tested.
  2. Tests use long strings, tested.
  3. Truncation is the last resort, tested.
  4. Full text stays reachable, tested.
  5. Preview shows each, tested.
- **Data:** None.
- **API and events:** Local persistence; no network calls.
- **UI:** None.
- **Repo placement:** Settings -> Language; layout.
- **Dependencies:** , the Settings interface options.
- **Acceptance:**
  - [ ] No clipped labels behavior (unit tests).
  - [ ] No clipped labels display (UI test).
- **Test plan:** Unit; UI.
- **Sources:** Platform and typography knowledge.
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Direction independent.

### JCN-003 Pseudo-language test

- **Parent / sub-features:** Settings -> Language -> Layout
- **What it does:** a test language catches problems early.
- **Rules and edge cases:**
  1. It is available to testers only, tested.
  2. It stretches text, tested.
  3. Tests cover each, tested.
  4. It includes mixed scripts, tested.
  5. Failures are listed, tested.
- **Data:** None.
- **API and events:** Local persistence; no network calls.
- **UI:** None.
- **Repo placement:** Settings -> Language; layout.
- **Dependencies:** , the Settings interface options.
- **Acceptance:**
  - [ ] Pseudo-language test behavior (unit tests).
  - [ ] Pseudo-language test display (UI test).
- **Test plan:** Unit; UI.
- **Sources:** Platform and typography knowledge.
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Direction independent.

### JCN-004 Zoom

- **Parent / sub-features:** Settings -> Language -> Layout
- **What it does:** zoom and long text combine safely.
- **Rules and edge cases:**
  1. Layouts reflow, tested.
  2. No sideways scrolling for text, tested.
  3. Tests cover each, tested.
  4. Preview shows each, tested.
  5. Help text explains, tested.
- **Data:** None.
- **API and events:** Local persistence; no network calls.
- **UI:** None.
- **Repo placement:** Settings -> Language; layout.
- **Dependencies:** , the Settings interface options.
- **Acceptance:**
  - [ ] Zoom behavior (unit tests).
  - [ ] Zoom display (UI test).
- **Test plan:** Unit; UI.
- **Sources:** Platform and typography knowledge.
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Direction independent.
