# 13.302 Toggle switch style (detailed entries)

Header: repo checked at commit 98d53cc. Template: `../00-entry-template.md`. Entry ids: DJT-001+.

This file details the DJT block: how on and off switches look. Every entry follows the entry template.

### DJT-001 Style choices

- **Parent / sub-features:** Settings -> Interface -> Switches
- **What it does:** switches show as a slider, a checkbox or a text button.
- **Rules and edge cases:**
  1. Slider is the default, tested.
  2. Checkbox is always available, tested.
  3. The choice persists per device, tested.
  4. A preview switch shows each, tested.
  5. Every style works by keyboard, tested.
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
- **Arabic and RTL:** Switch direction follows the reading direction.

### DJT-002 State text

- **Parent / sub-features:** Settings -> Interface -> Switches
- **What it does:** state is shown in text, not color alone.
- **Rules and edge cases:**
  1. On and Off are text, tested.
  2. Text localizes, tested.
  3. State is spoken, tested.
  4. Tests cover each, tested.
  5. Color is never the only cue, tested.
- **Data:** None.
- **API and events:** Local persistence; no network calls.
- **UI:** None.
- **Repo placement:** Settings -> Interface; forms.
- **Dependencies:** DJT-001, the Settings interface options.
- **Acceptance:**
  - [ ] State text behavior (unit tests).
  - [ ] State text display (UI test).
- **Test plan:** Unit; UI.
- **Sources:** Platform and typography knowledge.
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Text localizes.

### DJT-003 Switch keyboard use

- **Parent / sub-features:** Settings -> Interface -> Switches
- **What it does:** switches work by keyboard.
- **Rules and edge cases:**
  1. Space toggles, tested.
  2. Focus ring is visible, tested.
  3. Labels are linked, tested.
  4. Tests cover each key, tested.
  5. Group order is logical, tested.
- **Data:** None.
- **API and events:** Local persistence; no network calls.
- **UI:** None.
- **Repo placement:** Settings -> Interface; forms.
- **Dependencies:** DJT-001, the Settings interface options.
- **Acceptance:**
  - [ ] Switch keyboard use behavior (unit tests).
  - [ ] Switch keyboard use display (UI test).
- **Test plan:** Unit; UI.
- **Sources:** Platform and typography knowledge.
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Tab order follows the reading direction.

### DJT-004 Switch touch use

- **Parent / sub-features:** Settings -> Interface -> Switches
- **What it does:** touch targets are large enough.
- **Rules and edge cases:**
  1. Target meets the touch minimum, tested.
  2. Label taps toggle, tested.
  3. Accidental drags do not toggle, tested.
  4. Tests cover each, tested.
  5. A checkbox style is available, tested.
- **Data:** None.
- **API and events:** Local persistence; no network calls.
- **UI:** None.
- **Repo placement:** Settings -> Interface; forms.
- **Dependencies:** DJT-001, the Settings interface options.
- **Acceptance:**
  - [ ] Switch touch use behavior (unit tests).
  - [ ] Switch touch use display (UI test).
- **Test plan:** Unit; UI.
- **Sources:** Platform and typography knowledge.
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Direction independent.

### DJT-005 Switch style reset

- **Parent / sub-features:** Settings -> Interface -> Switches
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
- **Dependencies:** DJT-001, the Settings interface options.
- **Acceptance:**
  - [ ] Switch style reset behavior (unit tests).
  - [ ] Switch style reset display (UI test).
- **Test plan:** Unit; UI.
- **Sources:** Platform and typography knowledge.
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Label localizes.
