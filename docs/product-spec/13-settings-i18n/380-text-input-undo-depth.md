# 13.380 Text input undo depth (detailed entries)

Header: repo checked at commit f242682. Template: `../00-entry-template.md`. Entry ids: TXH-001+.

This file details the TXH block: how many typing steps can be undone. Every entry follows the entry template.

### TXH-001 Style choices

- **Parent / sub-features:** Settings -> Interface -> Text editing
- **What it does:** undo covers a short, standard or long history.
- **Rules and edge cases:**
  1. Standard is the default, tested.
  2. The choice persists per device, tested.
  3. A preview shows each, tested.
  4. Every choice works by keyboard, tested.
  5. Values are proposals [unverified], tested.
- **Data:** Per-device choice.
- **API and events:** Local persistence; no network calls.
- **UI:** Picker with preview.
- **Repo placement:** Settings -> Interface; forms.
- **Dependencies:** the Settings interface options.
- **Acceptance:**
  - [ ] Style choices behavior (unit tests).
  - [ ] Style choices display (UI test).
- **Test plan:** Unit; UI.
- **Sources:** Platform and typography knowledge.
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Layout follows the reading direction.

### TXH-002 Scope

- **Parent / sub-features:** Settings -> Interface -> Text editing
- **What it does:** undo covers the field being edited.
- **Rules and edge cases:**
  1. Closing the field clears the history, tested.
  2. The rule is stated in text, tested.
  3. Tests cover each, tested.
  4. Preview shows each, tested.
  5. Help text explains, tested.
- **Data:** None.
- **API and events:** Local persistence; no network calls.
- **UI:** None.
- **Repo placement:** Settings -> Interface; forms.
- **Dependencies:** TXH-001, the Settings interface options.
- **Acceptance:**
  - [ ] Scope behavior (unit tests).
  - [ ] Scope display (UI test).
- **Test plan:** Unit; UI.
- **Sources:** Platform and typography knowledge.
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Direction independent.

### TXH-003 Shortcuts

- **Parent / sub-features:** Settings -> Interface -> Text editing
- **What it does:** undo and redo have clear keys.
- **Rules and edge cases:**
  1. Keys are shown in text, tested.
  2. Keys follow the platform [unverified], tested.
  3. Tests cover each, tested.
  4. Menus offer both, tested.
  5. Help text explains, tested.
- **Data:** None.
- **API and events:** Local persistence; no network calls.
- **UI:** None.
- **Repo placement:** Settings -> Interface; forms.
- **Dependencies:** TXH-001, the Settings interface options.
- **Acceptance:**
  - [ ] Shortcuts behavior (unit tests).
  - [ ] Shortcuts display (UI test).
- **Test plan:** Unit; UI.
- **Sources:** Platform and typography knowledge.
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Text localizes.

### TXH-004 Grouping

- **Parent / sub-features:** Settings -> Interface -> Text editing
- **What it does:** fast typing groups into one step.
- **Rules and edge cases:**
  1. Pauses split steps, tested.
  2. Paste is one step, tested.
  3. Tests cover each, tested.
  4. Arabic joining is never split mid-word [unverified], tested.
  5. Help text explains, tested.
- **Data:** None.
- **API and events:** Local persistence; no network calls.
- **UI:** None.
- **Repo placement:** Settings -> Interface; forms.
- **Dependencies:** TXH-001, the Settings interface options.
- **Acceptance:**
  - [ ] Grouping behavior (unit tests).
  - [ ] Grouping display (UI test).
- **Test plan:** Unit; UI.
- **Sources:** Platform and typography knowledge.
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Steps respect Arabic words.

### TXH-005 Reset

- **Parent / sub-features:** Settings -> Interface -> Text editing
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
- **Repo placement:** Settings -> Interface; forms.
- **Dependencies:** TXH-001, the Settings interface options.
- **Acceptance:**
  - [ ] Reset behavior (unit tests).
  - [ ] Reset display (UI test).
- **Test plan:** Unit; UI.
- **Sources:** Platform and typography knowledge.
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Label localizes.
