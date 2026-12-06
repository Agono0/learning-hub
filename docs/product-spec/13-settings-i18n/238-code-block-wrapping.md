# 13.238 Code block wrapping (detailed entries)

Header: generated topic stub (spec batch 1, commit 026c3f7). Template: `../00-entry-template.md`. Entry ids: JPD-001, JPD-002, JPD-003, JPD-004, JPD-005. The four stock behaviors (style choices, scope, reset, screen readers) are defined once in `../00-standard-behaviors.md`; ids keep their batch-1 numbers, so gaps are expected.

This file details the JPD block: whether long code lines wrap or scroll. Every entry follows the entry template.
This file is one topic from a generated list, not a baselined work item. `../manifest.json` carries its section, type, coverage and disposition; `../README.md` says what the folder is.

### JPD-001 Wrap choice

- **Parent / sub-features:** Settings -> Reading -> Code blocks
- **What it does:** code lines wrap or scroll sideways.
- **Rules and edge cases:**
  1. Scroll is the default, tested.
  2. Wrap keeps indentation visible, tested.
  3. The choice persists per device, tested.
  4. A preview shows each, tested.
  5. Code text is never altered by wrapping, tested.
- **Data:** Per-device choice.
- **API and events:** Local persistence; no network calls.
- **UI:** Picker with preview.
- **Repo placement:** Settings -> Reading; reading surfaces.
- **Dependencies:** the Settings reading options.
- **Acceptance:**
  - [ ] Wrap choice behavior (unit tests).
  - [ ] Wrap choice display (UI test).
- **Test plan:** Unit; UI.
- **Sources:** Platform and typography knowledge.
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Code blocks stay left to right in RTL pages.

### JPD-002 Code font size

- **Parent / sub-features:** Settings -> Reading -> Code blocks
- **What it does:** code size can differ from body size.
- **Rules and edge cases:**
  1. Choices are smaller, same and larger, tested.
  2. Same is the default, tested.
  3. Tabs show at a fixed width, tested.
  4. Size persists per device, tested.
  5. Tests cover zoom, tested.
- **Data:** Per-device size.
- **API and events:** Local persistence; no network calls.
- **UI:** Picker.
- **Repo placement:** Settings -> Reading; reading surfaces.
- **Dependencies:** JPD-001, the Settings reading options.
- **Acceptance:**
  - [ ] Code font size behavior (unit tests).
  - [ ] Code font size display (UI test).
- **Test plan:** Unit; UI.
- **Sources:** Platform and typography knowledge.
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Direction independent.

### JPD-003 Code copy button

- **Parent / sub-features:** Settings -> Reading -> Code blocks
- **What it does:** each block has a copy button.
- **Rules and edge cases:**
  1. The button copies the exact text, tested.
  2. A short confirmation shows, tested.
  3. The button has a readable name, tested.
  4. Keyboard use is complete, tested.
  5. Copying never adds line numbers, tested.
- **Data:** None.
- **API and events:** Local persistence; no network calls.
- **UI:** Button.
- **Repo placement:** Settings -> Reading; reading surfaces.
- **Dependencies:** JPD-001, the Settings reading options.
- **Acceptance:**
  - [ ] Code copy button behavior (unit tests).
  - [ ] Code copy button display (UI test).
- **Test plan:** Unit; UI.
- **Sources:** Platform and typography knowledge.
- **Baseline:** [ ] not built.
- **Arabic and RTL:** The button sits at the block end in reading direction.

### JPD-004 Code line numbers

- **Parent / sub-features:** Settings -> Reading -> Code blocks
- **What it does:** line numbers can show beside code.
- **Rules and edge cases:**
  1. Off by default, tested.
  2. Numbers are not copied, tested.
  3. Numbers use the numeral setting for Arabic locale only if the user chooses, tested.
  4. Width stays fixed, tested.
  5. Tests cover long files, tested.
- **Data:** Per-device toggle.
- **API and events:** Local persistence; no network calls.
- **UI:** Toggle.
- **Repo placement:** Settings -> Reading; reading surfaces.
- **Dependencies:** JPD-001, the Settings reading options.
- **Acceptance:**
  - [ ] Code line numbers behavior (unit tests).
  - [ ] Code line numbers display (UI test).
- **Test plan:** Unit; UI.
- **Sources:** Platform and typography knowledge.
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Numbers sit on the left; block stays left to right.

### JPD-005 Code settings reset

- **Parent / sub-features:** Settings -> Reading -> Code blocks
- **What it does:** one action restores defaults.
- **Rules and edge cases:**
  1. Reset is a labeled button, tested.
  2. It needs no confirmation, tested.
  3. Other options stay unchanged, tested.
  4. Reset is local, tested.
  5. The preview updates, tested.
- **Data:** Defaults.
- **API and events:** Local persistence; no network calls.
- **UI:** Button.
- **Repo placement:** Settings -> Reading; reading surfaces.
- **Dependencies:** JPD-001, the Settings reading options.
- **Acceptance:**
  - [ ] Code settings reset behavior (unit tests).
  - [ ] Code settings reset display (UI test).
- **Test plan:** Unit; UI.
- **Sources:** Platform and typography knowledge.
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Label localizes.
