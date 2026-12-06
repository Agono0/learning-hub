# 13.875 Note edit timestamp display (detailed entries)

Header: generated topic stub (spec batch 1, commit 026c3f7). Template: `../00-entry-template.md`. Entry ids: YHV-002. The four stock behaviors (style choices, scope, reset, screen readers) are defined once in `../00-standard-behaviors.md`; ids keep their batch-1 numbers, so gaps are expected.

This file details the YHV block: whether notes show when they were last edited. Every entry follows the entry template.
This file is one topic from a generated list, not a baselined work item. `../manifest.json` carries its section, type, coverage and disposition; `../README.md` says what the folder is.

### YHV-002 Calendars

- **Parent / sub-features:** Settings -> Library -> Note edit timestamp display
- **What it does:** dates follow the calendar setting.
- **Rules and edge cases:**
  1. Both calendars are tested, tested.
  2. Tests cover each, tested.
  3. Tests cover each, tested.
  4. Preview shows each, tested.
  5. Help text explains, tested.
- **Data:** None.
- **API and events:** Local persistence; no network calls.
- **UI:** None.
- **Repo placement:** Settings -> Library; notes.
- **Dependencies:** , the Settings interface options.
- **Acceptance:**
  - [ ] Calendars behavior (unit tests).
  - [ ] Calendars display (UI test).
- **Test plan:** Unit; UI.
- **Sources:** Platform and typography knowledge.
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Times keep their own direction.
