# 13.510 Sign out confirmation (detailed entries)

Header: repo checked at commit 160a661. Template: `../00-entry-template.md`. Entry ids: QXY-001+.

This file details the QXY block: whether signing out asks first. Every entry follows the entry template.

### QXY-001 Style choices

- **Parent / sub-features:** Settings -> Security -> Sign out confirmation
- **What it does:** sign out asks first, or acts at once.
- **Rules and edge cases:**
  1. Asks first is the default, tested.
  2. The choice persists per device, tested.
  3. A preview shows each, tested.
  4. Every choice works by keyboard, tested.
  5. Values are proposals [unverified], tested.
- **Data:** Per-device choice.
- **API and events:** Local persistence; no network calls.
- **UI:** Picker with preview.
- **Repo placement:** Settings -> Security; accounts.
- **Dependencies:** the Settings interface options.
- **Acceptance:**
  - [ ] Style choices behavior (unit tests).
  - [ ] Style choices display (UI test).
- **Test plan:** Unit; UI.
- **Sources:** Platform and typography knowledge.
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Layout follows the reading direction.

### QXY-002 Unsaved work

- **Parent / sub-features:** Settings -> Security -> Sign out confirmation
- **What it does:** a prompt appears when work is unsaved.
- **Rules and edge cases:**
  1. Drafts are kept, tested.
  2. Tests cover each, tested.
  3. Tests cover each, tested.
  4. Preview shows each, tested.
  5. Help text explains, tested.
- **Data:** None.
- **API and events:** Local persistence; no network calls.
- **UI:** None.
- **Repo placement:** Settings -> Security; accounts.
- **Dependencies:** QXY-001, the Settings interface options.
- **Acceptance:**
  - [ ] Unsaved work behavior (unit tests).
  - [ ] Unsaved work display (UI test).
- **Test plan:** Unit; UI.
- **Sources:** Platform and typography knowledge.
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Buttons follow the reading direction.

### QXY-003 Wording

- **Parent / sub-features:** Settings -> Security -> Sign out confirmation
- **What it does:** the prompt says what happens next.
- **Rules and edge cases:**
  1. Wording is plain, tested.
  2. Tests cover each, tested.
  3. Tests cover each, tested.
  4. Preview shows each, tested.
  5. Help text explains, tested.
- **Data:** None.
- **API and events:** Local persistence; no network calls.
- **UI:** None.
- **Repo placement:** Settings -> Security; accounts.
- **Dependencies:** QXY-001, the Settings interface options.
- **Acceptance:**
  - [ ] Wording behavior (unit tests).
  - [ ] Wording display (UI test).
- **Test plan:** Unit; UI.
- **Sources:** Platform and typography knowledge.
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Buttons follow the reading direction.

### QXY-004 Keyboard

- **Parent / sub-features:** Settings -> Security -> Sign out confirmation
- **What it does:** both actions work by keyboard.
- **Rules and edge cases:**
  1. Focus starts on the safe action, tested.
  2. Screen readers hear the prompt, tested.
  3. Tests cover each, tested.
  4. Preview shows each, tested.
  5. Help text explains, tested.
- **Data:** None.
- **API and events:** Local persistence; no network calls.
- **UI:** None.
- **Repo placement:** Settings -> Security; accounts.
- **Dependencies:** QXY-001, the Settings interface options.
- **Acceptance:**
  - [ ] Keyboard behavior (unit tests).
  - [ ] Keyboard display (UI test).
- **Test plan:** Unit; UI.
- **Sources:** Platform and typography knowledge.
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Buttons follow the reading direction.

### QXY-005 Reset

- **Parent / sub-features:** Settings -> Security -> Sign out confirmation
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
- **Repo placement:** Settings -> Security; accounts.
- **Dependencies:** QXY-001, the Settings interface options.
- **Acceptance:**
  - [ ] Reset behavior (unit tests).
  - [ ] Reset display (UI test).
- **Test plan:** Unit; UI.
- **Sources:** Platform and typography knowledge.
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Label localizes.
