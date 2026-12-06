# 13.412 Live announcement politeness (detailed entries)

Header: generated topic stub (spec batch 1, commit 026c3f7). Template: `../00-entry-template.md`. Entry ids: JRX-002, JRX-003, JRX-004. The four stock behaviors (style choices, scope, reset, screen readers) are defined once in `../00-standard-behaviors.md`; ids keep their batch-1 numbers, so gaps are expected.

This file details the JRX block: how screen readers hear updates. Every entry follows the entry template.
This file is one topic from a generated list, not a baselined work item. `../manifest.json` carries its section, type, coverage and disposition; `../README.md` says what the folder is.

### JRX-002 Urgent only

- **Parent / sub-features:** Settings -> Accessibility -> Announcements
- **What it does:** urgent items interrupt, others wait.
- **Rules and edge cases:**
  1. The list of urgent items is stated in text, tested.
  2. Errors are urgent, tested.
  3. Tests cover each, tested.
  4. Preview plays each, tested.
  5. Help text explains, tested.
- **Data:** None.
- **API and events:** Local persistence; no network calls.
- **UI:** None.
- **Repo placement:** Settings -> Accessibility; speech.
- **Dependencies:** , the Settings interface options.
- **Acceptance:**
  - [ ] Urgent only behavior (unit tests).
  - [ ] Urgent only display (UI test).
- **Test plan:** Unit; UI.
- **Sources:** Platform and typography knowledge.
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Text localizes.

### JRX-003 Timers

- **Parent / sub-features:** Settings -> Accessibility -> Announcements
- **What it does:** timers announce at set steps.
- **Rules and edge cases:**
  1. Steps are proposals [unverified], tested.
  2. Exam timers keep their own rule, tested.
  3. Tests cover each, tested.
  4. No per-second speech, tested.
  5. Help text explains, tested.
- **Data:** None.
- **API and events:** Local persistence; no network calls.
- **UI:** None.
- **Repo placement:** Settings -> Accessibility; speech.
- **Dependencies:** , the Settings interface options.
- **Acceptance:**
  - [ ] Timers behavior (unit tests).
  - [ ] Timers display (UI test).
- **Test plan:** Unit; UI.
- **Sources:** Platform and typography knowledge.
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Direction independent.

### JRX-004 Duplicates

- **Parent / sub-features:** Settings -> Accessibility -> Announcements
- **What it does:** the same message is never read twice.
- **Rules and edge cases:**
  1. Repeats are merged, tested.
  2. Tests cover each, tested.
  3. Words localize, tested.
  4. Spoken once, tested.
  5. Help text explains, tested.
- **Data:** None.
- **API and events:** Local persistence; no network calls.
- **UI:** None.
- **Repo placement:** Settings -> Accessibility; speech.
- **Dependencies:** , the Settings interface options.
- **Acceptance:**
  - [ ] Duplicates behavior (unit tests).
  - [ ] Duplicates display (UI test).
- **Test plan:** Unit; UI.
- **Sources:** Platform and typography knowledge.
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Text localizes.
