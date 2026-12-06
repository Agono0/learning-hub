# 13.66 Advanced and developer options (detailed entries)

Header: generated topic stub (spec batch 1, commit 026c3f7). Template: `../00-entry-template.md`. Entry ids: DVO-001, DVO-002, DVO-003, DVO-004, DVO-005. The four stock behaviors (style choices, scope, reset, screen readers) are defined once in `../00-standard-behaviors.md`; ids keep their batch-1 numbers, so gaps are expected.
This file is one topic from a generated list, not a baselined work item. `../manifest.json` carries its section, type, coverage and disposition; `../README.md` says what the folder is.

### DVO-001 Advanced section gating

- **Parent / sub-features:** SET-001.
- **What it does:** the Advanced section hides behind an explicit enable, and its screens state that changes here can break workflows.
- **Rules and edge cases:**
  1. Enabling Advanced is a deliberate toggle, persisted per device, not synced.
  2. Each Advanced screen leads with a one-line risk statement in plain words.
  3. Destructive entries in Advanced always confirm with typed text or a long-press, never a single tap.
  4. Disabling Advanced restores every Advanced-controlled value to defaults, listed before confirming.
  5. The section never hides behind a secret gesture; the toggle is visible in settings.
- **Data:** Advanced flag on device.
- **API and events:** Settings routes.
- **UI:** Advanced gate.
- **Repo placement:** Settings.
- **Dependencies:** SET-001.
- **Acceptance:**
  - [ ] Disable restores defaults with the list shown (handler test).
  - [ ] No secret-gesture path exists (manual check).
- **Test plan:** Handler; manual.
- **Sources:** Our design.
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Strings are catalog entries.

### DVO-002 Sync diagnostics and conflict inspector

- **Parent / sub-features:** DVO-001.
- **What it does:** a diagnostic view lists recent sync operations with outcomes and lets the learner inspect conflicts field by field.
- **Rules and edge cases:**
  1. Conflict inspection shows local value, remote value and the chosen resolution for each conflicted field.
  2. Timestamps render with timezone (TWF block) and monotonic sequence ids so ordering is unambiguous.
  3. The view redacts content bodies by default; revealing them is per-item with a tap and says they stay on device.
  4. The view exports a scrubbed report following STG-005 rules.
  5. No manual conflict re-resolution exists here; the view is read-only, stated on screen.
- **Data:** Sync log rows (verified crypto-sync log).
- **API and events:** Sync engine.
- **UI:** Diagnostics view.
- **Repo placement:** Settings; advanced.
- **Dependencies:** DVO-001, STG-005, SYN-001, TWF-001.
- **Acceptance:**
  - [ ] Bodies redacted by default (UI test).
  - [ ] Export scrubbed (unit test).
- **Test plan:** UI; unit.
- **Sources:** Repo code (crypto-sync verified).
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Strings are catalog entries.

### DVO-003 Database maintenance actions

- **Parent / sub-features:** DVO-001.
- **What it does:** Advanced offers vacuum and integrity-check actions with progress, expected duration ranges and result reports.
- **Rules and edge cases:**
  1. Both actions lock editing while running and say so before starting.
  2. The integrity check reports per-table results, not a single pass-fail.
  3. A failed integrity check recommends restore-from-backup (BKS-003) with a direct link.
  4. Duration ranges are honest estimates marked `proposal`, updated from real telemetry (ANL-001 local only).
  5. The actions run offline and never touch synced state beyond local storage.
- **Data:** Maintenance run rows.
- **API and events:** Local database.
- **UI:** Maintenance screen.
- **Repo placement:** Settings; advanced.
- **Dependencies:** BKS-003, DVO-001.
- **Acceptance:**
  - [ ] Editing locked during run (unit test).
  - [ ] Per-table results render (UI test).
- **Test plan:** Unit; UI.
- **Sources:** Our design.
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Strings are catalog entries.

### DVO-004 Feature flag preview

- **Parent / sub-features:** DVO-001.
- **What it does:** unfinished features ship behind flags listed in Advanced with their stability notes; enabling one is per device.
- **Rules and edge cases:**
  1. Each flag states its stability (experimental, unstable) and what could break, honestly.
  2. Flags never sync; a new device starts with all flags off.
  3. Enabled flags list on the diagnostics report (DVO-002 export) so support can see them.
  4. A graduated feature removes its flag and migrates settings automatically, with a changelog line.
  5. No flag ever bypasses privacy guarantees (PER-006) or validation (verified validateCardContent).
- **Data:** Flag rows on device.
- **API and events:** Local.
- **UI:** Flag list.
- **Repo placement:** Settings; advanced.
- **Dependencies:** DVO-001, DVO-002, PER-006.
- **Acceptance:**
  - [ ] Flags absent from sync payloads (unit test).
  - [ ] Graduation migrates settings (unit test).
- **Test plan:** Unit.
- **Sources:** Our design.
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Flag descriptions are catalog entries.

### DVO-005 Stress-test data generator

- **Parent / sub-features:** DVO-001.
- **What it does:** Advanced includes a generator that creates large local test datasets (1k, 10k, 50k cards) for performance testing, clearly marked and removable in one action.
- **Rules and edge cases:**
  1. Generated data is flagged and excluded from stats, streaks, exports and sync by default.
  2. Opting into syncing test data is a separate explicit toggle with a warning.
  3. The cleanup action removes every generated row and reports counts (ARE-295 pattern).
  4. The generator states expected storage use before running (STG-001 numbers).
  5. Generated Arabic content uses real text samples, marked as test data.
- **Data:** Generated rows with flags.
- **API and events:** Local generator.
- **UI:** Generator screen.
- **Repo placement:** Settings; advanced.
- **Dependencies:** ARE-295, DVO-001, STG-001.
- **Acceptance:**
  - [ ] Cleanup removes all flagged rows (handler test).
  - [ ] Stats exclude test data by default (unit test).
- **Test plan:** Handler; unit.
- **Sources:** Our design.
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Arabic samples render correctly.
