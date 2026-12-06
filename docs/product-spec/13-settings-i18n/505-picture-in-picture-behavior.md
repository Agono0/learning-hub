# 13.505 Picture in picture behavior (detailed entries)

Header: generated topic stub (spec batch 1, commit 026c3f7). Template: `../00-entry-template.md`. Entry ids: JQR-002, JQR-003, JQR-004. The four stock behaviors (style choices, scope, reset, screen readers) are defined once in `../00-standard-behaviors.md`; ids keep their batch-1 numbers, so gaps are expected.

This file details the JQR block: whether video floats when you leave the page. Every entry follows the entry template.
This file is one topic from a generated list, not a baselined work item. `../manifest.json` carries its section, type, coverage and disposition; `../README.md` says what the folder is.

### JQR-002 Control

- **Parent / sub-features:** Settings -> Performance -> Picture in picture behavior
- **What it does:** the user chooses, not the app.
- **Rules and edge cases:**
  1. No auto float by default, tested.
  2. Tests cover each, tested.
  3. Tests cover each, tested.
  4. Preview shows each, tested.
  5. Help text explains, tested.
- **Data:** None.
- **API and events:** Local persistence; no network calls.
- **UI:** None.
- **Repo placement:** Settings -> Performance; media.
- **Dependencies:** , the Settings interface options.
- **Acceptance:**
  - [ ] Control behavior (unit tests).
  - [ ] Control display (UI test).
- **Test plan:** Unit; UI.
- **Sources:** Platform and typography knowledge.
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Window sits at the end corner [unverified].

### JQR-003 Controls

- **Parent / sub-features:** Settings -> Performance -> Picture in picture behavior
- **What it does:** floating video has labelled controls.
- **Rules and edge cases:**
  1. Keyboard use is complete, tested.
  2. Screen readers hear each control, tested.
  3. Tests cover each, tested.
  4. Preview shows each, tested.
  5. Help text explains, tested.
- **Data:** None.
- **API and events:** Local persistence; no network calls.
- **UI:** None.
- **Repo placement:** Settings -> Performance; media.
- **Dependencies:** , the Settings interface options.
- **Acceptance:**
  - [ ] Controls behavior (unit tests).
  - [ ] Controls display (UI test).
- **Test plan:** Unit; UI.
- **Sources:** Platform and typography knowledge.
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Window sits at the end corner [unverified].

### JQR-004 Support

- **Parent / sub-features:** Settings -> Performance -> Picture in picture behavior
- **What it does:** support depends on the device.
- **Rules and edge cases:**
  1. Unsupported devices pause, tested.
  2. The note is plain text [unverified], tested.
  3. Tests cover each, tested.
  4. Preview shows each, tested.
  5. Help text explains, tested.
- **Data:** None.
- **API and events:** Local persistence; no network calls.
- **UI:** None.
- **Repo placement:** Settings -> Performance; media.
- **Dependencies:** , the Settings interface options.
- **Acceptance:**
  - [ ] Support behavior (unit tests).
  - [ ] Support display (UI test).
- **Test plan:** Unit; UI.
- **Sources:** Platform and typography knowledge.
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Window sits at the end corner [unverified].
