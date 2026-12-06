# 13.248 Caret style (detailed entries)

Header: generated topic stub (spec batch 1, commit 026c3f7). Template: `../00-entry-template.md`. Entry ids: VBF-001, VBF-002, VBF-003, VBF-004, VBF-005. The four stock behaviors (style choices, scope, reset, screen readers) are defined once in `../00-standard-behaviors.md`; ids keep their batch-1 numbers, so gaps are expected.

This file details the VBF block: how the text cursor looks. Every entry follows the entry template.
This file is one topic from a generated list, not a baselined work item. `../manifest.json` carries its section, type, coverage and disposition; `../README.md` says what the folder is.

### VBF-001 Caret shape

- **Parent / sub-features:** Settings -> Reading -> Caret
- **What it does:** the caret is a line, a block or an underline.
- **Rules and edge cases:**
  1. Line is the default, tested.
  2. The choice applies to text fields and caret browsing, tested.
  3. It persists per device, tested.
  4. A preview field shows each, tested.
  5. Contrast meets the accessibility minimum, tested.
- **Data:** Per-device shape.
- **API and events:** Local persistence; no network calls.
- **UI:** Picker with preview.
- **Repo placement:** Settings -> Reading; text fields and caret browsing.
- **Dependencies:** the Settings reading options.
- **Acceptance:**
  - [ ] Caret shape behavior (unit tests).
  - [ ] Caret shape display (UI test).
- **Test plan:** Unit; UI.
- **Sources:** Platform and typography knowledge.
- **Baseline:** [ ] not built.
- **Arabic and RTL:** The caret keeps its place in mixed-direction text.

### VBF-002 Caret width

- **Parent / sub-features:** Settings -> Reading -> Caret
- **What it does:** width is thin, standard or thick.
- **Rules and edge cases:**
  1. Standard is the default, tested.
  2. Thick is at least three pixels, tested.
  3. It persists per device, tested.
  4. The preview updates, tested.
  5. Tests cover zoom, tested.
- **Data:** Per-device width.
- **API and events:** Local persistence; no network calls.
- **UI:** Picker.
- **Repo placement:** Settings -> Reading; text fields and caret browsing.
- **Dependencies:** VBF-001, the Settings reading options.
- **Acceptance:**
  - [ ] Caret width behavior (unit tests).
  - [ ] Caret width display (UI test).
- **Test plan:** Unit; UI.
- **Sources:** Platform and typography knowledge.
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Direction independent.

### VBF-003 Caret blink

- **Parent / sub-features:** Settings -> Reading -> Caret
- **What it does:** blink is on, slow or off.
- **Rules and edge cases:**
  1. Follow the system setting by default, tested.
  2. Off is always available, tested.
  3. Reduced motion forces off unless overridden, tested.
  4. No fast blink, tested.
  5. Tests cover each, tested.
- **Data:** Per-device mode.
- **API and events:** Local persistence; no network calls.
- **UI:** Picker.
- **Repo placement:** Settings -> Reading; text fields and caret browsing.
- **Dependencies:** VBF-001, the Settings reading options.
- **Acceptance:**
  - [ ] Caret blink behavior (unit tests).
  - [ ] Caret blink display (UI test).
- **Test plan:** Unit; UI.
- **Sources:** Platform and typography knowledge.
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Direction independent.

### VBF-004 Caret browsing

- **Parent / sub-features:** Settings -> Reading -> Caret
- **What it does:** a mode lets readers move a caret through read-only text.
- **Rules and edge cases:**
  1. Off by default, tested.
  2. A shortcut turns it on, tested.
  3. Selection by keyboard works in it, tested.
  4. Links still open with Enter, tested.
  5. Tests cover navigation, tested.
- **Data:** None.
- **API and events:** Local persistence; no network calls.
- **UI:** Toggle.
- **Repo placement:** Settings -> Reading; text fields and caret browsing.
- **Dependencies:** VBF-001, the Settings reading options.
- **Acceptance:**
  - [ ] Caret browsing behavior (unit tests).
  - [ ] Caret browsing display (UI test).
- **Test plan:** Unit; UI.
- **Sources:** Platform and typography knowledge.
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Arrow keys follow the reading direction.

### VBF-005 Caret reset

- **Parent / sub-features:** Settings -> Reading -> Caret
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
- **Repo placement:** Settings -> Reading; text fields and caret browsing.
- **Dependencies:** VBF-001, the Settings reading options.
- **Acceptance:**
  - [ ] Caret reset behavior (unit tests).
  - [ ] Caret reset display (UI test).
- **Test plan:** Unit; UI.
- **Sources:** Platform and typography knowledge.
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Label localizes.
