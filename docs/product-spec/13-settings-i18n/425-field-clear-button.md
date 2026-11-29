# 13.425 Field clear button (detailed entries)

Header: repo checked at commit 3dd521d. Template: `../00-entry-template.md`. Entry ids: BKY-001+.

This file details the BKY block: whether fields show a clear button. Every entry follows the entry template.

### BKY-001 Style choices

- **Parent / sub-features:** Settings -> Interface -> Clear buttons
- **What it does:** clear buttons show on search fields, on all text fields or never.
- **Rules and edge cases:**
  1. On search fields is the default, tested.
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

### BKY-002 Name

- **Parent / sub-features:** Settings -> Interface -> Clear buttons
- **What it does:** the button has a text name.
- **Rules and edge cases:**
  1. Name says clear and the field name, tested.
  2. Name localizes, tested.
  3. Tests cover each, tested.
  4. Spoken once, tested.
  5. Help text explains, tested.
- **Data:** None.
- **API and events:** Local persistence; no network calls.
- **UI:** None.
- **Repo placement:** Settings -> Interface; forms.
- **Dependencies:** BKY-001, the Settings interface options.
- **Acceptance:**
  - [ ] Name behavior (unit tests).
  - [ ] Name display (UI test).
- **Test plan:** Unit; UI.
- **Sources:** Platform and typography knowledge.
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Text localizes.

### BKY-003 Position

- **Parent / sub-features:** Settings -> Interface -> Clear buttons
- **What it does:** the button sits on the reading end side.
- **Rules and edge cases:**
  1. Side mirrors, tested.
  2. Touch targets keep the minimum, tested.
  3. Tests cover each, tested.
  4. Preview shows each, tested.
  5. Help text explains, tested.
- **Data:** None.
- **API and events:** Local persistence; no network calls.
- **UI:** None.
- **Repo placement:** Settings -> Interface; forms.
- **Dependencies:** BKY-001, the Settings interface options.
- **Acceptance:**
  - [ ] Position behavior (unit tests).
  - [ ] Position display (UI test).
- **Test plan:** Unit; UI.
- **Sources:** Platform and typography knowledge.
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Side mirrors.

### BKY-004 Undo

- **Parent / sub-features:** Settings -> Interface -> Clear buttons
- **What it does:** clearing can be undone.
- **Rules and edge cases:**
  1. Undo is one action, tested.
  2. Focus returns to the field, tested.
  3. Tests cover each, tested.
  4. No data is lost silently, tested.
  5. Help text explains, tested.
- **Data:** None.
- **API and events:** Local persistence; no network calls.
- **UI:** None.
- **Repo placement:** Settings -> Interface; forms.
- **Dependencies:** BKY-001, the Settings interface options.
- **Acceptance:**
  - [ ] Undo behavior (unit tests).
  - [ ] Undo display (UI test).
- **Test plan:** Unit; UI.
- **Sources:** Platform and typography knowledge.
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Direction independent.

### BKY-005 Reset

- **Parent / sub-features:** Settings -> Interface -> Clear buttons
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
- **Dependencies:** BKY-001, the Settings interface options.
- **Acceptance:**
  - [ ] Reset behavior (unit tests).
  - [ ] Reset display (UI test).
- **Test plan:** Unit; UI.
- **Sources:** Platform and typography knowledge.
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Label localizes.
