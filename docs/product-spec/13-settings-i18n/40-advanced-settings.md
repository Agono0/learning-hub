# 13.40 Advanced and developer settings (detailed entries)

Header: generated topic stub (spec batch 1, commit 026c3f7). Template: `../00-entry-template.md`. Entry ids: ADV-001, ADV-002, ADV-003, ADV-004, ADV-005, ADV-006. The four stock behaviors (style choices, scope, reset, screen readers) are defined once in `../00-standard-behaviors.md`; ids keep their batch-1 numbers, so gaps are expected.
This file is one topic from a generated list, not a baselined work item. `../manifest.json` carries its section, type, coverage and disposition; `../README.md` says what the folder is.

### ADV-001 Advanced section gate

- **Parent / sub-features:** 13/01 general area.
- **What it does:** developer-facing settings live behind an explicit advanced gate the user opens once, with a plain warning.
- **Rules and edge cases:**
  1. The gate states these settings can break things and links the help article (HLP-001).
  2. Opening the gate is per device and persists until closed.
  3. Nothing behind the gate changes on its own; every control is manual.
  4. The gate never hides data-safety settings (BAK, PER blocks), which live outside it.
- **Data:** Gate state per device.
- **API and events:** Local store.
- **UI:** Gate row; advanced section.
- **Repo placement:** Settings.
- **Dependencies:** HLP-001.
- **Acceptance:**
  - [ ] The section stays hidden until the gate opens (UI test).
- **Test plan:** UI.
- **Sources:** Our design.
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Warning strings are catalog entries.

### ADV-002 Database schema info

- **Parent / sub-features:** ABT-001.
- **What it does:** the advanced section shows the current schema version, the migration list applied, and the database file size.
- **Rules and edge cases:**
  1. The migration list reads from the migrations table (verified pattern) with names and dates.
  2. Values copy with the ABT-001 block for support.
  3. No mutation controls exist here; it is read-only.
  4. Sizes format per FMT-005.
- **Data:** Migration rows (existing); file stats.
- **API and events:** Local info endpoint.
- **UI:** Schema info rows.
- **Repo placement:** Settings; `packages/db/src/migrations/` (existing).
- **Dependencies:** ABT-001, FMT-005.
- **Acceptance:**
  - [ ] The list matches the applied migrations table (unit test).
- **Test plan:** Unit.
- **Sources:** Repo code (verified pattern).
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Labels are catalog entries.

### ADV-003 Sync protocol details

- **Parent / sub-features:** SYN-006.
- **What it does:** advanced users see sync internals: last envelope sizes, conflict counts, and the encryption state (SYN-007) in technical terms.
- **Rules and edge cases:**
  1. Values are read-only diagnostics; clearing counters is one action with confirm.
  2. Envelope details never include content, sizes and counts only (AIF-007 rule).
  3. The screen links SYN-006 for the plain-language version.
  4. Timestamps per CAL-024.
- **Data:** Sync counters (existing concepts).
- **API and events:** Sync status endpoint.
- **UI:** Sync details screen.
- **Repo placement:** Settings; sync layer.
- **Dependencies:** AIF-007, CAL-024, SYN-006, SYN-007.
- **Acceptance:**
  - [ ] Cleared counters restart from zero (unit test).
- **Test plan:** Unit.
- **Sources:** Repo code (sync modules verified).
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Labels are catalog entries.

### ADV-004 Experimental feature flags

- **Parent / sub-features:** ABT-007.
- **What it does:** behind the gate, experimental flags toggle individually with their risk notes; every flag states what it changes.
- **Rules and edge cases:**
  1. Each flag names its risk (data shape, performance, instability) in plain words.
  2. Flags changing data shapes require a backup reminder (BAK-004) before enabling.
  3. A reset-all-flags action returns every flag to default.
  4. Flags never enable paid or external services; nothing here costs money.
- **Data:** Flag states per device.
- **API and events:** Local store.
- **UI:** Flag list with notes.
- **Repo placement:** Settings.
- **Dependencies:** ABT-007, ADV-001, BAK-004.
- **Acceptance:**
  - [ ] Reset returns all flags to defaults (unit test).
- **Test plan:** Unit; UI.
- **Sources:** Our design.
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Risk notes are catalog entries.

### ADV-005 Local data repair tools

- **Parent / sub-features:** ADV-002.
- **What it does:** advanced repair actions: rebuild search index, recompute scheduler cache, verify integrity, each with progress and a result line.
- **Rules and edge cases:**
  1. Every tool states what it does and that it never deletes content.
  2. Tools run cancellable; cancelling leaves the prior state.
  3. Results list counts checked and fixed.
  4. Tools never run on their own; they are manual only.
- **Data:** Tool run rows.
- **API and events:** Maintenance routes.
- **UI:** Repair tool list.
- **Repo placement:** Settings; db layer.
- **Dependencies:** ADV-002.
- **Acceptance:**
  - [ ] A cancelled run leaves the database consistent (handler test).
- **Test plan:** Handler; unit.
- **Sources:** Our design.
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Strings are catalog entries.

### ADV-006 Full app reset

- **Parent / sub-features:** ADV-001.
- **What it does:** the last advanced action resets the app to first-run state, behind the BAK-006 typed confirmation and the BAK-008 export offer.
- **Rules and edge cases:**
  1. The reset states exactly what is deleted (local data, settings, caches) and what survives (server-side account data per PFL-006).
  2. The export offer (BAK-008) shows before the final confirm.
  3. After reset, the app restarts into FRO-001.
  4. The action logs in the ABT-001 diagnostics block until restart.
- **Data:** None new.
- **API and events:** Account routes; local store.
- **UI:** Reset flow.
- **Repo placement:** Settings.
- **Dependencies:** ADV-001, BAK-006, BAK-008, FRO-001, PFL-006.
- **Acceptance:**
  - [ ] Reset lands on the first-run language screen (manual check).
- **Test plan:** Manual; handler.
- **Sources:** Our design.
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Flow strings are catalog entries.
