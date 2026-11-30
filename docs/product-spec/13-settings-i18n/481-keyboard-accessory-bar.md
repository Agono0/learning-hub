# 13.481 Keyboard accessory bar (detailed entries)

Header: repo checked at commit 85ed296. Template: `../00-entry-template.md`. Entry ids: CDP-001+.

This file details the CDP block: whether a helper bar shows above the keyboard. Every entry follows the entry template.

### CDP-001 Style choices

- **Parent / sub-features:** Settings -> Accessibility -> Keyboard accessory bar
- **What it does:** the bar is hidden, minimal or full.
- **Rules and edge cases:**
  1. Minimal is the default, tested.
  2. The choice persists per device, tested.
  3. A preview shows each, tested.
  4. Every choice works by keyboard, tested.
  5. Values are proposals [unverified], tested.
- **Data:** Per-device choice.
- **API and events:** Local persistence; no network calls.
- **UI:** Picker with preview.
- **Repo placement:** Settings -> Accessibility; input.
- **Dependencies:** the Settings interface options.
- **Acceptance:**
  - [ ] Style choices behavior (unit tests).
  - [ ] Style choices display (UI test).
- **Test plan:** Unit; UI.
- **Sources:** Platform and typography knowledge.
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Layout follows the reading direction.

### CDP-002 Contents

- **Parent / sub-features:** Settings -> Accessibility -> Keyboard accessory bar
- **What it does:** the bar holds undo, redo and dismiss.
- **Rules and edge cases:**
  1. Items are labelled, tested.
  2. Tests cover each, tested.
  3. Tests cover each, tested.
  4. Preview shows each, tested.
  5. Help text explains, tested.
- **Data:** None.
- **API and events:** Local persistence; no network calls.
- **UI:** None.
- **Repo placement:** Settings -> Accessibility; input.
- **Dependencies:** CDP-001, the Settings interface options.
- **Acceptance:**
  - [ ] Contents behavior (unit tests).
  - [ ] Contents display (UI test).
- **Test plan:** Unit; UI.
- **Sources:** Platform and typography knowledge.
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Items follow the reading direction.

### CDP-003 Space

- **Parent / sub-features:** Settings -> Accessibility -> Keyboard accessory bar
- **What it does:** the bar never hides the field.
- **Rules and edge cases:**
  1. The field scrolls into view, tested.
  2. Zoom keeps it usable, tested.
  3. Tests cover each, tested.
  4. Preview shows each, tested.
  5. Help text explains, tested.
- **Data:** None.
- **API and events:** Local persistence; no network calls.
- **UI:** None.
- **Repo placement:** Settings -> Accessibility; input.
- **Dependencies:** CDP-001, the Settings interface options.
- **Acceptance:**
  - [ ] Space behavior (unit tests).
  - [ ] Space display (UI test).
- **Test plan:** Unit; UI.
- **Sources:** Platform and typography knowledge.
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Items follow the reading direction.

### CDP-004 Scope

- **Parent / sub-features:** Settings -> Accessibility -> Keyboard accessory bar
- **What it does:** the setting covers app fields only.
- **Rules and edge cases:**
  1. System fields are untouched, tested.
  2. The scope is stated in text, tested.
  3. Tests cover each, tested.
  4. Preview shows each, tested.
  5. Help text explains, tested.
- **Data:** None.
- **API and events:** Local persistence; no network calls.
- **UI:** None.
- **Repo placement:** Settings -> Accessibility; input.
- **Dependencies:** CDP-001, the Settings interface options.
- **Acceptance:**
  - [ ] Scope behavior (unit tests).
  - [ ] Scope display (UI test).
- **Test plan:** Unit; UI.
- **Sources:** Platform and typography knowledge.
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Items follow the reading direction.

### CDP-005 Reset

- **Parent / sub-features:** Settings -> Accessibility -> Keyboard accessory bar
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
- **Repo placement:** Settings -> Accessibility; input.
- **Dependencies:** CDP-001, the Settings interface options.
- **Acceptance:**
  - [ ] Reset behavior (unit tests).
  - [ ] Reset display (UI test).
- **Test plan:** Unit; UI.
- **Sources:** Platform and typography knowledge.
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Label localizes.
