# 13.1383 Swipe action onboarding note (detailed entries)

Header: generated topic stub (spec batch 1, commit 026c3f7). Template: `../00-entry-template.md`. Entry ids: ZAJ-002. The four stock behaviors (style choices, scope, reset, screen readers) are defined once in `../00-standard-behaviors.md`; ids keep their batch-1 numbers, so gaps are expected.

This file details the ZAJ block: whether a first use note shows. Every entry follows the entry template.
This file is one topic from a generated list, not a baselined work item. `../manifest.json` carries its section, type, coverage and disposition; `../README.md` says what the folder is.

### ZAJ-002 Honesty

- **Parent / sub-features:** Settings -> Interface -> Swipe action onboarding note
- **What it does:** the note is shown once.
- **Rules and edge cases:**
  1. Dismiss is one action, tested.
  2. Labels localize, tested.
  3. Tests cover each, tested.
  4. Preview shows each, tested.
  5. Help text explains, tested.
- **Data:** None.
- **API and events:** Local persistence; no network calls.
- **UI:** None.
- **Repo placement:** Settings -> Interface; display.
- **Dependencies:** , the Settings interface options.
- **Acceptance:**
  - [ ] Honesty behavior (unit tests).
  - [ ] Honesty display (UI test).
- **Test plan:** Unit; UI.
- **Sources:** Platform and typography knowledge.
- **Baseline:** not building. Reason: the only surface that swipes is the reader (`apps/web/src/components/reading/ReaderBook.tsx`, `FixedLayoutSpread.tsx`), which the reading section owns, and no first-use note for a swipe exists there to switch off. A setting with no note behind it would be a dead toggle. Revisit when the reading section adds the note.
- **Arabic and RTL:** Direction independent.
