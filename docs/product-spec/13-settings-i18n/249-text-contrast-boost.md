# 13.249 Text contrast boost (detailed entries)

Header: generated topic stub (spec batch 1, commit 026c3f7). Template: `../00-entry-template.md`. Entry ids: WGJ-001, WGJ-002, WGJ-003, WGJ-004, WGJ-005. The four stock behaviors (style choices, scope, reset, screen readers) are defined once in `../00-standard-behaviors.md`; ids keep their batch-1 numbers, so gaps are expected.

This file details the WGJ block: a higher-contrast text option on top of the active theme. Every entry follows the entry template.
This file is one topic from a generated list, not a baselined work item. `../manifest.json` carries its section, type, coverage and disposition; `../README.md` says what the folder is.

### WGJ-001 Boost levels

- **Parent / sub-features:** Settings -> Reading -> Contrast
- **What it does:** boost is off, medium or high.
- **Rules and edge cases:**
  1. Off is the default, tested.
  2. Medium raises text contrast one step, tested.
  3. High uses the strongest allowed pair, tested.
  4. It persists per device, tested.
  5. A preview shows each, tested.
- **Data:** Per-device level.
- **API and events:** Local persistence; no network calls.
- **UI:** Picker with preview.
- **Repo placement:** Settings -> Reading; reading surfaces.
- **Dependencies:** the Settings reading options.
- **Acceptance:**
  - [ ] Boost levels behavior (unit tests).
  - [ ] Boost levels display (UI test).
- **Test plan:** Unit; UI.
- **Sources:** Platform and typography knowledge.
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Direction independent.

### WGJ-002 Boost and themes

- **Parent / sub-features:** Settings -> Reading -> Contrast
- **What it does:** boost works in every reading theme.
- **Rules and edge cases:**
  1. Each theme has a boosted pair, tested.
  2. Pairs meet the contrast minimum for high, tested.
  3. The stored level is one value, tested.
  4. Previews show both light and dark, tested.
  5. Tests cover each pair, tested.
- **Data:** Pairs table.
- **API and events:** Local persistence; no network calls.
- **UI:** Preview.
- **Repo placement:** Settings -> Reading; reading surfaces.
- **Dependencies:** WGJ-001, the Settings reading options.
- **Acceptance:**
  - [ ] Boost and themes behavior (unit tests).
  - [ ] Boost and themes display (UI test).
- **Test plan:** Unit; UI.
- **Sources:** Platform and typography knowledge.
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Direction independent.

### WGJ-003 Boost for secondary text

- **Parent / sub-features:** Settings -> Reading -> Contrast
- **What it does:** captions, notes and hints are boosted too.
- **Rules and edge cases:**
  1. Secondary text meets the minimum at medium, tested.
  2. Placeholder text is included, tested.
  3. Disabled text is exempt, documented, tested.
  4. Tests cover each class, tested.
  5. Help text lists the classes, tested.
- **Data:** None.
- **API and events:** Local persistence; no network calls.
- **UI:** Help text.
- **Repo placement:** Settings -> Reading; reading surfaces.
- **Dependencies:** WGJ-001, the Settings reading options.
- **Acceptance:**
  - [ ] Boost for secondary text behavior (unit tests).
  - [ ] Boost for secondary text display (UI test).
- **Test plan:** Unit; UI.
- **Sources:** Platform and typography knowledge.
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Help text localizes.

### WGJ-004 Boost and system contrast

- **Parent / sub-features:** Settings -> Reading -> Contrast
- **What it does:** a system high-contrast mode overrides the setting.
- **Rules and edge cases:**
  1. System colors win, tested.
  2. The setting shows it is overridden, tested.
  3. The stored level is kept, tested.
  4. Leaving system mode restores it, tested.
  5. Tests cover the switch, tested.
- **Data:** None.
- **API and events:** Local persistence; no network calls.
- **UI:** Notice.
- **Repo placement:** Settings -> Reading; reading surfaces.
- **Dependencies:** WGJ-001, the Settings reading options.
- **Acceptance:**
  - [ ] Boost and system contrast behavior (unit tests).
  - [ ] Boost and system contrast display (UI test).
- **Test plan:** Unit; UI.
- **Sources:** Platform and typography knowledge.
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Notice localizes.

### WGJ-005 Boost reset

- **Parent / sub-features:** Settings -> Reading -> Contrast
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
- **Dependencies:** WGJ-001, the Settings reading options.
- **Acceptance:**
  - [ ] Boost reset behavior (unit tests).
  - [ ] Boost reset display (UI test).
- **Test plan:** Unit; UI.
- **Sources:** Platform and typography knowledge.
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Label localizes.
