# 13.228 Focus mode dimming (detailed entries)

Header: repo checked at commit 2c2b9bc. Template: `../00-entry-template.md`. Entry ids: RKD-001+.

This file details the RKD block: dimming everything except the current paragraph while reading. Every entry follows the entry template.

### RKD-001 Focus mode toggle

- **Parent / sub-features:** Settings -> Reading -> Focus mode
- **What it does:** focus mode is off by default and starts from the toolbar.
- **Rules and edge cases:**
  1. Default is off, tested.
  2. A shortcut and a toolbar button start it, tested.
  3. Escape leaves it, tested.
  4. The state never persists across sessions, tested.
  5. Editors never show it, tested.
- **Data:** None.
- **API and events:** Local persistence; no network calls.
- **UI:** Toolbar button.
- **Repo placement:** Settings -> Reading; reading surfaces.
- **Dependencies:** the Settings reading options.
- **Acceptance:**
  - [ ] Focus mode toggle behavior (unit tests).
  - [ ] Focus mode toggle display (UI test).
- **Test plan:** Unit; UI.
- **Sources:** Platform and typography knowledge.
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Shortcut label localizes.

### RKD-002 Dim strength

- **Parent / sub-features:** Settings -> Reading -> Focus mode
- **What it does:** dimming is light, medium or strong.
- **Rules and edge cases:**
  1. Medium is the default, tested.
  2. Dimmed text keeps readable contrast at light, tested.
  3. The choice persists per device, tested.
  4. A preview shows the effect, tested.
  5. Strong never hides text fully, tested.
- **Data:** Per-device strength.
- **API and events:** Local persistence; no network calls.
- **UI:** Picker with preview.
- **Repo placement:** Settings -> Reading; reading surfaces.
- **Dependencies:** RKD-001, the Settings reading options.
- **Acceptance:**
  - [ ] Dim strength behavior (unit tests).
  - [ ] Dim strength display (UI test).
- **Test plan:** Unit; UI.
- **Sources:** Platform and typography knowledge.
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Direction independent.

### RKD-003 Focus unit

- **Parent / sub-features:** Settings -> Reading -> Focus mode
- **What it does:** focus covers a line, a sentence or a paragraph.
- **Rules and edge cases:**
  1. Paragraph is the default, tested.
  2. Sentence splitting uses the block's language tag, tested.
  3. Blocks without a tag use paragraph, tested.
  4. The unit persists per device, tested.
  5. Tests cover mixed languages, tested.
- **Data:** Per-device unit.
- **API and events:** Local persistence; no network calls.
- **UI:** Picker.
- **Repo placement:** Settings -> Reading; reading surfaces.
- **Dependencies:** RKD-001, the Settings reading options.
- **Acceptance:**
  - [ ] Focus unit behavior (unit tests).
  - [ ] Focus unit display (UI test).
- **Test plan:** Unit; UI.
- **Sources:** Platform and typography knowledge.
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Arabic sentence marks are used for Arabic blocks.

### RKD-004 Focus and selection

- **Parent / sub-features:** Settings -> Reading -> Focus mode
- **What it does:** selecting text lifts the dimming.
- **Rules and edge cases:**
  1. Selection shows at full brightness, tested.
  2. Find results show at full brightness, tested.
  3. Links stay usable, tested.
  4. Screen readers read all text normally, tested.
  5. Tests cover each case, tested.
- **Data:** None.
- **API and events:** Local persistence; no network calls.
- **UI:** None.
- **Repo placement:** Settings -> Reading; reading surfaces.
- **Dependencies:** RKD-001, the Settings reading options.
- **Acceptance:**
  - [ ] Focus and selection behavior (unit tests).
  - [ ] Focus and selection display (UI test).
- **Test plan:** Unit; UI.
- **Sources:** Platform and typography knowledge.
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Direction independent.

### RKD-005 Focus mode reset

- **Parent / sub-features:** Settings -> Reading -> Focus mode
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
- **Dependencies:** RKD-001, the Settings reading options.
- **Acceptance:**
  - [ ] Focus mode reset behavior (unit tests).
  - [ ] Focus mode reset display (UI test).
- **Test plan:** Unit; UI.
- **Sources:** Platform and typography knowledge.
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Label localizes.
