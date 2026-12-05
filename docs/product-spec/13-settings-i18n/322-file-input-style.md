# 13.322 File input style (detailed entries)

Header: repo checked at commit 7b9de55. Template: `../00-entry-template.md`. Entry ids: FHN-001+.

This file details the FHN block: how file choosing controls look. Every entry follows the entry template.

### FHN-001 Style choices

- **Parent / sub-features:** Settings -> Interface -> File choosers
- **What it does:** file fields show a button, a drop area or both.
- **Rules and edge cases:**
  1. Both is the default, tested.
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

### FHN-002 Chosen file text

- **Parent / sub-features:** Settings -> Interface -> File choosers
- **What it does:** the chosen file shows as text.
- **Rules and edge cases:**
  1. Name and size are text, tested.
  2. Size units localize, tested.
  3. Digits follow the numeral setting, tested.
  4. Tests cover each, tested.
  5. Long names truncate with a full-name tip, tested.
- **Data:** None.
- **API and events:** Local persistence; no network calls.
- **UI:** None.
- **Repo placement:** Settings -> Interface; forms.
- **Dependencies:** FHN-001, the Settings interface options.
- **Acceptance:**
  - [ ] Chosen file text behavior (unit tests).
  - [ ] Chosen file text display (UI test).
- **Test plan:** Unit; UI.
- **Sources:** Platform and typography knowledge.
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Digits follow the numeral setting.

### FHN-003 Drop area alternative

- **Parent / sub-features:** Settings -> Interface -> File choosers
- **What it does:** the button always works.
- **Rules and edge cases:**
  1. Drop never replaces the button, tested.
  2. Keyboard use is complete, tested.
  3. Tests cover each, tested.
  4. Screen readers hear the label, tested.
  5. Errors are plain text, tested.
- **Data:** None.
- **API and events:** Local persistence; no network calls.
- **UI:** None.
- **Repo placement:** Settings -> Interface; forms.
- **Dependencies:** FHN-001, the Settings interface options.
- **Acceptance:**
  - [ ] Drop area alternative behavior (unit tests).
  - [ ] Drop area alternative display (UI test).
- **Test plan:** Unit; UI.
- **Sources:** Platform and typography knowledge.
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Direction independent.

### FHN-004 Remove and replace

- **Parent / sub-features:** Settings -> Interface -> File choosers
- **What it does:** a chosen file can be removed.
- **Rules and edge cases:**
  1. Remove is a labeled button, tested.
  2. Replace keeps the position, tested.
  3. Tests cover each, tested.
  4. Undo is offered, tested.
  5. Focus is kept, tested.
- **Data:** None.
- **API and events:** Local persistence; no network calls.
- **UI:** None.
- **Repo placement:** Settings -> Interface; forms.
- **Dependencies:** FHN-001, the Settings interface options.
- **Acceptance:**
  - [ ] Remove and replace behavior (unit tests).
  - [ ] Remove and replace display (UI test).
- **Test plan:** Unit; UI.
- **Sources:** Platform and typography knowledge.
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Label localizes.

### FHN-005 Reset

- **Parent / sub-features:** Settings -> Interface -> File choosers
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
- **Dependencies:** FHN-001, the Settings interface options.
- **Acceptance:**
  - [ ] Reset behavior (unit tests).
  - [ ] Reset display (UI test).
- **Test plan:** Unit; UI.
- **Sources:** Platform and typography knowledge.
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Label localizes.
