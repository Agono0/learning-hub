# 13.615 Rating prompt frequency (detailed entries)

Header: generated topic stub (spec batch 1, commit 026c3f7). Template: `../00-entry-template.md`. Entry ids: PJC-002, PJC-003, PJC-004. The four stock behaviors (style choices, scope, reset, screen readers) are defined once in `../00-standard-behaviors.md`; ids keep their batch-1 numbers, so gaps are expected.

This file details the PJC block: how often the app asks for a store rating. Every entry follows the entry template.
This file is one topic from a generated list, not a baselined work item. `../manifest.json` carries its section, type, coverage and disposition; `../README.md` says what the folder is.

### PJC-002 Respect

- **Parent / sub-features:** Settings -> Notifications -> Rating prompt frequency
- **What it does:** asking is never after an error.
- **Rules and edge cases:**
  1. Prompts wait for a calm moment, tested.
  2. Tests cover each, tested.
  3. Tests cover each, tested.
  4. Preview shows each, tested.
  5. Help text explains, tested.
- **Data:** None.
- **API and events:** Local persistence; no network calls.
- **UI:** None.
- **Repo placement:** Settings -> Notifications; prompts.
- **Dependencies:** , the Settings interface options.
- **Acceptance:**
  - [ ] Respect behavior (unit tests).
  - [ ] Respect display (UI test).
- **Test plan:** Unit; UI.
- **Sources:** Platform and typography knowledge.
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Direction independent.

### PJC-003 Control

- **Parent / sub-features:** Settings -> Notifications -> Rating prompt frequency
- **What it does:** one action stops all rating prompts.
- **Rules and edge cases:**
  1. The choice persists, tested.
  2. Tests cover each, tested.
  3. Tests cover each, tested.
  4. Preview shows each, tested.
  5. Help text explains, tested.
- **Data:** None.
- **API and events:** Local persistence; no network calls.
- **UI:** None.
- **Repo placement:** Settings -> Notifications; prompts.
- **Dependencies:** , the Settings interface options.
- **Acceptance:**
  - [ ] Control behavior (unit tests).
  - [ ] Control display (UI test).
- **Test plan:** Unit; UI.
- **Sources:** Platform and typography knowledge.
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Direction independent.

### PJC-004 Honesty

- **Parent / sub-features:** Settings -> Notifications -> Rating prompt frequency
- **What it does:** prompts never promise rewards.
- **Rules and edge cases:**
  1. No incentive wording, tested.
  2. The scope is stated in text, tested.
  3. Tests cover each, tested.
  4. Preview shows each, tested.
  5. Help text explains, tested.
- **Data:** None.
- **API and events:** Local persistence; no network calls.
- **UI:** None.
- **Repo placement:** Settings -> Notifications; prompts.
- **Dependencies:** , the Settings interface options.
- **Acceptance:**
  - [ ] Honesty behavior (unit tests).
  - [ ] Honesty display (UI test).
- **Test plan:** Unit; UI.
- **Sources:** Platform and typography knowledge.
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Direction independent.
