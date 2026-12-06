# 13.322 File input style (detailed entries)

Header: generated topic stub (spec batch 1, commit 026c3f7). Template: `../00-entry-template.md`. Entry ids: FHN-002, FHN-003, FHN-004. The four stock behaviors (style choices, scope, reset, screen readers) are defined once in `../00-standard-behaviors.md`; ids keep their batch-1 numbers, so gaps are expected.

This file details the FHN block: how file choosing controls look. Every entry follows the entry template.
This file is one topic from a generated list, not a baselined work item. `../manifest.json` carries its section, type, coverage and disposition; `../README.md` says what the folder is.

### FHN-002 Chosen file text

- **Parent / sub-features:** Settings -> Interface -> File choosers
- **What it does:** the chosen file shows as text.
- **Rules and edge cases:**
  1. Name and size are text, tested.
  2. Size units localize, tested.
  3. Digits follow the numeral setting, tested.
  4. Tests cover each, tested.
  5. Long names truncate with a full-name tip, tested.
- **Data:** None.
- **API and events:** Local persistence; no network calls.
- **UI:** None.
- **Repo placement:** Settings -> Interface; forms.
- **Dependencies:** , the Settings interface options.
- **Acceptance:**
  - [ ] Chosen file text behavior (unit tests).
  - [ ] Chosen file text display (UI test).
- **Test plan:** Unit; UI.
- **Sources:** Platform and typography knowledge.
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Digits follow the numeral setting.

### FHN-003 Drop area alternative

- **Parent / sub-features:** Settings -> Interface -> File choosers
- **What it does:** the button always works.
- **Rules and edge cases:**
  1. Drop never replaces the button, tested.
  2. Keyboard use is complete, tested.
  3. Tests cover each, tested.
  4. Screen readers hear the label, tested.
  5. Errors are plain text, tested.
- **Data:** None.
- **API and events:** Local persistence; no network calls.
- **UI:** None.
- **Repo placement:** Settings -> Interface; forms.
- **Dependencies:** , the Settings interface options.
- **Acceptance:**
  - [ ] Drop area alternative behavior (unit tests).
  - [ ] Drop area alternative display (UI test).
- **Test plan:** Unit; UI.
- **Sources:** Platform and typography knowledge.
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Direction independent.

### FHN-004 Remove and replace

- **Parent / sub-features:** Settings -> Interface -> File choosers
- **What it does:** a chosen file can be removed.
- **Rules and edge cases:**
  1. Remove is a labeled button, tested.
  2. Replace keeps the position, tested.
  3. Tests cover each, tested.
  4. Undo is offered, tested.
  5. Focus is kept, tested.
- **Data:** None.
- **API and events:** Local persistence; no network calls.
- **UI:** None.
- **Repo placement:** Settings -> Interface; forms.
- **Dependencies:** , the Settings interface options.
- **Acceptance:**
  - [ ] Remove and replace behavior (unit tests).
  - [ ] Remove and replace display (UI test).
- **Test plan:** Unit; UI.
- **Sources:** Platform and typography knowledge.
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Label localizes.
