# 13.449 Zoom step size (detailed entries)

Header: generated topic stub (spec batch 1, commit 026c3f7). Template: `../00-entry-template.md`. Entry ids: KEW-002, KEW-003, KEW-004. The four stock behaviors (style choices, scope, reset, screen readers) are defined once in `../00-standard-behaviors.md`; ids keep their batch-1 numbers, so gaps are expected.

This file details the KEW block: how much each zoom step changes size. Every entry follows the entry template.
This file is one topic from a generated list, not a baselined work item. `../manifest.json` carries its section, type, coverage and disposition; `../README.md` says what the folder is.

### KEW-002 Keys and gestures

- **Parent / sub-features:** Settings -> Accessibility -> Zoom step
- **What it does:** all zoom inputs use the step.
- **Rules and edge cases:**
  1. Keyboard shortcuts use it, tested.
  2. Pinch zoom stays smooth, tested.
  3. Tests cover each, tested.
  4. Preview shows each, tested.
  5. Help text explains, tested.
- **Data:** None.
- **API and events:** Local persistence; no network calls.
- **UI:** None.
- **Repo placement:** Settings -> Accessibility; zoom.
- **Dependencies:** , the Settings interface options.
- **Acceptance:**
  - [ ] Keys and gestures behavior (unit tests).
  - [ ] Keys and gestures display (UI test).
- **Test plan:** Unit; UI.
- **Sources:** Platform and typography knowledge.
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Direction independent.

### KEW-003 Limits

- **Parent / sub-features:** Settings -> Accessibility -> Zoom step
- **What it does:** zoom stops at stated limits.
- **Rules and edge cases:**
  1. Limits are stated in text, tested.
  2. Reset returns to the default, tested.
  3. Tests cover each, tested.
  4. Preview shows each, tested.
  5. Help text explains, tested.
- **Data:** None.
- **API and events:** Local persistence; no network calls.
- **UI:** None.
- **Repo placement:** Settings -> Accessibility; zoom.
- **Dependencies:** , the Settings interface options.
- **Acceptance:**
  - [ ] Limits behavior (unit tests).
  - [ ] Limits display (UI test).
- **Test plan:** Unit; UI.
- **Sources:** Platform and typography knowledge.
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Direction independent.

### KEW-004 Memory

- **Parent / sub-features:** Settings -> Accessibility -> Zoom step
- **What it does:** zoom memory is separate.
- **Rules and edge cases:**
  1. Per-surface memory is untouched, tested.
  2. The note is plain text, tested.
  3. Tests cover each, tested.
  4. Preview shows each, tested.
  5. Help text explains, tested.
- **Data:** None.
- **API and events:** Local persistence; no network calls.
- **UI:** None.
- **Repo placement:** Settings -> Accessibility; zoom.
- **Dependencies:** , the Settings interface options.
- **Acceptance:**
  - [ ] Memory behavior (unit tests).
  - [ ] Memory display (UI test).
- **Test plan:** Unit; UI.
- **Sources:** Platform and typography knowledge.
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Direction independent.
