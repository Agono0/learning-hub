# 13.179 Record detail field display (detailed entries)

Header: generated topic stub (spec batch 1, commit 026c3f7). Template: `../00-entry-template.md`. Entry ids: FLD-001, FLD-002, FLD-003, FLD-004, FLD-005. The four stock behaviors (style choices, scope, reset, screen readers) are defined once in `../00-standard-behaviors.md`; ids keep their batch-1 numbers, so gaps are expected.

This file details the FLD block: which metadata fields show on record detail surfaces (created, updated, source, stats) and their ordering. Every entry follows the entry template.
This file is one topic from a generated list, not a baselined work item. `../manifest.json` carries its section, type, coverage and disposition; `../README.md` says what the folder is.

### FLD-001 Field visibility choices

- **Parent / sub-features:** Parent surface: Settings -> Library -> Record details.
- **What it does:** the learner chooses which metadata fields render on record details: created, updated, source, size, study stats; per record family.
- **Rules and edge cases:**
  1. The field catalog lists per family (decks, notes, media, exams); each field toggles.
  2. Defaults show updated and source; the surface states the defaults.
  3. Choices persist per family per device.
  4. Hidden fields stay available in the record's info sheet, stated.
  5. The docs state visibility is display-only; the data always exists.
- **Data:** Per-device per-family field flags.
- **API and events:** Record reads.
- **UI:** Field chooser.
- **Repo placement:** Settings -> Library -> Record details; detail surfaces.
- **Dependencies:** CTX-002, PNL-002.
- **Acceptance:**
  - [ ] Per-family scoping (unit test).
  - [ ] Info-sheet availability (UI test).
- **Test plan:** Unit; UI.
- **Sources:** Our design.
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Field labels localize.

### FLD-002 Field ordering

- **Parent / sub-features:** Parent surface: Settings -> Library -> Record details.
- **What it does:** visible fields order per the learner's arrangement per family; ordering uses drag with keyboard alternative.
- **Rules and edge cases:**
  1. Ordering persists per family per device.
  2. The order applies to the detail header and the info sheet equally.
  3. Reset-to-default exists per family.
  4. Keyboard reordering follows KBD-004.
  5. The docs state ordering never changes data, only display.
- **Data:** Per-device order rows.
- **API and events:** Local persistence.
- **UI:** Order editor.
- **Repo placement:** Settings -> Library -> Record details.
- **Dependencies:** FLD-001, KBD-004.
- **Acceptance:**
  - [ ] Reset behavior (unit test).
  - [ ] Keyboard alternative (manual scripted pass).
- **Test plan:** Unit; manual.
- **Sources:** Our design.
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Strings are catalog entries.

### FLD-003 Date field formatting

- **Parent / sub-features:** Parent surface: Settings -> Library -> Record details.
- **What it does:** date fields render per DTM settings with a per-field choice of absolute or relative display.
- **Rules and edge cases:**
  1. The choice is per field per family; defaults document (updated: relative, created: absolute).
  2. Relative times show absolute on hover or long-press, per FMT rules.
  3. The choice persists per device.
  4. Exports render absolute dates regardless, stated.
  5. The docs state relative times recompute on render, never stored.
- **Data:** Per-device date-format flags.
- **API and events:** Rendering layer.
- **UI:** Date format chooser.
- **Repo placement:** Settings -> Library -> Record details.
- **Dependencies:** DTM-001, FLD-001, FMT-003.
- **Acceptance:**
  - [ ] Reveal behavior (UI test).
  - [ ] Export absolutes (unit test).
- **Test plan:** UI; unit.
- **Sources:** Our design.
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Arabic relative phrasing localizes per FMT rules.

### FLD-004 Provenance fields

- **Parent / sub-features:** Parent surface: Settings -> Library -> Record details.
- **What it does:** provenance fields (source pack, shared-from, import origin) render in their own group with the SGN-003 rules; the group toggles as one.
- **Rules and edge cases:**
  1. The group renders per record where provenance exists; records without provenance show no empty group.
  2. The group's visibility choice persists per device.
  3. Provenance values render in their authored language (SGN rules).
  4. The group always shows in the info sheet regardless of the toggle, stated.
  5. The docs state provenance is factual record-keeping, not endorsement.
- **Data:** Per-device group flag.
- **API and events:** Record reads.
- **UI:** Provenance group display.
- **Repo placement:** Settings -> Library -> Record details; detail surfaces.
- **Dependencies:** FLD-001, SGN-003.
- **Acceptance:**
  - [ ] Empty-group suppression (UI test).
  - [ ] Info-sheet invariant (UI test).
- **Test plan:** UI.
- **Sources:** Our design.
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Provenance renders per authored language with localized labels.

### FLD-005 Study stats fields

- **Parent / sub-features:** Parent surface: Settings -> Library -> Record details.
- **What it does:** study stats fields (due counts, last reviewed, retention) render on study records; the learner chooses which show and their precision per MTR rules.
- **Rules and edge cases:**
  1. The field set lists per study record family; toggles persist per device.
  2. Precision follows MTR-002; units follow MTR-001.
  3. Fields read from the FSRS state and session records, documented.
  4. Empty stats (new records) render a not-yet-studied state, never zeros, stated.
  5. The docs state stats fields are the same data as the stats surfaces, presented compactly.
- **Data:** Per-device stats-field flags.
- **API and events:** Reads fsrs state and session records.
- **UI:** Stats field chooser.
- **Repo placement:** Settings -> Library -> Record details; detail surfaces.
- **Dependencies:** FLD-001, MTR-001, MTR-002, RDR-005.
- **Acceptance:**
  - [ ] Not-yet-studied state (UI test).
  - [ ] Source consistency (code review check).
- **Test plan:** UI; code review.
- **Sources:** fsrs.ts anchor.
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Numerals follow SET-013.
