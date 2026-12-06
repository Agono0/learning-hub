# 13.431 Reading line length (detailed entries)

Header: generated topic stub (spec batch 1, commit 026c3f7). Template: `../00-entry-template.md`. Entry ids: KZF-002, KZF-003, KZF-004. The four stock behaviors (style choices, scope, reset, screen readers) are defined once in `../00-standard-behaviors.md`; ids keep their batch-1 numbers, so gaps are expected.

This file details the KZF block: how wide a line of text may get. Every entry follows the entry template.
This file is one topic from a generated list, not a baselined work item. `../manifest.json` carries its section, type, coverage and disposition; `../README.md` says what the folder is.

### KZF-002 Large screens

- **Parent / sub-features:** Settings -> Reading -> Line length
- **What it does:** wide screens keep readable lines.
- **Rules and edge cases:**
  1. Margins grow, not the line, tested.
  2. Tests cover each, tested.
  3. Preview shows each, tested.
  4. Zoom keeps it usable, tested.
  5. Help text explains, tested.
- **Data:** None.
- **API and events:** Local persistence; no network calls.
- **UI:** None.
- **Repo placement:** Settings -> Reading; layout.
- **Dependencies:** , the Settings interface options.
- **Acceptance:**
  - [ ] Large screens behavior (unit tests).
  - [ ] Large screens display (UI test).
- **Test plan:** Unit; UI.
- **Sources:** Platform and typography knowledge.
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Direction independent.

### KZF-003 Units

- **Parent / sub-features:** Settings -> Reading -> Line length
- **What it does:** width is set in characters, not pixels.
- **Rules and edge cases:**
  1. The note is plain text, tested.
  2. Arabic and Latin widths are tested, tested.
  3. Tests cover each, tested.
  4. Preview shows each, tested.
  5. Help text explains, tested.
- **Data:** None.
- **API and events:** Local persistence; no network calls.
- **UI:** None.
- **Repo placement:** Settings -> Reading; layout.
- **Dependencies:** , the Settings interface options.
- **Acceptance:**
  - [ ] Units behavior (unit tests).
  - [ ] Units display (UI test).
- **Test plan:** Unit; UI.
- **Sources:** Platform and typography knowledge.
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Text localizes.

### KZF-004 Tables and code

- **Parent / sub-features:** Settings -> Reading -> Line length
- **What it does:** tables and code use their own width rules.
- **Rules and edge cases:**
  1. Tables scroll or reflow, tested.
  2. Code keeps its wrap setting, tested.
  3. Tests cover each, tested.
  4. Preview shows each, tested.
  5. Help text explains, tested.
- **Data:** None.
- **API and events:** Local persistence; no network calls.
- **UI:** None.
- **Repo placement:** Settings -> Reading; layout.
- **Dependencies:** , the Settings interface options.
- **Acceptance:**
  - [ ] Tables and code behavior (unit tests).
  - [ ] Tables and code display (UI test).
- **Test plan:** Unit; UI.
- **Sources:** Platform and typography knowledge.
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Direction independent.
