# 13.432 First line indent (detailed entries)

Header: generated topic stub (spec batch 1, commit 026c3f7). Template: `../00-entry-template.md`. Entry ids: LBG-002, LBG-003, LBG-004. The four stock behaviors (style choices, scope, reset, screen readers) are defined once in `../00-standard-behaviors.md`; ids keep their batch-1 numbers, so gaps are expected.

This file details the LBG block: whether paragraphs start with an indent. Every entry follows the entry template.
This file is one topic from a generated list, not a baselined work item. `../manifest.json` carries its section, type, coverage and disposition; `../README.md` says what the folder is.

### LBG-002 Direction

- **Parent / sub-features:** Settings -> Reading -> Paragraph indent
- **What it does:** the indent sits on the reading start side.
- **Rules and edge cases:**
  1. Side mirrors, tested.
  2. Tests cover each, tested.
  3. Preview shows each, tested.
  4. Lists and quotes keep their own indent, tested.
  5. Help text explains, tested.
- **Data:** None.
- **API and events:** Local persistence; no network calls.
- **UI:** None.
- **Repo placement:** Settings -> Reading; text.
- **Dependencies:** , the Settings interface options.
- **Acceptance:**
  - [ ] Direction behavior (unit tests).
  - [ ] Direction display (UI test).
- **Test plan:** Unit; UI.
- **Sources:** Platform and typography knowledge.
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Side mirrors.

### LBG-003 Spacing link

- **Parent / sub-features:** Settings -> Reading -> Paragraph indent
- **What it does:** indent and paragraph spacing do not stack.
- **Rules and edge cases:**
  1. An indent turns spacing down, tested.
  2. The rule is stated in text, tested.
  3. Tests cover each, tested.
  4. Preview shows each, tested.
  5. Help text explains, tested.
- **Data:** None.
- **API and events:** Local persistence; no network calls.
- **UI:** None.
- **Repo placement:** Settings -> Reading; text.
- **Dependencies:** , the Settings interface options.
- **Acceptance:**
  - [ ] Spacing link behavior (unit tests).
  - [ ] Spacing link display (UI test).
- **Test plan:** Unit; UI.
- **Sources:** Platform and typography knowledge.
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Direction independent.

### LBG-004 Headings

- **Parent / sub-features:** Settings -> Reading -> Paragraph indent
- **What it does:** headings never indent.
- **Rules and edge cases:**
  1. Only body paragraphs indent, tested.
  2. Tests cover each, tested.
  3. Preview shows each, tested.
  4. Quotes keep their style, tested.
  5. Help text explains, tested.
- **Data:** None.
- **API and events:** Local persistence; no network calls.
- **UI:** None.
- **Repo placement:** Settings -> Reading; text.
- **Dependencies:** , the Settings interface options.
- **Acceptance:**
  - [ ] Headings behavior (unit tests).
  - [ ] Headings display (UI test).
- **Test plan:** Unit; UI.
- **Sources:** Platform and typography knowledge.
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Direction independent.
