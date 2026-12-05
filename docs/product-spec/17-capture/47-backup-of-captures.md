# 17.47 Capture backup and export

**Status:** reachable - `packages/db/src/sync.ts` exists and the import graph reaches it; `packages/db/tests/context-variability-sync.test.ts` imports it; not driven in a browser.

Header: repo checked at commit 37105ab. Template: `../00-entry-template.md`. These entries cover exporting and backing up captures in open formats. No paid services. Core capture is 17.1 to 17.16.

### BCK-001 Full export of captures

- **Parent / sub-features:** BCK-000 backup. Children BCK-002 to BCK-008.
- **What it does:** Export all captures with media in a zip and a manifest file.
- **Rules and edge cases:**
  1. Manifest lists items.
  2. Open formats.
  3. Progress and cancel.
  4. Checksum list.
  5. Size estimate first.
- **Data:** none.
- **API and events:** none.
- **UI:** a screen or setting.
- **Repo placement:** `packages/core/src/backup/export.ts` (new), tests `packages/core/tests/export.test.ts` (new)
- **Dependencies:** VMR-001
- **Acceptance:**
  - [ ] Manifest matches contents.
- **Test plan:** Unit.
- **Sources:** our design
- **Baseline:** `[ ]` nothing exists for this yet.
- **Arabic and RTL:** no direction-specific behavior.

### BCK-002 Incremental export

- **Parent / sub-features:** BCK-001.
- **What it does:** Later exports include only changes since the last one.
- **Rules and edge cases:**
  1. Last export marker.
  2. Deleted items listed.
  3. Verify chain.
  4. Full export option.
  5. Local state.
- **Data:** none.
- **API and events:** none.
- **UI:** a screen or setting.
- **Repo placement:** `packages/core/src/backup/incremental.ts` (new), tests `packages/core/tests/incremental.test.ts` (new)
- **Dependencies:** BCK-001
- **Acceptance:**
  - [ ] Only changes exported.
- **Test plan:** Unit.
- **Sources:** our design
- **Baseline:** `[ ]` nothing exists for this yet.
- **Arabic and RTL:** no direction-specific behavior.

### BCK-003 Restore from export

- **Parent / sub-features:** BCK-001.
- **What it does:** Restoring reads the manifest, checks files and imports with dedupe.
- **Rules and edge cases:**
  1. Dry run.
  2. Skips existing ids.
  3. Errors listed.
  4. Media verified by checksum.
  5. Partial restore of one course.
- **Data:** none.
- **API and events:** none.
- **UI:** a screen or setting.
- **Repo placement:** `packages/core/src/backup/restore.ts` (new), tests `packages/core/tests/restore.test.ts` (new)
- **Dependencies:** BCK-001
- **Acceptance:**
  - [ ] Restore round trips.
- **Test plan:** Round trip test.
- **Sources:** our design
- **Baseline:** `[ ]` nothing exists for this yet.
- **Arabic and RTL:** no direction-specific behavior.

### BCK-004 Scheduled local backups

- **Parent / sub-features:** BCK-001.
- **What it does:** An optional schedule writes a backup to a user chosen folder.
- **Rules and edge cases:**
  1. Off default.
  2. Keep last 5 (proposal).
  3. Run when charging on mobile.
  4. Failure notice.
  5. No cloud service.
- **Data:** none.
- **API and events:** none.
- **UI:** a screen or setting.
- **Repo placement:** `packages/core/src/backup/schedule.ts` (new), tests `packages/core/tests/schedule.test.ts` (new)
- **Dependencies:** BCK-001
- **Acceptance:**
  - [ ] Keeps last five.
- **Test plan:** Unit.
- **Sources:** our design
- **Baseline:** `[ ]` nothing exists for this yet.
- **Arabic and RTL:** no direction-specific behavior.

### BCK-005 Backup encryption option

- **Parent / sub-features:** BCK-001.
- **What it does:** Backups can be protected by a user passphrase using standard libraries.
- **Rules and edge cases:**
  1. Optional.
  2. Passphrase never stored.
  3. Warning about loss.
  4. Standard format.
  5. Verification step.
- **Data:** none.
- **API and events:** none.
- **UI:** a screen or setting.
- **Repo placement:** `packages/core/src/backup/encrypt.ts` (new), tests `packages/core/tests/encrypt.test.ts` (new)
- **Dependencies:** BCK-001
- **Acceptance:**
  - [ ] Wrong passphrase fails safely.
  - [ ] Unverified library choice.
- **Test plan:** Unit.
- **Sources:** our design
- **Baseline:** `[ ]` nothing exists for this yet.
- **Arabic and RTL:** no direction-specific behavior.

### BCK-006 Backup verification

- **Parent / sub-features:** BCK-001.
- **What it does:** A verify action opens an export and checks counts and checksums.
- **Rules and edge cases:**
  1. Report.
  2. No import.
  3. Run after export.
  4. Schedule option.
  5. Errors list.
- **Data:** none.
- **API and events:** none.
- **UI:** a screen or setting.
- **Repo placement:** `packages/core/src/backup/verify.ts` (new), tests `packages/core/tests/verify.test.ts` (new)
- **Dependencies:** BCK-001
- **Acceptance:**
  - [ ] Detects a changed file.
- **Test plan:** Unit.
- **Sources:** our design
- **Baseline:** `[ ]` nothing exists for this yet.
- **Arabic and RTL:** no direction-specific behavior.

### BCK-007 Export of settings and rules

- **Parent / sub-features:** BCK-001.
- **What it does:** Settings, rules and snippets export separately.
- **Rules and edge cases:**
  1. JSON with version.
  2. Secrets excluded.
  3. Import validates.
  4. Per device keys excluded.
  5. Merge option.
- **Data:** none.
- **API and events:** none.
- **UI:** a screen or setting.
- **Repo placement:** `packages/core/src/backup/settings.ts` (new), tests `packages/core/tests/settings.test.ts` (new)
- **Dependencies:** KRN-005
- **Acceptance:**
  - [ ] Secrets excluded.
- **Test plan:** Unit.
- **Sources:** our design
- **Baseline:** `[ ]` nothing exists for this yet.
- **Arabic and RTL:** no direction-specific behavior.

### BCK-008 Backup tests

- **Parent / sub-features:** BCK-001.
- **What it does:** Round trip tests for the capture export and import with odd names, empty media and large counts, with exact expected checks.
- **Rules and edge cases:**
  1. Round trip rule: export then import into an empty store must give the same set of ids, bodies and media hashes; the manifest checksum list must match the zip entries.
  2. Unicode: capture titles 'مذكرة 1', 'ノート', 'e\u0301' (decomposed e acute) produce file names that survive the zip, and import restores the titles byte for byte; the file name uses the id and not the title, so characters never break paths.
  3. Long paths: a title of 300 characters yields a file name of at most 100 characters made of the id; the full title stays in the manifest.
  4. Empty media: a capture whose media file has 0 bytes is exported with `size: 0`, flagged in the manifest and imported as 'media missing' without failing the import.
  5. Large counts: 10000 captures with 2000 media files export with progress events at least every 500 items and use no more than 200 MB of memory (streaming, proposal limit).
  6. Cancel at item 4000 leaves no partial zip and no change to the store.
  7. Corrupt zip entry: one entry with a wrong checksum is reported by name, and the other entries import.
- **Data:** Fixtures: 3 unicode titles, 1 title of 300 characters, 1 zero byte media file, a generated set of 10000 captures.
- **API and events:** Functions under test: `exportCaptures(store, sink)`, `importCaptures(source, store)`, `verifyManifest(zip)`.
- **UI:** Progress text 'Exported 4000 of 10000' and a Cancel button that is focusable and named.
- **Repo placement:** `packages/core/src/backup/tests.ts` (new), tests `packages/core/tests/tests.test.ts` (new)
- **Dependencies:** BCK-001
- **Acceptance:**
  - [ ] Ids, bodies and media hashes are equal after the round trip.
  - [ ] The three unicode titles are restored byte for byte.
  - [ ] The 300 character title appears whole in the manifest and as at most 100 characters in the file name.
  - [ ] A zero byte media file imports as 'media missing' without failure.
  - [ ] Cancel at 4000 leaves no zip and no store change.
  - [ ] A corrupt entry is named and others import.
- **Test plan:** Vitest `packages/core/tests/backup-roundtrip.test.ts`: `roundtrip_equal_ids_bodies_hashes`, `unicode_titles_byte_equal`, `long_title_file_name_100`, `zero_byte_media_flagged`, `ten_thousand_progress_every_500`, `memory_under_200mb_streaming`, `cancel_at_4000_no_partial`, `corrupt_entry_named`.
- **Sources:** our design
- **Baseline:** `[ ]` the export code does not exist; import side effects follow the sync merge rules in `packages/db/src/sync.ts` (read).
- **Arabic and RTL:** no direction-specific behavior.
