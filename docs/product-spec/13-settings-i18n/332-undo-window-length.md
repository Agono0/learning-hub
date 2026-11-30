# 13.332 Undo window length (detailed entries)

Header: repo checked at commit 7b9de55. Template: `../00-entry-template.md`. Entry ids: RHX-001+.

This file details the RHX block: how long an undo offer stays. Every entry follows the entry template.

### RHX-001 Style choices

- **Parent / sub-features:** Settings -> Interface -> Undo
- **What it does:** undo offers stay for a short, standard or long time.
- **Rules and edge cases:**
  1. Standard is the default, tested.
  2. The choice persists per device, tested.
  3. A preview shows each, tested.
  4. Every choice works by keyboard, tested.
  5. Values are proposals [unverified], tested.
- **Data:** Per-device choice.
- **API and events:** Local persistence; no network calls.
- **UI:** Picker with preview.
- **Repo placement:** Settings -> Interface; feedback.
- **Dependencies:** the Settings interface options.
- **Acceptance:**
  - [ ] Style choices behavior (unit tests).
  - [ ] Style choices display (UI test).
- **Test plan:** Unit; UI.
- **Sources:** Platform and typography knowledge.
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Layout follows the reading direction.

### RHX-002 Pause on focus

- **Parent / sub-features:** Settings -> Interface -> Undo
- **What it does:** the offer waits while it has focus.
- **Rules and edge cases:**
  1. Hover and focus pause the timer, tested.
  2. Tests cover each, tested.
  3. Screen readers hear the offer, tested.
  4. The offer never traps focus, tested.
  5. Help text explains, tested.
- **Data:** None.
- **API and events:** Local persistence; no network calls.
- **UI:** None.
- **Repo placement:** Settings -> Interface; feedback.
- **Dependencies:** RHX-001, the Settings interface options.
- **Acceptance:**
  - [ ] Pause on focus behavior (unit tests).
  - [ ] Pause on focus display (UI test).
- **Test plan:** Unit; UI.
- **Sources:** Platform and typography knowledge.
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Direction independent.

### RHX-003 Undo wording

- **Parent / sub-features:** Settings -> Interface -> Undo
- **What it does:** the offer says what it undoes.
- **Rules and edge cases:**
  1. Text names the action, tested.
  2. Text localizes, tested.
  3. Tests cover each, tested.
  4. The button is labeled, tested.
  5. Digits follow the numeral setting, tested.
- **Data:** None.
- **API and events:** Local persistence; no network calls.
- **UI:** None.
- **Repo placement:** Settings -> Interface; feedback.
- **Dependencies:** RHX-001, the Settings interface options.
- **Acceptance:**
  - [ ] Undo wording behavior (unit tests).
  - [ ] Undo wording display (UI test).
- **Test plan:** Unit; UI.
- **Sources:** Platform and typography knowledge.
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Text localizes.

### RHX-004 Undo keyboard use

- **Parent / sub-features:** Settings -> Interface -> Undo
- **What it does:** undo works by keyboard.
- **Rules and edge cases:**
  1. A shortcut is shown in text, tested.
  2. The button is reachable by Tab, tested.
  3. Tests cover each key, tested.
  4. Focus is kept, tested.
  5. The shortcut follows the platform [unverified], tested.
- **Data:** None.
- **API and events:** Local persistence; no network calls.
- **UI:** None.
- **Repo placement:** Settings -> Interface; feedback.
- **Dependencies:** RHX-001, the Settings interface options.
- **Acceptance:**
  - [ ] Undo keyboard use behavior (unit tests).
  - [ ] Undo keyboard use display (UI test).
- **Test plan:** Unit; UI.
- **Sources:** Platform and typography knowledge.
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Shortcut text localizes.

### RHX-005 Reset

- **Parent / sub-features:** Settings -> Interface -> Undo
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
- **Repo placement:** Settings -> Interface; feedback.
- **Dependencies:** RHX-001, the Settings interface options.
- **Acceptance:**
  - [ ] Reset behavior (unit tests).
  - [ ] Reset display (UI test).
- **Test plan:** Unit; UI.
- **Sources:** Platform and typography knowledge.
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Label localizes.
