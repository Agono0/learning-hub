# 13.389 Scroll to top on navigation (detailed entries)

Header: generated topic stub (spec batch 1, commit 026c3f7). Template: `../00-entry-template.md`. Entry ids: FLN-002, FLN-003, FLN-004. The four stock behaviors (style choices, scope, reset, screen readers) are defined once in `../00-standard-behaviors.md`; ids keep their batch-1 numbers, so gaps are expected.

This file details the FLN block: where the view starts after opening a page. Every entry follows the entry template.
This file is one topic from a generated list, not a baselined work item. `../manifest.json` carries its section, type, coverage and disposition; `../README.md` says what the folder is.

### FLN-002 Skip links

- **Parent / sub-features:** Settings -> Interface -> New pages
- **What it does:** a skip link reaches the content.
- **Rules and edge cases:**
  1. Skip link is the first focus stop, tested.
  2. Its text localizes, tested.
  3. Tests cover each, tested.
  4. It is visible on focus, tested.
  5. Help text explains, tested.
- **Data:** None.
- **API and events:** Local persistence; no network calls.
- **UI:** None.
- **Repo placement:** Settings -> Interface; navigation.
- **Dependencies:** , the Settings interface options.
- **Acceptance:**
  - [ ] Skip links behavior (unit tests).
  - [ ] Skip links display (UI test).
- **Test plan:** Unit; UI.
- **Sources:** Platform and typography knowledge.
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Text localizes.

### FLN-003 Back and forward

- **Parent / sub-features:** Settings -> Interface -> New pages
- **What it does:** returning restores the place.
- **Rules and edge cases:**
  1. Place is kept per page, tested.
  2. Forms keep typed text, tested.
  3. Tests cover each, tested.
  4. Preview shows each, tested.
  5. Help text explains, tested.
- **Data:** None.
- **API and events:** Local persistence; no network calls.
- **UI:** None.
- **Repo placement:** Settings -> Interface; navigation.
- **Dependencies:** , the Settings interface options.
- **Acceptance:**
  - [ ] Back and forward behavior (unit tests).
  - [ ] Back and forward display (UI test).
- **Test plan:** Unit; UI.
- **Sources:** Platform and typography knowledge.
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Direction independent.

### FLN-004 Announcements

- **Parent / sub-features:** Settings -> Interface -> New pages
- **What it does:** page changes are announced once.
- **Rules and edge cases:**
  1. The title is spoken, tested.
  2. No duplicate speech, tested.
  3. Tests cover each, tested.
  4. Focus follows the choice, tested.
  5. Help text explains, tested.
- **Data:** None.
- **API and events:** Local persistence; no network calls.
- **UI:** None.
- **Repo placement:** Settings -> Interface; navigation.
- **Dependencies:** , the Settings interface options.
- **Acceptance:**
  - [ ] Announcements behavior (unit tests).
  - [ ] Announcements display (UI test).
- **Test plan:** Unit; UI.
- **Sources:** Platform and typography knowledge.
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Text localizes.
