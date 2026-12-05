# 13.388 Tab key in editors (detailed entries)

Header: repo checked at commit 6875932. Template: `../00-entry-template.md`. Entry ids: DKM-001+.

This file details the DKM block: whether Tab moves focus or inserts an indent. Every entry follows the entry template.

### DKM-001 Style choices

- **Parent / sub-features:** Settings -> Interface -> Tab key
- **What it does:** Tab moves focus, indents lists or indents everywhere.
- **Rules and edge cases:**
  1. Moves focus is the default, tested.
  2. The choice persists per device, tested.
  3. A preview shows each, tested.
  4. Every choice works by keyboard, tested.
  5. Values are proposals [unverified], tested.
- **Data:** Per-device choice.
- **API and events:** Local persistence; no network calls.
- **UI:** Picker with preview.
- **Repo placement:** Settings -> Interface; text.
- **Dependencies:** the Settings interface options.
- **Acceptance:**
  - [ ] Style choices behavior (unit tests).
  - [ ] Style choices display (UI test).
- **Test plan:** Unit; UI.
- **Sources:** Platform and typography knowledge.
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Layout follows the reading direction.

### DKM-002 Keyboard traps

- **Parent / sub-features:** Settings -> Interface -> Tab key
- **What it does:** focus is never trapped.
- **Rules and edge cases:**
  1. Escape then Tab leaves the editor, tested.
  2. The rule is stated in text, tested.
  3. Tests cover each, tested.
  4. Screen readers hear the rule once, tested.
  5. Help text explains, tested.
- **Data:** None.
- **API and events:** Local persistence; no network calls.
- **UI:** None.
- **Repo placement:** Settings -> Interface; text.
- **Dependencies:** DKM-001, the Settings interface options.
- **Acceptance:**
  - [ ] Keyboard traps behavior (unit tests).
  - [ ] Keyboard traps display (UI test).
- **Test plan:** Unit; UI.
- **Sources:** Platform and typography knowledge.
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Direction independent.

### DKM-003 Lists

- **Parent / sub-features:** Settings -> Interface -> Tab key
- **What it does:** indent works inside lists.
- **Rules and edge cases:**
  1. Shift with Tab outdents, tested.
  2. Indent direction follows the reading direction, tested.
  3. Tests cover each, tested.
  4. Preview shows each, tested.
  5. Help text explains, tested.
- **Data:** None.
- **API and events:** Local persistence; no network calls.
- **UI:** None.
- **Repo placement:** Settings -> Interface; text.
- **Dependencies:** DKM-001, the Settings interface options.
- **Acceptance:**
  - [ ] Lists behavior (unit tests).
  - [ ] Lists display (UI test).
- **Test plan:** Unit; UI.
- **Sources:** Platform and typography knowledge.
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Indent follows the reading start side.

### DKM-004 Code blocks

- **Parent / sub-features:** Settings -> Interface -> Tab key
- **What it does:** code blocks may keep tabs.
- **Rules and edge cases:**
  1. Tab inserts a tab there if chosen, tested.
  2. Spaces are an option, tested.
  3. Tests cover each, tested.
  4. Help text explains, tested.
  5. Help text explains, tested.
- **Data:** None.
- **API and events:** Local persistence; no network calls.
- **UI:** None.
- **Repo placement:** Settings -> Interface; text.
- **Dependencies:** DKM-001, the Settings interface options.
- **Acceptance:**
  - [ ] Code blocks behavior (unit tests).
  - [ ] Code blocks display (UI test).
- **Test plan:** Unit; UI.
- **Sources:** Platform and typography knowledge.
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Direction independent.

### DKM-005 Reset

- **Parent / sub-features:** Settings -> Interface -> Tab key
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
- **Repo placement:** Settings -> Interface; text.
- **Dependencies:** DKM-001, the Settings interface options.
- **Acceptance:**
  - [ ] Reset behavior (unit tests).
  - [ ] Reset display (UI test).
- **Test plan:** Unit; UI.
- **Sources:** Platform and typography knowledge.
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Label localizes.
