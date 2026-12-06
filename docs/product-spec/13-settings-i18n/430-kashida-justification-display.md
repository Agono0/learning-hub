# 13.430 Kashida justification display (detailed entries)

Header: generated topic stub (spec batch 1, commit 026c3f7). Template: `../00-entry-template.md`. Entry ids: JYD-002, JYD-003, JYD-004. The four stock behaviors (style choices, scope, reset, screen readers) are defined once in `../00-standard-behaviors.md`; ids keep their batch-1 numbers, so gaps are expected.

This file details the JYD block: how justified Arabic lines are stretched. Every entry follows the entry template.
This file is one topic from a generated list, not a baselined work item. `../manifest.json` carries its section, type, coverage and disposition; `../README.md` says what the folder is.

### JYD-002 Support

- **Parent / sub-features:** Settings -> Language -> Justification
- **What it does:** support depends on the font and platform.
- **Rules and edge cases:**
  1. The note is plain text [unverified], tested.
  2. Fallback is word gaps, tested.
  3. Tests cover each, tested.
  4. Preview shows each, tested.
  5. Help text explains, tested.
- **Data:** None.
- **API and events:** Local persistence; no network calls.
- **UI:** None.
- **Repo placement:** Settings -> Language; text.
- **Dependencies:** , the Settings interface options.
- **Acceptance:**
  - [ ] Support behavior (unit tests).
  - [ ] Support display (UI test).
- **Test plan:** Unit; UI.
- **Sources:** Platform and typography knowledge.
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Extension follows the font rules [unverified].

### JYD-003 Copy and search

- **Parent / sub-features:** Settings -> Language -> Justification
- **What it does:** stretching never changes the text.
- **Rules and edge cases:**
  1. Copy gives the plain text, tested.
  2. Search matches plain letters, tested.
  3. Tests cover each, tested.
  4. Screen readers hear the plain text, tested.
  5. Help text explains, tested.
- **Data:** None.
- **API and events:** Local persistence; no network calls.
- **UI:** None.
- **Repo placement:** Settings -> Language; text.
- **Dependencies:** , the Settings interface options.
- **Acceptance:**
  - [ ] Copy and search behavior (unit tests).
  - [ ] Copy and search display (UI test).
- **Test plan:** Unit; UI.
- **Sources:** Platform and typography knowledge.
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Text stays as typed.

### JYD-004 Narrow columns

- **Parent / sub-features:** Settings -> Language -> Justification
- **What it does:** narrow columns avoid stretching.
- **Rules and edge cases:**
  1. Left or start alignment is used, tested.
  2. The rule is stated in text, tested.
  3. Tests cover each, tested.
  4. Preview shows each, tested.
  5. Help text explains, tested.
- **Data:** None.
- **API and events:** Local persistence; no network calls.
- **UI:** None.
- **Repo placement:** Settings -> Language; text.
- **Dependencies:** , the Settings interface options.
- **Acceptance:**
  - [ ] Narrow columns behavior (unit tests).
  - [ ] Narrow columns display (UI test).
- **Test plan:** Unit; UI.
- **Sources:** Platform and typography knowledge.
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Alignment follows the reading direction.
