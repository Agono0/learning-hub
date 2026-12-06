# 13.451 Balanced heading wrap (detailed entries)

Header: generated topic stub (spec batch 1, commit 026c3f7). Template: `../00-entry-template.md`. Entry ids: MGY-002, MGY-003, MGY-004. The four stock behaviors (style choices, scope, reset, screen readers) are defined once in `../00-standard-behaviors.md`; ids keep their batch-1 numbers, so gaps are expected.

This file details the MGY block: how long headings break across lines. Every entry follows the entry template.
This file is one topic from a generated list, not a baselined work item. `../manifest.json` carries its section, type, coverage and disposition; `../README.md` says what the folder is.

### MGY-002 Short lines

- **Parent / sub-features:** Settings -> Reading -> Heading wrap
- **What it does:** no single word is left alone when avoidable.
- **Rules and edge cases:**
  1. Balance never adds blank lines, tested.
  2. Tests cover long titles, tested.
  3. Tests cover each, tested.
  4. Preview shows each, tested.
  5. Help text explains, tested.
- **Data:** None.
- **API and events:** Local persistence; no network calls.
- **UI:** None.
- **Repo placement:** Settings -> Reading; headings.
- **Dependencies:** , the Settings interface options.
- **Acceptance:**
  - [ ] Short lines behavior (unit tests).
  - [ ] Short lines display (UI test).
- **Test plan:** Unit; UI.
- **Sources:** Platform and typography knowledge.
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Breaks follow the reading direction.

### MGY-003 Arabic text

- **Parent / sub-features:** Settings -> Reading -> Heading wrap
- **What it does:** Arabic words are not split.
- **Rules and edge cases:**
  1. Breaks happen at spaces only, tested.
  2. Joins stay intact, tested.
  3. Tests cover each, tested.
  4. Preview shows each, tested.
  5. Help text explains, tested.
- **Data:** None.
- **API and events:** Local persistence; no network calls.
- **UI:** None.
- **Repo placement:** Settings -> Reading; headings.
- **Dependencies:** , the Settings interface options.
- **Acceptance:**
  - [ ] Arabic text behavior (unit tests).
  - [ ] Arabic text display (UI test).
- **Test plan:** Unit; UI.
- **Sources:** Platform and typography knowledge.
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Breaks follow the reading direction.

### MGY-004 Fallback

- **Parent / sub-features:** Settings -> Reading -> Heading wrap
- **What it does:** engines without balance wrap normally.
- **Rules and edge cases:**
  1. The note is plain text [unverified], tested.
  2. Tests cover the fallback, tested.
  3. Tests cover each, tested.
  4. Preview shows each, tested.
  5. Help text explains, tested.
- **Data:** None.
- **API and events:** Local persistence; no network calls.
- **UI:** None.
- **Repo placement:** Settings -> Reading; headings.
- **Dependencies:** , the Settings interface options.
- **Acceptance:**
  - [ ] Fallback behavior (unit tests).
  - [ ] Fallback display (UI test).
- **Test plan:** Unit; UI.
- **Sources:** Platform and typography knowledge.
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Breaks follow the reading direction.
