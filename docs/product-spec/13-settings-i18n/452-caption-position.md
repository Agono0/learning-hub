# 13.452 Caption position (detailed entries)

Header: generated topic stub (spec batch 1, commit 026c3f7). Template: `../00-entry-template.md`. Entry ids: NHZ-002, NHZ-004. The four stock behaviors (style choices, scope, reset, screen readers) are defined once in `../00-standard-behaviors.md`; ids keep their batch-1 numbers, so gaps are expected.

This file details the NHZ block: where captions sit near images. Every entry follows the entry template.
This file is one topic from a generated list, not a baselined work item. `../manifest.json` carries its section, type, coverage and disposition; `../README.md` says what the folder is.

### NHZ-002 Narrow screens

- **Parent / sub-features:** Settings -> Reading -> Caption position
- **What it does:** side captions move below.
- **Rules and edge cases:**
  1. The rule is stated in text, tested.
  2. Tests cover each, tested.
  3. Tests cover each, tested.
  4. Preview shows each, tested.
  5. Help text explains, tested.
- **Data:** None.
- **API and events:** Local persistence; no network calls.
- **UI:** None.
- **Repo placement:** Settings -> Reading; media.
- **Dependencies:** , the Settings interface options.
- **Acceptance:**
  - [ ] Narrow screens behavior (unit tests).
  - [ ] Narrow screens display (UI test).
- **Test plan:** Unit; UI.
- **Sources:** Platform and typography knowledge.
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Side captions sit on the end side.

### NHZ-004 Long captions

- **Parent / sub-features:** Settings -> Reading -> Caption position
- **What it does:** long captions never push images off screen.
- **Rules and edge cases:**
  1. Captions wrap, tested.
  2. Zoom keeps it usable, tested.
  3. Tests cover each, tested.
  4. Preview shows each, tested.
  5. Help text explains, tested.
- **Data:** None.
- **API and events:** Local persistence; no network calls.
- **UI:** None.
- **Repo placement:** Settings -> Reading; media.
- **Dependencies:** , the Settings interface options.
- **Acceptance:**
  - [ ] Long captions behavior (unit tests).
  - [ ] Long captions display (UI test).
- **Test plan:** Unit; UI.
- **Sources:** Platform and typography knowledge.
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Side captions sit on the end side.
