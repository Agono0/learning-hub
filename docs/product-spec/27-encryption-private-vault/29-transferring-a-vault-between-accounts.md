# 27.29 Moving a vault to another account

A person changes jobs or changes the account they use, and the vault has to follow without the service ever holding a readable copy. These entries cover what moves, what stays, and what a half-finished transfer looks like.

### ENC-280 What a transfer moves

- **Parent / sub-features:** children ENC-281 (re-encryption), ENC-283 (devices), ENC-289 (limits)
- **What it does:** A transfer moves ciphertext and record structure from one account to another, and it moves no key from the source account.
- **Rules and edge cases:**
  - 1. Moved: records, collections, attachments, version history, tags, and the creation and modification times.
  - 2. Not moved: the source vault key, the source device keys, the source account's session and its recovery key.
  - 3. The destination account gets a new vault key and every moved record is re-encrypted under it before it is written.
  - 4. Shares and links are not moved; they are listed in the transfer report and the person re-creates what they still want.
  - 5. The audit trail of the source account stays with the source account, and the destination gets one transfer event.
  - 6. A test asserts that no ciphertext written under the source key appears in the destination vault.
- **Data:** `vault_transfers` (new): `id`, `source_actor_id`, `target_actor_id`, `state`, `record_count`, `created_at`.
- **API and events:** audit `vault.transfer_started` on both accounts.
- **UI:** The transfer wizard with the two lists (moves, does not move).
- **Repo placement:** `packages/core/src/vault/transfer.ts` (new), `packages/db/src/repos/vault-transfer.ts` (new).
- **Dependencies:** ENC-030, ENC-210, ENC-281.
- **Acceptance:**
  - [ ] Five things move.
  - [ ] Four things do not.
  - [ ] Records are re-encrypted before write.
  - [ ] Shares are listed, not moved.
  - [ ] Audit stays with the source.
  - [ ] The key-isolation test exists.
- **Test plan:** unit test over a fixture vault, manual script moving a small vault.
- **Sources:** our design.
- **Baseline:** `[ ]` no transfer exists. The nearest mechanism is a re-wrap of the same data key (`private-vault/key-ring.ts:260` `changePassphrase`, `:395` `upgradePassphraseSlot`).
- **Arabic and RTL:** The two lists are Arabic headings with items underneath, and record titles keep their own direction.

### ENC-281 Re-encryption happens on the source device

- **Parent / sub-features:** parent ENC-280; children ENC-282 (record), ENC-285 (interruption)
- **What it does:** The source device decrypts each record and re-encrypts it under a transfer key for the destination, so the service only ever relays ciphertext it cannot read.
- **Rules and edge cases:**
  - 1. The transfer key is generated on the source device, wrapped for the destination's public key, and never sent unwrapped.
  - 2. The service stores the wrapped transfer key with the transfer record and cannot use it without the destination's private key.
  - 3. Re-encryption happens in batches of 200 records, and each batch commits before the next starts, so a long transfer makes durable progress.
  - 4. The durability of each batch commit is a local storage guarantee, and the spec claims no more than the storage layer gives; `research/sqlite-storage-guarantees-20.md` is the reference we intend to check against at implementation, and its own banner says nothing there was tested.
  - 5. A batch that fails to re-encrypt stops the transfer with the record id, rather than skipping it.
  - 6. A test asserts that a wrapped transfer key cannot be unwrapped with any key the service holds.
- **Data:** `vault_transfers.wrapped_transfer_key`, `batch_size` 200 as a proposal.
- **API and events:** `POST /api/vault/transfers/:id/key`, `POST /api/vault/transfers/:id/batch`.
- **UI:** Progress per batch with a record count.
- **Repo placement:** `packages/core/src/vault/transfer.ts` (new).
- **Dependencies:** ENC-280, ENC-001, ENC-088.
- **Acceptance:**
  - [ ] The key is generated on the device.
  - [ ] It is stored wrapped only.
  - [ ] Batches are 200 and committed in order.
  - [ ] The storage claim is scoped to the layer.
  - [ ] A failed batch stops the transfer.
  - [ ] The unwrap test exists.
- **Test plan:** unit tests for wrapping and batching, manual script transferring 1,000 records.
- **Sources:** our design; `research/sqlite-storage-guarantees-20.md` cited as an unverified reference for local commit behavior, ideas only.
- **Baseline:** `[ ]` nothing re-encrypts on a source device; `deriveAtRestKey` (`private-vault/at-rest.ts:88`) derives a key from a passphrase and no transfer path calls it.
- **Arabic and RTL:** no direction-specific behavior.

### ENC-282 The transfer record and revalidating it

- **Parent / sub-features:** parent ENC-281; children ENC-283 (devices)
- **What it does:** Both sides poll one transfer record, and a poll that finds nothing changed costs no payload, so a long transfer does not hammer the service.
- **Rules and edge cases:**
  - 1. The transfer record carries a state and a version that changes on every state move.
  - 2. A poll sends the version it holds, and an unchanged transfer answers with no body.
  - 3. The source device polls at most once every 5 seconds and the destination at most once every 10 seconds, both proposals.
  - 4. A version the client does not recognize is treated as a change, so a newer state is never missed because of an unknown value.
  - 5. The response is never cached by a proxy between the device and the service, because the record is per person and must not be shared.
  - 6. A test asserts the empty response for an unchanged version and a body for a changed one.
- **Data:** `vault_transfers.version`, `state`.
- **API and events:** `GET /api/vault/transfers/:id?version=:n`.
- **UI:** The progress screen with a last-checked time.
- **Repo placement:** `packages/core/src/vault/transfer.ts` (new), `apps/web/src/server/handlers/vault/transfers/route.ts` (new).
- **Dependencies:** ENC-281, ENC-280.
- **Acceptance:**
  - [ ] The record has a version.
  - [ ] An unchanged poll has no body.
  - [ ] Two poll intervals exist as proposals.
  - [ ] An unknown version counts as a change.
  - [ ] Proxies must not cache the response.
  - [ ] The empty-response test exists.
- **Test plan:** handler test for both responses, unit test for the unknown version.
- **Sources:** our design; `research/http-conditional-caching-22.md` for revalidation wording, cited as an idea and unverified by its banner.
- **Baseline:** `[ ]` nothing; there is no transfer record type. `access/move.ts:30` `decideMove` records a folder move decision, not a transfer.
- **Arabic and RTL:** The last-checked time is shown in the interface calendar.

### ENC-283 Devices after a transfer

- **Parent / sub-features:** parent ENC-280; children ENC-284 (old account)
- **What it does:** The destination's devices enroll fresh under the new vault, and the source account's devices lose access to the moved records when the transfer completes.
- **Rules and edge cases:**
  - 1. The destination must have at least one enrolled device before the transfer starts, because otherwise the wrapped key has no reader.
  - 2. On completion, the source account's devices are told the vault was moved and the moved records are removed from their local stores on next open.
  - 3. A source device that is offline at completion removes the records when it next opens and sees the transfer event.
  - 4. The source device key is not revoked, because the source account may still hold unmoved data.
  - 5. A destination device that joins after completion enrolls by the normal path (ENC-100) and can read the moved records with the new vault key.
  - 6. A test asserts that an offline source device removes the moved records on its next open.
- **Data:** none new; `devices` rows unchanged.
- **API and events:** realtime event `vault.transfer_completed`; audit on both accounts.
- **UI:** The notice on a source device explaining what was removed.
- **Repo placement:** `packages/core/src/vault/transfer.ts` (new), `packages/core/src/vault/device.ts` (new).
- **Dependencies:** ENC-280, ENC-100, ENC-230.
- **Acceptance:**
  - [ ] The destination needs an enrolled device first.
  - [ ] Source devices remove moved records.
  - [ ] An offline source device catches up on next open.
  - [ ] The source device key is not revoked.
  - [ ] Later destination devices enroll normally.
  - [ ] The offline test exists.
- **Test plan:** unit test with a simulated offline device, manual script with two devices.
- **Sources:** our design.
- **Baseline:** `[ ]` nothing; there is no device list, so no device state survives a transfer.
- **Arabic and RTL:** The removal notice is Arabic and names the number of records.

### ENC-284 What the old account keeps

- **Parent / sub-features:** parent ENC-283; children ENC-289 (limits)
- **What it does:** The source account keeps everything the transfer did not move, and the report says what that is before the person confirms.
- **Rules and edge cases:**
  - 1. Kept: records the person excluded, shares, links, audit events, settings, and the account itself.
  - 2. The source account cannot read moved records after completion, even with its old key, because the moved copies are encrypted for the destination and deleted locally.
  - 3. A copy the source device kept in a local backup before the transfer is outside the product's reach, and the report says so once.
  - 4. The source account's storage count drops by the moved size, and the destination's count rises by it.
  - 5. Deleting the source account after a transfer does not affect the moved records.
  - 6. A test asserts that a source account's key cannot decrypt a moved record after completion.
- **Data:** none new.
- **API and events:** audit `vault.transfer_completed` with the moved and excluded counts.
- **UI:** The confirm screen with both counts.
- **Repo placement:** `packages/core/src/vault/transfer.ts` (new).
- **Dependencies:** ENC-283, ENC-280, ENC-050.
- **Acceptance:**
  - [ ] Five things are kept.
  - [ ] Moved records are unreadable from the source.
  - [ ] Local backups are named as out of reach.
  - [ ] Storage counts move.
  - [ ] Deleting the source changes nothing.
  - [ ] The source-key test exists.
- **Test plan:** unit test on the decrypt refusal, manual script with an excluded record.
- **Sources:** our design.
- **Baseline:** `[ ]` nothing; `private-vault/shred.ts:13` scopes a wipe and no path records what an old account keeps.
- **Arabic and RTL:** The two counts are Arabic labels with Western digits.

### ENC-285 A transfer that stops halfway

- **Parent / sub-features:** parent ENC-281; children ENC-284 (old account)
- **What it does:** An interrupted transfer can be resumed for 7 days and is rolled back after that, with the person told which records ended up where.
- **Rules and edge cases:**
  - 1. The transfer holds a resume window of 7 days, stated as a proposal, during which both sides can continue.
  - 2. After the window, the transfer is abandoned, the wrapped key is deleted, and the destination's partial records become unreadable and are removed.
  - 3. Records already written to the destination during the window are readable by the destination, because the key was valid when they were written.
  - 4. Rollback never deletes anything from the source; the source keeps every record it had, since the source copy was never removed before completion.
  - 5. The person can cancel at any time, and cancel is the same as the window expiring.
  - 6. A test asserts that an abandoned transfer leaves no readable record on the destination and every record on the source.
- **Data:** `vault_transfers.expires_at`, `abandoned_at`.
- **API and events:** audit `vault.transfer_abandoned`.
- **UI:** The progress screen with the days remaining and a cancel action.
- **Repo placement:** `packages/core/src/vault/transfer.ts` (new).
- **Dependencies:** ENC-281, ENC-284.
- **Acceptance:**
  - [ ] The window is 7 days by proposal.
  - [ ] The wrapped key is deleted on abandon.
  - [ ] Partial destination records are removed.
  - [ ] The source loses nothing.
  - [ ] Cancel equals expiry.
  - [ ] The abandon test exists.
- **Test plan:** unit tests with a fake clock, manual script cancelling mid transfer.
- **Sources:** our design.
- **Baseline:** `[ ]` nothing. The only job with states is the at-rest job (`at-rest.ts:136,137`), and it resumes nothing.
- **Arabic and RTL:** The days remaining is one Arabic sentence with a digit.

### ENC-286 Transfer while collaboration is on

- **Parent / sub-features:** parent ENC-280; children ENC-289 (limits)
- **What it does:** A vault with deferred collaborative encryption transfers only what the source person can decrypt, and the report names every record it had to leave.
- **Rules and edge cases:**
  - 1. Records the source person cannot decrypt are not transferred, because the source device cannot re-encrypt what it cannot read.
  - 2. Each skipped record is listed by title and reason `not_decryptable` in the report.
  - 3. A shared record the person can decrypt transfers as a private copy, and the link to the original collaboration is dropped, which the report states.
  - 4. The other collaborators are not notified, because the transfer does not change their access.
  - 5. A record under a pending key ceremony (ENC-100) is skipped until the ceremony completes, and the transfer waits rather than guessing.
  - 6. A test asserts that a not-decryptable record is listed and not written to the destination.
- **Data:** `vault_transfers.skipped_count`, report rows per skipped record.
- **API and events:** none.
- **UI:** The report section for skipped records.
- **Repo placement:** `packages/core/src/vault/transfer.ts` (new).
- **Dependencies:** ENC-280, ENC-110, ENC-100.
- **Acceptance:**
  - [ ] Undecryptable records are skipped.
  - [ ] Each is listed with a reason.
  - [ ] Shared records become private copies.
  - [ ] Collaborators are not notified.
  - [ ] Pending ceremonies block the record, not the transfer.
  - [ ] The skip test exists.
- **Test plan:** unit test with a mixed fixture, manual script on a shared vault.
- **Sources:** our design.
- **Baseline:** `[ ]` nothing; roles resolve in `packages/core/src/access/effective-role.ts` and no transfer consults them.
- **Arabic and RTL:** The skip reason is one Arabic phrase per row, and titles keep their direction.

### ENC-287 Who is told about a transfer

- **Parent / sub-features:** parent ENC-280; children ENC-284 (old account)
- **What it does:** Both accounts get a notice, and the notice is a fact about the transfer without any content from the vault.
- **Rules and edge cases:**
  - 1. The source account is told when the transfer starts, completes, is abandoned or is cancelled.
  - 2. The destination account is told when it starts and completes, and must confirm before any record is written.
  - 3. Notices carry counts and the other account's email, and no record title, tag or path.
  - 4. The destination's confirmation is a step-up action (PRM-351), because accepting a vault is a commitment.
  - 5. A workspace admin is told only when the transferred data leaves their workspace, and the notice names the count.
  - 6. A test asserts that the destination cannot receive records without confirming.
- **Data:** notice rows per account.
- **API and events:** audit `vault.transfer_notice_sent`.
- **UI:** The two notices and the destination confirmation screen.
- **Repo placement:** `packages/core/src/vault/transfer.ts` (new).
- **Dependencies:** ENC-280, PRM-351, PRM-150.
- **Acceptance:**
  - [ ] Four source notices exist.
  - [ ] Two destination notices exist.
  - [ ] No titles, tags or paths in notices.
  - [ ] Destination confirmation is a step-up.
  - [ ] Admins hear only about leaving data.
  - [ ] The no-confirm test exists.
- **Test plan:** handler tests for each notice, unit test for the step-up gate.
- **Sources:** our design.
- **Baseline:** `[ ]` nothing; `access/audit-view.ts` renders an audit and no transfer notice exists.
- **Arabic and RTL:** Notices are Arabic and put the other account's address in a left-to-right run.

### ENC-288 Moving between workspaces of the same product

- **Parent / sub-features:** parent ENC-280; children ENC-286 (collaboration)
- **What it does:** A move between two workspaces in the same product is a transfer with the same rules, plus a workspace-level approval when the data belongs to a workspace.
- **Rules and edge cases:**
  - 1. A record owned by a workspace cannot be moved by a member alone; an owner of that workspace must approve.
  - 2. Approval is recorded with the record count and the destination workspace, and it expires in 24 hours, stated as a proposal.
  - 3. The move re-encrypts under the destination workspace's vault key, which is a different key from a personal vault's.
  - 4. Records the member owns personally move without workspace approval.
  - 5. The source workspace keeps its audit events and the destination gets a move event naming the source workspace.
  - 6. A test asserts that a workspace-owned record without approval is refused and that an expired approval is refused.
- **Data:** `transfer_approvals` (new): `transfer_id`, `workspace_id`, `approver_id`, `created_at`, `expires_at`.
- **API and events:** `POST /api/vault/transfers/:id/approve`; audit `vault.transfer_approved`.
- **UI:** The approval request in the workspace admin view.
- **Repo placement:** `packages/core/src/vault/transfer.ts` (new).
- **Dependencies:** ENC-280, ENC-286, PRM-240.
- **Acceptance:**
  - [ ] Workspace-owned records need an owner's approval.
  - [ ] Approval expires in 24 hours by proposal.
  - [ ] Re-encryption uses the destination workspace key.
  - [ ] Personal records need no approval.
  - [ ] Both workspaces get an event.
  - [ ] The approval tests exist.
- **Test plan:** handler tests for approval and expiry, unit test for the key choice.
- **Sources:** our design.
- **Baseline:** `[ ]` nothing. `access/move.ts:21` `audienceWidens` decides whether a move widens an audience, and it is about a folder, not an account.
- **Arabic and RTL:** The approval row is Arabic and names both workspaces as written.

### ENC-289 What a transfer cannot carry

- **Parent / sub-features:** parent ENC-280
- **What it does:** The spec states the limits of a transfer, so nobody expects it to preserve what the design cannot.
- **Rules and edge cases:**
  - 1. It cannot carry a record the source cannot decrypt, and there is no support path that can either.
  - 2. It cannot carry shares or links, because those belong to the source account's graph.
  - 3. It cannot carry the audit history, which stays with the account that produced it.
  - 4. It cannot carry a record's local-only state such as draft text never saved, because drafts are not records.
  - 5. It cannot undo itself after completion: once the source copies are removed, the only route back is another transfer in the other direction.
  - 6. A test asserts the limits text lists these five points and that the confirm screen links to it.
- **Data:** none.
- **API and events:** none.
- **UI:** The limits text on the confirm screen.
- **Repo placement:** `packages/core/src/vault/transfer.ts` (new).
- **Dependencies:** ENC-280, ENC-286, ENC-284.
- **Acceptance:**
  - [ ] Undecryptable records are named.
  - [ ] Shares and links are named.
  - [ ] Audit history is named.
  - [ ] Drafts are named.
  - [ ] No undo after completion.
  - [ ] The limits test exists.
- **Test plan:** unit test on the constant, manual read with a reviewer.
- **Sources:** our design.
- **Baseline:** `[ ]` no limits copy for a transfer.
- **Arabic and RTL:** The five limits are Arabic sentences, each naming what does not move.
