# 13.671 Scroll bar visibility (detailed entries)

Header: generated topic stub (spec batch 1, commit 026c3f7). Template: `../00-entry-template.md`. Entry ids: KVI-002, KVI-003, KVI-004. The four stock behaviors (style choices, scope, reset, screen readers) are defined once in `../00-standard-behaviors.md`; ids keep their batch-1 numbers, so gaps are expected.

This file details the KVI block: when scroll bars show. Every entry follows the entry template.
This file is one topic from a generated list, not a baselined work item. `../manifest.json` carries its section, type, coverage and disposition; `../README.md` says what the folder is.

### KVI-002 Access

- **Parent / sub-features:** Settings -> Accessibility -> Scroll bar visibility
- **What it does:** always shown helps low vision.
- **Rules and edge cases:**
  1. Contrast is kept, tested.
  2. Tests cover each, tested.
  3. Tests cover each, tested.
  4. Preview shows each, tested.
  5. Help text explains, tested.
- **Data:** None.
- **API and events:** Local persistence; no network calls.
- **UI:** None.
- **Repo placement:** Settings -> Accessibility; scrolling.
- **Dependencies:** , the Settings interface options.
- **Acceptance:**
  - [ ] Access behavior (unit tests).
  - [ ] Access display (UI test).
- **Test plan:** Unit; UI.
- **Sources:** Platform and typography knowledge.
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Bar sits on the reading end side.

### KVI-003 Touch

- **Parent / sub-features:** Settings -> Accessibility -> Scroll bar visibility
- **What it does:** touch targets are large enough.
- **Rules and edge cases:**
  1. Target size is tested, tested.
  2. Tests cover each, tested.
  3. Tests cover each, tested.
  4. Preview shows each, tested.
  5. Help text explains, tested.
- **Data:** None.
- **API and events:** Local persistence; no network calls.
- **UI:** None.
- **Repo placement:** Settings -> Accessibility; scrolling.
- **Dependencies:** , the Settings interface options.
- **Acceptance:**
  - [ ] Touch behavior (unit tests).
  - [ ] Touch display (UI test).
- **Test plan:** Unit; UI.
- **Sources:** Platform and typography knowledge.
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Bar sits on the reading end side.

### KVI-004 Mirroring

- **Parent / sub-features:** Settings -> Accessibility -> Scroll bar visibility
- **What it does:** the bar sits on the end side.
- **Rules and edge cases:**
  1. Mirroring is tested, tested.
  2. Tests cover each, tested.
  3. Tests cover each, tested.
  4. Preview shows each, tested.
  5. Help text explains, tested.
- **Data:** None.
- **API and events:** Local persistence; no network calls.
- **UI:** None.
- **Repo placement:** Settings -> Accessibility; scrolling.
- **Dependencies:** , the Settings interface options.
- **Acceptance:**
  - [ ] Mirroring behavior (unit tests).
  - [ ] Mirroring display (UI test).
- **Test plan:** Unit; UI.
- **Sources:** Platform and typography knowledge.
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Bar sits on the reading end side.
