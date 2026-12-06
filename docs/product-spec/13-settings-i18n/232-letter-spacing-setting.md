# 13.232 Letter spacing setting (detailed entries)

Header: generated topic stub (spec batch 1, commit 026c3f7). Template: `../00-entry-template.md`. Entry ids: YHM-001, YHM-002, YHM-003, YHM-004, YHM-005. The four stock behaviors (style choices, scope, reset, screen readers) are defined once in `../00-standard-behaviors.md`; ids keep their batch-1 numbers, so gaps are expected.

This file details the YHM block: the space between letters for easier reading. Every entry follows the entry template.
This file is one topic from a generated list, not a baselined work item. `../manifest.json` carries its section, type, coverage and disposition; `../README.md` says what the folder is.

### YHM-001 Spacing choices

- **Parent / sub-features:** Settings -> Reading -> Letter spacing
- **What it does:** spacing is tight, standard or wide.
- **Rules and edge cases:**
  1. Standard is the default, tested.
  2. Spacing applies to body text only, tested.
  3. It persists per device, tested.
  4. A preview shows the choice, tested.
  5. Wide never causes overlap or clipping, tested.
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
- **Arabic and RTL:** Spacing is never applied to connected Arabic script, a proposal [unverified].

### YHM-002 Spacing and script

- **Parent / sub-features:** Settings -> Reading -> Letter spacing
- **What it does:** spacing applies only to scripts where it is safe.
- **Rules and edge cases:**
  1. Latin text uses the setting, tested.
  2. Arabic text keeps its joins, tested.
  3. Mixed text uses each run's script, tested.
  4. The rule is documented in help, tested.
  5. Tests cover mixed text, tested.
- **Data:** None.
- **API and events:** Local persistence; no network calls.
- **UI:** Help text.
- **Repo placement:** Settings -> Reading; reading surfaces.
- **Dependencies:** YHM-001, the Settings reading options.
- **Acceptance:**
  - [ ] Spacing and script behavior (unit tests).
  - [ ] Spacing and script display (UI test).
- **Test plan:** Unit; UI.
- **Sources:** Platform and typography knowledge.
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Joining letters are never separated.

### YHM-003 Spacing and line breaks

- **Parent / sub-features:** Settings -> Reading -> Letter spacing
- **What it does:** wider spacing reflows lines without clipping.
- **Rules and edge cases:**
  1. No horizontal scroll appears, tested.
  2. Long words wrap safely, tested.
  3. Tables keep their fit, tested.
  4. Images are unchanged, tested.
  5. Tests cover narrow widths, tested.
- **Data:** None.
- **API and events:** Local persistence; no network calls.
- **UI:** None.
- **Repo placement:** Settings -> Reading; reading surfaces.
- **Dependencies:** YHM-001, the Settings reading options.
- **Acceptance:**
  - [ ] Spacing and line breaks behavior (unit tests).
  - [ ] Spacing and line breaks display (UI test).
- **Test plan:** Unit; UI.
- **Sources:** Platform and typography knowledge.
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Wrapping follows the direction.

### YHM-004 Spacing with other text options

- **Parent / sub-features:** Settings -> Reading -> Letter spacing
- **What it does:** spacing combines with size and weight.
- **Rules and edge cases:**
  1. Combined values keep a readable minimum, tested.
  2. The preview shows the combination, tested.
  3. Reset acts per option, tested.
  4. No option hides another, tested.
  5. Tests cover pairs, tested.
- **Data:** None.
- **API and events:** Local persistence; no network calls.
- **UI:** Preview.
- **Repo placement:** Settings -> Reading; reading surfaces.
- **Dependencies:** YHM-001, the Settings reading options.
- **Acceptance:**
  - [ ] Spacing with other text options behavior (unit tests).
  - [ ] Spacing with other text options display (UI test).
- **Test plan:** Unit; UI.
- **Sources:** Platform and typography knowledge.
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Direction independent.

### YHM-005 Spacing reset

- **Parent / sub-features:** Settings -> Reading -> Letter spacing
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
- **Dependencies:** YHM-001, the Settings reading options.
- **Acceptance:**
  - [ ] Spacing reset behavior (unit tests).
  - [ ] Spacing reset display (UI test).
- **Test plan:** Unit; UI.
- **Sources:** Platform and typography knowledge.
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Label localizes.
