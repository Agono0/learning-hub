# 13.64 Backup schedule depth (detailed entries)

Header: generated topic stub (spec batch 1, commit 026c3f7). Template: `../00-entry-template.md`. Entry ids: BKS-001, BKS-002, BKS-003, BKS-004, BKS-005. The four stock behaviors (style choices, scope, reset, screen readers) are defined once in `../00-standard-behaviors.md`; ids keep their batch-1 numbers, so gaps are expected.
This file is one topic from a generated list, not a baselined work item. `../manifest.json` carries its section, type, coverage and disposition; `../README.md` says what the folder is.

### BKS-001 Automatic local backup cadence

- **Parent / sub-features:** BAK-001.
- **What it does:** automatic local backups run daily, weekly, or off; daily is the default with the time window following device idle.
- **Rules and edge cases:**
  1. Backups never run during an active review or exam session.
  2. A failed backup surfaces in the sync status (OFF-003) with the reason.
  3. The cadence setting shows the last successful backup and its size (STG-003 list linked).
  4. Off means manual only; the screen states the risk plainly without fear copy.
  5. The setting syncs per account but runs per device, stated on screen.
- **Data:** Cadence enum; backup rows.
- **API and events:** Backup module.
- **UI:** Cadence picker.
- **Repo placement:** Settings; backup.
- **Dependencies:** BAK-001, OFF-003, STG-003.
- **Acceptance:**
  - [ ] Active session defers backup (unit test).
  - [ ] Failure surfaces with reason (handler test).
- **Test plan:** Unit; handler.
- **Sources:** Repo code (backup verified).
- **Baseline:** [~] backups exist; [ ] cadence UI.
- **Arabic and RTL:** Strings are catalog entries.

### BKS-002 Backup contents statement

- **Parent / sub-features:** BKS-001.
- **What it does:** the backup screen lists exactly which tables and files the backup includes, generated from the backup module's table list.
- **Rules and edge cases:**
  1. The DEVICE_LOCAL_TABLES set (verified) shows as excluded, with a one-line reason per table class.
  2. The statement versions with the app; a changed table list fails CI until the screen updates.
  3. Media inclusion is a separate toggle with its size impact shown (STG-001 numbers).
  4. The statement links the export matrix (DTA-002) for other formats.
  5. The list renders offline.
- **Data:** Generated from module metadata.
- **API and events:** Backup module.
- **UI:** Contents screen.
- **Repo placement:** Settings; backup.
- **Dependencies:** BKS-001, DTA-002, STG-001.
- **Acceptance:**
  - [ ] Screen matches module list (unit test).
  - [ ] CI fails on drift (CI test).
- **Test plan:** Unit; CI.
- **Sources:** Repo code (backup verified).
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Strings are catalog entries.

### BKS-003 Restore pre-checks

- **Parent / sub-features:** BAK-002.
- **What it does:** restoring a backup runs pre-checks: app version compatibility, free space, and a dry-run count of what changes.
- **Rules and edge cases:**
  1. The dry run reports rows added, replaced and untouched per table.
  2. Version mismatch blocks restore with a plain message naming both versions.
  3. Insufficient space blocks before any write, with the required size shown.
  4. The restore always offers a fresh backup of current state first (BKS-001 path).
  5. Checks run locally; restore works fully offline.
- **Data:** Dry-run report rows.
- **API and events:** Backup module.
- **UI:** Pre-check flow.
- **Repo placement:** Settings; backup.
- **Dependencies:** BAK-002, BKS-001.
- **Acceptance:**
  - [ ] Version mismatch blocks (unit test).
  - [ ] Dry-run counts match post-restore state (handler test).
- **Test plan:** Unit; handler.
- **Sources:** Repo code (backup verified).
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Strings are catalog entries.

### BKS-004 Backup file portability

- **Parent / sub-features:** BKS-001.
- **What it does:** backup files carry a readable manifest (app version, created time, table counts, checksums) so a file is self-describing years later.
- **Rules and edge cases:**
  1. The manifest is plain JSON at the archive root, readable without the app.
  2. Checksums verify on restore and on a standalone verify action.
  3. The file extension and format name are stable; a format change reads old formats forever.
  4. The manifest lists excluded tables (BKS-002) so expectations are explicit.
  5. The format documentation lives in the repo, linked from help.
- **Data:** Manifest in archive.
- **API and events:** Backup module.
- **UI:** Verify action.
- **Repo placement:** Settings; backup; help.
- **Dependencies:** BKS-001, BKS-002, HLP-001.
- **Acceptance:**
  - [ ] Manifest parses and matches content (unit test).
  - [ ] Old-format fixture restores (CI test).
- **Test plan:** Unit; CI.
- **Sources:** Repo code (backup verified).
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Manifest is machine-readable; UI copy localizes.

### BKS-005 Cloud backup separation

- **Parent / sub-features:** BKS-001.
- **What it does:** local backups and sync are separate systems; the settings screen explains the difference and warns that sync is not a backup.
- **Rules and edge cases:**
  1. The explanation states sync propagates deletions while backups preserve history.
  2. A sync-only account (no local backups) shows a gentle recommendation to enable backups, dismissible.
  3. Platform cloud backup (OS-level) is described with its limits in help, marked `proposal` where platform behavior varies.
  4. The screen never claims any cloud copy is encrypted beyond what crypto-sync (verified) provides.
  5. Dismissing the recommendation persists per account.
- **Data:** Dismissal flag in settings store.
- **API and events:** Backup module; sync engine.
- **UI:** Explanation screen.
- **Repo placement:** Settings; backup; sync.
- **Dependencies:** BKS-001, HLP-001, SYN-001.
- **Acceptance:**
  - [ ] Explanation renders from current crypto-sync facts (unit test).
  - [ ] Dismissal persists (handler test).
- **Test plan:** Unit; handler.
- **Sources:** Repo code (crypto-sync verified).
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Explanation is part of TWF.
