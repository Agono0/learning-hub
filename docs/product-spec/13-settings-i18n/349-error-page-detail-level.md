# 13.349 Error page detail level (detailed entries)

Header: generated topic stub (spec batch 1, commit 026c3f7). Template: `../00-entry-template.md`. Entry ids: MQX-002, MQX-003, MQX-004. The four stock behaviors (style choices, scope, reset, screen readers) are defined once in `../00-standard-behaviors.md`; ids keep their batch-1 numbers, so gaps are expected.

This file details the MQX block: how much detail an error page gives. Every entry follows the entry template.
This file is one topic from a generated list, not a baselined work item. `../manifest.json` carries its section, type, coverage and disposition; `../README.md` says what the folder is.

### MQX-002 Plain wording

- **Parent / sub-features:** Settings -> Interface -> Error pages
- **What it does:** the message says what to do.
- **Rules and edge cases:**
  1. Text is short, tested.
  2. Text localizes, tested.
  3. Tests cover each, tested.
  4. Retry is a labeled button, tested.
  5. No blame wording, tested.
- **Data:** None.
- **API and events:** Local persistence; no network calls.
- **UI:** None.
- **Repo placement:** Settings -> Interface; feedback.
- **Dependencies:** , the Settings interface options.
- **Acceptance:**
  - [ ] Plain wording behavior (unit tests).
  - [ ] Plain wording display (UI test).
- **Test plan:** Unit; UI.
- **Sources:** Platform and typography knowledge.
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Text localizes.

### MQX-003 Technical detail

- **Parent / sub-features:** Settings -> Interface -> Error pages
- **What it does:** technical detail is on request.
- **Rules and edge cases:**
  1. A details control reveals it, tested.
  2. Details hold no personal data, tested.
  3. Tests cover each, tested.
  4. Copy is offered, tested.
  5. Help text explains, tested.
- **Data:** None.
- **API and events:** Local persistence; no network calls.
- **UI:** None.
- **Repo placement:** Settings -> Interface; feedback.
- **Dependencies:** , the Settings interface options.
- **Acceptance:**
  - [ ] Technical detail behavior (unit tests).
  - [ ] Technical detail display (UI test).
- **Test plan:** Unit; UI.
- **Sources:** Platform and typography knowledge.
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Direction independent.

### MQX-004 Error focus

- **Parent / sub-features:** Settings -> Interface -> Error pages
- **What it does:** focus lands on the message.
- **Rules and edge cases:**
  1. Screen readers hear it once, tested.
  2. Focus is kept after retry, tested.
  3. Tests cover each, tested.
  4. Back works, tested.
  5. Help text explains, tested.
- **Data:** None.
- **API and events:** Local persistence; no network calls.
- **UI:** None.
- **Repo placement:** Settings -> Interface; feedback.
- **Dependencies:** , the Settings interface options.
- **Acceptance:**
  - [ ] Error focus behavior (unit tests).
  - [ ] Error focus display (UI test).
- **Test plan:** Unit; UI.
- **Sources:** Platform and typography knowledge.
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Direction independent.
