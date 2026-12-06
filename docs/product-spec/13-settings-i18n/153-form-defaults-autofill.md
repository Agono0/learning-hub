# 13.153 Form defaults and autofill (detailed entries)

Header: generated topic stub (spec batch 1, commit 026c3f7). Template: `../00-entry-template.md`. Entry ids: FRM-001, FRM-002, FRM-003, FRM-004, FRM-005. The four stock behaviors (style choices, scope, reset, screen readers) are defined once in `../00-standard-behaviors.md`; ids keep their batch-1 numbers, so gaps are expected.

This file details the FRM block: default values and memory behavior in the app's own forms (deck creation, note fields, workspace forms). Platform autofill (address, payment) is out of scope; the app stores none of that. Every entry follows the entry template.
This file is one topic from a generated list, not a baselined work item. `../manifest.json` carries its section, type, coverage and disposition; `../README.md` says what the folder is.

### FRM-001 Remembered field values

- **Parent / sub-features:** Parent surface: Settings -> General -> Forms.
- **What it does:** the learner chooses whether creation forms remember last-used values (deck defaults, note folder, tag sets) per form family.
- **Rules and edge cases:**
  1. Remembering toggles per form family: decks, notes, imports, workspace items; defaults on for decks and notes.
  2. Remembered values prefill as suggestions, clearly editable, never locked.
  3. Clearing form memory exists per family and globally, with counts in the confirm (DLG rules).
  4. Memory is local per device; it never syncs, stated.
  5. The docs state remembered values are convenience data, safe to clear.
- **Data:** Per-device remembered-value stores.
- **API and events:** Local persistence.
- **UI:** Memory toggles; clear actions.
- **Repo placement:** Settings -> General -> Forms.
- **Dependencies:** DLG-002, RCL-002, SYN-001.
- **Acceptance:**
  - [ ] Per-family scoping (unit test).
  - [ ] Clear with counts (UI test).
- **Test plan:** Unit; UI.
- **Sources:** Our design.
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Strings are catalog entries.

### FRM-002 Default templates per form family

- **Parent / sub-features:** Parent surface: Settings -> General -> Forms.
- **What it does:** each creation form family can have a learner-defined default template (field presets) applied on new records.
- **Rules and edge cases:**
  1. Templates store field values, not content; the docs list which fields per family participate.
  2. Applying a template prefills; the learner edits freely before saving.
  3. One default template per family; more templates live in the template surface (documented there).
  4. Templates are local per device with a sync opt-in.
  5. Removing a template never affects records created from it, stated.
- **Data:** Template rows per family.
- **API and events:** Local persistence; sync envelope when enabled.
- **UI:** Template editor.
- **Repo placement:** Settings -> General -> Forms.
- **Dependencies:** FRM-001, SYN-001.
- **Acceptance:**
  - [ ] Prefill-not-lock (UI test).
  - [ ] No retroactive effect (unit test).
- **Test plan:** UI; unit.
- **Sources:** Our design.
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Template values accept Arabic.

### FRM-003 Validation message behavior

- **Parent / sub-features:** Parent surface: Settings -> General -> Forms.
- **What it does:** the learner chooses when validation messages appear: on field exit (default) or only on submit; error copy rules are fixed.
- **Rules and edge cases:**
  1. The timing choice is per device and applies app-wide.
  2. Error copy rules are invariant: state what is wrong and how to fix it, one line, per ERR guidance, never blame language.
  3. Submit-time validation always runs regardless of the timing choice; the choice affects display only.
  4. Errors announce to screen readers per ACC-002.
  5. The docs state validation rules themselves never change with this preference.
- **Data:** Per-device timing flag.
- **API and events:** Form state.
- **UI:** Timing chooser.
- **Repo placement:** Settings -> General -> Forms.
- **Dependencies:** ACC-002, EDT-002.
- **Acceptance:**
  - [ ] Display-only scope (code review check).
  - [ ] Announcement behavior (manual scripted pass).
- **Test plan:** Code review; manual.
- **Sources:** Our design.
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Error copy ships in both locales.

### FRM-004 Numeric and date input defaults

- **Parent / sub-features:** Parent surface: Settings -> General -> Forms.
- **What it does:** numeric and date inputs follow the locale format settings (FMT, DTM, CAL blocks); the learner chooses whether inputs also accept the alternate numeral system for convenience.
- **Rules and edge cases:**
  1. With the option on, Arabic-Indic digits in numeric fields parse equivalently to Western digits; stored values keep one canonical form, documented.
  2. Date inputs accept the formats listed in DTM settings; ambiguous inputs prompt rather than guess, stated.
  3. The option is per device.
  4. Parsing never changes stored data retroactively.
  5. The docs list accepted input formats per field type.
- **Data:** Per-device input flag.
- **API and events:** Form parsing.
- **UI:** Input chooser.
- **Repo placement:** Settings -> General -> Forms; Settings -> Formats.
- **Dependencies:** CAL-001, DTM-001, FMT-002, SET-013.
- **Acceptance:**
  - [ ] Equivalent parsing (unit test).
  - [ ] Canonical storage (unit test).
- **Test plan:** Unit.
- **Sources:** cldr-arabic-numbers-dates-bidi-04 (raw credit only).
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Arabic-Indic digit input supported per this entry.

### FRM-005 Form draft recovery

- **Parent / sub-features:** Parent surface: Settings -> General -> Forms.
- **What it does:** long forms (deck imports, workspace forms) keep local drafts; the learner chooses the draft retention and gets a recovery offer on return.
- **Rules and edge cases:**
  1. Drafts save locally on pause or navigate-away, never on a timer that could surprise, documented.
  2. Retention choices: 7 days, 30 days, or until submitted; default 7 days.
  3. The recovery offer shows the draft age and a discard action (DLG rules).
  4. Drafts never sync and never upload, stated.
  5. Drafts clear with form memory (FRM-001) and with privacy clears (RCL-002).
- **Data:** Local draft rows.
- **API and events:** Local persistence.
- **UI:** Recovery offers; retention chooser.
- **Repo placement:** Settings -> General -> Forms; form surfaces.
- **Dependencies:** FRM-001, JRN-001, RCL-002.
- **Acceptance:**
  - [ ] Retention honored (unit test).
  - [ ] Cascade clearing (unit test).
- **Test plan:** Unit.
- **Sources:** Our design.
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Strings are catalog entries.
