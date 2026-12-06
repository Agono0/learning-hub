# 13.569 QR code display size (detailed entries)

Header: generated topic stub (spec batch 1, commit 026c3f7). Template: `../00-entry-template.md`. Entry ids: MCV-002, MCV-003, MCV-004. The four stock behaviors (style choices, scope, reset, screen readers) are defined once in `../00-standard-behaviors.md`; ids keep their batch-1 numbers, so gaps are expected.

This file details the MCV block: how large a QR code shows. Every entry follows the entry template.
This file is one topic from a generated list, not a baselined work item. `../manifest.json` carries its section, type, coverage and disposition; `../README.md` says what the folder is.

### MCV-002 Scanning

- **Parent / sub-features:** Settings -> Accessibility -> QR code display size
- **What it does:** large codes are easier to scan.
- **Rules and edge cases:**
  1. A quiet border is kept, tested.
  2. Tests cover each, tested.
  3. Tests cover each, tested.
  4. Preview shows each, tested.
  5. Help text explains, tested.
- **Data:** None.
- **API and events:** Local persistence; no network calls.
- **UI:** None.
- **Repo placement:** Settings -> Accessibility; codes.
- **Dependencies:** , the Settings interface options.
- **Acceptance:**
  - [ ] Scanning behavior (unit tests).
  - [ ] Scanning display (UI test).
- **Test plan:** Unit; UI.
- **Sources:** Platform and typography knowledge.
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Direction independent.

### MCV-003 Alternative

- **Parent / sub-features:** Settings -> Accessibility -> QR code display size
- **What it does:** the address is also shown as text.
- **Rules and edge cases:**
  1. Copy is available, tested.
  2. Tests cover each, tested.
  3. Tests cover each, tested.
  4. Preview shows each, tested.
  5. Help text explains, tested.
- **Data:** None.
- **API and events:** Local persistence; no network calls.
- **UI:** None.
- **Repo placement:** Settings -> Accessibility; codes.
- **Dependencies:** , the Settings interface options.
- **Acceptance:**
  - [ ] Alternative behavior (unit tests).
  - [ ] Alternative display (UI test).
- **Test plan:** Unit; UI.
- **Sources:** Platform and typography knowledge.
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Direction independent.

### MCV-004 Brightness

- **Parent / sub-features:** Settings -> Accessibility -> QR code display size
- **What it does:** the screen is not changed by the app.
- **Rules and edge cases:**
  1. No hidden brightness change, tested.
  2. The scope is stated in text, tested.
  3. Tests cover each, tested.
  4. Preview shows each, tested.
  5. Help text explains, tested.
- **Data:** None.
- **API and events:** Local persistence; no network calls.
- **UI:** None.
- **Repo placement:** Settings -> Accessibility; codes.
- **Dependencies:** , the Settings interface options.
- **Acceptance:**
  - [ ] Brightness behavior (unit tests).
  - [ ] Brightness display (UI test).
- **Test plan:** Unit; UI.
- **Sources:** Platform and typography knowledge.
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Direction independent.
