# 13.52 Storage management settings (detailed entries)

Header: generated topic stub (spec batch 1, commit 026c3f7). Template: `../00-entry-template.md`. Entry ids: STG-001, STG-002, STG-003, STG-004, STG-005. The four stock behaviors (style choices, scope, reset, screen readers) are defined once in `../00-standard-behaviors.md`; ids keep their batch-1 numbers, so gaps are expected.
This file is one topic from a generated list, not a baselined work item. `../manifest.json` carries its section, type, coverage and disposition; `../README.md` says what the folder is.

### STG-001 Storage usage breakdown

- **Parent / sub-features:** SET-001.
- **What it does:** settings show storage by category: cards, media, audio, exam packets, backups, logs, with real byte counts.
- **Rules and edge cases:**
  1. Counts come from measured file and database sizes, not estimates, and state their measure time.
  2. Each category links its management action.
  3. The total reconciles with the OS-reported app size within a stated tolerance.
  4. The breakdown renders offline.
- **Data:** Measured sizes.
- **API and events:** Local storage APIs.
- **UI:** Breakdown list.
- **Repo placement:** Settings; storage.
- **Dependencies:** SET-001.
- **Acceptance:**
  - [ ] Category counts sum to the stated total (unit test).
- **Test plan:** Unit.
- **Sources:** Repo code (media, backup verified).
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Byte sizes follow locale number rules (FMT block).

### STG-002 Media cache eviction

- **Parent / sub-features:** STG-001.
- **What it does:** cached media evicts least-recently-used first when storage pressure hits, with a learner-set cache ceiling.
- **Rules and edge cases:**
  1. The ceiling options are 500MB, 2GB, 5GB, unlimited (`proposal`).
  2. Eviction never removes media for cards due in the next 7 days.
  3. Evicted media re-downloads per the OFF-002 policy when viewed.
  4. The eviction log shows the last eviction time and freed space.
- **Data:** Cache rows with last-used.
- **API and events:** Media module.
- **UI:** Ceiling picker; eviction info.
- **Repo placement:** Settings; storage.
- **Dependencies:** MED-001, OFF-002, STG-001.
- **Acceptance:**
  - [ ] Due-soon media survives eviction (unit test).
- **Test plan:** Unit.
- **Sources:** Repo code (media verified).
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Strings are catalog entries.

### STG-003 Backup retention on device

- **Parent / sub-features:** STG-001.
- **What it does:** local automatic backups keep the last 3 (`proposal`), with size shown per backup and manual delete.
- **Rules and edge cases:**
  1. The newest backup is never deletable from this screen.
  2. Backups follow the backup module's format (verified `backup.ts`).
  3. DEVICE_LOCAL_TABLES (verified) are marked as excluded from backup restore expectations here, in plain copy.
  4. The screen links the export flow (BAK block) for keeping a copy elsewhere.
- **Data:** Backup file rows.
- **API and events:** Backup module.
- **UI:** Backup list; delete.
- **Repo placement:** Settings; storage; backup.
- **Dependencies:** BAK-001, STG-001.
- **Acceptance:**
  - [ ] Newest backup delete is refused (handler test).
- **Test plan:** Handler.
- **Sources:** Repo code (backup verified).
- **Baseline:** [~] backups exist; [ ] management UI.
- **Arabic and RTL:** Strings are catalog entries.

### STG-004 Exam packet storage

- **Parent / sub-features:** STG-001.
- **What it does:** offline exam packets (ARE-301) appear as their own storage category with per-packet delete.
- **Rules and edge cases:**
  1. Deleting a packet with in-progress attempts asks keep-attempts or discard (ARE-302 outcomes stated).
  2. Expired packets (ARE-305) offer a clean-up-all action with counts.
  3. The category shows which packets are device-bound and cannot be re-downloaded.
  4. Counts here match the offline exam list (OFF-004).
- **Data:** Packet rows.
- **API and events:** Local file handling.
- **UI:** Packet storage list.
- **Repo placement:** Settings; storage; exams.
- **Dependencies:** ARE-301, ARE-302, ARE-305, OFF-004, STG-001.
- **Acceptance:**
  - [ ] Counts match OFF-004 list on fixtures (unit test).
- **Test plan:** Unit.
- **Sources:** Our design.
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Strings are catalog entries.

### STG-005 Log and diagnostic storage

- **Parent / sub-features:** STG-001.
- **What it does:** local diagnostic logs rotate at 20MB (`proposal`) and can be cleared or exported for support.
- **Rules and edge cases:**
  1. Logs contain no card content, per the privacy guarantee stated in PER-006.
  2. Export scrubs account identifiers before writing the file.
  3. Clearing logs asks once and reports freed space.
  4. Rotation is automatic and needs no setting.
- **Data:** Log files.
- **API and events:** Local.
- **UI:** Log actions.
- **Repo placement:** Settings; storage; advanced.
- **Dependencies:** PER-006, STG-001.
- **Acceptance:**
  - [ ] Exported log contains no identifier strings from a fixture list (unit test).
- **Test plan:** Unit.
- **Sources:** Our design.
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Strings are catalog entries.
