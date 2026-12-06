# 13.333 Copy button feedback (detailed entries)

Header: generated topic stub (spec batch 1, commit 026c3f7). Template: `../00-entry-template.md`. Entry ids: SJV-002, SJV-003, SJV-004. The four stock behaviors (style choices, scope, reset, screen readers) are defined once in `../00-standard-behaviors.md`; ids keep their batch-1 numbers, so gaps are expected.

This file details the SJV block: how copy buttons confirm. Every entry follows the entry template.
This file is one topic from a generated list, not a baselined work item. `../manifest.json` carries its section, type, coverage and disposition; `../README.md` says what the folder is.

### SJV-002 Spoken confirmation

- **Parent / sub-features:** Settings -> Interface -> Copy buttons
- **What it does:** screen readers hear the result.
- **Rules and edge cases:**
  1. Result is announced once, tested.
  2. Failure is announced, tested.
  3. Tests cover each, tested.
  4. Text localizes, tested.
  5. No sound is the only cue, tested.
- **Data:** None.
- **API and events:** Local persistence; no network calls.
- **UI:** None.
- **Repo placement:** Settings -> Interface; feedback.
- **Dependencies:** , the Settings interface options.
- **Acceptance:**
  - [ ] Spoken confirmation behavior (unit tests).
  - [ ] Spoken confirmation display (UI test).
- **Test plan:** Unit; UI.
- **Sources:** Platform and typography knowledge.
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Text localizes.

### SJV-003 Copy failure

- **Parent / sub-features:** Settings -> Interface -> Copy buttons
- **What it does:** failure explains what to do.
- **Rules and edge cases:**
  1. Text is plain, tested.
  2. A select-all fallback is offered, tested.
  3. Tests cover each, tested.
  4. Focus is kept, tested.
  5. No data is lost, tested.
- **Data:** None.
- **API and events:** Local persistence; no network calls.
- **UI:** None.
- **Repo placement:** Settings -> Interface; feedback.
- **Dependencies:** , the Settings interface options.
- **Acceptance:**
  - [ ] Copy failure behavior (unit tests).
  - [ ] Copy failure display (UI test).
- **Test plan:** Unit; UI.
- **Sources:** Platform and typography knowledge.
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Text localizes.

### SJV-004 Copy keyboard use

- **Parent / sub-features:** Settings -> Interface -> Copy buttons
- **What it does:** copy buttons work by keyboard.
- **Rules and edge cases:**
  1. Enter and Space copy, tested.
  2. Focus ring is visible, tested.
  3. Tests cover each key, tested.
  4. Label names what is copied, tested.
  5. Tab order is logical, tested.
- **Data:** None.
- **API and events:** Local persistence; no network calls.
- **UI:** None.
- **Repo placement:** Settings -> Interface; feedback.
- **Dependencies:** , the Settings interface options.
- **Acceptance:**
  - [ ] Copy keyboard use behavior (unit tests).
  - [ ] Copy keyboard use display (UI test).
- **Test plan:** Unit; UI.
- **Sources:** Platform and typography knowledge.
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Tab order follows the reading direction.
