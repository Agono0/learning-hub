# 13.275 Address and phone format display (detailed entries)

Header: generated topic stub (spec batch 1, commit 026c3f7). Template: `../00-entry-template.md`. Entry ids: CDX-001, CDX-002, CDX-003, CDX-004, CDX-005. The four stock behaviors (style choices, scope, reset, screen readers) are defined once in `../00-standard-behaviors.md`; ids keep their batch-1 numbers, so gaps are expected.

This file details the CDX block: how addresses and phone numbers are laid out on screen. Every entry follows the entry template.
This file is one topic from a generated list, not a baselined work item. `../manifest.json` carries its section, type, coverage and disposition; `../README.md` says what the folder is.

### CDX-001 Phone display

- **Parent / sub-features:** Settings -> Language and region -> Contact formats
- **What it does:** phone numbers show in international or national form.
- **Rules and edge cases:**
  1. International is the default, tested.
  2. National form follows the region setting, a proposal [unverified], tested.
  3. Stored numbers are always one international form, tested.
  4. The choice persists per device, tested.
  5. A preview shows a sample, tested.
- **Data:** Per-device choice.
- **API and events:** Local persistence; no network calls.
- **UI:** Picker with preview.
- **Repo placement:** Settings -> Language and region; profile surfaces.
- **Dependencies:** the Settings language and region options.
- **Acceptance:**
  - [ ] Phone display behavior (unit tests).
  - [ ] Phone display display (UI test).
- **Test plan:** Unit; UI.
- **Sources:** Platform and typography knowledge.
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Digits follow the numeral setting; numbers stay left to right.

### CDX-002 Address line order

- **Parent / sub-features:** Settings -> Language and region -> Contact formats
- **What it does:** address lines follow the region's order.
- **Rules and edge cases:**
  1. Order follows the region setting, tested.
  2. Fields shown depend on the region, tested.
  3. Stored fields are separate, not one string, tested.
  4. Tests cover samples, tested.
  5. Unknown regions use a simple order, tested.
- **Data:** None.
- **API and events:** Local persistence; no network calls.
- **UI:** None.
- **Repo placement:** Settings -> Language and region; profile surfaces.
- **Dependencies:** CDX-001, the Settings language and region options.
- **Acceptance:**
  - [ ] Address line order behavior (unit tests).
  - [ ] Address line order display (UI test).
- **Test plan:** Unit; UI.
- **Sources:** Platform and typography knowledge.
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Order is a region rule [unverified].

### CDX-003 Postal code display

- **Parent / sub-features:** Settings -> Language and region -> Contact formats
- **What it does:** postal codes show as stored.
- **Rules and edge cases:**
  1. No auto-format changes the stored value, tested.
  2. Display may add a space by region, tested.
  3. Input accepts both forms, tested.
  4. Tests cover samples, tested.
  5. Invalid codes show a plain message, tested.
- **Data:** None.
- **API and events:** Local persistence; no network calls.
- **UI:** None.
- **Repo placement:** Settings -> Language and region; profile surfaces.
- **Dependencies:** CDX-001, the Settings language and region options.
- **Acceptance:**
  - [ ] Postal code display behavior (unit tests).
  - [ ] Postal code display display (UI test).
- **Test plan:** Unit; UI.
- **Sources:** Platform and typography knowledge.
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Digits follow the numeral setting.

### CDX-004 Contact privacy

- **Parent / sub-features:** Settings -> Language and region -> Contact formats
- **What it does:** display choices never expose more.
- **Rules and edge cases:**
  1. Hidden fields stay hidden, tested.
  2. Role limits apply, tested.
  3. Exports follow the same limits, tested.
  4. Tests cover roles, tested.
  5. No contact data is used for formatting beyond the shown field, tested.
- **Data:** None.
- **API and events:** Local persistence; no network calls.
- **UI:** None.
- **Repo placement:** Settings -> Language and region; profile surfaces.
- **Dependencies:** CDX-001, the Settings language and region options.
- **Acceptance:**
  - [ ] Contact privacy behavior (unit tests).
  - [ ] Contact privacy display (UI test).
- **Test plan:** Unit; UI.
- **Sources:** Platform and typography knowledge.
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Direction independent.

### CDX-005 Contact format reset

- **Parent / sub-features:** Settings -> Language and region -> Contact formats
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
- **Repo placement:** Settings -> Language and region; profile surfaces.
- **Dependencies:** CDX-001, the Settings language and region options.
- **Acceptance:**
  - [ ] Contact format reset behavior (unit tests).
  - [ ] Contact format reset display (UI test).
- **Test plan:** Unit; UI.
- **Sources:** Platform and typography knowledge.
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Label localizes.
