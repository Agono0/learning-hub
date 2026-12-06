# 13.348 Empty search result text (detailed entries)

Header: generated topic stub (spec batch 1, commit 026c3f7). Template: `../00-entry-template.md`. Entry ids: LPW-002, LPW-003, LPW-004. The four stock behaviors (style choices, scope, reset, screen readers) are defined once in `../00-standard-behaviors.md`; ids keep their batch-1 numbers, so gaps are expected.

This file details the LPW block: what shows when a search finds nothing. Every entry follows the entry template.
This file is one topic from a generated list, not a baselined work item. `../manifest.json` carries its section, type, coverage and disposition; `../README.md` says what the folder is.

### LPW-002 Message wording

- **Parent / sub-features:** Settings -> Interface -> Search results
- **What it does:** wording is plain.
- **Rules and edge cases:**
  1. Text says nothing matched, tested.
  2. Text shows the query, tested.
  3. Text localizes, tested.
  4. Tests cover each, tested.
  5. No blame wording, tested.
- **Data:** None.
- **API and events:** Local persistence; no network calls.
- **UI:** None.
- **Repo placement:** Settings -> Interface; search.
- **Dependencies:** , the Settings interface options.
- **Acceptance:**
  - [ ] Message wording behavior (unit tests).
  - [ ] Message wording display (UI test).
- **Test plan:** Unit; UI.
- **Sources:** Platform and typography knowledge.
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Text localizes.

### LPW-003 Spelling help

- **Parent / sub-features:** Settings -> Interface -> Search results
- **What it does:** a spelling hint is optional.
- **Rules and edge cases:**
  1. Arabic spelling variants are tried first [unverified], tested.
  2. The hint is text, tested.
  3. Tests cover each, tested.
  4. It can be turned off, tested.
  5. Help text explains, tested.
- **Data:** None.
- **API and events:** Local persistence; no network calls.
- **UI:** None.
- **Repo placement:** Settings -> Interface; search.
- **Dependencies:** , the Settings interface options.
- **Acceptance:**
  - [ ] Spelling help behavior (unit tests).
  - [ ] Spelling help display (UI test).
- **Test plan:** Unit; UI.
- **Sources:** Platform and typography knowledge.
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Variants follow the platform rules.

### LPW-004 Next steps

- **Parent / sub-features:** Settings -> Interface -> Search results
- **What it does:** next steps are actions, not decoration.
- **Rules and edge cases:**
  1. Clear filters is a button, tested.
  2. Focus lands on the message, tested.
  3. Tests cover each, tested.
  4. Screen readers hear it once, tested.
  5. Help text explains, tested.
- **Data:** None.
- **API and events:** Local persistence; no network calls.
- **UI:** None.
- **Repo placement:** Settings -> Interface; search.
- **Dependencies:** , the Settings interface options.
- **Acceptance:**
  - [ ] Next steps behavior (unit tests).
  - [ ] Next steps display (UI test).
- **Test plan:** Unit; UI.
- **Sources:** Platform and typography knowledge.
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Label localizes.
