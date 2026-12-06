# 13.600 Stylus input mode (detailed entries)

Header: generated topic stub (spec batch 1, commit 026c3f7). Template: `../00-entry-template.md`. Entry ids: MFX-002, MFX-003, MFX-004. The four stock behaviors (style choices, scope, reset, screen readers) are defined once in `../00-standard-behaviors.md`; ids keep their batch-1 numbers, so gaps are expected.

This file details the MFX block: how a stylus is treated. Every entry follows the entry template.
This file is one topic from a generated list, not a baselined work item. `../manifest.json` carries its section, type, coverage and disposition; `../README.md` says what the folder is.

### MFX-002 Alternatives

- **Parent / sub-features:** Settings -> Accessibility -> Stylus input mode
- **What it does:** typing always works.
- **Rules and edge cases:**
  1. Keyboard is never blocked, tested.
  2. Tests cover each, tested.
  3. Tests cover each, tested.
  4. Preview shows each, tested.
  5. Help text explains, tested.
- **Data:** None.
- **API and events:** Local persistence; no network calls.
- **UI:** None.
- **Repo placement:** Settings -> Accessibility; input.
- **Dependencies:** , the Settings interface options.
- **Acceptance:**
  - [ ] Alternatives behavior (unit tests).
  - [ ] Alternatives display (UI test).
- **Test plan:** Unit; UI.
- **Sources:** Platform and typography knowledge.
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Direction independent.

### MFX-003 Handwriting

- **Parent / sub-features:** Settings -> Accessibility -> Stylus input mode
- **What it does:** handwriting follows its own option.
- **Rules and edge cases:**
  1. Option is not changed here, tested.
  2. Tests cover each, tested.
  3. Tests cover each, tested.
  4. Preview shows each, tested.
  5. Help text explains, tested.
- **Data:** None.
- **API and events:** Local persistence; no network calls.
- **UI:** None.
- **Repo placement:** Settings -> Accessibility; input.
- **Dependencies:** , the Settings interface options.
- **Acceptance:**
  - [ ] Handwriting behavior (unit tests).
  - [ ] Handwriting display (UI test).
- **Test plan:** Unit; UI.
- **Sources:** Platform and typography knowledge.
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Direction independent.

### MFX-004 Support

- **Parent / sub-features:** Settings -> Accessibility -> Stylus input mode
- **What it does:** support depends on the device.
- **Rules and edge cases:**
  1. Unsupported devices act as a finger, tested.
  2. The note is plain text [unverified], tested.
  3. Tests cover each, tested.
  4. Preview shows each, tested.
  5. Help text explains, tested.
- **Data:** None.
- **API and events:** Local persistence; no network calls.
- **UI:** None.
- **Repo placement:** Settings -> Accessibility; input.
- **Dependencies:** , the Settings interface options.
- **Acceptance:**
  - [ ] Support behavior (unit tests).
  - [ ] Support display (UI test).
- **Test plan:** Unit; UI.
- **Sources:** Platform and typography knowledge.
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Direction independent.
