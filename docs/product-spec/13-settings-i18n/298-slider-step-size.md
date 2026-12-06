# 13.298 Slider step size (detailed entries)

Header: generated topic stub (spec batch 1, commit 026c3f7). Template: `../00-entry-template.md`. Entry ids: KPR-001, KPR-002, KPR-003, KPR-004, KPR-005. The four stock behaviors (style choices, scope, reset, screen readers) are defined once in `../00-standard-behaviors.md`; ids keep their batch-1 numbers, so gaps are expected.

This file details the KPR block: how sliders move and how exact they are. Every entry follows the entry template.
This file is one topic from a generated list, not a baselined work item. `../manifest.json` carries its section, type, coverage and disposition; `../README.md` says what the folder is.

### KPR-001 Step size choices

- **Parent / sub-features:** Settings -> Interface -> Sliders
- **What it does:** sliders move in fine, standard or coarse steps.
- **Rules and edge cases:**
  1. Standard is the default, tested.
  2. The choice persists per device, tested.
  3. A preview slider shows each, tested.
  4. Keyboard steps match the choice, tested.
  5. Typed entry is always available, tested.
- **Data:** Per-device choice.
- **API and events:** Local persistence; no network calls.
- **UI:** Picker with preview.
- **Repo placement:** Settings -> Interface; forms.
- **Dependencies:** the Settings interface options.
- **Acceptance:**
  - [ ] Step size choices behavior (unit tests).
  - [ ] Step size choices display (UI test).
- **Test plan:** Unit; UI.
- **Sources:** Platform and typography knowledge.
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Slider direction follows the reading direction.

### KPR-002 Value display

- **Parent / sub-features:** Settings -> Interface -> Sliders
- **What it does:** the current value shows as text.
- **Rules and edge cases:**
  1. Value is text beside the slider, tested.
  2. Units are named, tested.
  3. Screen readers hear value and unit, tested.
  4. Tests cover each, tested.
  5. Digits follow the numeral setting, tested.
- **Data:** None.
- **API and events:** Local persistence; no network calls.
- **UI:** None.
- **Repo placement:** Settings -> Interface; forms.
- **Dependencies:** KPR-001, the Settings interface options.
- **Acceptance:**
  - [ ] Value display behavior (unit tests).
  - [ ] Value display display (UI test).
- **Test plan:** Unit; UI.
- **Sources:** Platform and typography knowledge.
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Digits follow the numeral setting.

### KPR-003 Slider keyboard use

- **Parent / sub-features:** Settings -> Interface -> Sliders
- **What it does:** sliders work by keyboard.
- **Rules and edge cases:**
  1. Arrow keys step, tested.
  2. Page keys jump, tested.
  3. Home and End go to the ends, tested.
  4. Focus ring is visible, tested.
  5. Tests cover each key, tested.
- **Data:** None.
- **API and events:** Local persistence; no network calls.
- **UI:** None.
- **Repo placement:** Settings -> Interface; forms.
- **Dependencies:** KPR-001, the Settings interface options.
- **Acceptance:**
  - [ ] Slider keyboard use behavior (unit tests).
  - [ ] Slider keyboard use display (UI test).
- **Test plan:** Unit; UI.
- **Sources:** Platform and typography knowledge.
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Arrow keys follow the reading direction.

### KPR-004 Slider touch use

- **Parent / sub-features:** Settings -> Interface -> Sliders
- **What it does:** touch targets are large enough.
- **Rules and edge cases:**
  1. Thumb size meets the touch minimum, tested.
  2. Tap on the track moves by one step, tested.
  3. Drag is smooth, tested.
  4. Tests cover each, tested.
  5. A stepper alternative exists, tested.
- **Data:** None.
- **API and events:** Local persistence; no network calls.
- **UI:** None.
- **Repo placement:** Settings -> Interface; forms.
- **Dependencies:** KPR-001, the Settings interface options.
- **Acceptance:**
  - [ ] Slider touch use behavior (unit tests).
  - [ ] Slider touch use display (UI test).
- **Test plan:** Unit; UI.
- **Sources:** Platform and typography knowledge.
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Direction independent.

### KPR-005 Slider reset

- **Parent / sub-features:** Settings -> Interface -> Sliders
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
- **Dependencies:** KPR-001, the Settings interface options.
- **Acceptance:**
  - [ ] Slider reset behavior (unit tests).
  - [ ] Slider reset display (UI test).
- **Test plan:** Unit; UI.
- **Sources:** Platform and typography knowledge.
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Label localizes.
