# 13.240 Heading size scale (detailed entries)

Header: generated topic stub (spec batch 1, commit 026c3f7). Template: `../00-entry-template.md`. Entry ids: LYB-001, LYB-002, LYB-003, LYB-004, LYB-005. The four stock behaviors (style choices, scope, reset, screen readers) are defined once in `../00-standard-behaviors.md`; ids keep their batch-1 numbers, so gaps are expected.

This file details the LYB block: how big headings are relative to body text. Every entry follows the entry template.
This file is one topic from a generated list, not a baselined work item. `../manifest.json` carries its section, type, coverage and disposition; `../README.md` says what the folder is.

### LYB-001 Scale choices

- **Parent / sub-features:** Settings -> Reading -> Headings
- **What it does:** heading scale is compact, standard or large.
- **Rules and edge cases:**
  1. Standard is the default, tested.
  2. The scale applies to document headings only, tested.
  3. It persists per device, tested.
  4. A preview shows each, tested.
  5. Interface headings are unchanged, tested.
- **Data:** Per-device choice.
- **API and events:** Local persistence; no network calls.
- **UI:** Picker with preview.
- **Repo placement:** Settings -> Reading; reading surfaces.
- **Dependencies:** the Settings reading options.
- **Acceptance:**
  - [ ] Scale choices behavior (unit tests).
  - [ ] Scale choices display (UI test).
- **Test plan:** Unit; UI.
- **Sources:** Platform and typography knowledge.
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Preview in both locales.

### LYB-002 Scale and zoom

- **Parent / sub-features:** Settings -> Reading -> Headings
- **What it does:** headings scale together with text zoom.
- **Rules and edge cases:**
  1. Ratios between levels stay fixed, tested.
  2. Large zoom caps heading size, tested.
  3. The cap is documented, tested.
  4. Reset zoom restores the scale, tested.
  5. Tests cover the range, tested.
- **Data:** None.
- **API and events:** Local persistence; no network calls.
- **UI:** None.
- **Repo placement:** Settings -> Reading; reading surfaces.
- **Dependencies:** LYB-001, the Settings reading options.
- **Acceptance:**
  - [ ] Scale and zoom behavior (unit tests).
  - [ ] Scale and zoom display (UI test).
- **Test plan:** Unit; UI.
- **Sources:** Platform and typography knowledge.
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Direction independent.

### LYB-003 Heading levels

- **Parent / sub-features:** Settings -> Reading -> Headings
- **What it does:** levels one to four have distinct sizes.
- **Rules and edge cases:**
  1. Levels never look the same, tested.
  2. Lower levels stay larger than body text, tested.
  3. Weight differs when sizes are close, tested.
  4. Tests cover contrast, tested.
  5. Skipped levels are shown as written, tested.
- **Data:** None.
- **API and events:** Local persistence; no network calls.
- **UI:** None.
- **Repo placement:** Settings -> Reading; reading surfaces.
- **Dependencies:** LYB-001, the Settings reading options.
- **Acceptance:**
  - [ ] Heading levels behavior (unit tests).
  - [ ] Heading levels display (UI test).
- **Test plan:** Unit; UI.
- **Sources:** Platform and typography knowledge.
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Arabic headings use the same ratios.

### LYB-004 Heading anchors

- **Parent / sub-features:** Settings -> Reading -> Headings
- **What it does:** each heading has a link anchor on hover and focus.
- **Rules and edge cases:**
  1. The anchor copies a link to the section, tested.
  2. The anchor has a readable name, tested.
  3. It never shifts the layout, tested.
  4. Keyboard use is complete, tested.
  5. Tests cover copying, tested.
- **Data:** None.
- **API and events:** Local persistence; no network calls.
- **UI:** Anchor.
- **Repo placement:** Settings -> Reading; reading surfaces.
- **Dependencies:** LYB-001, the Settings reading options.
- **Acceptance:**
  - [ ] Heading anchors behavior (unit tests).
  - [ ] Heading anchors display (UI test).
- **Test plan:** Unit; UI.
- **Sources:** Platform and typography knowledge.
- **Baseline:** [ ] not built.
- **Arabic and RTL:** The anchor sits at the end in reading direction.

### LYB-005 Heading scale reset

- **Parent / sub-features:** Settings -> Reading -> Headings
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
- **Dependencies:** LYB-001, the Settings reading options.
- **Acceptance:**
  - [ ] Heading scale reset behavior (unit tests).
  - [ ] Heading scale reset display (UI test).
- **Test plan:** Unit; UI.
- **Sources:** Platform and typography knowledge.
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Label localizes.
