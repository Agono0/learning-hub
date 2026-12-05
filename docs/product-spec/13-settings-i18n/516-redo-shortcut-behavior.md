# 13.516 Redo shortcut behavior (detailed entries)

Header: repo checked at commit 815de96. Template: `../00-entry-template.md`. Entry ids: CLM-001+.

This file details the CLM block: which keys redo an undone change. Every entry follows the entry template.

### CLM-001 Style choices

- **Parent / sub-features:** Settings -> Accessibility -> Redo shortcut behavior
- **What it does:** redo uses one key pair, both common pairs or a menu only.
- **Rules and edge cases:**
  1. Both common pairs is the default, tested.
  2. The choice persists per device, tested.
  3. A preview shows each, tested.
  4. Every choice works by keyboard, tested.
  5. Values are proposals [unverified], tested.
- **Data:** Per-device choice.
- **API and events:** Local persistence; no network calls.
- **UI:** Picker with preview.
- **Repo placement:** Settings -> Accessibility; editing.
- **Dependencies:** the Settings interface options.
- **Acceptance:**
  - [ ] Style choices behavior (unit tests).
  - [ ] Style choices display (UI test).
- **Test plan:** Unit; UI.
- **Sources:** Platform and typography knowledge.
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Layout follows the reading direction.

### CLM-002 Conflicts

- **Parent / sub-features:** Settings -> Accessibility -> Redo shortcut behavior
- **What it does:** keys never clash with assistive tools.
- **Rules and edge cases:**
  1. Screen reader keys win, tested.
  2. Tests cover each, tested.
  3. Tests cover each, tested.
  4. Preview shows each, tested.
  5. Help text explains, tested.
- **Data:** None.
- **API and events:** Local persistence; no network calls.
- **UI:** None.
- **Repo placement:** Settings -> Accessibility; editing.
- **Dependencies:** CLM-001, the Settings interface options.
- **Acceptance:**
  - [ ] Conflicts behavior (unit tests).
  - [ ] Conflicts display (UI test).
- **Test plan:** Unit; UI.
- **Sources:** Platform and typography knowledge.
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Direction independent.

### CLM-003 Help

- **Parent / sub-features:** Settings -> Accessibility -> Redo shortcut behavior
- **What it does:** the shortcut list shows the keys.
- **Rules and edge cases:**
  1. The list follows the cheat sheet, tested.
  2. Tests cover each, tested.
  3. Tests cover each, tested.
  4. Preview shows each, tested.
  5. Help text explains, tested.
- **Data:** None.
- **API and events:** Local persistence; no network calls.
- **UI:** None.
- **Repo placement:** Settings -> Accessibility; editing.
- **Dependencies:** CLM-001, the Settings interface options.
- **Acceptance:**
  - [ ] Help behavior (unit tests).
  - [ ] Help display (UI test).
- **Test plan:** Unit; UI.
- **Sources:** Platform and typography knowledge.
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Direction independent.

### CLM-004 Scope

- **Parent / sub-features:** Settings -> Accessibility -> Redo shortcut behavior
- **What it does:** redo works in text fields and lists.
- **Rules and edge cases:**
  1. The scope is stated in text, tested.
  2. Tests cover each, tested.
  3. Tests cover each, tested.
  4. Preview shows each, tested.
  5. Help text explains, tested.
- **Data:** None.
- **API and events:** Local persistence; no network calls.
- **UI:** None.
- **Repo placement:** Settings -> Accessibility; editing.
- **Dependencies:** CLM-001, the Settings interface options.
- **Acceptance:**
  - [ ] Scope behavior (unit tests).
  - [ ] Scope display (UI test).
- **Test plan:** Unit; UI.
- **Sources:** Platform and typography knowledge.
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Direction independent.

### CLM-005 Reset

- **Parent / sub-features:** Settings -> Accessibility -> Redo shortcut behavior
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
- **Repo placement:** Settings -> Accessibility; editing.
- **Dependencies:** CLM-001, the Settings interface options.
- **Acceptance:**
  - [ ] Reset behavior (unit tests).
  - [ ] Reset display (UI test).
- **Test plan:** Unit; UI.
- **Sources:** Platform and typography knowledge.
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Label localizes.
