# 13.167 Picker surfaces behavior (detailed entries)

Header: generated topic stub (spec batch 1, commit 026c3f7). Template: `../00-entry-template.md`. Entry ids: PCK-001, PCK-002, PCK-003, PCK-004, PCK-005. The four stock behaviors (style choices, scope, reset, screen readers) are defined once in `../00-standard-behaviors.md`; ids keep their batch-1 numbers, so gaps are expected.

This file details the PCK block: date, time, record and color pickers across the app, their behavior and locale handling. Every entry follows the entry template.
This file is one topic from a generated list, not a baselined work item. `../manifest.json` carries its section, type, coverage and disposition; `../README.md` says what the folder is.

### PCK-001 Date picker locale model

- **Parent / sub-features:** Parent surface: Settings -> Formats -> Pickers.
- **What it does:** the date picker renders per the learner's calendar and locale settings: week start, month names, digit style, all from the CAL and FMT settings.
- **Rules and edge cases:**
  1. Week start follows CAL-001; the picker never assumes Sunday or Monday independently.
  2. Month and day names come from the locale catalog (I18N block).
  3. Digits render per SET-013.
  4. The picker offers text input alongside visual picking; input parsing follows FRM-004.
  5. Dual-calendar display (secondary calendar) toggles per CAL settings, rendering both month labels where enabled.
- **Data:** None; reads format settings.
- **API and events:** Locale catalogs.
- **UI:** Date picker.
- **Repo placement:** All date inputs; Settings -> Formats -> Pickers.
- **Dependencies:** CAL-001, FMT-001, FRM-004, SET-013.
- **Acceptance:**
  - [ ] Week-start honoring (UI test).
  - [ ] Dual-calendar rendering (UI test).
- **Test plan:** UI.
- **Sources:** cldr-arabic-numbers-dates-bidi-04 (raw credit only).
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Arabic month names and Hijri secondary display render per CAL settings.

### PCK-002 Time picker behavior

- **Parent / sub-features:** Parent surface: Settings -> Formats -> Pickers.
- **What it does:** the time picker follows the 12/24-hour choice (TWF block) with minute-step options for scheduling surfaces.
- **Rules and edge cases:**
  1. The hour cycle follows TWF-001; the picker labels AM/PM per locale where 12-hour is chosen.
  2. Minute steps are per surface (1, 5, 15 minutes), documented per surface; free entry always works.
  3. The picker states the timezone context where the field carries one (ARE-606 pattern in exam surfaces).
  4. Keyboard entry parses per FRM-004 with ambiguous input prompting.
  5. The picker announces changes to screen readers per ACC-002.
- **Data:** None; reads format settings.
- **API and events:** Locale catalogs.
- **UI:** Time picker.
- **Repo placement:** All time inputs.
- **Dependencies:** ACC-002, FRM-004, TWF-001.
- **Acceptance:**
  - [ ] Hour-cycle honoring (UI test).
  - [ ] Free-entry parsing (unit test).
- **Test plan:** UI; unit.
- **Sources:** Our design.
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Arabic AM/PM markers localize.

### PCK-003 Record picker search behavior

- **Parent / sub-features:** Parent surface: Settings -> Formats -> Pickers.
- **What it does:** record pickers (choose a deck, link a note) search as-you-type with the search settings; the picker states its scope.
- **Rules and edge cases:**
  1. The picker searches the scope the field requires (library, workspace, group), stated in the picker header.
  2. Recent picks list under the search box, following RCL retention and clearing.
  3. Locked records show type only until unlocked (LCK rules).
  4. The picker renders creating-new as an explicit action where the field allows, documented.
  5. Results render per the search highlight rules (SRH block) with Arabic-safe highlighting.
- **Data:** Recent-pick rows, local.
- **API and events:** Search under permissions.
- **UI:** Record picker.
- **Repo placement:** All record-link fields.
- **Dependencies:** LCK-001, RCL-004, SRH-003, WSP-005.
- **Acceptance:**
  - [ ] Scope labeling (UI test).
  - [ ] Locked masking (UI test).
- **Test plan:** UI.
- **Sources:** Our design.
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Highlight handles Arabic shaping (ARE-018 pattern).

### PCK-004 Color picker constraints

- **Parent / sub-features:** Parent surface: Settings -> Formats -> Pickers.
- **What it does:** color pickers (tag colors, folder colors) offer curated palettes plus custom entry; custom colors validate contrast against their surfaces.
- **Rules and edge cases:**
  1. Curated palettes ship per theme, validated (design-tokens pipeline).
  2. Custom entry accepts hex with a preview on the target surface.
  3. Contrast failures warn with the ratio and suggest nearest valid (PLT-002 pattern); for decorative-only uses the warning informs without blocking, and the surface states which uses are decorative.
  4. The picker renders the current value and its usage locations.
  5. Choices persist with the record, not per device.
- **Data:** Color values on records.
- **API and events:** design-tokens pipeline.
- **UI:** Color picker.
- **Repo placement:** Tag and folder editors.
- **Dependencies:** PLT-001, PLT-002, TAG-001.
- **Acceptance:**
  - [ ] Decorative-use distinction (UI test).
  - [ ] Usage listing (UI test).
- **Test plan:** UI.
- **Sources:** design-tokens.ts anchor.
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Strings are catalog entries.

### PCK-005 Picker dismissal and keyboard contract

- **Parent / sub-features:** Parent surface: Settings -> Formats -> Pickers.
- **What it does:** all pickers follow one dismissal contract: escape closes without change, confirm applies, focus returns to the invoking field.
- **Rules and edge cases:**
  1. The contract is invariant across pickers, tested per picker type.
  2. Focus trapping inside the picker is correct and escapable (DLG-002 pattern).
  3. Partial input on dismissal discards silently, documented.
  4. The confirm action labels per picker (Apply date, Apply time), localized.
  5. The contract documents in the component guidance for contributors.
- **Data:** None.
- **API and events:** None.
- **UI:** Picker chrome.
- **Repo placement:** All pickers.
- **Dependencies:** ACC-002, DLG-002, KBD-004.
- **Acceptance:**
  - [ ] Per-type contract tests (UI test set).
  - [ ] Focus return (manual scripted pass).
- **Test plan:** UI; manual.
- **Sources:** WCAG knowledge.
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Confirm labels localize.
