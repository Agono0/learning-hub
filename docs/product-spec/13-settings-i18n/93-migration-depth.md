# 13.93 Migration depth (detailed entries)

Header: generated topic stub (spec batch 1, commit 026c3f7). Template: `../00-entry-template.md`. Entry ids: MGR-001, MGR-002, MGR-003, MGR-004, MGR-005. The four stock behaviors (style choices, scope, reset, screen readers) are defined once in `../00-standard-behaviors.md`; ids keep their batch-1 numbers, so gaps are expected.
This file is one topic from a generated list, not a baselined work item. `../manifest.json` carries its section, type, coverage and disposition; `../README.md` says what the folder is.

### MGR-001 Migration dry-run report

- **Parent / sub-features:** UPG-004.
- **What it does:** before a version with migrations applies, Advanced offers a dry run reporting what each migration will touch.
- **Rules and edge cases:**
  1. The dry run reports per-migration affected row counts without changing data.
  2. The report matches the real run's log format so results compare.
  3. Dry runs never run during exams or sessions; the screen checks.
  4. The report copies as text for support.
  5. The feature lives in Advanced (DVO-001 gating).
- **Data:** Dry-run report rows.
- **API and events:** Database; update module.
- **UI:** Dry-run screen.
- **Repo placement:** Settings; advanced.
- **Dependencies:** DVO-001, DVO-003, UPG-004.
- **Acceptance:**
  - [ ] Counts match real run on fixture (integration test).
  - [ ] No data change from dry run (unit test).
- **Test plan:** Integration; unit.
- **Sources:** Repo code (migrations verified).
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Strings are catalog entries.

### MGR-002 Migration failure recovery

- **Parent / sub-features:** MGR-001.
- **What it does:** a failed migration rolls back cleanly or offers restore-from-backup with the exact failure named.
- **Rules and edge cases:**
  1. The failure screen names the migration and its error in plain words plus technical detail collapsed.
  2. Rollback returns the app to the pre-update state and version, verified per migration in CI.
  3. The restore path (BKS-003) pre-checks run before offering.
  4. Support export from the failure screen scrubs per STG-005.
  5. The app never half-applies a migration silently.
- **Data:** Failure log rows.
- **API and events:** Database; update module.
- **UI:** Failure screen.
- **Repo placement:** Updater; advanced.
- **Dependencies:** BKS-003, MGR-001, STG-005, UPG-004.
- **Acceptance:**
  - [ ] Rollback verified per migration (CI test).
  - [ ] No partial state (integration test).
- **Test plan:** CI; integration.
- **Sources:** Repo code (migrations verified).
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Strings are catalog entries.

### MGR-003 Migration history log

- **Parent / sub-features:** MGR-001.
- **What it does:** the app keeps a local log of every migration ever run: version, migration, duration, outcome.
- **Rules and edge cases:**
  1. The log survives app reinstalls only via backups; the screen says so.
  2. Entries show in Advanced with durations.
  3. The log exports for support (STG-005 scrub).
  4. Failed attempts log with their errors.
  5. The log never contains content data, only schema facts.
- **Data:** Migration log rows.
- **API and events:** Database.
- **UI:** Migration log.
- **Repo placement:** Settings; advanced.
- **Dependencies:** DVO-002, MGR-001, STG-005.
- **Acceptance:**
  - [ ] Log covers fixture migrations (unit test).
  - [ ] Export scrubbed (unit test).
- **Test plan:** Unit.
- **Sources:** Repo code (migrations verified).
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Strings are catalog entries.

### MGR-004 Cross-device schema alignment

- **Parent / sub-features:** MGR-001.
- **What it does:** sync requires schema compatibility; a device behind on migrations shows a holding state until updated.
- **Rules and edge cases:**
  1. The holding screen states the device must update to sync, with the update action.
  2. Local-only use continues while held; no data locks.
  3. The schema version shows in the DEV-005 capability matrix.
  4. The check uses the sync protocol's version handshake (verified crypto-sync versioning).
  5. The state resolves automatically after update.
- **Data:** Schema version rows.
- **API and events:** Sync engine; update module.
- **UI:** Holding screen.
- **Repo placement:** Settings; sync; about.
- **Dependencies:** DEV-005, MGR-001, SYN-001, UPG-001.
- **Acceptance:**
  - [ ] Held device syncs nothing (handler test).
  - [ ] Local use unaffected (unit test).
- **Test plan:** Handler; unit.
- **Sources:** Repo code (crypto-sync verified).
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Strings are catalog entries.

### MGR-005 Legacy data importers

- **Parent / sub-features:** MGR-001.
- **What it does:** migrations that convert old formats (for example pre-change card fields) report converted counts and keep originals until confirmed.
- **Rules and edge cases:**
  1. The conversion report lists per-type counts with samples.
  2. Originals purge after the learner confirms the converted data looks right, or automatically after 30 days (`proposal`) with a warning at 7 days.
  3. The confirm screen links affected surfaces to spot-check.
  4. Conversions log in the migration history (MGR-003).
  5. The flow exists only for migrations that reshape user data, stated in the release notes (UPG-003).
- **Data:** Conversion staging rows.
- **API and events:** Database.
- **UI:** Conversion report.
- **Repo placement:** Updater; settings; advanced.
- **Dependencies:** MGR-003, TRS-003, UPG-003.
- **Acceptance:**
  - [ ] Originals kept until confirm (integration test).
  - [ ] Purge warning fires (unit test).
- **Test plan:** Integration; unit.
- **Sources:** Repo code (migrations verified).
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Strings are catalog entries.
