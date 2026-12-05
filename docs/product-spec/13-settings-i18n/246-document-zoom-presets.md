# 13.246 Document zoom presets (detailed entries)

Header: generated topic stub (spec batch 1, commit 026c3f7). Template: `../00-entry-template.md`. Entry ids: SKT-001, SKT-002, SKT-003, SKT-004, SKT-005. The four stock behaviors (style choices, scope, reset, screen readers) are defined once in `../00-standard-behaviors.md`; ids keep their batch-1 numbers, so gaps are expected.

This file details the SKT block: fixed zoom levels for documents and how they are chosen. Every entry follows the entry template.
This file is one topic from a generated list, not a baselined work item. `../manifest.json` carries its section, type, coverage and disposition; `../README.md` says what the folder is.

### SKT-001 Zoom preset list

- **Parent / sub-features:** Settings -> Reading -> Zoom
- **What it does:** presets are fit width, fit page and fixed percents.
- **Rules and edge cases:**
  1. Fit width is the default, tested.
  2. Percent steps are one hundred, one hundred twenty-five, one hundred fifty and two hundred; values are proposals [unverified], tested.
  3. The preset persists per document on the device, tested.
  4. A preview shows the effect, tested.
  5. Zoom never changes stored content, tested.
- **Data:** Per-document local choice.
- **API and events:** Local persistence; no network calls.
- **UI:** Picker with preview.
- **Repo placement:** Settings -> Reading; document surfaces.
- **Dependencies:** the Settings reading options.
- **Acceptance:**
  - [ ] Zoom preset list behavior (unit tests).
  - [ ] Zoom preset list display (UI test).
- **Test plan:** Unit; UI.
- **Sources:** Platform and typography knowledge.
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Digits follow the numeral setting.

### SKT-002 Zoom shortcuts

- **Parent / sub-features:** Settings -> Reading -> Zoom
- **What it does:** keys step through presets.
- **Rules and edge cases:**
  1. Plus and minus step up and down, tested.
  2. Zero returns to the default, tested.
  3. Shortcuts show in the shortcut list, tested.
  4. Keys work when the document has focus only, tested.
  5. Tests cover each key, tested.
- **Data:** None.
- **API and events:** Local persistence; no network calls.
- **UI:** Shortcut list.
- **Repo placement:** Settings -> Reading; document surfaces.
- **Dependencies:** SKT-001, the Settings reading options.
- **Acceptance:**
  - [ ] Zoom shortcuts behavior (unit tests).
  - [ ] Zoom shortcuts display (UI test).
- **Test plan:** Unit; UI.
- **Sources:** Platform and typography knowledge.
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Shortcut labels localize.

### SKT-003 Zoom and layout

- **Parent / sub-features:** Settings -> Reading -> Zoom
- **What it does:** zoom reflows text instead of cropping it.
- **Rules and edge cases:**
  1. No horizontal scroll for text at two hundred percent, tested.
  2. Wide tables scroll inside their block, tested.
  3. Images scale with text, tested.
  4. Toolbars keep their size, tested.
  5. Tests cover each preset, tested.
- **Data:** None.
- **API and events:** Local persistence; no network calls.
- **UI:** None.
- **Repo placement:** Settings -> Reading; document surfaces.
- **Dependencies:** SKT-001, the Settings reading options.
- **Acceptance:**
  - [ ] Zoom and layout behavior (unit tests).
  - [ ] Zoom and layout display (UI test).
- **Test plan:** Unit; UI.
- **Sources:** Platform and typography knowledge.
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Reflow follows the direction.

### SKT-004 Zoom memory

- **Parent / sub-features:** Settings -> Reading -> Zoom
- **What it does:** the last zoom is remembered per document.
- **Rules and edge cases:**
  1. Memory is local to the device, tested.
  2. A cap on stored values evicts the oldest, tested.
  3. Clearing data clears it, tested.
  4. A shared document remembers the learner's own zoom, tested.
  5. Tests cover eviction, tested.
- **Data:** Local values with cap.
- **API and events:** Local persistence; no network calls.
- **UI:** None.
- **Repo placement:** Settings -> Reading; document surfaces.
- **Dependencies:** SKT-001, the Settings reading options.
- **Acceptance:**
  - [ ] Zoom memory behavior (unit tests).
  - [ ] Zoom memory display (UI test).
- **Test plan:** Unit; UI.
- **Sources:** Platform and typography knowledge.
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Direction independent.

### SKT-005 Zoom reset

- **Parent / sub-features:** Settings -> Reading -> Zoom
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
- **Repo placement:** Settings -> Reading; document surfaces.
- **Dependencies:** SKT-001, the Settings reading options.
- **Acceptance:**
  - [ ] Zoom reset behavior (unit tests).
  - [ ] Zoom reset display (UI test).
- **Test plan:** Unit; UI.
- **Sources:** Platform and typography knowledge.
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Label localizes.
