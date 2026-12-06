# 13.837 Reminder repeat rule (detailed entries)

Header: generated topic stub (spec batch 1, commit 026c3f7). Template: `../00-entry-template.md`. Entry ids: ISZ-002. The four stock behaviors (style choices, scope, reset, screen readers) are defined once in `../00-standard-behaviors.md`; ids keep their batch-1 numbers, so gaps are expected.

This file details the ISZ block: how often a missed reminder repeats. Every entry follows the entry template.
This file is one topic from a generated list, not a baselined work item. `../manifest.json` carries its section, type, coverage and disposition; `../README.md` says what the folder is.

### ISZ-002 Calm

- **Parent / sub-features:** Settings -> Notifications -> Reminder repeat rule
- **What it does:** repeats stop after a limit.
- **Rules and edge cases:**
  1. The limit is stated in text, tested.
  2. Tests cover each, tested.
  3. Tests cover each, tested.
  4. Preview shows each, tested.
  5. Help text explains, tested.
- **Data:** None.
- **API and events:** Local persistence; no network calls.
- **UI:** None.
- **Repo placement:** Settings -> Notifications; reminders.
- **Dependencies:** , the Settings interface options.
- **Acceptance:**
  - [ ] Calm behavior (unit tests).
  - [ ] Calm display (UI test).
- **Test plan:** Unit; UI.
- **Sources:** Platform and typography knowledge.
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Direction independent.
