# 13.231 Reading font weight (detailed entries)

Header: generated topic stub (spec batch 1, commit 026c3f7). Template: `../00-entry-template.md`. Entry ids: XDC-001, XDC-002, XDC-003, XDC-004, XDC-005. The four stock behaviors (style choices, scope, reset, screen readers) are defined once in `../00-standard-behaviors.md`; ids keep their batch-1 numbers, so gaps are expected.

This file details the XDC block: how heavy the body text looks. Every entry follows the entry template.
This file is one topic from a generated list, not a baselined work item. `../manifest.json` carries its section, type, coverage and disposition; `../README.md` says what the folder is.

### XDC-001 Weight choices

- **Parent / sub-features:** Settings -> Reading -> Weight
- **What it does:** weight is light, regular, medium or bold.
- **Rules and edge cases:**
  1. Regular is the default, tested.
  2. Weight applies to body text only, tested.
  3. It persists per device, tested.
  4. A preview paragraph shows the choice, tested.
  5. Headings keep their own weight steps, tested.
- **Data:** Per-device choice.
- **API and events:** Local persistence; no network calls.
- **UI:** Picker with preview.
- **Repo placement:** Settings -> Reading; reading surfaces.
- **Dependencies:** the Settings reading options.
- **Acceptance:**
  - [ ] Weight choices behavior (unit tests).
  - [ ] Weight choices display (UI test).
- **Test plan:** Unit; UI.
- **Sources:** Platform and typography knowledge.
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Preview in both locales.

### XDC-002 Weight and font support

- **Parent / sub-features:** Settings -> Reading -> Weight
- **What it does:** only weights the chosen font has are offered.
- **Rules and edge cases:**
  1. Missing weights are hidden, not faked, tested.
  2. The list updates when the font changes, tested.
  3. The stored choice maps to the nearest weight, tested.
  4. Tests cover each font, tested.
  5. A note shows why a weight is missing, tested.
- **Data:** None.
- **API and events:** Local persistence; no network calls.
- **UI:** Note.
- **Repo placement:** Settings -> Reading; reading surfaces.
- **Dependencies:** XDC-001, the Settings reading options.
- **Acceptance:**
  - [ ] Weight and font support behavior (unit tests).
  - [ ] Weight and font support display (UI test).
- **Test plan:** Unit; UI.
- **Sources:** Platform and typography knowledge.
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Arabic faces may offer fewer weights [unverified].

### XDC-003 Weight in dark themes

- **Parent / sub-features:** Settings -> Reading -> Weight
- **What it does:** dark themes may thin text, so weight steps up one level on request.
- **Rules and edge cases:**
  1. The step-up is an option, off by default, tested.
  2. It never exceeds bold, tested.
  3. The stored choice is unchanged, tested.
  4. The preview shows both themes, tested.
  5. Tests cover contrast, tested.
- **Data:** Per-device toggle.
- **API and events:** Local persistence; no network calls.
- **UI:** Toggle.
- **Repo placement:** Settings -> Reading; reading surfaces.
- **Dependencies:** XDC-001, the Settings reading options.
- **Acceptance:**
  - [ ] Weight in dark themes behavior (unit tests).
  - [ ] Weight in dark themes display (UI test).
- **Test plan:** Unit; UI.
- **Sources:** Platform and typography knowledge.
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Direction independent.

### XDC-004 Weight and print

- **Parent / sub-features:** Settings -> Reading -> Weight
- **What it does:** print uses the document's own weight.
- **Rules and edge cases:**
  1. Screen weight is never printed, tested.
  2. A note says so, tested.
  3. Print preview shows the result, tested.
  4. Exports ignore the setting, tested.
  5. Tests cover print, tested.
- **Data:** None.
- **API and events:** Local persistence; no network calls.
- **UI:** Note.
- **Repo placement:** Settings -> Reading; reading surfaces.
- **Dependencies:** XDC-001, the Settings reading options.
- **Acceptance:**
  - [ ] Weight and print behavior (unit tests).
  - [ ] Weight and print display (UI test).
- **Test plan:** Unit; UI.
- **Sources:** Platform and typography knowledge.
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Note localizes.

### XDC-005 Weight reset

- **Parent / sub-features:** Settings -> Reading -> Weight
- **What it does:** one action restores the default.
- **Rules and edge cases:**
  1. Reset is a labeled button, tested.
  2. It needs no confirmation, tested.
  3. Other options stay unchanged, tested.
  4. Reset is local, tested.
  5. The preview updates, tested.
- **Data:** Defaults.
- **API and events:** Local persistence; no network calls.
- **UI:** Button.
- **Repo placement:** Settings -> Reading; reading surfaces.
- **Dependencies:** XDC-001, the Settings reading options.
- **Acceptance:**
  - [ ] Weight reset behavior (unit tests).
  - [ ] Weight reset display (UI test).
- **Test plan:** Unit; UI.
- **Sources:** Platform and typography knowledge.
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Label localizes.
