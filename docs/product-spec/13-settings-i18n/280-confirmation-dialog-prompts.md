# 13.280 Confirmation dialog prompts (detailed entries)

Header: repo checked at commit 534a352. Template: `../00-entry-template.md`. Entry ids: JVW-001+.

This file details the JVW block: which actions ask for confirmation first. Every entry follows the entry template.

### JVW-001 Confirmation levels

- **Parent / sub-features:** Settings -> Interface -> Confirmations
- **What it does:** confirmations are standard or fewer for undoable actions.
- **Rules and edge cases:**
  1. Standard is the default, tested.
  2. Fewer skips only actions that can be undone, tested.
  3. Deleting data always asks, tested.
  4. The choice persists per device, tested.
  5. A list shows which actions are affected, tested.
- **Data:** Per-device choice.
- **API and events:** Local persistence; no network calls.
- **UI:** Picker with list.
- **Repo placement:** Settings -> Interface; dialogs.
- **Dependencies:** the Settings interface options.
- **Acceptance:**
  - [ ] Confirmation levels behavior (unit tests).
  - [ ] Confirmation levels display (UI test).
- **Test plan:** Unit; UI.
- **Sources:** Platform and typography knowledge.
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Dialog buttons mirror in RTL.

### JVW-002 Dialog wording

- **Parent / sub-features:** Settings -> Interface -> Confirmations
- **What it does:** dialogs name the action and its effect.
- **Rules and edge cases:**
  1. The button label repeats the action, tested.
  2. Cancel is the default focus for destructive actions, tested.
  3. Text states what cannot be undone, tested.
  4. Tests list each dialog, tested.
  5. Text is short enough to translate well, tested.
- **Data:** None.
- **API and events:** Local persistence; no network calls.
- **UI:** None.
- **Repo placement:** Settings -> Interface; dialogs.
- **Dependencies:** JVW-001, the Settings interface options.
- **Acceptance:**
  - [ ] Dialog wording behavior (unit tests).
  - [ ] Dialog wording display (UI test).
- **Test plan:** Unit; UI.
- **Sources:** Platform and typography knowledge.
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Text localizes.

### JVW-003 Dialog keyboard use

- **Parent / sub-features:** Settings -> Interface -> Confirmations
- **What it does:** dialogs work by keyboard.
- **Rules and edge cases:**
  1. Focus moves into the dialog, tested.
  2. Escape cancels, tested.
  3. Focus returns to the trigger, tested.
  4. Focus never leaves the dialog, tested.
  5. Tests cover each, tested.
- **Data:** None.
- **API and events:** Local persistence; no network calls.
- **UI:** None.
- **Repo placement:** Settings -> Interface; dialogs.
- **Dependencies:** JVW-001, the Settings interface options.
- **Acceptance:**
  - [ ] Dialog keyboard use behavior (unit tests).
  - [ ] Dialog keyboard use display (UI test).
- **Test plan:** Unit; UI.
- **Sources:** Platform and typography knowledge.
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Direction independent.

### JVW-004 Undo window

- **Parent / sub-features:** Settings -> Interface -> Confirmations
- **What it does:** undoable actions show an undo option for a short time.
- **Rules and edge cases:**
  1. Undo shows for at least ten seconds, a proposal [unverified], tested.
  2. Hover or focus pauses the timer, tested.
  3. Undo restores the exact state, tested.
  4. The message is announced politely, tested.
  5. Tests cover each action, tested.
- **Data:** None.
- **API and events:** Local persistence; no network calls.
- **UI:** Message.
- **Repo placement:** Settings -> Interface; dialogs.
- **Dependencies:** JVW-001, the Settings interface options.
- **Acceptance:**
  - [ ] Undo window behavior (unit tests).
  - [ ] Undo window display (UI test).
- **Test plan:** Unit; UI.
- **Sources:** Platform and typography knowledge.
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Buttons mirror in RTL.

### JVW-005 Confirmation reset

- **Parent / sub-features:** Settings -> Interface -> Confirmations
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
- **Repo placement:** Settings -> Interface; dialogs.
- **Dependencies:** JVW-001, the Settings interface options.
- **Acceptance:**
  - [ ] Confirmation reset behavior (unit tests).
  - [ ] Confirmation reset display (UI test).
- **Test plan:** Unit; UI.
- **Sources:** Platform and typography knowledge.
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Label localizes.
