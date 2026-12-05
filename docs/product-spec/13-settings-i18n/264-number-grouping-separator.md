# 13.264 Number grouping separator (detailed entries)

Header: generated topic stub (spec batch 1, commit 026c3f7). Template: `../00-entry-template.md`. Entry ids: PRH-001, PRH-002, PRH-003, PRH-004, PRH-005. The four stock behaviors (style choices, scope, reset, screen readers) are defined once in `../00-standard-behaviors.md`; ids keep their batch-1 numbers, so gaps are expected.

This file details the PRH block: how large numbers and decimals are written. Every entry follows the entry template.
This file is one topic from a generated list, not a baselined work item. `../manifest.json` carries its section, type, coverage and disposition; `../README.md` says what the folder is.

### PRH-001 Separator choices

- **Parent / sub-features:** Settings -> Language and region -> Numbers
- **What it does:** grouping and decimal marks follow the locale or a choice.
- **Rules and edge cases:**
  1. Follow the locale is the default, tested.
  2. Choices are comma, point, space and none, tested.
  3. The decimal mark is never the same as the grouping mark, tested.
  4. A preview shows a sample number, tested.
  5. Stored values never change, tested.
- **Data:** Per-device choice.
- **API and events:** Local persistence; no network calls.
- **UI:** Picker with preview.
- **Repo placement:** Settings -> Language and region; all surfaces.
- **Dependencies:** the Settings language and region options.
- **Acceptance:**
  - [ ] Separator choices behavior (unit tests).
  - [ ] Separator choices display (UI test).
- **Test plan:** Unit; UI.
- **Sources:** Platform and typography knowledge.
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Arabic locales may use Arabic marks [unverified].

### PRH-002 Digit set

- **Parent / sub-features:** Settings -> Language and region -> Numbers
- **What it does:** digits are Western or Eastern Arabic.
- **Rules and edge cases:**
  1. Western is the default, tested.
  2. Eastern Arabic is a user choice, tested.
  3. Mixed sets never show in one number, tested.
  4. Tests cover each, tested.
  5. Input in either set is read, tested.
- **Data:** Per-device choice.
- **API and events:** Local persistence; no network calls.
- **UI:** Picker.
- **Repo placement:** Settings -> Language and region; all surfaces.
- **Dependencies:** PRH-001, the Settings language and region options.
- **Acceptance:**
  - [ ] Digit set behavior (unit tests).
  - [ ] Digit set display (UI test).
- **Test plan:** Unit; UI.
- **Sources:** Platform and typography knowledge.
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Digit set is never forced by language.

### PRH-003 Percent and currency

- **Parent / sub-features:** Settings -> Language and region -> Numbers
- **What it does:** percent and currency follow the number settings.
- **Rules and edge cases:**
  1. Symbols follow the locale, tested.
  2. Position follows the locale, tested.
  3. Currency codes are shown as stored, tested.
  4. No conversion is done, tested.
  5. Tests cover each, tested.
- **Data:** None.
- **API and events:** Local persistence; no network calls.
- **UI:** None.
- **Repo placement:** Settings -> Language and region; all surfaces.
- **Dependencies:** PRH-001, the Settings language and region options.
- **Acceptance:**
  - [ ] Percent and currency behavior (unit tests).
  - [ ] Percent and currency display (UI test).
- **Test plan:** Unit; UI.
- **Sources:** Platform and typography knowledge.
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Symbol position follows the locale.

### PRH-004 Number input

- **Parent / sub-features:** Settings -> Language and region -> Numbers
- **What it does:** number fields accept the chosen format.
- **Rules and edge cases:**
  1. Both marks are read in the chosen way, tested.
  2. Ambiguous input asks for a confirm, tested.
  3. Invalid input shows a clear message, tested.
  4. Paste is cleaned, tested.
  5. Tests cover each, tested.
- **Data:** None.
- **API and events:** Local persistence; no network calls.
- **UI:** None.
- **Repo placement:** Settings -> Language and region; all surfaces.
- **Dependencies:** PRH-001, the Settings language and region options.
- **Acceptance:**
  - [ ] Number input behavior (unit tests).
  - [ ] Number input display (UI test).
- **Test plan:** Unit; UI.
- **Sources:** Platform and typography knowledge.
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Digits in either set are read.

### PRH-005 Number format reset

- **Parent / sub-features:** Settings -> Language and region -> Numbers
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
- **Repo placement:** Settings -> Language and region; all surfaces.
- **Dependencies:** PRH-001, the Settings language and region options.
- **Acceptance:**
  - [ ] Number format reset behavior (unit tests).
  - [ ] Number format reset display (UI test).
- **Test plan:** Unit; UI.
- **Sources:** Platform and typography knowledge.
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Label localizes.
