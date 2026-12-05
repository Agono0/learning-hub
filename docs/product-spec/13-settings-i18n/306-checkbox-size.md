# 13.306 Checkbox size (detailed entries)

Header: repo checked at commit eee9603. Template: `../00-entry-template.md`. Entry ids: KCN-001+.

This file details the KCN block: how large checkboxes are. Every entry follows the entry template.

### KCN-001 Style choices

- **Parent / sub-features:** Settings -> Interface -> Checkboxes
- **What it does:** checkboxes are standard, large or extra large.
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

### KCN-002 Label tap area

- **Parent / sub-features:** Settings -> Interface -> Checkboxes
- **What it does:** tapping the label toggles the box.
- **Rules and edge cases:**
  1. Label and box toggle together, tested.
  2. Target meets the touch minimum, tested.
  3. Rows keep spacing, tested.
  4. Tests cover each, tested.
  5. Disabled rows say why in text, tested.
- **Data:** None.
- **API and events:** Local persistence; no network calls.
- **UI:** None.
- **Repo placement:** Settings -> Interface; forms.
- **Dependencies:** KCN-001, the Settings interface options.
- **Acceptance:**
  - [ ] Label tap area behavior (unit tests).
  - [ ] Label tap area display (UI test).
- **Test plan:** Unit; UI.
- **Sources:** Platform and typography knowledge.
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Box sits on the reading start side.

### KCN-003 Checked cue

- **Parent / sub-features:** Settings -> Interface -> Checkboxes
- **What it does:** checked state is clear.
- **Rules and edge cases:**
  1. A mark shape shows state, not color alone, tested.
  2. State is spoken, tested.
  3. Mixed state has its own mark, tested.
  4. Tests cover each, tested.
  5. Contrast is kept, tested.
- **Data:** None.
- **API and events:** Local persistence; no network calls.
- **UI:** None.
- **Repo placement:** Settings -> Interface; forms.
- **Dependencies:** KCN-001, the Settings interface options.
- **Acceptance:**
  - [ ] Checked cue behavior (unit tests).
  - [ ] Checked cue display (UI test).
- **Test plan:** Unit; UI.
- **Sources:** Platform and typography knowledge.
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Direction independent.

### KCN-004 Checkbox keyboard use

- **Parent / sub-features:** Settings -> Interface -> Checkboxes
- **What it does:** checkboxes work by keyboard.
- **Rules and edge cases:**
  1. Space toggles, tested.
  2. Tab order is logical, tested.
  3. Focus ring is visible, tested.
  4. Groups have a spoken name, tested.
  5. Tests cover each key, tested.
- **Data:** None.
- **API and events:** Local persistence; no network calls.
- **UI:** None.
- **Repo placement:** Settings -> Interface; forms.
- **Dependencies:** KCN-001, the Settings interface options.
- **Acceptance:**
  - [ ] Checkbox keyboard use behavior (unit tests).
  - [ ] Checkbox keyboard use display (UI test).
- **Test plan:** Unit; UI.
- **Sources:** Platform and typography knowledge.
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Tab order follows the reading direction.

### KCN-005 Reset

- **Parent / sub-features:** Settings -> Interface -> Checkboxes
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
- **Dependencies:** KCN-001, the Settings interface options.
- **Acceptance:**
  - [ ] Reset behavior (unit tests).
  - [ ] Reset display (UI test).
- **Test plan:** Unit; UI.
- **Sources:** Platform and typography knowledge.
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Label localizes.
