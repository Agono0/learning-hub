# 13.824 Field copy button (detailed entries)

Header: repo checked at commit 6442db9. Template: `../00-entry-template.md`. Entry ids: NWF-001+.

This file details the NWF block: whether read only fields show a copy button. Every entry follows the entry template.

### NWF-001 Style choices

- **Parent / sub-features:** Settings -> Forms -> Field copy button
- **What it does:** hidden or shown.
- **Rules and edge cases:**
  1. Shown is the default, tested.
  2. The choice persists per device, tested.
  3. A preview shows each, tested.
  4. Every choice works by keyboard, tested.
  5. Values are proposals [unverified], tested.
- **Data:** Per-device choice.
- **API and events:** Local persistence; no network calls.
- **UI:** Picker with preview.
- **Repo placement:** Settings -> Forms; fields.
- **Dependencies:** the Settings interface options.
- **Acceptance:**
  - [ ] Style choices behavior (unit tests).
  - [ ] Style choices display (UI test).
- **Test plan:** Unit; UI.
- **Sources:** Platform and typography knowledge.
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Layout follows the reading direction.

### NWF-002 Feedback

- **Parent / sub-features:** Settings -> Forms -> Field copy button
- **What it does:** a copy gives a short plain confirmation.
- **Rules and edge cases:**
  1. The confirmation follows the toast settings, tested.
  2. Tests cover each, tested.
  3. Tests cover each, tested.
  4. Preview shows each, tested.
  5. Help text explains, tested.
- **Data:** None.
- **API and events:** Local persistence; no network calls.
- **UI:** None.
- **Repo placement:** Settings -> Forms; fields.
- **Dependencies:** NWF-001, the Settings interface options.
- **Acceptance:**
  - [ ] Feedback behavior (unit tests).
  - [ ] Feedback display (UI test).
- **Test plan:** Unit; UI.
- **Sources:** Platform and typography knowledge.
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Button sits on the reading end side.

### NWF-003 Screen readers

- **Parent / sub-features:** Settings -> Forms -> Field copy button
- **What it does:** the control is named and its state read.
- **Rules and edge cases:**
  1. Labels localize, tested.
  2. Tests cover each, tested.
  3. Tests cover each, tested.
  4. Preview shows each, tested.
  5. Help text explains, tested.
- **Data:** None.
- **API and events:** Local persistence; no network calls.
- **UI:** None.
- **Repo placement:** Settings -> Forms; fields.
- **Dependencies:** NWF-001, the Settings interface options.
- **Acceptance:**
  - [ ] Screen readers behavior (unit tests).
  - [ ] Screen readers display (UI test).
- **Test plan:** Unit; UI.
- **Sources:** Platform and typography knowledge.
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Button sits on the reading end side.

### NWF-004 Scope

- **Parent / sub-features:** Settings -> Forms -> Field copy button
- **What it does:** the setting is separate from the form density.
- **Rules and edge cases:**
  1. The scope is stated in text, tested.
  2. Preview shows each, tested.
  3. Tests cover each, tested.
  4. Preview shows each, tested.
  5. Help text explains, tested.
- **Data:** None.
- **API and events:** Local persistence; no network calls.
- **UI:** None.
- **Repo placement:** Settings -> Forms; fields.
- **Dependencies:** NWF-001, the Settings interface options.
- **Acceptance:**
  - [ ] Scope behavior (unit tests).
  - [ ] Scope display (UI test).
- **Test plan:** Unit; UI.
- **Sources:** Platform and typography knowledge.
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Button sits on the reading end side.

### NWF-005 Reset

- **Parent / sub-features:** Settings -> Forms -> Field copy button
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
- **Repo placement:** Settings -> Forms; fields.
- **Dependencies:** NWF-001, the Settings interface options.
- **Acceptance:**
  - [ ] Reset behavior (unit tests).
  - [ ] Reset display (UI test).
- **Test plan:** Unit; UI.
- **Sources:** Platform and typography knowledge.
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Label localizes.
