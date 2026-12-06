# 13.312 Form error summary (detailed entries)

Header: generated topic stub (spec batch 1, commit 026c3f7). Template: `../00-entry-template.md`. Entry ids: RKM-002, RKM-003, RKM-004. The four stock behaviors (style choices, scope, reset, screen readers) are defined once in `../00-standard-behaviors.md`; ids keep their batch-1 numbers, so gaps are expected.

This file details the RKM block: how form mistakes are listed. Every entry follows the entry template.
This file is one topic from a generated list, not a baselined work item. `../manifest.json` carries its section, type, coverage and disposition; `../README.md` says what the folder is.

### RKM-002 Summary links

- **Parent / sub-features:** Settings -> Interface -> Form errors
- **What it does:** each summary item links to its field.
- **Rules and edge cases:**
  1. Links move focus, tested.
  2. Text names the field and the problem, tested.
  3. Count is spoken, tested.
  4. Tests cover each, tested.
  5. The summary never auto-hides, tested.
- **Data:** None.
- **API and events:** Local persistence; no network calls.
- **UI:** None.
- **Repo placement:** Settings -> Interface; forms.
- **Dependencies:** , the Settings interface options.
- **Acceptance:**
  - [ ] Summary links behavior (unit tests).
  - [ ] Summary links display (UI test).
- **Test plan:** Unit; UI.
- **Sources:** Platform and typography knowledge.
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Text localizes.

### RKM-003 Error wording

- **Parent / sub-features:** Settings -> Interface -> Form errors
- **What it does:** error text is plain.
- **Rules and edge cases:**
  1. Text says what to fix, tested.
  2. Text localizes, tested.
  3. Color is not the only cue, tested.
  4. Tests cover each, tested.
  5. No blame wording, tested.
- **Data:** None.
- **API and events:** Local persistence; no network calls.
- **UI:** None.
- **Repo placement:** Settings -> Interface; forms.
- **Dependencies:** , the Settings interface options.
- **Acceptance:**
  - [ ] Error wording behavior (unit tests).
  - [ ] Error wording display (UI test).
- **Test plan:** Unit; UI.
- **Sources:** Platform and typography knowledge.
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Text localizes.

### RKM-004 Error focus

- **Parent / sub-features:** Settings -> Interface -> Form errors
- **What it does:** focus moves to the summary on submit.
- **Rules and edge cases:**
  1. Focus lands on the summary, tested.
  2. Screen readers hear the count, tested.
  3. Tests cover each, tested.
  4. Fixing an item removes it, tested.
  5. Help text explains, tested.
- **Data:** None.
- **API and events:** Local persistence; no network calls.
- **UI:** None.
- **Repo placement:** Settings -> Interface; forms.
- **Dependencies:** , the Settings interface options.
- **Acceptance:**
  - [ ] Error focus behavior (unit tests).
  - [ ] Error focus display (UI test).
- **Test plan:** Unit; UI.
- **Sources:** Platform and typography knowledge.
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Direction independent.
