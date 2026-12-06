# 13.465 Link underline offset (detailed entries)

Header: generated topic stub (spec batch 1, commit 026c3f7). Template: `../00-entry-template.md`. Entry ids: DGV-002, DGV-003. The four stock behaviors (style choices, scope, reset, screen readers) are defined once in `../00-standard-behaviors.md`; ids keep their batch-1 numbers, so gaps are expected.

This file details the DGV block: how far an underline sits from the text. Every entry follows the entry template.
This file is one topic from a generated list, not a baselined work item. `../manifest.json` carries its section, type, coverage and disposition; `../README.md` says what the folder is.

### DGV-002 Arabic text

- **Parent / sub-features:** Settings -> Reading -> Link underline offset
- **What it does:** underlines never cross letter marks.
- **Rules and edge cases:**
  1. Marks are tested with each offset, tested.
  2. Line height allows it, tested.
  3. Tests cover each, tested.
  4. Preview shows each, tested.
  5. Help text explains, tested.
- **Data:** None.
- **API and events:** Local persistence; no network calls.
- **UI:** None.
- **Repo placement:** Settings -> Reading; links.
- **Dependencies:** , the Settings interface options.
- **Acceptance:**
  - [ ] Arabic text behavior (unit tests).
  - [ ] Arabic text display (UI test).
- **Test plan:** Unit; UI.
- **Sources:** Platform and typography knowledge.
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Underline suits Arabic letters.

### DGV-003 Descenders

- **Parent / sub-features:** Settings -> Reading -> Link underline offset
- **What it does:** underlines skip descenders where supported.
- **Rules and edge cases:**
  1. Fallback is a plain line [unverified], tested.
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
  - [ ] Descenders behavior (unit tests).
  - [ ] Descenders display (UI test).
- **Test plan:** Unit; UI.
- **Sources:** Platform and typography knowledge.
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Underline suits Arabic letters.
