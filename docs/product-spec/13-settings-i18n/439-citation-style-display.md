# 13.439 Citation style display (detailed entries)

Header: generated topic stub (spec batch 1, commit 026c3f7). Template: `../00-entry-template.md`. Entry ids: TKP-002, TKP-003, TKP-004. The four stock behaviors (style choices, scope, reset, screen readers) are defined once in `../00-standard-behaviors.md`; ids keep their batch-1 numbers, so gaps are expected.

This file details the TKP block: how source notes are shown in text. Every entry follows the entry template.
This file is one topic from a generated list, not a baselined work item. `../manifest.json` carries its section, type, coverage and disposition; `../README.md` says what the folder is.

### TKP-002 Links

- **Parent / sub-features:** Settings -> Reading -> Citations
- **What it does:** each mark links to its note.
- **Rules and edge cases:**
  1. Back links return to the text, tested.
  2. Tests cover each, tested.
  3. Keyboard use is complete, tested.
  4. Spoken once, tested.
  5. Help text explains, tested.
- **Data:** None.
- **API and events:** Local persistence; no network calls.
- **UI:** None.
- **Repo placement:** Settings -> Reading; references.
- **Dependencies:** , the Settings interface options.
- **Acceptance:**
  - [ ] Links behavior (unit tests).
  - [ ] Links display (UI test).
- **Test plan:** Unit; UI.
- **Sources:** Platform and typography knowledge.
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Mark and links follow the reading direction.

### TKP-003 Numbers

- **Parent / sub-features:** Settings -> Reading -> Citations
- **What it does:** note numbers follow the numeral setting.
- **Rules and edge cases:**
  1. Both digit sets work, tested.
  2. Tests cover each, tested.
  3. Preview shows each, tested.
  4. Superscript is optional, tested.
  5. Help text explains, tested.
- **Data:** None.
- **API and events:** Local persistence; no network calls.
- **UI:** None.
- **Repo placement:** Settings -> Reading; references.
- **Dependencies:** , the Settings interface options.
- **Acceptance:**
  - [ ] Numbers behavior (unit tests).
  - [ ] Numbers display (UI test).
- **Test plan:** Unit; UI.
- **Sources:** Platform and typography knowledge.
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Digits follow the numeral setting.

### TKP-004 Print

- **Parent / sub-features:** Settings -> Reading -> Citations
- **What it does:** notes print with the text.
- **Rules and edge cases:**
  1. Footnotes print at the page end, tested.
  2. The list prints at the end, tested.
  3. Tests cover each, tested.
  4. Preview shows each, tested.
  5. Help text explains, tested.
- **Data:** None.
- **API and events:** Local persistence; no network calls.
- **UI:** None.
- **Repo placement:** Settings -> Reading; references.
- **Dependencies:** , the Settings interface options.
- **Acceptance:**
  - [ ] Print behavior (unit tests).
  - [ ] Print display (UI test).
- **Test plan:** Unit; UI.
- **Sources:** Platform and typography knowledge.
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Direction independent.
