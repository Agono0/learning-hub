# 13.313 Required field marker (detailed entries)

Header: repo checked at commit eee9603. Template: `../00-entry-template.md`. Entry ids: SNW-001+.

This file details the SNW block: how required fields are marked. Every entry follows the entry template.

### SNW-001 Style choices

- **Parent / sub-features:** Settings -> Interface -> Required fields
- **What it does:** required fields show a star, the word Required or the word Optional on others.
- **Rules and edge cases:**
  1. The word Required is the default, tested.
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

### SNW-002 Spoken form

- **Parent / sub-features:** Settings -> Interface -> Required fields
- **What it does:** the marker is spoken.
- **Rules and edge cases:**
  1. Required is spoken with the label, tested.
  2. The star has a text name, tested.
  3. Tests cover each, tested.
  4. Optional fields are not noisy, tested.
  5. Help text explains, tested.
- **Data:** None.
- **API and events:** Local persistence; no network calls.
- **UI:** None.
- **Repo placement:** Settings -> Interface; forms.
- **Dependencies:** SNW-001, the Settings interface options.
- **Acceptance:**
  - [ ] Spoken form behavior (unit tests).
  - [ ] Spoken form display (UI test).
- **Test plan:** Unit; UI.
- **Sources:** Platform and typography knowledge.
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Text localizes.

### SNW-003 Marker placement

- **Parent / sub-features:** Settings -> Interface -> Required fields
- **What it does:** the marker sits by the label.
- **Rules and edge cases:**
  1. It follows the reading direction, tested.
  2. It never replaces the label, tested.
  3. Tests cover each, tested.
  4. It is visible at large text, tested.
  5. Contrast is kept, tested.
- **Data:** None.
- **API and events:** Local persistence; no network calls.
- **UI:** None.
- **Repo placement:** Settings -> Interface; forms.
- **Dependencies:** SNW-001, the Settings interface options.
- **Acceptance:**
  - [ ] Marker placement behavior (unit tests).
  - [ ] Marker placement display (UI test).
- **Test plan:** Unit; UI.
- **Sources:** Platform and typography knowledge.
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Placement follows the reading direction.

### SNW-004 Form legend

- **Parent / sub-features:** Settings -> Interface -> Required fields
- **What it does:** forms explain the marker once.
- **Rules and edge cases:**
  1. A short legend is at the top, tested.
  2. The legend localizes, tested.
  3. Tests cover each, tested.
  4. The legend is text, tested.
  5. It can be hidden after the first view, tested.
- **Data:** None.
- **API and events:** Local persistence; no network calls.
- **UI:** None.
- **Repo placement:** Settings -> Interface; forms.
- **Dependencies:** SNW-001, the Settings interface options.
- **Acceptance:**
  - [ ] Form legend behavior (unit tests).
  - [ ] Form legend display (UI test).
- **Test plan:** Unit; UI.
- **Sources:** Platform and typography knowledge.
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Legend localizes.

### SNW-005 Reset

- **Parent / sub-features:** Settings -> Interface -> Required fields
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
- **Dependencies:** SNW-001, the Settings interface options.
- **Acceptance:**
  - [ ] Reset behavior (unit tests).
  - [ ] Reset display (UI test).
- **Test plan:** Unit; UI.
- **Sources:** Platform and typography knowledge.
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Label localizes.
