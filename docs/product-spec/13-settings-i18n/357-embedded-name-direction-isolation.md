# 13.357 Embedded name direction isolation (detailed entries)

Header: generated topic stub (spec batch 1, commit 026c3f7). Template: `../00-entry-template.md`. Entry ids: KDS-002, KDS-003. The four stock behaviors (style choices, scope, reset, screen readers) are defined once in `../00-standard-behaviors.md`; ids keep their batch-1 numbers, so gaps are expected.

This file details the KDS block: how Latin names inside Arabic text keep their order. Every entry follows the entry template.
This file is one topic from a generated list, not a baselined work item. `../manifest.json` carries its section, type, coverage and disposition; `../README.md` says what the folder is.

### KDS-002 Isolation rule

- **Parent / sub-features:** Settings -> Language -> Mixed text
- **What it does:** names keep their own order inside a sentence.
- **Rules and edge cases:**
  1. Isolation follows the Unicode rules [unverified], tested.
  2. Punctuation stays outside the name, tested.
  3. Tests cover each, tested.
  4. Numbers keep their order, tested.
  5. Preview shows each, tested.
- **Data:** None.
- **API and events:** Local persistence; no network calls.
- **UI:** None.
- **Repo placement:** Settings -> Language; direction.
- **Dependencies:** , the Settings interface options.
- **Acceptance:**
  - [ ] Isolation rule behavior (unit tests).
  - [ ] Isolation rule display (UI test).
- **Test plan:** Unit; UI.
- **Sources:** Platform and typography knowledge.
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Isolation is the point of this entry.

### KDS-003 Copy and paste

- **Parent / sub-features:** Settings -> Language -> Mixed text
- **What it does:** copied text keeps its marks.
- **Rules and edge cases:**
  1. Marks are kept on copy, tested.
  2. Paste is not altered, tested.
  3. Tests cover each, tested.
  4. Exports keep the order, tested.
  5. Help text explains, tested.
- **Data:** None.
- **API and events:** Local persistence; no network calls.
- **UI:** None.
- **Repo placement:** Settings -> Language; direction.
- **Dependencies:** , the Settings interface options.
- **Acceptance:**
  - [ ] Copy and paste behavior (unit tests).
  - [ ] Copy and paste display (UI test).
- **Test plan:** Unit; UI.
- **Sources:** Platform and typography knowledge.
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Marks are kept.
