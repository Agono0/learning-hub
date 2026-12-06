# 13.297 Color picker input (detailed entries)

Header: generated topic stub (spec batch 1, commit 026c3f7). Template: `../00-entry-template.md`. Entry ids: JNQ-001, JNQ-002, JNQ-003, JNQ-004, JNQ-005. The four stock behaviors (style choices, scope, reset, screen readers) are defined once in `../00-standard-behaviors.md`; ids keep their batch-1 numbers, so gaps are expected.

This file details the JNQ block: how color fields let the learner choose a color. Every entry follows the entry template.
This file is one topic from a generated list, not a baselined work item. `../manifest.json` carries its section, type, coverage and disposition; `../README.md` says what the folder is.

### JNQ-001 Picker style

- **Parent / sub-features:** Settings -> Interface -> Color picker
- **What it does:** color fields use a swatch list, a spectrum or a typed code.
- **Rules and edge cases:**
  1. Swatch list is the default, tested.
  2. Typed code is always available, tested.
  3. The choice persists per device, tested.
  4. A preview field shows each, tested.
  5. Every style works by keyboard, tested.
- **Data:** Per-device choice.
- **API and events:** Local persistence; no network calls.
- **UI:** Picker with preview.
- **Repo placement:** Settings -> Interface; forms.
- **Dependencies:** the Settings interface options.
- **Acceptance:**
  - [ ] Picker style behavior (unit tests).
  - [ ] Picker style display (UI test).
- **Test plan:** Unit; UI.
- **Sources:** Platform and typography knowledge.
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Direction independent.

### JNQ-002 Swatch names

- **Parent / sub-features:** Settings -> Interface -> Color picker
- **What it does:** swatches have text names.
- **Rules and edge cases:**
  1. Names are text, tested.
  2. Names localize, tested.
  3. Selected state is spoken, tested.
  4. Tests cover each, tested.
  5. Colors are not the only cue, tested.
- **Data:** None.
- **API and events:** Local persistence; no network calls.
- **UI:** None.
- **Repo placement:** Settings -> Interface; forms.
- **Dependencies:** JNQ-001, the Settings interface options.
- **Acceptance:**
  - [ ] Swatch names behavior (unit tests).
  - [ ] Swatch names display (UI test).
- **Test plan:** Unit; UI.
- **Sources:** Platform and typography knowledge.
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Names localize.

### JNQ-003 Contrast hint

- **Parent / sub-features:** Settings -> Interface -> Color picker
- **What it does:** the picker shows the contrast against the background.
- **Rules and edge cases:**
  1. A hint is text, not color alone, tested.
  2. Below-minimum pairs show a warning, tested.
  3. The warning never blocks, tested.
  4. Tests cover each, tested.
  5. Help text explains, tested.
- **Data:** None.
- **API and events:** Local persistence; no network calls.
- **UI:** Hint.
- **Repo placement:** Settings -> Interface; forms.
- **Dependencies:** JNQ-001, the Settings interface options.
- **Acceptance:**
  - [ ] Contrast hint behavior (unit tests).
  - [ ] Contrast hint display (UI test).
- **Test plan:** Unit; UI.
- **Sources:** Platform and typography knowledge.
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Hint localizes.

### JNQ-004 Typed code input

- **Parent / sub-features:** Settings -> Interface -> Color picker
- **What it does:** typed codes accept common forms.
- **Rules and edge cases:**
  1. Hex codes are accepted with or without a hash, tested.
  2. Invalid codes show a plain message, tested.
  3. Digits in either set are not read as color codes, tested.
  4. Tests cover each, tested.
  5. Paste is cleaned, tested.
- **Data:** None.
- **API and events:** Local persistence; no network calls.
- **UI:** None.
- **Repo placement:** Settings -> Interface; forms.
- **Dependencies:** JNQ-001, the Settings interface options.
- **Acceptance:**
  - [ ] Typed code input behavior (unit tests).
  - [ ] Typed code input display (UI test).
- **Test plan:** Unit; UI.
- **Sources:** Platform and typography knowledge.
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Codes are left to right.

### JNQ-005 Color picker reset

- **Parent / sub-features:** Settings -> Interface -> Color picker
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
- **Dependencies:** JNQ-001, the Settings interface options.
- **Acceptance:**
  - [ ] Color picker reset behavior (unit tests).
  - [ ] Color picker reset display (UI test).
- **Test plan:** Unit; UI.
- **Sources:** Platform and typography knowledge.
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Label localizes.
