# 17.47 Capture backup and export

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
- **What it does:** Round trip tests with large and odd data.
- **Rules and edge cases:**
  1. Unicode names.
  2. Long paths.
  3. Empty media.
  4. Large counts.
  5. CI.
- **Data:** none.
- **API and events:** none.
- **UI:** a screen or setting.
- **Repo placement:** `packages/core/src/backup/tests.ts` (new), tests `packages/core/tests/tests.test.ts` (new)
- **Dependencies:** BCK-001
- **Acceptance:**
  - [ ] Round trip passes.
- **Test plan:** CI.
- **Sources:** our design
- **Baseline:** `[ ]` nothing exists for this yet.
- **Arabic and RTL:** no direction-specific behavior.
