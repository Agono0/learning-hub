# 13.406 Month name style (detailed entries)

Header: generated topic stub (spec batch 1, commit 026c3f7). Template: `../00-entry-template.md`. Entry ids: BPL-002, BPL-003, BPL-004. The four stock behaviors (style choices, scope, reset, screen readers) are defined once in `../00-standard-behaviors.md`; ids keep their batch-1 numbers, so gaps are expected.

This file details the BPL block: how month names are written. Every entry follows the entry template.
This file is one topic from a generated list, not a baselined work item. `../manifest.json` carries its section, type, coverage and disposition; `../README.md` says what the folder is.

### BPL-002 Calendar systems

- **Parent / sub-features:** Settings -> Language -> Month names
- **What it does:** names follow the chosen calendar.
- **Rules and edge cases:**
  1. Gregorian and Hijri names are separate, tested.
  2. Names are proposals [unverified], tested.
  3. Tests cover each, tested.
  4. Preview shows each, tested.
  5. Help text explains, tested.
- **Data:** None.
- **API and events:** Local persistence; no network calls.
- **UI:** None.
- **Repo placement:** Settings -> Language; calendar.
- **Dependencies:** , the Settings interface options.
- **Acceptance:**
  - [ ] Calendar systems behavior (unit tests).
  - [ ] Calendar systems display (UI test).
- **Test plan:** Unit; UI.
- **Sources:** Platform and typography knowledge.
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Text localizes.

### BPL-003 Regional names

- **Parent / sub-features:** Settings -> Language -> Month names
- **What it does:** regional spellings are a choice.
- **Rules and edge cases:**
  1. The choice is the learner's, tested.
  2. Fallback is the standard spelling, tested.
  3. Tests cover each, tested.
  4. Preview shows each, tested.
  5. Help text explains, tested.
- **Data:** None.
- **API and events:** Local persistence; no network calls.
- **UI:** None.
- **Repo placement:** Settings -> Language; calendar.
- **Dependencies:** , the Settings interface options.
- **Acceptance:**
  - [ ] Regional names behavior (unit tests).
  - [ ] Regional names display (UI test).
- **Test plan:** Unit; UI.
- **Sources:** Platform and typography knowledge.
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Spellings follow the locale [unverified].

### BPL-004 Spoken form

- **Parent / sub-features:** Settings -> Language -> Month names
- **What it does:** months are spoken in words.
- **Rules and edge cases:**
  1. Screen readers say the name, tested.
  2. Tests cover each, tested.
  3. No number reading, tested.
  4. Words localize, tested.
  5. Help text explains, tested.
- **Data:** None.
- **API and events:** Local persistence; no network calls.
- **UI:** None.
- **Repo placement:** Settings -> Language; calendar.
- **Dependencies:** , the Settings interface options.
- **Acceptance:**
  - [ ] Spoken form behavior (unit tests).
  - [ ] Spoken form display (UI test).
- **Test plan:** Unit; UI.
- **Sources:** Platform and typography knowledge.
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Text localizes.
