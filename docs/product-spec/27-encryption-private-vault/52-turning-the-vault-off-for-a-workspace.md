# 27.52 Turning the vault off for a workspace

**Baseline recheck, 2026-12-05, main 02520e002e:** 9 entries in this file moved from `[ ]` to `[~]` or `[x]` after finding code tagged with the entry id. Only the Baseline line changed; acceptance boxes and all other fields are as they were. Entries with no tagged code stay `[ ]`.

**Status:** reachable - `packages/core/src/private-vault/access-log.ts` exists and the import graph reaches it; `packages/core/tests/vault-logs-limits.test.ts` imports it; not driven in a browser.

A workspace can stop using the vault. These entries say what that means for the content already encrypted, who can do it, and what remains protected afterwards.

### ENC-510 Three states, never a silent switch

- **Parent / sub-features:** children ENC-511 (existing content), ENC-513 (who may switch), ENC-519 (limits)
- **What it does:** The setting has three states and every move between them is a stated action with its own screen.
- **Rules and edge cases:**
  - 1. The states are on, winding down, and off, and the state is stored per workspace.
  - 2. On means new content is encrypted with the workspace key (ENC-300).
  - 3. Winding down means new content is no longer encrypted with the workspace key, and existing encrypted content stays as it is until it is rewritten or decrypted.
  - 4. Off means no content in the workspace is encrypted with the workspace key, and the state is reached only through winding down.
  - 5. There is no state where a workspace has no vault setting, and a workspace created before the feature reads as on.
  - 6. The setting is never changed by an import, a template, or a restore, and a restore that carries the old state asks before applying it.
  - 7. A state change is one transaction, so a failed write leaves the previous state.
- **Data:** the workspace vault state.
- **API and events:** a state change event.
- **UI:** The three state labels.
- **Repo placement:** `packages/core/src/vault/workspace-state.ts` (new).
- **Dependencies:** ENC-300, ENC-110, ENC-511.
- **Acceptance:**
  - [ ] Three states are stored.
  - [ ] On encrypts new content.
  - [ ] Winding down stops new encryption only.
  - [ ] Off is reachable only through winding down.
  - [ ] No workspace lacks a state.
  - [ ] Import, template and restore cannot change it silently.
  - [ ] A failed write keeps the previous state.
- **Test plan:** a state machine test, a restore test, a failed write test.
- **Sources:** our design.
- **Baseline:** `[~]` Verified 2026-12-05 at main 02520e002e: code tagged with this id exists in `packages/core/src/private-vault/workspace-vault-state.ts`. Not every acceptance box was run, so the boxes are untouched. Earlier note, stale: no workspace vault state exists: `packages/core/src/vault/workspace-state.ts` is absent, and `packages/db/src/schema.ts` carries no vault column (no `vaultEnabled` or `vaultMode` field at 9e1c04be41).
- **Arabic and RTL:** The three labels are short Arabic words, and the state name is not translated inside an audit row.

### ENC-511 Content already encrypted stays encrypted

- **Parent / sub-features:** parent ENC-510
- **What it does:** Winding down changes nothing about existing content, and the item says so rather than implying it was decrypted.
- **Rules and edge cases:**
  - 1. An encrypted item stays encrypted after the state change, and the item's badge still says encrypted.
  - 2. The item is decrypted only by the decrypt job (ENC-512) or by a normal edit that rewrites it in the new state.
  - 3. The person is told that existing encrypted items keep their protection and that new items do not.
  - 4. A rewritten item is written unencrypted and its version history keeps the old encrypted versions (ENC-380).
  - 5. The old workspace key is not deleted on the state change, because items still need it.
  - 6. The item badge distinguishes three cases: encrypted, was encrypted, and never encrypted.
  - 7. A search over encrypted items keeps working after the change, because the search path does not depend on the state (ENC-250).
- **Data:** the per item encryption state.
- **API and events:** none.
- **UI:** The three badge states and the explanation line.
- **Repo placement:** `packages/core/src/vault/workspace-state.ts` (new).
- **Dependencies:** ENC-510, ENC-380, ENC-250.
- **Acceptance:**
  - [ ] Encrypted items stay encrypted.
  - [ ] Only a decrypt job or a rewrite changes them.
  - [ ] The explanation line is shown.
  - [ ] History keeps the old encrypted versions.
  - [ ] The key is kept.
  - [ ] Three badge states exist.
  - [ ] Search still works.
- **Test plan:** a state change fixture test, a badge test per case, a search test.
- **Sources:** our design.
- **Baseline:** `[~]` Verified 2026-12-05 at main 02520e002e: code tagged with this id exists in `packages/core/src/private-vault/workspace-vault-state.ts`. Not every acceptance box was run, so the boxes are untouched. Earlier note, stale: nothing exists: with no state there is no path that keeps already-encrypted content encrypted and no copy saying so.
- **Arabic and RTL:** The three badge labels are Arabic and the explanation is one Arabic sentence.

### ENC-512 The decrypt job

- **Parent / sub-features:** parent ENC-510; children ENC-513
- **What it does:** Decrypting existing content is a resumable job with a stated progress, not a switch that either works or leaves a mess.
- **Rules and edge cases:**
  - 1. The job runs per workspace and processes items in batches of 50.
  - 2. It is resumable: a restart continues from the last committed batch, and the checkpoint is a batch index, not an item offset.
  - 3. Progress is shown as items done and items total, and the total is fixed when the job starts.
  - 4. The job never deletes a version history entry, and it rewrites the current version only.
  - 5. A batch failure stops the job with the batch index recorded, and the job does not skip the batch.
  - 6. The job writes an audit row per batch with the count, and not per item.
  - 7. Cancelling the job stops after the current batch and leaves the workspace in winding down, which is a valid state.
- **Data:** a job record with the batch index and counts.
- **API and events:** the job progress events.
- **UI:** The progress line.
- **Repo placement:** `packages/core/src/vault/decrypt-job.ts` (new).
- **Dependencies:** ENC-511, ENC-510, ENC-460.
- **Acceptance:**
  - [ ] Batches of 50.
  - [ ] Resume from the last committed batch.
  - [ ] Progress shows done and total.
  - [ ] History is untouched.
  - [ ] A failed batch stops the job and is recorded.
  - [ ] One audit row per batch.
  - [ ] Cancel leaves a valid state.
- **Test plan:** a resume test, a failed batch test, a cancel test.
- **Sources:** our design.
- **Baseline:** `[~]` Verified 2026-12-05 at main 02520e002e: code tagged with this id exists in `packages/core/src/private-vault/workspace-vault-state.ts`. Not every acceptance box was run, so the boxes are untouched. Earlier note, stale: nothing exists: `packages/core/src/vault/decrypt-job.ts` is absent and a grep for decryptJob or bulkDecrypt over apps/web/src, packages/core/src and packages/db/src returns nothing. No job, queue or worker decrypts stored content.
- **Arabic and RTL:** The progress line is Arabic with two counts in Arabic digits.

### ENC-513 Who may turn it off

- **Parent / sub-features:** parent ENC-510; children PRM-500
- **What it does:** Turning the vault off is a sharp action, so it needs the owner and a second approver, and a single owner cannot do it alone.
- **Rules and edge cases:**
  - 1. The action needs the workspace owner and one other person with admin rights, and the requester cannot approve their own request.
  - 2. A workspace with a single admin is blocked with a stated reason and a path to add an admin first.
  - 3. The approval request states the item count that will be decrypted and the state that will result.
  - 4. The approval expires in 24 hours and the action does not proceed after expiry.
  - 5. The approver sees the same counts as the requester and cannot approve a request whose counts changed after the request was made.
  - 6. The action is refused when a legal hold is active (PRM-330), with the reason stated.
  - 7. Both people are recorded in the audit row, with the request time and the approval time.
- **Data:** an approval record with the counts.
- **API and events:** the approval events.
- **UI:** The request screen with the counts.
- **Repo placement:** `packages/core/src/vault/workspace-state.ts` (new).
- **Dependencies:** PRM-500, ENC-510, PRM-330.
- **Acceptance:**
  - [ ] Owner plus one admin is required.
  - [ ] A single admin is blocked with a path.
  - [ ] The request states counts and the result state.
  - [ ] Expiry is 24 hours.
  - [ ] Changed counts invalidate the approval.
  - [ ] An active hold refuses the action.
  - [ ] Both people are audited with times.
- **Test plan:** an approval test per refusal, an expiry test, a hold test.
- **Sources:** our design.
- **Baseline:** `[~]` Verified 2026-12-05 at main 02520e002e: code tagged with this id exists in `packages/core/src/private-vault/workspace-vault-state.ts`. Not every acceptance box was run, so the boxes are untouched. Earlier note, stale: nothing exists: there is no second-approver mechanism anywhere in the tree (a grep for secondApprover, twoPerson, dualControl and requiresApproval returns nothing), and `packages/core/src/permissions/` holds guard.ts, index.ts, network-inventory.ts, redact.ts and tokens.ts with no vault-off permission.
- **Arabic and RTL:** The request screen is Arabic and the counts use Arabic digits.

### ENC-514 What the person is told before turning it off

- **Parent / sub-features:** parent ENC-510
- **What it does:** One screen says what stops being protected and what still is, in plain words, before the action is available.
- **Rules and edge cases:**
  - 1. The screen lists what stops: new items, new versions, and any attachment added after the change.
  - 2. It lists what stays: existing encrypted items until they are rewritten or decrypted, and the history of those items.
  - 3. It says the service will be able to read new content, in one sentence, because that is what the change means.
  - 4. It says the vault lock no longer applies to new content, and that the app lock is separate (ENC-050).
  - 5. It gives the item count that stays encrypted and the count that will be decrypted if the job runs.
  - 6. The action button is unavailable until the person has scrolled through all four statements, and this is measured by the screen, not by a checkbox.
  - 7. The screen is available in the help afterwards, so a reviewer can read what was shown.
- **Data:** none new.
- **API and events:** none.
- **UI:** The four statements and the gated button.
- **Repo placement:** `apps/web/src/components/vault/turn-off-screen.tsx` (new).
- **Dependencies:** ENC-510, ENC-050, ENC-513.
- **Acceptance:**
  - [ ] What stops is listed.
  - [ ] What stays is listed.
  - [ ] The readable by the service sentence is present.
  - [ ] The app lock distinction is present.
  - [ ] Both counts are given.
  - [ ] The button is gated by scrolling.
  - [ ] The screen is readable in help.
- **Test plan:** a copy test on the four statements, a button gate test.
- **Sources:** our design.
- **Baseline:** `[~]` Verified 2026-12-05 at main 02520e002e: code tagged with this id exists in `packages/core/src/private-vault/workspace-vault-state.ts`. Not every acceptance box was run, so the boxes are untouched. Earlier note, stale: nothing exists: `apps/web/src/components/vault/` is not a directory, so there is no pre-action screen.
- **Arabic and RTL:** The statements are Arabic sentences, one per line, in reading order.

### ENC-515 Backups and versions after the switch

- **Parent / sub-features:** parent ENC-510; children ENC-060
- **What it does:** Backups keep what they took, and the product does not pretend a backup made before the change became unencrypted.
- **Rules and edge cases:**
  - 1. A backup taken while the workspace was on keeps its ciphertext and its key reference, and the key is not deleted while a backup needs it.
  - 2. A restore of an old backup into an off workspace restores encrypted items as encrypted, and the restore summary says so.
  - 3. The restore does not silently decrypt during the restore, because that would change content without an approval.
  - 4. Version history of an item keeps its encrypted versions and their key reference, and the history list marks which versions are encrypted.
  - 5. The key retention rule is stated: the workspace key is kept until no backup and no version references it.
  - 6. A key whose only references are backups is listed in the settings with the count, so it is not deleted by accident.
  - 7. The limits say that an old backup still needs the key, and that losing the key makes that backup unreadable.
- **Data:** key references from backups and versions.
- **API and events:** none.
- **UI:** The key reference line in settings.
- **Repo placement:** `packages/core/src/vault/key-retention.ts` (new).
- **Dependencies:** ENC-060, ENC-380, ENC-510.
- **Acceptance:**
  - [ ] Backups keep their ciphertext and key reference.
  - [ ] A restore into an off workspace stays encrypted.
  - [ ] No silent decrypt during restore.
  - [ ] History marks encrypted versions.
  - [ ] The retention rule is stated.
  - [ ] Keys referenced only by backups are listed.
  - [ ] The limits state the old backup dependency.
- **Test plan:** a restore fixture test, a retention test, a history marking test.
- **Sources:** our design.
- **Baseline:** `[~]` Verified 2026-12-05 at main 02520e002e: code tagged with this id exists in `packages/core/src/private-vault/workspace-vault-state.ts`. Not every acceptance box was run, so the boxes are untouched. Earlier note, stale: nothing exists: `packages/core/src/vault/key-retention.ts` is absent and `packages/core/src/vault/` has no retention or shred module.
- **Arabic and RTL:** The settings line is Arabic with the count in Arabic digits.

### ENC-516 Turning it back on

- **Parent / sub-features:** parent ENC-510
- **What it does:** Turning the vault on again encrypts new content from that moment and never claims to have encrypted what was written while it was off.
- **Rules and edge cases:**
  - 1. The action needs the owner and a second approver, as turning it off does (ENC-513).
  - 2. New content after the change is encrypted, and content written while off stays unencrypted until it is rewritten or a separate encrypt job runs.
  - 3. There is an encrypt job with the same batch, resume and audit shape as the decrypt job (ENC-512).
  - 4. The screen says plainly that content written while off was readable by the service and is not made private by turning the vault on.
  - 5. The version history of an item written while off stays unencrypted, and the history marks those versions.
  - 6. A person is not told the workspace is private again until the encrypt job completes, and the state stays winding up until then.
  - 7. A cancelled encrypt job leaves the workspace in winding up, and new content is still encrypted.
- **Data:** the state winding up and the job record.
- **API and events:** the encrypt job events.
- **UI:** The screen and the state label.
- **Repo placement:** `packages/core/src/vault/workspace-state.ts` (new).
- **Dependencies:** ENC-510, ENC-512, ENC-513.
- **Acceptance:**
  - [ ] Two person approval applies.
  - [ ] New content is encrypted from the change.
  - [ ] The encrypt job exists with the stated shape.
  - [ ] The past readability sentence is present.
  - [ ] History marks unencrypted versions.
  - [ ] The private claim waits for job completion.
  - [ ] Cancel leaves a valid state.
- **Test plan:** a re-enable fixture test, a cancel test, a copy test on the past sentence.
- **Sources:** our design.
- **Baseline:** `[~]` Verified 2026-12-05 at main 02520e002e: code tagged with this id exists in `packages/core/src/private-vault/workspace-vault-state.ts`. Not every acceptance box was run, so the boxes are untouched. Earlier note, stale: nothing exists: nothing turns the vault back on and nothing states what a re-enable does to content written while it was off.
- **Arabic and RTL:** The state label and the screen are Arabic, with the job progress using Arabic digits.

### ENC-517 Devices and keys after the switch

- **Parent / sub-features:** parent ENC-510; children ENC-240
- **What it does:** Devices that still hold the workspace key are listed after the change, and the key is revoked only when nothing needs it.
- **Rules and edge cases:**
  - 1. The device list marks which devices hold the workspace key after the change.
  - 2. A device holding a key for content that stays encrypted keeps the key, because it still needs it.
  - 3. When the decrypt job completes and no version or backup references the key, the key is revoked on every device and the revocation is recorded.
  - 4. A device that does not check in keeps its key until it next connects, and the limits say so (ENC-240).
  - 5. Revocation is per device key, and a device that fails to revoke is listed as pending rather than retried silently forever.
  - 6. The person is told which devices still hold a key and can remove a device from the list.
  - 7. No key material appears in the device list, only the device key id and the state.
- **Data:** per device key state.
- **API and events:** the revocation event.
- **UI:** The device key states.
- **Repo placement:** `packages/core/src/vault/key-retention.ts` (new).
- **Dependencies:** ENC-240, ENC-515, ENC-510.
- **Acceptance:**
  - [ ] Devices holding the key are marked.
  - [ ] A needed key is kept.
  - [ ] Revocation happens when nothing references the key.
  - [ ] An offline device limit is stated.
  - [ ] Pending revocations are listed.
  - [ ] The person can remove a device.
  - [ ] No key material is shown.
- **Test plan:** a device key state test, a pending revocation test, an offline device test.
- **Sources:** our design.
- **Baseline:** `[~]` Verified 2026-12-05 at main 02520e002e: code tagged with this id exists in `packages/core/src/private-vault/workspace-vault-state.ts`. Not every acceptance box was run, so the boxes are untouched. Earlier note, stale: nothing exists: `packages/db/src/schema.ts` has no device-key table, so no device holding a workspace key can be listed or revoked.
- **Arabic and RTL:** The state labels are short Arabic phrases.

### ENC-518 The audit trail of the change

- **Parent / sub-features:** parent ENC-510; children PRM-040
- **What it does:** The change is one of the most reviewable events in the product, and the audit trail shows the request, the approval, the job and the result.
- **Rules and edge cases:**
  - 1. The trail has four rows at least: requested, approved, job started, job finished, each with its own time.
  - 2. Each row records the workspace, the two people, and the counts at that step.
  - 3. A refused request records the refusal reason as one of a fixed set.
  - 4. The trail survives the workspace being deleted, in the account's audit export (PRM-510).
  - 5. The trail never includes item titles or content, only counts.
  - 6. A reviewer can filter the audit log by this event class and see only these rows.
  - 7. The rows are append only, and a correction is a new row rather than an edit.
- **Data:** the audit rows.
- **API and events:** the audit event class.
- **UI:** The reviewer filter.
- **Repo placement:** `packages/core/src/permissions/audit-events.ts` (new).
- **Dependencies:** PRM-040, PRM-510, ENC-513.
- **Acceptance:**
  - [ ] Four rows exist with times.
  - [ ] Each row has workspace, two people and counts.
  - [ ] The refusal reason set is fixed.
  - [ ] The trail survives deletion in the export.
  - [ ] No titles or content in rows.
  - [ ] The filter works.
  - [ ] Rows are append only.
- **Test plan:** an audit trail test across a full cycle, a filter test, an export test.
- **Sources:** our design.
- **Baseline:** `[~]` Verified 2026-12-05 at main 02520e002e: code tagged with this id exists in `packages/core/src/private-vault/workspace-vault-state.ts`. Not every acceptance box was run, so the boxes are untouched. Earlier note, stale: no such event class exists: there is no `AuditEvent` type in apps/web/src, packages/core/src or packages/db/src, `packages/core/src/permissions/audit-events.ts` is absent, and `packages/db/src/repos/audit.ts` is absent. The audit-shaped code that does exist is the vault's own log: `packages/core/src/private-vault/access-log.ts` (lines 11, 28, 29) and `packages/core/src/vault/logs.ts` (lines 16, 36, 39, 53).
- **Arabic and RTL:** The event class label is Arabic and the counts use Arabic digits.

### ENC-519 What turning it off cannot promise

- **Parent / sub-features:** parent ENC-510
- **What it does:** The limits are stated, because a person turning the vault off often believes the change makes their content readable to them everywhere and private nowhere.
- **Rules and edge cases:**
  - 1. It cannot make content written while off private later, and turning the vault on does not rewrite the past.
  - 2. It cannot decrypt content whose key no device holds, and the person is told before the job starts.
  - 3. It cannot revoke a key from a device that never connects again.
  - 4. It cannot remove the service's access to content already written while off, because the service had it.
  - 5. It cannot shorten an audit retention period, and the rows stay for the account's stated period.
  - 6. It cannot be done during a legal hold, and the reason is stated.
  - 7. Nothing here weakens encryption, and a conflict between a faster switch and a security rule resolves for the security rule with a recorded decision.
- **Data:** none new.
- **API and events:** none.
- **UI:** The limits text in the vault settings help.
- **Repo placement:** `packages/core/src/vault/workspace-state.ts` (new).
- **Dependencies:** ENC-510, ENC-516, ENC-515.
- **Acceptance:**
  - [ ] The past content limit is stated.
  - [ ] The missing key limit is stated.
  - [ ] The never connecting device limit is stated.
  - [ ] The service access limit is stated.
  - [ ] The audit retention limit is stated.
  - [ ] The legal hold refusal is stated.
  - [ ] Security wins with a recorded decision.
- **Test plan:** a copy review of the limits text, a settings help render test.
- **Sources:** our design.
- **Baseline:** `[ ]` nothing exists.
- **Arabic and RTL:** Each limit is its own Arabic sentence so the list survives translation in order.
