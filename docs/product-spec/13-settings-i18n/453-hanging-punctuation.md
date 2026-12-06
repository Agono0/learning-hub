# 13.453 Hanging punctuation (detailed entries)

Header: generated topic stub (spec batch 1, commit 026c3f7). Template: `../00-entry-template.md`. Entry ids: PJA-002, PJA-003, PJA-004. The four stock behaviors (style choices, scope, reset, screen readers) are defined once in `../00-standard-behaviors.md`; ids keep their batch-1 numbers, so gaps are expected.

This file details the PJA block: whether opening marks hang in the margin. Every entry follows the entry template.
This file is one topic from a generated list, not a baselined work item. `../manifest.json` carries its section, type, coverage and disposition; `../README.md` says what the folder is.

### PJA-002 Support

- **Parent / sub-features:** Settings -> Reading -> Hanging punctuation
- **What it does:** support depends on the engine.
- **Rules and edge cases:**
  1. Fallback is inside the line [unverified], tested.
  2. The note is plain text, tested.
  3. Tests cover each, tested.
  4. Preview shows each, tested.
  5. Help text explains, tested.
- **Data:** None.
- **API and events:** Local persistence; no network calls.
- **UI:** None.
- **Repo placement:** Settings -> Reading; text.
- **Dependencies:** , the Settings interface options.
- **Acceptance:**
  - [ ] Support behavior (unit tests).
  - [ ] Support display (UI test).
- **Test plan:** Unit; UI.
- **Sources:** Platform and typography knowledge.
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Marks hang on the reading start side.

### PJA-003 Arabic text

- **Parent / sub-features:** Settings -> Reading -> Hanging punctuation
- **What it does:** Arabic marks follow their own rules.
- **Rules and edge cases:**
  1. Quotes and brackets are tested, tested.
  2. Mirroring is checked, tested.
  3. Tests cover each, tested.
  4. Preview shows each, tested.
  5. Help text explains, tested.
- **Data:** None.
- **API and events:** Local persistence; no network calls.
- **UI:** None.
- **Repo placement:** Settings -> Reading; text.
- **Dependencies:** , the Settings interface options.
- **Acceptance:**
  - [ ] Arabic text behavior (unit tests).
  - [ ] Arabic text display (UI test).
- **Test plan:** Unit; UI.
- **Sources:** Platform and typography knowledge.
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Marks hang on the reading start side.

### PJA-004 Copy

- **Parent / sub-features:** Settings -> Reading -> Hanging punctuation
- **What it does:** hanging changes nothing in the text.
- **Rules and edge cases:**
  1. Copy gives plain text, tested.
  2. Search is unchanged, tested.
  3. Tests cover each, tested.
  4. Preview shows each, tested.
  5. Help text explains, tested.
- **Data:** None.
- **API and events:** Local persistence; no network calls.
- **UI:** None.
- **Repo placement:** Settings -> Reading; text.
- **Dependencies:** , the Settings interface options.
- **Acceptance:**
  - [ ] Copy behavior (unit tests).
  - [ ] Copy display (UI test).
- **Test plan:** Unit; UI.
- **Sources:** Platform and typography knowledge.
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Marks hang on the reading start side.
