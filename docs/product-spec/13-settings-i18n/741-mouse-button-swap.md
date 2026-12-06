# 13.741 Mouse button swap (detailed entries)

Header: generated topic stub (spec batch 1, commit 026c3f7). Template: `../00-entry-template.md`. Entry ids: CJE-002, CJE-003. The four stock behaviors (style choices, scope, reset, screen readers) are defined once in `../00-standard-behaviors.md`; ids keep their batch-1 numbers, so gaps are expected.

This file details the CJE block: which mouse button is the main one. Every entry follows the entry template.
This file is one topic from a generated list, not a baselined work item. `../manifest.json` carries its section, type, coverage and disposition; `../README.md` says what the folder is.

### CJE-002 Respect

- **Parent / sub-features:** Settings -> Input -> Mouse button swap
- **What it does:** the system choice is followed by default.
- **Rules and edge cases:**
  1. Labels are not left or right only, tested.
  2. Tests cover each, tested.
  3. Tests cover each, tested.
  4. Preview shows each, tested.
  5. Help text explains, tested.
- **Data:** None.
- **API and events:** Local persistence; no network calls.
- **UI:** None.
- **Repo placement:** Settings -> Input; pointer.
- **Dependencies:** , the Settings interface options.
- **Acceptance:**
  - [ ] Respect behavior (unit tests).
  - [ ] Respect display (UI test).
- **Test plan:** Unit; UI.
- **Sources:** Platform and typography knowledge.
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Direction independent.

### CJE-003 Motor access

- **Parent / sub-features:** Settings -> Input -> Mouse button swap
- **What it does:** values stay inside a usable range.
- **Rules and edge cases:**
  1. The range is stated in text, tested.
  2. Tests cover each, tested.
  3. Tests cover each, tested.
  4. Preview shows each, tested.
  5. Help text explains, tested.
- **Data:** None.
- **API and events:** Local persistence; no network calls.
- **UI:** None.
- **Repo placement:** Settings -> Input; pointer.
- **Dependencies:** , the Settings interface options.
- **Acceptance:**
  - [ ] Motor access behavior (unit tests).
  - [ ] Motor access display (UI test).
- **Test plan:** Unit; UI.
- **Sources:** Platform and typography knowledge.
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Direction independent.
