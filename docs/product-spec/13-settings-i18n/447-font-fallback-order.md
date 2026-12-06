# 13.447 Font fallback order (detailed entries)

Header: generated topic stub (spec batch 1, commit 026c3f7). Template: `../00-entry-template.md`. Entry ids: HCU-002, HCU-003, HCU-004. The four stock behaviors (style choices, scope, reset, screen readers) are defined once in `../00-standard-behaviors.md`; ids keep their batch-1 numbers, so gaps are expected.

This file details the HCU block: which fonts fill in for missing letters. Every entry follows the entry template.
This file is one topic from a generated list, not a baselined work item. `../manifest.json` carries its section, type, coverage and disposition; `../README.md` says what the folder is.

### HCU-002 Missing letters

- **Parent / sub-features:** Settings -> Language -> Font fallback
- **What it does:** no empty boxes appear.
- **Rules and edge cases:**
  1. A last-resort face is always set, tested.
  2. Tests cover rare letters, tested.
  3. Tests cover each, tested.
  4. Preview shows each, tested.
  5. Help text explains, tested.
- **Data:** None.
- **API and events:** Local persistence; no network calls.
- **UI:** None.
- **Repo placement:** Settings -> Language; fonts.
- **Dependencies:** , the Settings interface options.
- **Acceptance:**
  - [ ] Missing letters behavior (unit tests).
  - [ ] Missing letters display (UI test).
- **Test plan:** Unit; UI.
- **Sources:** Platform and typography knowledge.
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Faces suit Arabic letters.

### HCU-003 Marks

- **Parent / sub-features:** Settings -> Language -> Font fallback
- **What it does:** marks sit correctly on fallback faces.
- **Rules and edge cases:**
  1. Tashkeel is tested with each face, tested.
  2. Line height allows marks, tested.
  3. Tests cover each, tested.
  4. Preview shows each, tested.
  5. Help text explains, tested.
- **Data:** None.
- **API and events:** Local persistence; no network calls.
- **UI:** None.
- **Repo placement:** Settings -> Language; fonts.
- **Dependencies:** , the Settings interface options.
- **Acceptance:**
  - [ ] Marks behavior (unit tests).
  - [ ] Marks display (UI test).
- **Test plan:** Unit; UI.
- **Sources:** Platform and typography knowledge.
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Faces suit Arabic letters.

### HCU-004 Consistency

- **Parent / sub-features:** Settings -> Language -> Font fallback
- **What it does:** faces match in size.
- **Rules and edge cases:**
  1. Size adjusts per face, tested.
  2. Preview shows mixed text, tested.
  3. Tests cover each, tested.
  4. Preview shows each, tested.
  5. Help text explains, tested.
- **Data:** None.
- **API and events:** Local persistence; no network calls.
- **UI:** None.
- **Repo placement:** Settings -> Language; fonts.
- **Dependencies:** , the Settings interface options.
- **Acceptance:**
  - [ ] Consistency behavior (unit tests).
  - [ ] Consistency display (UI test).
- **Test plan:** Unit; UI.
- **Sources:** Platform and typography knowledge.
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Faces suit Arabic letters.
