# 13.299 Number stepper behavior (detailed entries)

Header: generated topic stub (spec batch 1, commit 026c3f7). Template: `../00-entry-template.md`. Entry ids: LSV-001, LSV-002, LSV-003, LSV-004, LSV-005. The four stock behaviors (style choices, scope, reset, screen readers) are defined once in `../00-standard-behaviors.md`; ids keep their batch-1 numbers, so gaps are expected.

This file details the LSV block: how plus and minus buttons and typing work in number fields. Every entry follows the entry template.
This file is one topic from a generated list, not a baselined work item. `../manifest.json` carries its section, type, coverage and disposition; `../README.md` says what the folder is.

### LSV-001 Stepper buttons

- **Parent / sub-features:** Settings -> Interface -> Number fields
- **What it does:** number fields can show plus and minus buttons.
- **Rules and edge cases:**
  1. Buttons show by default on touch, tested.
  2. Hidden on desktop by default, tested.
  3. The choice persists per device, tested.
  4. A preview field shows each, tested.
  5. Buttons have text names, tested.
- **Data:** Per-device choice.
- **API and events:** Local persistence; no network calls.
- **UI:** Picker with preview.
- **Repo placement:** Settings -> Interface; forms.
- **Dependencies:** the Settings interface options.
- **Acceptance:**
  - [ ] Stepper buttons behavior (unit tests).
  - [ ] Stepper buttons display (UI test).
- **Test plan:** Unit; UI.
- **Sources:** Platform and typography knowledge.
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Buttons order follows the reading direction.

### LSV-002 Step and range

- **Parent / sub-features:** Settings -> Interface -> Number fields
- **What it does:** fields show their step and range.
- **Rules and edge cases:**
  1. Range is text, tested.
  2. Out-of-range input shows a plain message, tested.
  3. Step is announced, tested.
  4. Tests cover each, tested.
  5. Typed values are never silently rounded, tested.
- **Data:** None.
- **API and events:** Local persistence; no network calls.
- **UI:** None.
- **Repo placement:** Settings -> Interface; forms.
- **Dependencies:** LSV-001, the Settings interface options.
- **Acceptance:**
  - [ ] Step and range behavior (unit tests).
  - [ ] Step and range display (UI test).
- **Test plan:** Unit; UI.
- **Sources:** Platform and typography knowledge.
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Digits follow the numeral setting.

### LSV-003 Wheel and key changes

- **Parent / sub-features:** Settings -> Interface -> Number fields
- **What it does:** scrolling over a field never changes it.
- **Rules and edge cases:**
  1. Wheel changes are off, tested.
  2. Arrow keys change the value only while focused, tested.
  3. Tests cover each, tested.
  4. Help text explains, tested.
  5. Accidental changes are avoided, tested.
- **Data:** None.
- **API and events:** Local persistence; no network calls.
- **UI:** Help text.
- **Repo placement:** Settings -> Interface; forms.
- **Dependencies:** LSV-001, the Settings interface options.
- **Acceptance:**
  - [ ] Wheel and key changes behavior (unit tests).
  - [ ] Wheel and key changes display (UI test).
- **Test plan:** Unit; UI.
- **Sources:** Platform and typography knowledge.
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Help text localizes.

### LSV-004 Typed numbers

- **Parent / sub-features:** Settings -> Interface -> Number fields
- **What it does:** typing accepts the chosen number format.
- **Rules and edge cases:**
  1. Both digit sets are read, tested.
  2. Decimal marks follow the number setting, tested.
  3. Ambiguous input asks for a confirm, tested.
  4. Paste is cleaned, tested.
  5. Tests cover each, tested.
- **Data:** None.
- **API and events:** Local persistence; no network calls.
- **UI:** None.
- **Repo placement:** Settings -> Interface; forms.
- **Dependencies:** LSV-001, the Settings interface options.
- **Acceptance:**
  - [ ] Typed numbers behavior (unit tests).
  - [ ] Typed numbers display (UI test).
- **Test plan:** Unit; UI.
- **Sources:** Platform and typography knowledge.
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Digits in either set are read.

### LSV-005 Number field reset

- **Parent / sub-features:** Settings -> Interface -> Number fields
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
- **Dependencies:** LSV-001, the Settings interface options.
- **Acceptance:**
  - [ ] Number field reset behavior (unit tests).
  - [ ] Number field reset display (UI test).
- **Test plan:** Unit; UI.
- **Sources:** Platform and typography knowledge.
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Label localizes.
