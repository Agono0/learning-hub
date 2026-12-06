# 13.544 Text field resize handle (detailed entries)

Header: generated topic stub (spec batch 1, commit 026c3f7). Template: `../00-entry-template.md`. Entry ids: SHB-002, SHB-003, SHB-004. The four stock behaviors (style choices, scope, reset, screen readers) are defined once in `../00-standard-behaviors.md`; ids keep their batch-1 numbers, so gaps are expected.

This file details the SHB block: whether large text fields can be resized. Every entry follows the entry template.
This file is one topic from a generated list, not a baselined work item. `../manifest.json` carries its section, type, coverage and disposition; `../README.md` says what the folder is.

### SHB-002 Limits

- **Parent / sub-features:** Settings -> Accessibility -> Text field resize handle
- **What it does:** fields never grow past the screen.
- **Rules and edge cases:**
  1. A maximum height holds, tested.
  2. Tests cover each, tested.
  3. Tests cover each, tested.
  4. Preview shows each, tested.
  5. Help text explains, tested.
- **Data:** None.
- **API and events:** Local persistence; no network calls.
- **UI:** None.
- **Repo placement:** Settings -> Accessibility; fields.
- **Dependencies:** , the Settings interface options.
- **Acceptance:**
  - [ ] Limits behavior (unit tests).
  - [ ] Limits display (UI test).
- **Test plan:** Unit; UI.
- **Sources:** Platform and typography knowledge.
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Handle sits on the end corner.

### SHB-003 Keyboard

- **Parent / sub-features:** Settings -> Accessibility -> Text field resize handle
- **What it does:** resizing has a keyboard route.
- **Rules and edge cases:**
  1. A shortcut is listed in help, tested.
  2. Tests cover each, tested.
  3. Tests cover each, tested.
  4. Preview shows each, tested.
  5. Help text explains, tested.
- **Data:** None.
- **API and events:** Local persistence; no network calls.
- **UI:** None.
- **Repo placement:** Settings -> Accessibility; fields.
- **Dependencies:** , the Settings interface options.
- **Acceptance:**
  - [ ] Keyboard behavior (unit tests).
  - [ ] Keyboard display (UI test).
- **Test plan:** Unit; UI.
- **Sources:** Platform and typography knowledge.
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Handle sits on the end corner.

### SHB-004 Touch

- **Parent / sub-features:** Settings -> Accessibility -> Text field resize handle
- **What it does:** the handle is a full size target.
- **Rules and edge cases:**
  1. The minimum target size holds, tested.
  2. Tests cover each, tested.
  3. Tests cover each, tested.
  4. Preview shows each, tested.
  5. Help text explains, tested.
- **Data:** None.
- **API and events:** Local persistence; no network calls.
- **UI:** None.
- **Repo placement:** Settings -> Accessibility; fields.
- **Dependencies:** , the Settings interface options.
- **Acceptance:**
  - [ ] Touch behavior (unit tests).
  - [ ] Touch display (UI test).
- **Test plan:** Unit; UI.
- **Sources:** Platform and typography knowledge.
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Handle sits on the end corner.
