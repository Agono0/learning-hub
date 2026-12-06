# 13.421 Heading navigation shortcuts (detailed entries)

Header: generated topic stub (spec batch 1, commit 026c3f7). Template: `../00-entry-template.md`. Entry ids: VDK-002, VDK-003, VDK-004. The four stock behaviors (style choices, scope, reset, screen readers) are defined once in `../00-standard-behaviors.md`; ids keep their batch-1 numbers, so gaps are expected.

This file details the VDK block: how learners jump between headings. Every entry follows the entry template.
This file is one topic from a generated list, not a baselined work item. `../manifest.json` carries its section, type, coverage and disposition; `../README.md` says what the folder is.

### VDK-002 Outline panel

- **Parent / sub-features:** Settings -> Accessibility -> Headings
- **What it does:** the outline is a text list.
- **Rules and edge cases:**
  1. Levels are shown by indent, tested.
  2. Indent follows the reading direction, tested.
  3. Tests cover each, tested.
  4. Preview shows each, tested.
  5. Help text explains, tested.
- **Data:** None.
- **API and events:** Local persistence; no network calls.
- **UI:** None.
- **Repo placement:** Settings -> Accessibility; navigation.
- **Dependencies:** , the Settings interface options.
- **Acceptance:**
  - [ ] Outline panel behavior (unit tests).
  - [ ] Outline panel display (UI test).
- **Test plan:** Unit; UI.
- **Sources:** Platform and typography knowledge.
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Indent mirrors.

### VDK-003 Keys

- **Parent / sub-features:** Settings -> Accessibility -> Headings
- **What it does:** keys are stated in words.
- **Rules and edge cases:**
  1. Next and previous heading, tested.
  2. Tests cover each, tested.
  3. Keys follow the platform [unverified], tested.
  4. Preview shows each, tested.
  5. Help text explains, tested.
- **Data:** None.
- **API and events:** Local persistence; no network calls.
- **UI:** None.
- **Repo placement:** Settings -> Accessibility; navigation.
- **Dependencies:** , the Settings interface options.
- **Acceptance:**
  - [ ] Keys behavior (unit tests).
  - [ ] Keys display (UI test).
- **Test plan:** Unit; UI.
- **Sources:** Platform and typography knowledge.
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Text localizes.

### VDK-004 Real headings

- **Parent / sub-features:** Settings -> Accessibility -> Headings
- **What it does:** pages use real headings.
- **Rules and edge cases:**
  1. Levels do not skip, tested.
  2. Tests cover each, tested.
  3. Screen readers hear levels, tested.
  4. Words localize, tested.
  5. Help text explains, tested.
- **Data:** None.
- **API and events:** Local persistence; no network calls.
- **UI:** None.
- **Repo placement:** Settings -> Accessibility; navigation.
- **Dependencies:** , the Settings interface options.
- **Acceptance:**
  - [ ] Real headings behavior (unit tests).
  - [ ] Real headings display (UI test).
- **Test plan:** Unit; UI.
- **Sources:** Platform and typography knowledge.
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Text localizes.
