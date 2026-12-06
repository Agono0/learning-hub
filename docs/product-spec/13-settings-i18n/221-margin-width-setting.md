# 13.221 Margin width setting (detailed entries)

Header: generated topic stub (spec batch 1, commit 026c3f7). Template: `../00-entry-template.md`. Entry ids: JKW-001, JKW-002, JKW-003, JKW-004, JKW-005. The four stock behaviors (style choices, scope, reset, screen readers) are defined once in `../00-standard-behaviors.md`; ids keep their batch-1 numbers, so gaps are expected.

This file details the JKW block: how wide the side margins are around long text. Every entry follows the entry template.
This file is one topic from a generated list, not a baselined work item. `../manifest.json` carries its section, type, coverage and disposition; `../README.md` says what the folder is.

### JKW-001 Margin choices

- **Parent / sub-features:** Settings -> Reading -> Margins
- **What it does:** margins are narrow, standard or wide.
- **Rules and edge cases:**
  1. Standard is the default, tested.
  2. Choices change side margins only, tested.
  3. The setting applies to reading surfaces, not editors, stated, tested.
  4. It persists per device, tested.
  5. A preview paragraph shows the effect, tested.
- **Data:** Per-device choice.
- **API and events:** Local persistence; no network calls.
- **UI:** Picker with preview.
- **Repo placement:** Settings -> Reading; reading surfaces.
- **Dependencies:** the Settings reading options.
- **Acceptance:**
  - [ ] Margin choices behavior (unit tests).
  - [ ] Margin choices display (UI test).
- **Test plan:** Unit; UI.
- **Sources:** Platform and typography knowledge.
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Margins mirror with the page direction.

### JKW-002 Margin and column interaction

- **Parent / sub-features:** Settings -> Reading -> Margins
- **What it does:** margins shrink first when the screen is narrow.
- **Rules and edge cases:**
  1. A minimum text width is kept, tested.
  2. Wide margins fall back to standard on narrow screens, documented, tested.
  3. The fallback never changes the stored choice, tested.
  4. Two-column layouts keep equal margins, tested.
  5. The preview shows the fallback, tested.
- **Data:** None.
- **API and events:** Local persistence; no network calls.
- **UI:** Preview.
- **Repo placement:** Settings -> Reading; reading surfaces.
- **Dependencies:** JKW-001, the Settings reading options.
- **Acceptance:**
  - [ ] Margin and column interaction behavior (unit tests).
  - [ ] Margin and column interaction display (UI test).
- **Test plan:** Unit; UI.
- **Sources:** Platform and typography knowledge.
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Direction independent.

### JKW-003 Margin and zoom

- **Parent / sub-features:** Settings -> Reading -> Margins
- **What it does:** margins scale with text zoom.
- **Rules and edge cases:**
  1. Margins scale in the same ratio as the text, tested.
  2. A cap keeps text from running off screen, tested.
  3. The cap is documented, tested.
  4. Reset zoom restores the margins, tested.
  5. Tests cover the zoom range, tested.
- **Data:** None.
- **API and events:** Local persistence; no network calls.
- **UI:** Preview.
- **Repo placement:** Settings -> Reading; reading surfaces.
- **Dependencies:** JKW-001, the Settings reading options.
- **Acceptance:**
  - [ ] Margin and zoom behavior (unit tests).
  - [ ] Margin and zoom display (UI test).
- **Test plan:** Unit; UI.
- **Sources:** Platform and typography knowledge.
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Scaling is symmetric in RTL.

### JKW-004 Margin on print view

- **Parent / sub-features:** Settings -> Reading -> Margins
- **What it does:** print uses fixed margins, not the screen setting.
- **Rules and edge cases:**
  1. Print margins come from the print rules, tested.
  2. The screen choice is never printed, tested.
  3. A note says so in the setting, tested.
  4. Print preview shows the margins, tested.
  5. No setting applies to exports, tested.
- **Data:** None.
- **API and events:** Local persistence; no network calls.
- **UI:** Note text.
- **Repo placement:** Settings -> Reading; reading surfaces.
- **Dependencies:** JKW-001, the Settings reading options.
- **Acceptance:**
  - [ ] Margin on print view behavior (unit tests).
  - [ ] Margin on print view display (UI test).
- **Test plan:** Unit; UI.
- **Sources:** Platform and typography knowledge.
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Note localizes.

### JKW-005 Margin reset

- **Parent / sub-features:** Settings -> Reading -> Margins
- **What it does:** one action restores the default margin.
- **Rules and edge cases:**
  1. Reset is a labeled button, tested.
  2. No confirmation is needed, tested.
  3. Other reading options stay unchanged, tested.
  4. Reset is local, tested.
  5. The preview updates at once, tested.
- **Data:** Defaults.
- **API and events:** Local persistence; no network calls.
- **UI:** Button.
- **Repo placement:** Settings -> Reading; reading surfaces.
- **Dependencies:** JKW-001, the Settings reading options.
- **Acceptance:**
  - [ ] Margin reset behavior (unit tests).
  - [ ] Margin reset display (UI test).
- **Test plan:** Unit; UI.
- **Sources:** Platform and typography knowledge.
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Label localizes.
