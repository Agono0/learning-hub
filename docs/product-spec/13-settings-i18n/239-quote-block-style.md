# 13.239 Quote block style (detailed entries)

Header: generated topic stub (spec batch 1, commit 026c3f7). Template: `../00-entry-template.md`. Entry ids: KWT-001, KWT-002, KWT-003, KWT-004, KWT-005. The four stock behaviors (style choices, scope, reset, screen readers) are defined once in `../00-standard-behaviors.md`; ids keep their batch-1 numbers, so gaps are expected.

This file details the KWT block: how block quotes look in long text. Every entry follows the entry template.
This file is one topic from a generated list, not a baselined work item. `../manifest.json` carries its section, type, coverage and disposition; `../README.md` says what the folder is.

### KWT-001 Quote style choices

- **Parent / sub-features:** Settings -> Reading -> Quotes
- **What it does:** quotes show with a bar, an indent or both.
- **Rules and edge cases:**
  1. Bar and indent is the default, tested.
  2. The setting applies to block quotes only, tested.
  3. It persists per device, tested.
  4. A preview shows each, tested.
  5. Contrast meets the accessibility minimum, tested.
- **Data:** Per-device choice.
- **API and events:** Local persistence; no network calls.
- **UI:** Picker with preview.
- **Repo placement:** Settings -> Reading; reading surfaces.
- **Dependencies:** the Settings reading options.
- **Acceptance:**
  - [ ] Quote style choices behavior (unit tests).
  - [ ] Quote style choices display (UI test).
- **Test plan:** Unit; UI.
- **Sources:** Platform and typography knowledge.
- **Baseline:** [ ] not built.
- **Arabic and RTL:** The bar sits on the reading-start side.

### KWT-002 Quote attribution

- **Parent / sub-features:** Settings -> Reading -> Quotes
- **What it does:** attribution lines show in a lighter style.
- **Rules and edge cases:**
  1. The source line is kept in the text, tested.
  2. It is never hidden by the style, tested.
  3. It keeps the contrast minimum, tested.
  4. Screen readers read it as part of the quote, tested.
  5. Tests cover long names, tested.
- **Data:** None.
- **API and events:** Local persistence; no network calls.
- **UI:** None.
- **Repo placement:** Settings -> Reading; reading surfaces.
- **Dependencies:** KWT-001, the Settings reading options.
- **Acceptance:**
  - [ ] Quote attribution behavior (unit tests).
  - [ ] Quote attribution display (UI test).
- **Test plan:** Unit; UI.
- **Sources:** Platform and typography knowledge.
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Attribution follows the text direction.

### KWT-003 Nested quotes

- **Parent / sub-features:** Settings -> Reading -> Quotes
- **What it does:** nested quotes step in by level.
- **Rules and edge cases:**
  1. Up to three levels indent, tested.
  2. Deeper levels flatten, tested.
  3. Bars stay distinct, tested.
  4. Tests cover nesting, tested.
  5. Screen readers announce the level, tested.
- **Data:** None.
- **API and events:** Local persistence; no network calls.
- **UI:** None.
- **Repo placement:** Settings -> Reading; reading surfaces.
- **Dependencies:** KWT-001, the Settings reading options.
- **Acceptance:**
  - [ ] Nested quotes behavior (unit tests).
  - [ ] Nested quotes display (UI test).
- **Test plan:** Unit; UI.
- **Sources:** Platform and typography knowledge.
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Indent grows toward the reading end.

### KWT-004 Quote and selection

- **Parent / sub-features:** Settings -> Reading -> Quotes
- **What it does:** selecting inside a quote copies clean text.
- **Rules and edge cases:**
  1. Copy omits bars and indents, tested.
  2. Copy keeps the attribution when selected, tested.
  3. Search finds quote text, tested.
  4. Tests cover copy, tested.
  5. Highlights work inside quotes, tested.
- **Data:** None.
- **API and events:** Local persistence; no network calls.
- **UI:** None.
- **Repo placement:** Settings -> Reading; reading surfaces.
- **Dependencies:** KWT-001, the Settings reading options.
- **Acceptance:**
  - [ ] Quote and selection behavior (unit tests).
  - [ ] Quote and selection display (UI test).
- **Test plan:** Unit; UI.
- **Sources:** Platform and typography knowledge.
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Direction independent.

### KWT-005 Quote reset

- **Parent / sub-features:** Settings -> Reading -> Quotes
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
- **Dependencies:** KWT-001, the Settings reading options.
- **Acceptance:**
  - [ ] Quote reset behavior (unit tests).
  - [ ] Quote reset display (UI test).
- **Test plan:** Unit; UI.
- **Sources:** Platform and typography knowledge.
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Label localizes.
