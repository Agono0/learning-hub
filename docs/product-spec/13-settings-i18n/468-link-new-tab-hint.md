# 13.468 Link new tab hint (detailed entries)

Header: generated topic stub (spec batch 1, commit 026c3f7). Template: `../00-entry-template.md`. Entry ids: HKY-003. The four stock behaviors (style choices, scope, reset, screen readers) are defined once in `../00-standard-behaviors.md`; ids keep their batch-1 numbers, so gaps are expected.

This file details the HKY block: whether links that open elsewhere carry a hint. Every entry follows the entry template.
This file is one topic from a generated list, not a baselined work item. `../manifest.json` carries its section, type, coverage and disposition; `../README.md` says what the folder is.

### HKY-003 Not icon alone

- **Parent / sub-features:** Settings -> Reading -> Link new tab hint
- **What it does:** the icon has a text alternative.
- **Rules and edge cases:**
  1. Contrast is kept, tested.
  2. Tests cover each, tested.
  3. Tests cover each, tested.
  4. Preview shows each, tested.
  5. Help text explains, tested.
- **Data:** None.
- **API and events:** Local persistence; no network calls.
- **UI:** None.
- **Repo placement:** Settings -> Reading; links.
- **Dependencies:** , the Settings interface options.
- **Acceptance:**
  - [ ] Not icon alone behavior (unit tests).
  - [ ] Not icon alone display (UI test).
- **Test plan:** Unit; UI.
- **Sources:** Platform and typography knowledge.
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Icon sits on the end side.
