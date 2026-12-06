# 13.494 Idle timeout prompt (detailed entries)

Header: generated topic stub (spec batch 1, commit 026c3f7). Template: `../00-entry-template.md`. Entry ids: VBC-002, VBC-003. The four stock behaviors (style choices, scope, reset, screen readers) are defined once in `../00-standard-behaviors.md`; ids keep their batch-1 numbers, so gaps are expected.

This file details the VBC block: how a still session warns before signing out. Every entry follows the entry template.
This file is one topic from a generated list, not a baselined work item. `../manifest.json` carries its section, type, coverage and disposition; `../README.md` says what the folder is.

### VBC-002 Warning

- **Parent / sub-features:** Settings -> Security -> Idle timeout prompt
- **What it does:** a warning always comes before sign out.
- **Rules and edge cases:**
  1. The countdown is readable, tested.
  2. Tests cover each, tested.
  3. Tests cover each, tested.
  4. Preview shows each, tested.
  5. Help text explains, tested.
- **Data:** None.
- **API and events:** Local persistence; no network calls.
- **UI:** None.
- **Repo placement:** Settings -> Security; sessions.
- **Dependencies:** , the Settings interface options.
- **Acceptance:**
  - [ ] Warning behavior (unit tests).
  - [ ] Warning display (UI test).
- **Test plan:** Unit; UI.
- **Sources:** Platform and typography knowledge.
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Text follows the reading direction.

### VBC-003 Extension

- **Parent / sub-features:** Settings -> Security -> Idle timeout prompt
- **What it does:** one action keeps the session.
- **Rules and edge cases:**
  1. Keyboard use is complete, tested.
  2. Screen readers hear the warning, tested.
  3. Tests cover each, tested.
  4. Preview shows each, tested.
  5. Help text explains, tested.
- **Data:** None.
- **API and events:** Local persistence; no network calls.
- **UI:** None.
- **Repo placement:** Settings -> Security; sessions.
- **Dependencies:** , the Settings interface options.
- **Acceptance:**
  - [ ] Extension behavior (unit tests).
  - [ ] Extension display (UI test).
- **Test plan:** Unit; UI.
- **Sources:** Platform and typography knowledge.
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Text follows the reading direction.
