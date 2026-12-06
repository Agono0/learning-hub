# 13.442 Code line numbers (detailed entries)

Header: generated topic stub (spec batch 1, commit 026c3f7). Template: `../00-entry-template.md`. Entry ids: CWP-002, CWP-004. The four stock behaviors (style choices, scope, reset, screen readers) are defined once in `../00-standard-behaviors.md`; ids keep their batch-1 numbers, so gaps are expected.

This file details the CWP block: whether code blocks show line numbers. Every entry follows the entry template.
This file is one topic from a generated list, not a baselined work item. `../manifest.json` carries its section, type, coverage and disposition; `../README.md` says what the folder is.

### CWP-002 Copying

- **Parent / sub-features:** Settings -> Reading -> Code line numbers
- **What it does:** numbers are never copied with the text.
- **Rules and edge cases:**
  1. Selection skips the number column, tested.
  2. Copy gives plain lines, tested.
  3. Tests cover each, tested.
  4. Preview shows each, tested.
  5. Help text explains, tested.
- **Data:** None.
- **API and events:** Local persistence; no network calls.
- **UI:** None.
- **Repo placement:** Settings -> Reading; code.
- **Dependencies:** , the Settings interface options.
- **Acceptance:**
  - [ ] Copying behavior (unit tests).
  - [ ] Copying display (UI test).
- **Test plan:** Unit; UI.
- **Sources:** Platform and typography knowledge.
- **Baseline:** [ ] not built.
- **Arabic and RTL:** The number column sits on the start side of the block.

### CWP-004 Wrapped lines

- **Parent / sub-features:** Settings -> Reading -> Code line numbers
- **What it does:** a wrapped line keeps one number.
- **Rules and edge cases:**
  1. Continuation lines show no number, tested.
  2. Numbers use the numeral setting, tested.
  3. Tests cover each, tested.
  4. Preview shows each, tested.
  5. Help text explains, tested.
- **Data:** None.
- **API and events:** Local persistence; no network calls.
- **UI:** None.
- **Repo placement:** Settings -> Reading; code.
- **Dependencies:** , the Settings interface options.
- **Acceptance:**
  - [ ] Wrapped lines behavior (unit tests).
  - [ ] Wrapped lines display (UI test).
- **Test plan:** Unit; UI.
- **Sources:** Platform and typography knowledge.
- **Baseline:** [ ] not built.
- **Arabic and RTL:** The number column sits on the start side of the block.
