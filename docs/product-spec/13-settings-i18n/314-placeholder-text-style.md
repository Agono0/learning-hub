# 13.314 Placeholder text style (detailed entries)

Header: repo checked at commit eee9603. Template: `../00-entry-template.md`. Entry ids: TPB-001+.

This file details the TPB block: how hint text inside empty fields looks. Every entry follows the entry template.

### TPB-001 Style choices

- **Parent / sub-features:** Settings -> Interface -> Placeholders
- **What it does:** placeholders are shown, dimmed or hidden when a label exists.
- **Rules and edge cases:**
  1. Dimmed is the default, tested.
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

### TPB-002 Contrast

- **Parent / sub-features:** Settings -> Interface -> Placeholders
- **What it does:** placeholders keep enough contrast.
- **Rules and edge cases:**
  1. Contrast meets the minimum, tested.
  2. Hidden is available, tested.
  3. Tests cover each, tested.
  4. Placeholders are never the only label, tested.
  5. Help text explains, tested.
- **Data:** None.
- **API and events:** Local persistence; no network calls.
- **UI:** None.
- **Repo placement:** Settings -> Interface; forms.
- **Dependencies:** TPB-001, the Settings interface options.
- **Acceptance:**
  - [ ] Contrast behavior (unit tests).
  - [ ] Contrast display (UI test).
- **Test plan:** Unit; UI.
- **Sources:** Platform and typography knowledge.
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Direction independent.

### TPB-003 Examples

- **Parent / sub-features:** Settings -> Interface -> Placeholders
- **What it does:** placeholders can show an example.
- **Rules and edge cases:**
  1. Examples are text, tested.
  2. Examples localize, tested.
  3. Date and number examples follow the chosen formats, tested.
  4. Tests cover each, tested.
  5. Examples vanish on typing, tested.
- **Data:** None.
- **API and events:** Local persistence; no network calls.
- **UI:** None.
- **Repo placement:** Settings -> Interface; forms.
- **Dependencies:** TPB-001, the Settings interface options.
- **Acceptance:**
  - [ ] Examples behavior (unit tests).
  - [ ] Examples display (UI test).
- **Test plan:** Unit; UI.
- **Sources:** Platform and typography knowledge.
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Examples follow the locale.

### TPB-004 Screen readers

- **Parent / sub-features:** Settings -> Interface -> Placeholders
- **What it does:** placeholders do not replace names.
- **Rules and edge cases:**
  1. The label is always read, tested.
  2. Placeholder is read as a hint only, tested.
  3. Tests cover each, tested.
  4. No duplicate reading, tested.
  5. Help text explains, tested.
- **Data:** None.
- **API and events:** Local persistence; no network calls.
- **UI:** None.
- **Repo placement:** Settings -> Interface; forms.
- **Dependencies:** TPB-001, the Settings interface options.
- **Acceptance:**
  - [ ] Screen readers behavior (unit tests).
  - [ ] Screen readers display (UI test).
- **Test plan:** Unit; UI.
- **Sources:** Platform and typography knowledge.
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Direction independent.

### TPB-005 Reset

- **Parent / sub-features:** Settings -> Interface -> Placeholders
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
- **Dependencies:** TPB-001, the Settings interface options.
- **Acceptance:**
  - [ ] Reset behavior (unit tests).
  - [ ] Reset display (UI test).
- **Test plan:** Unit; UI.
- **Sources:** Platform and typography knowledge.
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Label localizes.
