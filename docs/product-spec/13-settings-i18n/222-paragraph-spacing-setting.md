# 13.222 Paragraph spacing setting (detailed entries)

Header: generated topic stub (spec batch 1, commit 026c3f7). Template: `../00-entry-template.md`. Entry ids: VNB-001, VNB-002, VNB-003, VNB-004, VNB-005. The four stock behaviors (style choices, scope, reset, screen readers) are defined once in `../00-standard-behaviors.md`; ids keep their batch-1 numbers, so gaps are expected.

This file details the VNB block: the space between paragraphs in long text. Every entry follows the entry template.
This file is one topic from a generated list, not a baselined work item. `../manifest.json` carries its section, type, coverage and disposition; `../README.md` says what the folder is.

### VNB-001 Spacing choices

- **Parent / sub-features:** Settings -> Reading -> Spacing
- **What it does:** spacing is tight, standard or loose.
- **Rules and edge cases:**
  1. Standard is the default, tested.
  2. Spacing is applied between paragraphs only, tested.
  3. The setting applies to reading surfaces, stated, tested.
  4. It persists per device, tested.
  5. A preview shows the choice, tested.
- **Data:** Per-device choice.
- **API and events:** Local persistence; no network calls.
- **UI:** Picker with preview.
- **Repo placement:** Settings -> Reading; reading surfaces.
- **Dependencies:** the Settings reading options.
- **Acceptance:**
  - [ ] Spacing choices behavior (unit tests).
  - [ ] Spacing choices display (UI test).
- **Test plan:** Unit; UI.
- **Sources:** Platform and typography knowledge.
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Preview in both locales.

### VNB-002 Spacing and line height

- **Parent / sub-features:** Settings -> Reading -> Spacing
- **What it does:** paragraph spacing is set apart from line height.
- **Rules and edge cases:**
  1. The two settings are independent, tested.
  2. Each has its own preview, tested.
  3. Combined values never drop below the readable minimum, tested.
  4. Reset acts on each setting alone, tested.
  5. Tests cover combinations, tested.
- **Data:** None.
- **API and events:** Local persistence; no network calls.
- **UI:** Two pickers.
- **Repo placement:** Settings -> Reading; reading surfaces.
- **Dependencies:** VNB-001, the Settings reading options.
- **Acceptance:**
  - [ ] Spacing and line height behavior (unit tests).
  - [ ] Spacing and line height display (UI test).
- **Test plan:** Unit; UI.
- **Sources:** Platform and typography knowledge.
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Direction independent.

### VNB-003 Spacing in lists and quotes

- **Parent / sub-features:** Settings -> Reading -> Spacing
- **What it does:** lists and quotes follow the paragraph rule.
- **Rules and edge cases:**
  1. List items use half the paragraph spacing, tested.
  2. Quotes keep their own indent, tested.
  3. Code blocks are unchanged, tested.
  4. Tables are unchanged, tested.
  5. Tests cover each block type, tested.
- **Data:** None.
- **API and events:** Local persistence; no network calls.
- **UI:** Preview with samples.
- **Repo placement:** Settings -> Reading; reading surfaces.
- **Dependencies:** VNB-001, the Settings reading options.
- **Acceptance:**
  - [ ] Spacing in lists and quotes behavior (unit tests).
  - [ ] Spacing in lists and quotes display (UI test).
- **Test plan:** Unit; UI.
- **Sources:** Platform and typography knowledge.
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Indents follow the reading direction.

### VNB-004 Spacing in dense mode

- **Parent / sub-features:** Settings -> Reading -> Spacing
- **What it does:** dense reading mode overrides spacing.
- **Rules and edge cases:**
  1. Dense mode uses tight spacing, tested.
  2. The override is shown in the setting, tested.
  3. Leaving dense mode restores the choice, tested.
  4. The stored value never changes, tested.
  5. Tests cover the switch, tested.
- **Data:** None.
- **API and events:** Local persistence; no network calls.
- **UI:** Notice.
- **Repo placement:** Settings -> Reading; reading surfaces.
- **Dependencies:** VNB-001, the Settings reading options.
- **Acceptance:**
  - [ ] Spacing in dense mode behavior (unit tests).
  - [ ] Spacing in dense mode display (UI test).
- **Test plan:** Unit; UI.
- **Sources:** Platform and typography knowledge.
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Notice localizes.

### VNB-005 Spacing reset

- **Parent / sub-features:** Settings -> Reading -> Spacing
- **What it does:** one action restores default spacing.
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
- **Dependencies:** VNB-001, the Settings reading options.
- **Acceptance:**
  - [ ] Spacing reset behavior (unit tests).
  - [ ] Spacing reset display (UI test).
- **Test plan:** Unit; UI.
- **Sources:** Platform and typography knowledge.
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Label localizes.
