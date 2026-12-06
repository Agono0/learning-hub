# 27.60 Restoring an old backup over a newer vault

**Baseline recheck, 2026-12-05, main 02520e002e:** 7 entries in this file moved from `[ ]` to `[~]` or `[x]` after finding code tagged with the entry id. Only the Baseline line changed; acceptance boxes and all other fields are as they were. Entries with no tagged code stay `[ ]`.

**Status:** reachable - `apps/web/src/components/backup/BackupInspectionPanel.tsx` exists and the import graph reaches it; `apps/web/tests/backup-inspection-state.test.ts` imports it; not driven in a browser.

A person can restore a backup that is older than what is on their devices. These entries say what the vault does with the gap, and what it refuses.

### ENC-590 A restore is a comparison, not an overwrite

- **Parent / sub-features:** children ENC-591 (gaps), ENC-594 (refusal), ENC-599 (limits)
- **What it does:** A restore reads the backup and compares it with the current service state before writing anything local.
- **Rules and edge cases:**
  - 1. The comparison covers item ids, version numbers, epochs, and the key store's check value.
  - 2. Items in the backup that are newer than the service copy are restored, and items older are skipped with a count.
  - 3. Items deleted on the service after the backup was taken are not resurrected, and the count is reported.
  - 4. Nothing is written until the comparison finishes, so a cancel leaves the device untouched.
  - 5. The comparison report is shown before the write, with three counts: restore, skip, deleted since.
  - 6. A test asserts that a cancel before the write changes no local state.
  - 7. The report is kept in the device's diagnostics for 30 days.
- **Data:** the comparison report.
- **API and events:** none.
- **UI:** The report before the write.
- **Repo placement:** `packages/core/src/vault/restore.ts` (new).
- **Dependencies:** ENC-460, ENC-531, ENC-591.
- **Acceptance:**
  - [ ] Four things are compared.
  - [ ] Newer backup items restore and older ones skip with a count.
  - [ ] Deleted items are not resurrected.
  - [ ] No write before the comparison.
  - [ ] Three counts are shown.
  - [ ] The cancel test exists.
  - [ ] The report is kept 30 days.
- **Test plan:** a comparison test, a cancel test, a deleted item test.
- **Sources:** our design.
- **Baseline:** `[~]` backup and restore exist at the product level, not at the vault level: `packages/db/src/repos/backup-schedule.ts` (`BackupSchedule` line 11, `getBackupSchedule` 64, `setBackupSchedule` 77, `recordBackupRun` 122, `markBackupRestored` 143), with the web side at `apps/web/src/lib/backup-inspection-state.ts:24` (`canRestoreBackup`) and `apps/web/src/components/backup/BackupInspectionPanel.tsx:20`. Page versions have their own restore: `recordPageRestore` at `packages/db/src/repos/page-history.ts:757`, called from `packages/db/src/repos/pages.ts:423`. What does not exist is a vault restore that compares a backup with service state before writing: `packages/core/src/vault/restore.ts` is absent.
- **Arabic and RTL:** The report is Arabic with counts in Arabic digits.

### ENC-591 When the backup uses an older epoch

- **Parent / sub-features:** parent ENC-590
- **What it does:** A backup from an older epoch restores its content under that epoch, and the content stays readable because the old key is kept while referenced.
- **Rules and edge cases:**
  - 1. Each restored item keeps the epoch recorded in the backup, and the vault fetches that epoch key if the device lacks it.
  - 2. A restored item under an old epoch is written to the service under that epoch, and the re-encryption job can move it later (ENC-533).
  - 3. The restore is refused when the old epoch key no longer exists, and the refusal names the epoch count.
  - 4. A partially restorable backup restores what it can and lists the epochs it could not reach.
  - 5. A test asserts that a restored item under an old epoch decrypts on a device that only has the current epoch, by fetching the old key.
  - 6. The restore never rewrites an item into the current epoch silently, because that would need a key the backup's owner may not hold.
  - 7. The report separates items by epoch, so a person can see what came from where.
- **Data:** per item epoch from the backup.
- **API and events:** none.
- **UI:** The per epoch breakdown.
- **Repo placement:** `packages/core/src/vault/restore.ts` (new).
- **Dependencies:** ENC-531, ENC-533, ENC-590.
- **Acceptance:**
  - [ ] The epoch from the backup is kept.
  - [ ] The key is fetched when missing.
  - [ ] The restore is refused when the key is gone.
  - [ ] A partial restore lists unreachable epochs.
  - [ ] The fetch test exists.
  - [ ] No silent rewrite.
  - [ ] The report is broken down by epoch.
- **Test plan:** an epoch test, a missing key test, a partial restore test.
- **Sources:** our design.
- **Baseline:** `[~]` Verified 2026-12-05 at main 02520e002e: code tagged with this id exists in `packages/core/src/private-vault/backup-restore-guard.ts`. Not every acceptance box was run, so the boxes are untouched. Earlier note, stale: nothing exists: there is no epoch in the vault, so no backup can carry one (see file 54).
- **Arabic and RTL:** Epoch numbers stay in Latin digits.

### ENC-592 A restore that conflicts with a pending write

- **Parent / sub-features:** parent ENC-590; children ENC-230
- **What it does:** A pending local write wins over an older backup copy of the same item, and the backup copy becomes a conflict copy.
- **Rules and edge cases:**
  - 1. The pending write is compared by version number, and a pending version newer than the backup is kept as the current version.
  - 2. The backup's version is stored as a conflict copy, not merged.
  - 3. The conflict copy keeps the backup's epoch, so it may need an old key to read.
  - 4. A test asserts that a restore never overwrites a pending write.
  - 5. The conflict copy appears in the item's history as a separate item, per the normal conflict rules.
  - 6. The report names the count of conflict copies created.
  - 7. A person can delete the conflict copy, and the deletion follows the normal rules.
- **Data:** none new.
- **API and events:** none.
- **UI:** The conflict copy as any other.
- **Repo placement:** `packages/core/src/vault/restore.ts` (new).
- **Dependencies:** ENC-230, ENC-590, ENC-591.
- **Acceptance:**
  - [ ] Version numbers decide.
  - [ ] The backup copy becomes a conflict copy.
  - [ ] Its epoch is kept.
  - [ ] The no overwrite test exists.
  - [ ] It appears as a separate item.
  - [ ] The count is reported.
  - [ ] Deleting it follows the normal rules.
- **Test plan:** a pending write test, a conflict copy test, a delete test.
- **Sources:** our design.
- **Baseline:** `[~]` Verified 2026-12-05 at main 02520e002e: code tagged with this id exists in `packages/core/src/private-vault/backup-restore-guard.ts`. Not every acceptance box was run, so the boxes are untouched. Earlier note, stale: nothing exists: no vault restore, so no conflict between a restore and a pending write.
- **Arabic and RTL:** The conflict label is Arabic.

### ENC-593 A restore onto a device that has never enrolled

- **Parent / sub-features:** parent ENC-590; children ENC-110
- **What it does:** A backup cannot enrol a device by itself, because the backup does not hold the key material the ceremony needs.
- **Rules and edge cases:**
  - 1. The device runs the normal ceremony first, and the restore runs after it.
  - 2. A backup that contains a wrapped key for the old device is not used, and the wrapping is ignored.
  - 3. The person is told in one sentence that the backup restores content and not the device's key.
  - 4. A person who has no recovery route and only a backup cannot restore, and the screen says so plainly.
  - 5. A test asserts that a restore without an enrolled device is refused.
  - 6. The refusal offers the ceremony as the next step and keeps the backup untouched.
  - 7. The restore never writes a device record from the backup, since device identity is new on each enrolment.
- **Data:** none new.
- **API and events:** none.
- **UI:** The one sentence and the refusal.
- **Repo placement:** `packages/core/src/vault/restore.ts` (new).
- **Dependencies:** ENC-110, ENC-070, ENC-590.
- **Acceptance:**
  - [ ] Ceremony first, restore after.
  - [ ] A backup's wrapped key is ignored.
  - [ ] The one sentence is shown.
  - [ ] No route means no restore, stated plainly.
  - [ ] The refusal test exists.
  - [ ] The ceremony is offered.
  - [ ] No device record is written from the backup.
- **Test plan:** a refusal test, a ceremony ordering test, a device record test.
- **Sources:** our design.
- **Baseline:** `[~]` Verified 2026-12-05 at main 02520e002e: code tagged with this id exists in `packages/core/src/private-vault/backup-restore-guard.ts`. Not every acceptance box was run, so the boxes are untouched. Earlier note, stale: nothing exists: no vault restore and no enrolment gate on one.
- **Arabic and RTL:** The one sentence is a single Arabic sentence.

### ENC-594 A restore the person should not do

- **Parent / sub-features:** parent ENC-590
- **What it does:** The vault refuses a restore that would remove access the person currently has, and offers the alternative.
- **Rules and edge cases:**
  - 1. The restore is refused when the current device holds content newer than the backup for more than half the items, and the report says why.
  - 2. It is refused when the backup predates a key rotation that the person cannot reverse, because the restored content would be unreadable.
  - 3. It is refused when a legal hold is active on the workspace.
  - 4. Each refusal names the reason and offers the alternative: continue without the backup, or contact support.
  - 5. A person can override the first refusal with a typed confirmation, and the override is recorded.
  - 6. A test asserts that the second and third refusals cannot be overridden.
  - 7. The override is available only to the account owner, not to a delegate.
- **Data:** the refusal record.
- **API and events:** none.
- **UI:** The refusal with the alternative.
- **Repo placement:** `packages/core/src/vault/restore.ts` (new).
- **Dependencies:** ENC-590, ENC-531, PRM-330.
- **Acceptance:**
  - [ ] The half the items rule exists.
  - [ ] The rotation rule exists.
  - [ ] The hold rule exists.
  - [ ] Each refusal names a reason and an alternative.
  - [ ] The first can be overridden with a typed confirmation.
  - [ ] The other two cannot, tested.
  - [ ] Only the owner can override.
- **Test plan:** a refusal per rule test, an override test, a delegate test.
- **Sources:** our design.
- **Baseline:** `[~]` Verified 2026-12-05 at main 02520e002e: code tagged with this id exists in `packages/core/src/private-vault/backup-restore-guard.ts`. Not every acceptance box was run, so the boxes are untouched. Earlier note, stale: nothing exists: no vault restore to refuse.
- **Arabic and RTL:** The refusal is Arabic with the reason as its own sentence.

### ENC-595 A restore that runs for a long time

- **Parent / sub-features:** parent ENC-590; children ENC-512
- **What it does:** A large restore is a resumable job with progress, and a restart continues rather than starting over.
- **Rules and edge cases:**
  - 1. The restore processes items in batches of 50 and checkpoints after each batch.
  - 2. Progress is items done and items total, fixed at the start of the write phase.
  - 3. A restart resumes from the last checkpoint, and the comparison phase does not rerun.
  - 4. A cancel during the write phase stops after the current batch, and the restored items stay.
  - 5. The job writes an audit row per batch with the count and the epoch pair when they differ.
  - 6. A test asserts that a restart resumes and does not duplicate items.
  - 7. The job yields to normal sync so a person can keep working, and the sync does not wait for the restore.
- **Data:** the job checkpoint.
- **API and events:** the job progress events.
- **UI:** The progress line.
- **Repo placement:** `packages/core/src/vault/restore.ts` (new).
- **Dependencies:** ENC-512, ENC-590, ENC-591.
- **Acceptance:**
  - [ ] Batches of 50 with checkpoints.
  - [ ] Progress is fixed at the write phase start.
  - [ ] A restart resumes without rerunning the comparison.
  - [ ] Cancel keeps restored items.
  - [ ] One audit row per batch.
  - [ ] The no duplicate test exists.
  - [ ] Sync is not blocked.
- **Test plan:** a resume test, a duplicate test, a cancel test.
- **Sources:** our design.
- **Baseline:** `[~]` Verified 2026-12-05 at main 02520e002e: code tagged with this id exists in `packages/core/src/private-vault/backup-restore-guard.ts`. Not every acceptance box was run, so the boxes are untouched. Earlier note, stale: nothing exists: no resumable restore job for vault content.
- **Arabic and RTL:** The progress line is Arabic with counts in Arabic digits.

### ENC-596 A restore of a backup from another account

- **Parent / sub-features:** parent ENC-590; children ENC-280
- **What it does:** A backup from another account is refused unless the content was transferred through the transfer flow first.
- **Rules and edge cases:**
  - 1. The backup records the account id it was taken from, and a restore into a different account is refused.
  - 2. The transfer flow (ENC-280) is the only route, and it re-wraps the content under the new account's keys.
  - 3. The refusal names the account mismatch and links the transfer flow.
  - 4. A workspace move between accounts uses the transfer flow, not a restore.
  - 5. A test asserts that a cross account restore is refused before any write.
  - 6. The refusal records the two account ids and no content.
  - 7. The limits state that a backup is not a transfer mechanism.
- **Data:** the account id on the backup.
- **API and events:** none.
- **UI:** The refusal and the link.
- **Repo placement:** `packages/core/src/vault/restore.ts` (new).
- **Dependencies:** ENC-280, ENC-590, ENC-599.
- **Acceptance:**
  - [ ] The account id is recorded on the backup.
  - [ ] A mismatch is refused.
  - [ ] The transfer flow is the only route.
  - [ ] The refusal links the flow.
  - [ ] A workspace move uses the flow.
  - [ ] The refusal test exists.
  - [ ] The limit is stated.
- **Test plan:** a mismatch test, a transfer route test, a copy review.
- **Sources:** our design.
- **Baseline:** `[~]` a transfer flow exists for workspaces, not for vault content: `transferOwnership` at `packages/db/src/repos/workspace-admin.ts:471`. No vault restore exists to refuse a backup from another account.
- **Arabic and RTL:** The refusal is one Arabic sentence.

### ENC-597 What the person is told after a restore

- **Parent / sub-features:** parent ENC-590
- **What it does:** The summary says what came back, what did not, and what is now a copy, in four lines.
- **Rules and edge cases:**
  - 1. The four lines are: restored count, skipped count, deleted since count, conflict copies count.
  - 2. A line with a zero count is still shown, so the person can see the check ran.
  - 3. The summary offers two actions: open the item list, and export the report.
  - 4. The summary does not name item titles, because a title may be content.
  - 5. A test asserts that the four lines appear even when all counts are zero.
  - 6. The summary appears once and is available in the diagnostics afterwards.
  - 7. A restore with a refusal shows the refusal instead of the summary.
- **Data:** the summary counts.
- **API and events:** none.
- **UI:** The four line summary.
- **Repo placement:** `apps/web/src/components/vault/restore-summary.tsx` (new).
- **Dependencies:** ENC-590, ENC-592, ENC-595.
- **Acceptance:**
  - [ ] Four lines exist.
  - [ ] Zero lines are shown.
  - [ ] Two actions are offered.
  - [ ] No titles appear.
  - [ ] The all zero test exists.
  - [ ] It appears once and stays in diagnostics.
  - [ ] A refusal replaces the summary.
- **Test plan:** a summary test, an all zero test, a refusal test.
- **Sources:** our design.
- **Baseline:** `[~]` Verified 2026-12-05 at main 02520e002e: code tagged with this id exists in `packages/core/src/private-vault/backup-restore-guard.ts`. Not every acceptance box was run, so the boxes are untouched. Earlier note, stale: nothing exists: `apps/web/src/components/vault/` is not a directory, so there is no restore summary.
- **Arabic and RTL:** The four lines are Arabic with counts in Arabic digits.

### ENC-598 A restore that leaves the vault half old and half new

- **Parent / sub-features:** parent ENC-590; children ENC-560
- **What it does:** A half finished restore is a valid state, and the vault says which items are from the backup.
- **Rules and edge cases:**
  - 1. A restored item is marked with the restore id, so the vault can list what came from a backup.
  - 2. The mark is visible in the item detail and not in the item title.
  - 3. A later restore with the same backup continues and does not re-mark items already restored.
  - 4. The vault never treats a marked item as different for access or for sync.
  - 5. A test asserts that a marked item syncs and shares like any other.
  - 6. The mark is removed when the item is edited and saved, since it is then a normal item again.
  - 7. A crash during the restore leaves the marks consistent with the items, because the mark is written in the same transaction as the item.
- **Data:** the restore id on restored items.
- **API and events:** none.
- **UI:** The mark in the item detail.
- **Repo placement:** `packages/core/src/vault/restore.ts` (new).
- **Dependencies:** ENC-560, ENC-590, ENC-595.
- **Acceptance:**
  - [ ] Items carry the restore id.
  - [ ] The mark is in the detail only.
  - [ ] A repeat restore does not re-mark.
  - [ ] Access and sync ignore the mark.
  - [ ] The share and sync test exists.
  - [ ] The mark clears on save.
  - [ ] The mark and item are one transaction.
- **Test plan:** a mark test, a repeat restore test, a transaction test.
- **Sources:** our design.
- **Baseline:** `[~]` Verified 2026-12-05 at main 02520e002e: code tagged with this id exists in `packages/core/src/private-vault/backup-restore-guard.ts`. Not every acceptance box was run, so the boxes are untouched. Earlier note, stale: nothing exists: no restore, so no half-finished state to describe.
- **Arabic and RTL:** The mark label is a short Arabic phrase.

### ENC-599 What a restore cannot promise

- **Parent / sub-features:** parent ENC-590
- **What it does:** The limits are stated, because a backup is often treated as a full copy of everything.
- **Rules and edge cases:**
  - 1. It cannot bring back content deleted before the backup was taken.
  - 2. It cannot restore content whose epoch key no longer exists.
  - 3. It cannot enrol a device or replace a lost recovery route.
  - 4. It cannot overwrite newer content, and the newer content wins by rule.
  - 5. It cannot move content between accounts, which is the transfer flow's job.
  - 6. It cannot restore a backup that was never completed, and an incomplete backup is marked as such where it is listed.
  - 7. Nothing here weakens encryption, and a conflict between a faster restore and a security rule resolves for the security rule with a recorded decision.
- **Data:** none new.
- **API and events:** none.
- **UI:** The limits text in the backup help.
- **Repo placement:** `packages/core/src/vault/restore.ts` (new).
- **Dependencies:** ENC-590, ENC-591, ENC-596.
- **Acceptance:**
  - [ ] The pre backup deletion limit is stated.
  - [ ] The missing epoch limit is stated.
  - [ ] The no enrolment limit is stated.
  - [ ] The newer wins rule is stated.
  - [ ] The no account move limit is stated.
  - [ ] The incomplete backup limit is stated.
  - [ ] Security wins with a recorded decision.
- **Test plan:** a copy review of the limits text, a help render test.
- **Sources:** our design.
- **Baseline:** `[ ]` nothing exists.
- **Arabic and RTL:** Each limit is its own Arabic sentence so the list survives translation in order.
