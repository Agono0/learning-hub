# 13.270 Keyboard layout hint (detailed entries)

Header: generated topic stub (spec batch 1, commit 026c3f7). Template: `../00-entry-template.md`. Entry ids: WHM-001, WHM-002, WHM-003, WHM-004, WHM-005. The four stock behaviors (style choices, scope, reset, screen readers) are defined once in `../00-standard-behaviors.md`; ids keep their batch-1 numbers, so gaps are expected.

This file details the WHM block: hints about which keyboard layout a field expects. Every entry follows the entry template.
This file is one topic from a generated list, not a baselined work item. `../manifest.json` carries its section, type, coverage and disposition; `../README.md` says what the folder is.

### WHM-001 Layout hint choice

- **Parent / sub-features:** Settings -> Language and region -> Keyboard
- **What it does:** a field may show a hint when its expected script differs.
- **Rules and edge cases:**
  1. Hints are off by default, tested.
  2. On shows a short note, tested.
  3. The note never blocks typing, tested.
  4. The choice persists per device, tested.
  5. Tests cover each, tested.
- **Data:** Per-device toggle.
- **API and events:** Local persistence; no network calls.
- **UI:** Toggle.
- **Repo placement:** Settings -> Language and region; text fields.
- **Dependencies:** the Settings language and region options.
- **Acceptance:**
  - [ ] Layout hint choice behavior (unit tests).
  - [ ] Layout hint choice display (UI test).
- **Test plan:** Unit; UI.
- **Sources:** Platform and typography knowledge.
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Hint text localizes.

### WHM-002 Script detection

- **Parent / sub-features:** Settings -> Language and region -> Keyboard
- **What it does:** the hint uses the field's expected script.
- **Rules and edge cases:**
  1. Detection is by the field's own tag, tested.
  2. No typed text is sent anywhere, tested.
  3. No text is stored for detection, tested.
  4. Tests assert no network use, tested.
  5. The hint can be dismissed, tested.
- **Data:** None.
- **API and events:** Local persistence; no network calls.
- **UI:** None.
- **Repo placement:** Settings -> Language and region; text fields.
- **Dependencies:** WHM-001, the Settings language and region options.
- **Acceptance:**
  - [ ] Script detection behavior (unit tests).
  - [ ] Script detection display (UI test).
- **Test plan:** Unit; UI.
- **Sources:** Platform and typography knowledge.
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Direction independent.

### WHM-003 Direction for input

- **Parent / sub-features:** Settings -> Language and region -> Keyboard
- **What it does:** fields set their direction from the first strong letter.
- **Rules and edge cases:**
  1. Auto direction is the default, tested.
  2. A manual switch exists, tested.
  3. The switch is keyboard reachable, tested.
  4. The choice is per field and not stored, tested.
  5. Tests cover each, tested.
- **Data:** None.
- **API and events:** Local persistence; no network calls.
- **UI:** Switch.
- **Repo placement:** Settings -> Language and region; text fields.
- **Dependencies:** WHM-001, the Settings language and region options.
- **Acceptance:**
  - [ ] Direction for input behavior (unit tests).
  - [ ] Direction for input display (UI test).
- **Test plan:** Unit; UI.
- **Sources:** Platform and typography knowledge.
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Switch label localizes.

### WHM-004 Numeral input hint

- **Parent / sub-features:** Settings -> Language and region -> Keyboard
- **What it does:** fields that need digits say which sets are read.
- **Rules and edge cases:**
  1. Both sets are read, tested.
  2. Mixed input is cleaned, tested.
  3. Ambiguous input asks for a confirm, tested.
  4. Hints show on focus, tested.
  5. Tests cover each, tested.
- **Data:** None.
- **API and events:** Local persistence; no network calls.
- **UI:** Hint.
- **Repo placement:** Settings -> Language and region; text fields.
- **Dependencies:** WHM-001, the Settings language and region options.
- **Acceptance:**
  - [ ] Numeral input hint behavior (unit tests).
  - [ ] Numeral input hint display (UI test).
- **Test plan:** Unit; UI.
- **Sources:** Platform and typography knowledge.
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Hint localizes.

### WHM-005 Keyboard hint reset

- **Parent / sub-features:** Settings -> Language and region -> Keyboard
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
- **Repo placement:** Settings -> Language and region; text fields.
- **Dependencies:** WHM-001, the Settings language and region options.
- **Acceptance:**
  - [ ] Keyboard hint reset behavior (unit tests).
  - [ ] Keyboard hint reset display (UI test).
- **Test plan:** Unit; UI.
- **Sources:** Platform and typography knowledge.
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Label localizes.
