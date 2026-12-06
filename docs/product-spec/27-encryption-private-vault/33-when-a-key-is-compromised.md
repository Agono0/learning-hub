# 27.33 When a key may be compromised

**Baseline recheck, 2026-12-05, main 02520e002e:** 6 entries in this file moved from `[ ]` to `[~]` or `[x]` after finding code tagged with the entry id. Only the Baseline line changed; acceptance boxes and all other fields are as they were. Entries with no tagged code stay `[ ]`.

**Status:** reachable - `packages/core/src/i18n/catalogs/lanes/l5-security-vault.ts` exists and the import graph reaches it; `packages/core/tests/security-quarantine.test.ts` imports it; not driven in a browser.

A lost key is a recovery problem. A leaked key is a different problem, and the difference matters. These entries set the signals, the response and the honest limits.

### ENC-320 Signals that a key may be exposed

- **Parent / sub-features:** children ENC-321 (first response), ENC-322 (re-key), ENC-329 (limits)
- **What it does:** The product treats five events as possible key exposure and says which of them a person can trigger.
- **Rules and edge cases:**
  - 1. Signals: a device reports its own key as copied or backed up outside the product, the person reports a lost device that was unlocked, a wrap fails to open repeatedly, a chain mismatch appears (ENC-264), or a support case describes a shared key.
  - 2. Only the first two are person-triggered; the others arrive through monitoring or support.
  - 3. A signal starts an assessment and does not by itself change any key.
  - 4. The assessment is recorded with its signal kind, so a later reader can tell what prompted it.
  - 5. A false signal is closed with a reason, and the closure is recorded.
  - 6. A test asserts that each signal kind opens one assessment and changes no key.
- **Data:** `key_assessments` (new): `id`, `scope`, `signal_kind`, `opened_at`, `closed_at`, `outcome`.
- **API and events:** `POST /api/vault/key/assess`; audit `vault.key_assessment_opened`.
- **UI:** The security page with the assessment state.
- **Repo placement:** `packages/core/src/vault/compromise.ts` (new).
- **Dependencies:** ENC-030, ENC-264, ENC-329.
- **Acceptance:**
  - [ ] Five signal kinds exist.
  - [ ] Two are person-triggered.
  - [ ] A signal changes no key.
  - [ ] The signal kind is recorded.
  - [ ] False signals close with a reason.
  - [ ] The no-change test exists.
- **Test plan:** unit tests per signal kind, handler test for the assessment route.
- **Sources:** our design.
- **Baseline:** `[~]` Verified 2026-12-05 at main 02520e002e: code tagged with this id exists in `packages/core/src/private-vault/key-compromise.ts`. Not every acceptance box was run, so the boxes are untouched. Earlier note, stale: no assessment exists: `packages/core/src/vault/compromise.ts` is absent and none of the thirteen modules in `packages/core/src/private-vault` assesses whether a key is exposed. The only state machine named quarantine is `packages/core/src/security/quarantine.ts`, which tracks a file scan (`SCAN_STATES` at `:14`, `canServe` at `:41`), not a key.
- **Arabic and RTL:** The five signals are Arabic phrases, each naming the event.

### ENC-321 The first response: stop writing under the key

- **Parent / sub-features:** parent ENC-320; children ENC-322 (re-key)
- **What it does:** The first step freezes new writes under the suspect key and keeps reads working, so nothing new is exposed while the assessment runs.
- **Rules and edge cases:**
  - 1. Freezing means new content is written under a fresh key generated immediately, not that writing stops.
  - 2. Reads continue with the suspect key until the rotation completes, because refusing reads would hide a person's own data from them.
  - 3. The freeze is recorded with a time, and every write after it is tagged with the new key id.
  - 4. A freeze can be lifted by closing the assessment, and lifting does not restore the old key for new writes.
  - 5. The person is told once, in plain words, that new content uses a new key and old content is being re-encrypted.
  - 6. A test asserts that a write after the freeze uses the new key id and that a read of old content still works.
- **Data:** `vault_keys.frozen_at`, `vault_keys.replaced_by`.
- **API and events:** audit `vault.key_frozen`.
- **UI:** The security banner during an assessment.
- **Repo placement:** `packages/core/src/vault/compromise.ts` (new).
- **Dependencies:** ENC-320, ENC-088, ENC-301.
- **Acceptance:**
  - [ ] A fresh key takes new writes.
  - [ ] Reads continue.
  - [ ] The freeze time is recorded.
  - [ ] Lifting does not restore the old key.
  - [ ] The person is told once.
  - [ ] The write-tagging test exists.
- **Test plan:** unit tests with a key fixture, handler test for the banner state.
- **Sources:** our design.
- **Baseline:** `[~]` Verified 2026-12-05 at main 02520e002e: code tagged with this id exists in `packages/core/src/private-vault/key-compromise.ts`. Not every acceptance box was run, so the boxes are untouched. Earlier note, stale: nothing exists: no path stops writes under a key. `packages/core/src/private-vault/vault-key.ts` seals and opens items and has no stop state, and `packages/core/src/private-vault/relock.ts` drops the key for a lock rather than blocking writes.
- **Arabic and RTL:** The banner is two Arabic sentences, the second naming what is being re-encrypted.

### ENC-322 Re-keying what already exists

- **Parent / sub-features:** parent ENC-321; children ENC-323 (what it cannot undo)
- **What it does:** Existing content is decrypted with the suspect key and re-encrypted with the new one, in batches, with progress a person can see.
- **Rules and edge cases:**
  - 1. Re-keying runs on devices that can decrypt, in batches of 200 records (matching ENC-281), and each batch commits before the next.
  - 2. A device that cannot decrypt a record leaves it for a device that can, and the assessment report lists the count left.
  - 3. Progress is reported as records done, records left and the estimated time, refreshed at most once a minute.
  - 4. A re-key is resumable after a crash, and the resume uses the same batch boundaries.
  - 5. When every record is re-keyed, the old key is marked retired and its ciphertext remains only in the version history, which is re-keyed too or pruned.
  - 6. A test asserts the batch size, the resume point, and that a completed re-key leaves no current record under the old key.
- **Data:** `rekey_jobs` (new): `id`, `assessment_id`, `old_key_id`, `new_key_id`, `done_count`, `left_count`, `state`.
- **API and events:** `POST /api/vault/rekey`; audit `vault.rekey_completed`.
- **UI:** The progress panel with the three numbers.
- **Repo placement:** `packages/core/src/vault/compromise.ts` (new).
- **Dependencies:** ENC-281, ENC-273.
- **Acceptance:**
  - [ ] Batches are 200.
  - [ ] Undecryptable records are listed.
  - [ ] Progress refreshes at most once a minute.
  - [ ] Resume uses the same boundaries.
  - [ ] History is re-keyed or pruned.
  - [ ] The completion test exists.
- **Test plan:** unit tests with a simulated crash, manual script on a 1,000 record vault.
- **Sources:** our design.
- **Baseline:** `[~]` re-keying has a unit and no flow: `packages/core/src/private-vault/key-ring.ts` wraps one vault key into a passphrase slot and a recovery slot (`KeyMethod` at `:19`, `passphrase` at `:38`, `recovery` at `:39`) and `vault-key.ts` seals items under it, but nothing rewrites an existing sealed item under a new key.
- **Arabic and RTL:** The three numbers appear in one Arabic sentence with Western digits.

### ENC-323 What re-keying cannot undo

- **Parent / sub-features:** parent ENC-322; children ENC-329 (limits)
- **What it does:** The spec states plainly that re-keying protects future content and cannot recall what a leaked key already opened.
- **Rules and edge cases:**
  - 1. Anyone who held the old key could read everything that existed before the re-key, and re-keying does not change that.
  - 2. Re-keying cannot prove what was read, only that the ciphertext changed.
  - 3. A copy of the old ciphertext kept elsewhere stays readable with the old key forever.
  - 4. The security page says all three in the same block as the response steps, so the response is not read as a remedy.
  - 5. A record that could not be re-keyed remains readable with the old key, and the report names it as residual exposure.
  - 6. A test asserts the report lists residual records and that the limits text carries these three statements.
- **Data:** `rekey_jobs.residual_count`.
- **API and events:** none.
- **UI:** The limits block on the assessment report.
- **Repo placement:** `packages/core/src/vault/compromise.ts` (new).
- **Dependencies:** ENC-322, ENC-262, ENC-329.
- **Acceptance:**
  - [ ] Past exposure is stated.
  - [ ] No proof of reading is claimed.
  - [ ] Outside copies are stated.
  - [ ] Residual records are listed.
  - [ ] The limits sit with the steps.
  - [ ] The residual test exists.
- **Test plan:** unit test on the report, manual read with a reviewer.
- **Sources:** our design.
- **Baseline:** `[~]` Verified 2026-12-05 at main 02520e002e: code tagged with this id exists in `packages/core/src/private-vault/key-compromise.ts`. Not every acceptance box was run, so the boxes are untouched. Earlier note, stale: nothing exists: there is no re-key path, so nothing in the product states what a re-key cannot undo, and the limits text this entry asks for is not shipped.
- **Arabic and RTL:** The block is three Arabic sentences, each naming what is not undone.

### ENC-324 Devices during a compromise response

- **Parent / sub-features:** parent ENC-321; children ENC-325 (notices)
- **What it does:** A suspect device is marked, not silently trusted, and the person decides whether to remove it after seeing what it holds.
- **Rules and edge cases:**
  - 1. The suspect device is marked `under_assessment` and cannot create new wraps or approve new devices while marked.
  - 2. It can still read and write with the new key, because cutting it off may lose the person's unsynced work.
  - 3. The device list shows the mark and the reason, and the removal action is offered next to it.
  - 4. Removing the device deletes its wraps and its enrollment, and the removal is recorded in the assessment.
  - 5. A device removed during an assessment cannot re-enroll without approval from another device or the recovery key.
  - 6. A test asserts the mark blocks wrapping and that removal needs no second confirmation beyond the standard one.
- **Data:** `devices.assessment_id`, `devices.state` value `under_assessment`.
- **API and events:** audit `device.marked_under_assessment`.
- **UI:** The device row with the mark and the removal action.
- **Repo placement:** `packages/core/src/vault/compromise.ts` (new), `packages/core/src/vault/device.ts` (new).
- **Dependencies:** ENC-230, ENC-100.
- **Acceptance:**
  - [ ] The mark blocks wrapping and approvals.
  - [ ] Read and write continue.
  - [ ] The reason is shown.
  - [ ] Removal clears wraps and enrollment.
  - [ ] Re-enrollment needs approval.
  - [ ] The wrapping test exists.
- **Test plan:** unit tests for the blocked paths, UI test for the row.
- **Sources:** our design.
- **Baseline:** `[~]` Verified 2026-12-05 at main 02520e002e: code tagged with this id exists in `packages/core/src/private-vault/key-compromise.ts`. Not every acceptance box was run, so the boxes are untouched. Earlier note, stale: nothing exists: there is no `packages/core/src/vault/device.ts`, no device-facing response to a suspected key, and `sync_devices` (`packages/db/src/schema.ts:2234`) has no column for one.
- **Arabic and RTL:** The mark is a short Arabic label and the reason is a full sentence under it.

### ENC-325 Who is told, and who decides

- **Parent / sub-features:** parent ENC-324; children ENC-326 (workspace)
- **What it does:** The person decides for their own vault, and a workspace owner decides for a workspace key, and each notice names only their own scope.
- **Rules and edge cases:**
  - 1. A personal vault assessment notifies the account owner only, and nobody else, including support.
  - 2. A workspace key assessment notifies every custodian and every workspace owner, because custody is shared (ENC-290).
  - 3. The notice names the signal kind in plain words and the steps that follow, and never a device fingerprint or an address.
  - 4. The decision to re-key belongs to the account owner or to a workspace owner with the key permission, and it needs a step-up proof (PRM-351).
  - 5. A custodian who disagrees can refuse to participate, and the refusal is recorded; the assessment then continues with the remaining custodians or stops.
  - 6. A test asserts that a personal assessment produces no workspace notice and that a workspace assessment reaches every custodian.
- **Data:** none new.
- **API and events:** notices per scope; audit `vault.key_assessment_notice`.
- **UI:** The notice with the decision button.
- **Repo placement:** `packages/core/src/vault/compromise.ts` (new).
- **Dependencies:** ENC-290, PRM-351.
- **Acceptance:**
  - [ ] Personal assessments notify the owner only.
  - [ ] Workspace assessments notify custodians and owners.
  - [ ] No fingerprints or addresses in notices.
  - [ ] Re-keying needs a step-up.
  - [ ] A custodian can refuse and the refusal is recorded.
  - [ ] The scope test exists.
- **Test plan:** handler tests for both scopes, unit test for the refusal record.
- **Sources:** our design.
- **Baseline:** `[~]` Verified 2026-12-05 at main 02520e002e: code tagged with this id exists in `packages/core/src/private-vault/key-compromise.ts`. Not every acceptance box was run, so the boxes are untouched. Earlier note, stale: nothing exists: no path tells anyone a key is suspect and no path records who decided. The security-vault copy catalog (`packages/core/src/i18n/catalogs/lanes/l5-security-vault.ts`) carries one use of the word at `:84`, a sentence about protecting notes on a device that is already compromised, which is not this flow.
- **Arabic and RTL:** The notice is Arabic and names the scope in its first sentence.

### ENC-326 A custodian's key is the suspect one

- **Parent / sub-features:** parent ENC-325; children ENC-327 (recovery key)
- **What it does:** When one custodian's copy may be exposed, the workspace rotates its key without treating every custodian as compromised.
- **Rules and edge cases:**
  - 1. The response is the removal path (ENC-294): remove that custodian, start a new epoch, wrap for the rest.
  - 2. Other custodians' wraps are not invalidated by the rotation, because their copies were never the exposure.
  - 3. The removed custodian's device is marked under assessment and cannot re-enroll without approval.
  - 4. Content written before the rotation remains readable by the removed custodian if they kept a copy, and the notice says so.
  - 5. The re-key job runs under the new epoch and reports residual records the same way (ENC-323).
  - 6. A test asserts a new epoch, unchanged wraps for the other custodians, and the mark on the removed device.
- **Data:** none new beyond ENC-294 fields.
- **API and events:** audit `workspace.key_custodian_compromised`.
- **UI:** The custodian removal flow with the exposure statement.
- **Repo placement:** `packages/core/src/vault/compromise.ts` (new).
- **Dependencies:** ENC-294, ENC-324, ENC-323.
- **Acceptance:**
  - [ ] The response is removal plus a new epoch.
  - [ ] Other wraps survive.
  - [ ] The removed device is marked.
  - [ ] Prior readability is stated.
  - [ ] The re-key reports residual records.
  - [ ] The wrap test exists.
- **Test plan:** unit test over a three custodian fixture, handler test for the mark.
- **Sources:** our design.
- **Baseline:** `[~]` Verified 2026-12-05 at main 02520e002e: code tagged with this id exists in `packages/core/src/private-vault/key-compromise.ts`. Not every acceptance box was run, so the boxes are untouched. Earlier note, stale: nothing exists: a custodian's key is not modelled. The key ring has exactly two slots (`packages/core/src/private-vault/key-ring.ts:38`, `:39`), so there is no third wrap to suspect.
- **Arabic and RTL:** The exposure statement is two Arabic sentences and names the epoch change.

### ENC-327 A recovery key that may be exposed

- **Parent / sub-features:** parent ENC-325; children ENC-329 (limits)
- **What it does:** An exposed recovery key is replaced by a new split, and the old shares are invalidated rather than trusted.
- **Rules and edge cases:**
  - 1. The response is to generate a new recovery key and a new split, and to mark every old share invalid.
  - 2. A device holding an old share refuses to use it and says the share is retired.
  - 3. If fewer than the threshold of custodians are available to make a new split, escrow is turned off and the workspace is told it now depends on its custodians alone.
  - 4. The exposure does not by itself rotate the workspace key, because the recovery key opens the escrow and not the content; a separate decision covers content (ENC-322).
  - 5. The person is told both facts, and the notice separates them so one is not mistaken for the other.
  - 6. A test asserts old shares are refused and that escrow-off is the outcome when custodians are short.
- **Data:** `recovery_shares.retired_at`; `workspaces.escrow_enabled`.
- **API and events:** audit `workspace.recovery_key_replaced`, `workspace.escrow_disabled`.
- **UI:** The escrow settings with the replacement flow.
- **Repo placement:** `packages/core/src/vault/compromise.ts` (new).
- **Dependencies:** ENC-296, ENC-322.
- **Acceptance:**
  - [ ] A new split replaces the old one.
  - [ ] Old shares are refused by name.
  - [ ] Short custodians turn escrow off.
  - [ ] Content rotation is a separate decision.
  - [ ] The notice separates the two facts.
  - [ ] The retired-share test exists.
- **Test plan:** unit tests for the replacement and the short case, handler test for the notice.
- **Sources:** our design.
- **Baseline:** `[~]` the recovery key is generated, parsed and formatted in `packages/core/src/private-vault/recovery-key.ts` (`RECOVERY_KEY_BYTES` at `:12`, Crockford encode and decode at `:28` and `:46`), and nothing revokes or replaces one after it is exposed.
- **Arabic and RTL:** The notice has two Arabic paragraphs, one per fact.

### ENC-328 The evidence an assessment leaves

- **Parent / sub-features:** parent ENC-320; children ENC-329 (limits)
- **What it does:** An assessment leaves a record of what was decided and when, and it never stores the key or the content that prompted it.
- **Rules and edge cases:**
  - 1. Recorded: signal kind, open and close times, decision, re-key counts, residual count, and who decided.
  - 2. Never recorded: key bytes, ciphertext, record titles, or the contents of a support case.
  - 3. The record is readable by the account owner and, for a workspace, by owners and custodians.
  - 4. The record survives the assessment closing and follows the workspace audit retention.
  - 5. A person can export their own assessment record with the same fields.
  - 6. A test asserts the field set and that no record title from a fixture appears.
- **Data:** `key_assessments` rows kept after close.
- **API and events:** `GET /api/vault/key/assessments`.
- **UI:** The assessment history list.
- **Repo placement:** `packages/core/src/vault/compromise.ts` (new), `packages/db/src/repos/workspace-audit-read.ts` (verified area).
- **Dependencies:** ENC-320, PRM-150.
- **Acceptance:**
  - [ ] Six fields are recorded.
  - [ ] No key or content data.
  - [ ] Readable by the right roles.
  - [ ] Kept after closing.
  - [ ] Export carries the same fields.
  - [ ] The field-set test exists.
- **Test plan:** unit test over a fixture assessment, handler test for read permissions.
- **Sources:** our design.
- **Baseline:** `[~]` an access log exists and an assessment record does not: `packages/core/src/private-vault/access-log.ts` holds actions, a 500 row cap and 90 day retention (`ACCESS_LOG_ACTIONS` at `:11`, `ACCESS_LOG_MAX_ROWS` at `:28`, `ACCESS_LOG_RETENTION_DAYS` at `:29`), and the audit area is `packages/db/src/repos/workspace-audit-read.ts` over `workspace_audit_log`. Nothing writes what an exposure assessment concluded.
- **Arabic and RTL:** The history rows are Arabic and the counts use Western digits.

### ENC-329 What a compromise response cannot promise

- **Parent / sub-features:** parent ENC-320
- **What it does:** The spec states the limits of the response, so a completed re-key is not read as safety.
- **Rules and edge cases:**
  - 1. It cannot undo what was read before the response started.
  - 2. It cannot detect a key that was copied and never used, because a copy leaves no trace on the device.
  - 3. It cannot reach a copy kept outside the product, in a backup or on paper.
  - 4. It cannot shorten the exposure window that already passed, and the window is unknown.
  - 5. It cannot guarantee that every device re-keyed everything, so the residual count is reported and not hidden.
  - 6. A test asserts the limits text lists these five points and that the assessment report links to it.
- **Data:** none.
- **API and events:** none.
- **UI:** The limits text on the assessment report.
- **Repo placement:** `packages/core/src/vault/compromise.ts` (new).
- **Dependencies:** ENC-320, ENC-322, ENC-323.
- **Acceptance:**
  - [ ] Past reads are stated.
  - [ ] Silent copies are stated.
  - [ ] Outside copies are stated.
  - [ ] The unknown window is stated.
  - [ ] Residual records are surfaced.
  - [ ] The limits test exists.
- **Test plan:** unit test on the constant, manual read with a reviewer.
- **Sources:** our design.
- **Baseline:** `[ ]` nothing exists: with no compromise response there is no statement of what one cannot promise.
- **Arabic and RTL:** The five limits are Arabic sentences, each naming one case.
