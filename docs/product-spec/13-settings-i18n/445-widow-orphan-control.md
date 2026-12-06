# 13.445 Widow and orphan control (detailed entries)

Header: generated topic stub (spec batch 1, commit 026c3f7). Template: `../00-entry-template.md`. Entry ids: FAS-002, FAS-003, FAS-004. The four stock behaviors (style choices, scope, reset, screen readers) are defined once in `../00-standard-behaviors.md`; ids keep their batch-1 numbers, so gaps are expected.

This file details the FAS block: how paragraphs split across pages. Every entry follows the entry template.
This file is one topic from a generated list, not a baselined work item. `../manifest.json` carries its section, type, coverage and disposition; `../README.md` says what the folder is.

### FAS-002 Print and export

- **Parent / sub-features:** Settings -> Reading -> Paragraph breaks
- **What it does:** paged output follows the choice.
- **Rules and edge cases:**
  1. Print uses the same rule, tested.
  2. Exports state the rule, tested.
  3. Tests cover each, tested.
  4. Preview shows each, tested.
  5. Help text explains, tested.
- **Data:** None.
- **API and events:** Local persistence; no network calls.
- **UI:** None.
- **Repo placement:** Settings -> Reading; layout.
- **Dependencies:** , the Settings interface options.
- **Acceptance:**
  - [ ] Print and export behavior (unit tests).
  - [ ] Print and export display (UI test).
- **Test plan:** Unit; UI.
- **Sources:** Platform and typography knowledge.
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Rule follows the reading direction.

### FAS-003 Short pages

- **Parent / sub-features:** Settings -> Reading -> Paragraph breaks
- **What it does:** short pages are never left empty.
- **Rules and edge cases:**
  1. A limit stops endless pushing, tested.
  2. Tests cover each, tested.
  3. Tests cover each, tested.
  4. Preview shows each, tested.
  5. Help text explains, tested.
- **Data:** None.
- **API and events:** Local persistence; no network calls.
- **UI:** None.
- **Repo placement:** Settings -> Reading; layout.
- **Dependencies:** , the Settings interface options.
- **Acceptance:**
  - [ ] Short pages behavior (unit tests).
  - [ ] Short pages display (UI test).
- **Test plan:** Unit; UI.
- **Sources:** Platform and typography knowledge.
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Rule follows the reading direction.

### FAS-004 Scrolling views

- **Parent / sub-features:** Settings -> Reading -> Paragraph breaks
- **What it does:** scrolling views ignore the setting.
- **Rules and edge cases:**
  1. The note is plain text, tested.
  2. Help text explains scope, tested.
  3. Tests cover each, tested.
  4. Preview shows each, tested.
  5. Help text explains, tested.
- **Data:** None.
- **API and events:** Local persistence; no network calls.
- **UI:** None.
- **Repo placement:** Settings -> Reading; layout.
- **Dependencies:** , the Settings interface options.
- **Acceptance:**
  - [ ] Scrolling views behavior (unit tests).
  - [ ] Scrolling views display (UI test).
- **Test plan:** Unit; UI.
- **Sources:** Platform and typography knowledge.
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Rule follows the reading direction.
