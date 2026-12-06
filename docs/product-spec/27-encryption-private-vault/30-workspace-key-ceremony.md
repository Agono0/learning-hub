# 27.30 A key that belongs to a workspace

**Baseline recheck, 2026-12-05, main 02520e002e:** 8 entries in this file moved from `[ ]` to `[~]` or `[x]` after finding code tagged with the entry id. Only the Baseline line changed; acceptance boxes and all other fields are as they were. Entries with no tagged code stay `[ ]`.

**Status:** reachable - `packages/core/src/identity-crypto.ts` exists and the import graph reaches it; `packages/core/tests/identity-crypto.test.ts` imports it; not driven in a browser.

A workspace vault key is shared by several people who do not fully trust each other's devices. These entries cover how the key is established, how custody changes, and what the service is allowed to know about it.

## What the code does today (verified 2026-12-06, main 3ceaafb)

The entries below are the target. This section is the as-built state, so no reader takes a target
for a description of the product.

- **Revocation is authorization.** Removing a member revokes their sessions and deletes their page
  grants inside the removal transaction (`packages/db/src/repos/workspace-admin.ts`), and every
  route enforces a capability check after that. That is what stops a removed person reading.
- **The epoch is a record.** `workspace_vault_epochs` says which epoch is in force, what moved it
  and when. `workspace_key_wraps` says which member and device has reported a wrap, and at which
  epoch. Content rows carry the epoch they were written under, stamped by the triggers migration
  622 installs. The removal screen reads those rows and counts.
- **There is no workspace key.** `packages/core/src/private-vault/workspace-key.ts` holds the
  ceremony's state machine: it does no cryptography and nothing in the app calls it. No workspace
  key is created, wrapped, rotated, or used to encrypt anything.
- **A wrap from an older epoch does not open workspace content, and cannot**, because no key opens
  workspace content. The bytes a device writes into `workspace_key_wraps` are its private vault's
  wrapped key (`apps/web/src/lib/vault-epoch-reporter.ts`), which opens that device's own sealed
  items and nothing in the workspace tables. `rewrapOthersToEpoch` relabels an epoch and never
  re-wraps.
- **The private-vault reveal gate cannot fire either.** `readableAtEpoch` refuses an item whose
  epoch is newer than the device's wrap, but `save` stamps an item from that same device's own
  reported epoch (`apps/web/src/lib/private-vault-controller.ts`) and items exist only on the device
  that wrote them, so a wrap is never older than the item it is asked to open.
  `vaultepoch.reveal.behind` is dead copy, not a fallback: no item can reach it.
- **Workspace content is plaintext at rest.** A page body is a JSON column
  (`workspace_page_bodies.blocks`), blocks are text columns (`workspace_blocks.props`, `.text`), a
  canvas is a JSON column (`workspace_canvases.doc`), and an attachment is base64 in
  `workspace_file_blobs.data_base64`. The database is a plain SQLite file with no cipher, and the
  client seals nothing before it posts. The only encrypted content in the product is the private
  vault's AES-GCM blobs in the browser's own storage.

What would have to be true for the entries below to hold is a workspace key that content is sealed
under on the client, a wrap per member and device, and a server that stores ciphertext and can no
longer read or index it. That is a product decision before it is a code change, because twenty-one
code files read workspace content server-side today (search index, link index and graph, exports,
share links, duplicates, home feed, import and transfer, orphan blobs, page history).

### ENC-290 Why a workspace key is not a personal key

- **Parent / sub-features:** children ENC-291 (establishing), ENC-293 (custody), ENC-299 (limits)
- **What it does:** A workspace vault key encrypts workspace content and is held in wrapped form by named custodians, so no single person's device loss destroys it.
- **Rules and edge cases:**
  - 1. The key is generated once per workspace and never leaves a device unwrapped.
  - 2. It is wrapped separately for each custodian, so the number of wraps equals the number of custodians.
  - 3. The service stores the wraps and the key's public identifier, and never a usable copy of the key.
  - 4. A custodian is a person with the owner role by default, and the role is the only way to become one.
  - 5. A personal vault key and a workspace key are separate; content moved between them is re-encrypted (ENC-288).
  - 6. A test asserts that a member who is not a custodian cannot unwrap the workspace key with their own device key.
- **Data:** `workspace_keys` (new): `workspace_id`, `key_id`, `created_at`, `epoch`; `key_wraps`: `key_id`, `custodian_id`, `wrapped_key`.
- **API and events:** audit `workspace.key_created` with the custodian count.
- **UI:** The workspace security page with the custodian list.
- **Repo placement:** `packages/core/src/vault/workspace-key.ts` (new).
- **Dependencies:** ENC-030, ENC-088, ENC-291.
- **Acceptance:**
  - [ ] One key per workspace.
  - [ ] Wraps equal custodians.
  - [ ] The service holds no usable key.
  - [ ] Custody follows the owner role.
  - [ ] Personal and workspace keys are separate.
  - [ ] The non-custodian test exists.
- **Test plan:** unit test over a fixture workspace, handler test for the wrap count.
- **Sources:** our design.
- **Baseline:** `[~]` Verified 2026-12-05 at main 02520e002e: code tagged with this id exists in `packages/core/src/private-vault/workspace-key.ts`. 1 tagged test file(s). Not every acceptance box was run, so the boxes are untouched. Earlier note, stale: no workspace key exists; the personal key ring is the only key model (`key-ring.ts:199` `createKeyRing`).
- **Arabic and RTL:** The custodian list is Arabic with names as written, and the key id stays Latin.

### ENC-291 Establishing the key with two people

- **Parent / sub-features:** parent ENC-290; children ENC-292 (wrapping), ENC-296 (failure)
- **What it does:** The first owner creates the key, and the workspace needs a second custodian's confirmation before content can be encrypted under it.
- **Rules and edge cases:**
  - 1. The creating device generates the key and wraps it for itself, and the key is inactive until a second custodian's wrap exists.
  - 2. The second custodian unwraps with their own device key and re-wraps for themselves, which proves they can read it.
  - 3. While the key is inactive, content stays under the previous key or unencrypted local storage if the workspace is new, and the UI says which.
  - 4. A workspace with only one owner can activate with a recovery key held by that owner, and the security page states the weaker position.
  - 5. The ceremony expires after 72 hours, stated as a proposal, and an unfinished ceremony leaves no active key.
  - 6. A test asserts that no content is encrypted under an inactive key.
- **Data:** `workspace_keys.state` values `pending`, `active`, `retired`.
- **API and events:** `POST /api/workspaces/:id/key/confirm`; audit `workspace.key_activated`.
- **UI:** The ceremony screen with both steps and the expiry.
- **Repo placement:** `packages/core/src/vault/workspace-key.ts` (new).
- **Dependencies:** ENC-290, ENC-292, ENC-100.
- **Acceptance:**
  - [ ] The key is inactive until a second wrap exists.
  - [ ] The second custodian proves readability.
  - [ ] Content under an inactive key is explained.
  - [ ] A single owner can activate with a recovery key, and the weaker position is stated.
  - [ ] The ceremony expires in 72 hours by proposal.
  - [ ] The inactive-key test exists.
- **Test plan:** unit tests per state, manual script running the ceremony with two accounts.
- **Sources:** our design.
- **Baseline:** `[~]` Verified 2026-12-05 at main 02520e002e: code tagged with this id exists in `packages/core/src/private-vault/workspace-key.ts`. 1 tagged test file(s). Not every acceptance box was run, so the boxes are untouched. Earlier note, stale: nothing; `key-ring.ts:199` `createKeyRing` is one person's ceremony.
- **Arabic and RTL:** The two ceremony steps are Arabic instructions, each one sentence.

### ENC-292 How a wrap is made

- **Parent / sub-features:** parent ENC-291; children ENC-293 (custody)
- **What it does:** A wrap is the workspace key encrypted under a custodian's device public key, with the custodian id bound into it so a wrap cannot be reattributed.
- **Rules and edge cases:**
  - 1. The wrap uses the custodian's device public key and an authenticated encryption mode, with the custodian id and key id as associated data.
  - 2. A wrap is valid only for the device it was made for, so a new device of the same custodian needs a new wrap.
  - 3. The service cannot verify a wrap's contents, only its length and its declared custodian, and it says so in the key status.
  - 4. A wrap is replaced, never edited; the old wrap row is deleted in the same transaction as the new one is written.
  - 5. A wrap that fails to open on the custodian's device is reported as `wrap_unreadable` and blocks that custodian's writes until a new wrap is made.
  - 6. A test asserts that a wrap made for one device fails on another device of the same person.
- **Data:** `key_wraps.device_id`, `key_wraps.alg`, `key_wraps.created_at`.
- **API and events:** refusal code `wrap_unreadable`.
- **UI:** The custodian row shows the device the wrap belongs to.
- **Repo placement:** `packages/core/src/vault/workspace-key.ts` (new).
- **Dependencies:** ENC-291, ENC-026, ENC-088.
- **Acceptance:**
  - [ ] The wrap is device-bound.
  - [ ] Custodian and key ids are associated data.
  - [ ] The service verifies only length and custodian.
  - [ ] Wraps are replaced, not edited.
  - [ ] An unreadable wrap blocks writes for that custodian.
  - [ ] The cross-device test exists.
- **Test plan:** unit tests for wrap creation and opening, handler test for replacement.
- **Sources:** our design; `packages/core/src/identity-crypto.ts` provides the signing and key agreement pieces the device key uses (verified).
- **Baseline:** `[~]` signing exists for identity requests (`packages/core/src/identity-crypto.ts:130` `requestSigningPayload`) and the only wrap is the owner's data key (`key-ring.ts:37`); no workspace wrap exists.
- **Arabic and RTL:** Device names are person-typed and follow the interface direction.

### ENC-293 Adding a custodian

- **Parent / sub-features:** parent ENC-290; children ENC-294 (removal)
- **What it does:** Adding a custodian adds a wrap and re-encrypts nothing, so the cost is one message rather than a full vault rewrite.
- **Rules and edge cases:**
  - 1. An existing custodian's device wraps the key for the new custodian's device public key, and the new custodian confirms by opening it.
  - 2. No content is re-encrypted, because the content key does not change.
  - 3. The new custodian is active only after the confirmation, and until then the wrap is listed as pending.
  - 4. Adding a custodian requires the `admin.keys` permission and a step-up proof (PRM-351).
  - 5. The audit event records who added whom, and never the wrap bytes.
  - 6. A test asserts that adding a custodian writes exactly one wrap and no content rows.
- **Data:** `key_wraps.state` values `pending`, `active`.
- **API and events:** `POST /api/workspaces/:id/key/custodians`; audit `workspace.key_custodian_added`.
- **UI:** The custodian list with an add flow and the pending state.
- **Repo placement:** `packages/core/src/vault/workspace-key.ts` (new).
- **Dependencies:** ENC-290, ENC-292, PRM-351.
- **Acceptance:**
  - [ ] One wrap is added.
  - [ ] No content is re-encrypted.
  - [ ] Confirmation activates the custodian.
  - [ ] Permission and step-up are required.
  - [ ] No wrap bytes in the audit.
  - [ ] The one-wrap test exists.
- **Test plan:** handler test for the add path, unit test for the pending state.
- **Sources:** our design.
- **Baseline:** `[~]` Verified 2026-12-05 at main 02520e002e: code tagged with this id exists in `packages/core/src/private-vault/vault-epoch.ts`, `packages/core/src/private-vault/workspace-key.ts`, `packages/db/src/schema.ts`. 1 tagged test file(s). Not every acceptance box was run, so the boxes are untouched. Earlier note, stale: nothing; a role can be granted (`access/effective-role.ts`) and no custodian holds a wrap.
- **Arabic and RTL:** The pending label is one Arabic word next to the name.

### ENC-294 Removing a custodian rotates the key

- **Parent / sub-features:** parent ENC-293; children ENC-295 (unavailable)
- **What it does:** Removing a custodian starts a new key epoch, because the removed person still knows the old key.
- **As built (2026-12-06):** a removal starts an epoch and deletes that person's wraps; it does not rotate a key, because no workspace key is ever created (see "What the code does today" at the top of this file). Rotation stays a separate, unbuilt decision.
- **Rules and edge cases:**
  - 1. Removal marks the old epoch `retired` and starts a new key that is wrapped for the remaining custodians only.
  - 2. Content written under the retired epoch stays readable by custodians who can derive it, and new content goes under the new epoch.
  - 3. A full re-encryption of old content is offered as an optional job, with a stated time estimate, and is not automatic.
  - 4. The removed custodian's device can still read content from before the rotation if they kept a copy, and the security page says so plainly.
  - 5. Removing the last two custodians in one action is refused, because the key would have no reader.
  - 6. A test asserts that a removed custodian's wrap is deleted and that new writes use the new epoch.
- **Data:** `workspace_keys.epoch`, `workspace_keys.state`, `key_wraps` rows for the new epoch.
- **API and events:** `DELETE /api/workspaces/:id/key/custodians/:id`; audit `workspace.key_custodian_removed`, `workspace.key_rotated`.
- **UI:** The removal confirmation with the rotation statement and the optional re-encryption.
- **Repo placement:** `packages/core/src/vault/workspace-key.ts` (new).
- **Dependencies:** ENC-293, ENC-088, ENC-295.
- **Acceptance:**
  - [ ] Removal starts a new epoch.
  - [ ] Old content stays readable by remaining custodians.
  - [ ] Re-encryption is optional with an estimate.
  - [ ] The kept-copy limit is stated.
  - [ ] Removing all custodians is refused.
  - [ ] The rotation test exists.
- **Test plan:** unit test for the epoch move, handler test for the refusal.
- **Sources:** our design.
- **Baseline:** `[~]` Verified 2026-12-05 at main 02520e002e: code tagged with this id exists in `apps/web/app/settings/vault-erasure/vault-epoch-section.tsx`, `apps/web/src/components/PrivateVaultStudio.tsx`, `apps/web/src/lib/private-vault-controller.ts`. 7 tagged test file(s). Not every acceptance box was run, so the boxes are untouched. Earlier note, stale: nothing; rotation exists for the owner's key (`key-ring.ts:324` `rotateRecoveryKey`) and nothing rotates on a custodian change.
- **Arabic and RTL:** The rotation statement is two Arabic sentences, and the epoch number is a digit.

### ENC-295 When a custodian is unavailable

- **Parent / sub-features:** parent ENC-294; children ENC-296 (failure)
- **What it does:** A workspace can read and write while one custodian is away, and it warns before the situation becomes a lockout.
- **Rules and edge cases:**
  - 1. Any active custodian can unwrap the key, so one available custodian is enough for normal work.
  - 2. When fewer than two active custodians have opened the key in 30 days, the workspace shows a warning naming the missing confirmations.
  - 3. When only one custodian remains active, every owner is told once a week until a second is added.
  - 4. Losing every custodian is a lockout, and the only route back is the workspace recovery key if one was escrowed (ENC-296).
  - 5. An unavailable custodian's wrap stays in place until removed, so their return needs no ceremony.
  - 6. A test asserts the warning thresholds and that a single active custodian can still write.
- **Data:** `key_wraps.last_opened_at`.
- **API and events:** audit `workspace.key_custodian_warning`.
- **UI:** The workspace security banner with the missing confirmations.
- **Repo placement:** `packages/core/src/vault/workspace-key.ts` (new).
- **Dependencies:** ENC-294, ENC-296, ENC-180.
- **Acceptance:**
  - [ ] One custodian is enough.
  - [ ] The 30 day warning exists.
  - [ ] The weekly notice exists at one custodian.
  - [ ] Total loss means lockout.
  - [ ] Returning needs no ceremony.
  - [ ] The threshold tests exist.
- **Test plan:** unit tests with a fake clock, handler test for the notice.
- **Sources:** our design.
- **Baseline:** `[~]` Verified 2026-12-05 at main 02520e002e: code tagged with this id exists in `packages/core/src/private-vault/workspace-key.ts`. 1 tagged test file(s). Not every acceptance box was run, so the boxes are untouched. Earlier note, stale: nothing; there is no custodian record to be unavailable.
- **Arabic and RTL:** The warning names the number of missing confirmations in Arabic with a digit.

### ENC-296 Recovery when the ceremony fails

- **Parent / sub-features:** parent ENC-291; children ENC-295 (unavailable)
- **What it does:** A workspace may escrow a recovery key with its owners' devices, and using it is a loud, slow, audited action rather than a quiet backdoor.
- **Rules and edge cases:**
  - 1. Escrow is optional and off by default; when on, the recovery key is split with a threshold of 2 of 3 custodians, stated as a proposal.
  - 2. A share of the recovery key lives on each custodian's device, never on the service.
  - 3. Recovery requires two shares, a step-up proof from each holder, and a 24 hour delay with notices to every owner.
  - 4. During the delay any owner can cancel, and a cancel requires no reason.
  - 5. A completed recovery writes a new key epoch and retires the old one, so the recovered key is not the same key.
  - 6. A test asserts that one share is refused and that a cancel during the delay leaves the old epoch active.
- **Data:** `recovery_shares` (new, device local): `workspace_id`, `holder_id`, `share_ref`, `created_at`.
- **API and events:** `POST /api/workspaces/:id/key/recover`; audit `workspace.key_recovery_started`, `workspace.key_recovery_cancelled`, `workspace.key_recovered`.
- **UI:** The recovery flow with the delay countdown and the cancel action.
- **Repo placement:** `packages/core/src/vault/workspace-key.ts` (new).
- **Dependencies:** ENC-291, ENC-100, PRM-351.
- **Acceptance:**
  - [ ] Escrow is off by default.
  - [ ] The threshold is 2 of 3 by proposal.
  - [ ] Shares never live on the service.
  - [ ] Recovery needs two shares, step-up and 24 hours.
  - [ ] Any owner can cancel.
  - [ ] The one-share test exists.
- **Test plan:** unit tests with a fake clock, manual script running a recovery on a test workspace.
- **Sources:** our design.
- **Baseline:** `[~]` Verified 2026-12-05 at main 02520e002e: code tagged with this id exists in `packages/core/src/private-vault/workspace-key.ts`. 1 tagged test file(s). Not every acceptance box was run, so the boxes are untouched. Earlier note, stale: nothing; `resetPassphraseWithRecovery` (`key-ring.ts:291`) is the only recovery and it is one person's.
- **Arabic and RTL:** The countdown is Arabic text with hours and minutes.

### ENC-297 The ceremony is audited without key material

- **Parent / sub-features:** parent ENC-290; children ENC-296 (recovery)
- **What it does:** Every ceremony step is recorded with who, when and which epoch, and no audit row ever contains key bytes, wrap bytes or a share.
- **Rules and edge cases:**
  - 1. Recorded: creation, activation, custodian add and remove, rotation, recovery start, cancel and completion.
  - 2. Each row carries workspace id, actor id, epoch and outcome.
  - 3. Never recorded: key bytes, wrap bytes, share references, or the number of shares a person holds.
  - 4. The audit view is readable by owners and admins with the key permission, and by nobody else.
  - 5. A person who was a custodian can see the rows about their own removal.
  - 6. A test asserts the field set and that no wrap value appears in any row for a fixture ceremony.
- **Data:** `audit_events` rows of workspace key kinds.
- **API and events:** existing audit endpoints from PRM-150.
- **UI:** The workspace audit filter for key events.
- **Repo placement:** `packages/core/src/vault/workspace-key.ts` (new), `packages/db/src/repos/audit.ts` (verified area).
- **Dependencies:** ENC-290, PRM-150, ENC-296.
- **Acceptance:**
  - [ ] Eight step kinds are recorded.
  - [ ] Four fields per row.
  - [ ] No key, wrap or share data.
  - [ ] Readable by owners and admins with the permission.
  - [ ] A removed custodian sees their own rows.
  - [ ] The field-set test exists.
- **Test plan:** unit test over a fixture ceremony, handler test for read permissions.
- **Sources:** our design.
- **Baseline:** `[~]` an audit surface exists (`access/audit-view.ts`; `packages/db/src/repos/page-audit.ts`) and no ceremony writes a row.
- **Arabic and RTL:** Event rows are Arabic and the epoch appears as a digit.

### ENC-298 The service never runs a ceremony

- **Parent / sub-features:** parent ENC-290; children ENC-299 (limits)
- **What it does:** Every step that touches a key runs on a person's device, and the service only stores what it is given.
- **Rules and edge cases:**
  - 1. Key generation, wrapping, unwrapping and recovery all run on a device, and no server route accepts a key or a share.
  - 2. The service validates shape and permission, and it cannot tell a correct wrap from a wrong one.
  - 3. A server-side job may rotate metadata, but it never holds a key to rotate.
  - 4. A support session (PRM-360) cannot run a ceremony step on a person's behalf, because the step needs their device key.
  - 5. A workspace whose owners have no device online cannot activate a key, and the UI says so rather than queueing work.
  - 6. A test asserts that no request body in the ceremony routes accepts a field named for a key or a share.
- **Data:** none new.
- **API and events:** ceremony routes accept wrapped values only.
- **UI:** The "no device online" state.
- **Repo placement:** `packages/core/src/vault/workspace-key.ts` (new).
- **Dependencies:** ENC-290, ENC-296, PRM-360.
- **Acceptance:**
  - [ ] Four key operations run on a device.
  - [ ] The service cannot validate a wrap.
  - [ ] Server jobs hold no key.
  - [ ] Support cannot run a step.
  - [ ] No device means no activation, stated.
  - [ ] The request-shape test exists.
- **Test plan:** handler schema tests for each ceremony route, manual read of the route list.
- **Sources:** our design.
- **Baseline:** `[~]` Verified 2026-12-05 at main 02520e002e: code tagged with this id exists in `packages/core/src/private-vault/workspace-key.ts`. 1 tagged test file(s). Not every acceptance box was run, so the boxes are untouched. Earlier note, stale: nothing; no server path runs a ceremony.
- **Arabic and RTL:** The no-device state is one Arabic sentence naming the needed role.

### ENC-299 What the ceremony cannot protect

- **Parent / sub-features:** parent ENC-290
- **What it does:** The spec lists what a shared workspace key cannot defend against, so a custodian understands the trust they accept.
- **Rules and edge cases:**
  - 1. Any custodian can read all content in the workspace, and the key cannot limit a custodian to part of it.
  - 2. A custodian who copied the key before removal keeps the ability to read what they copied, forever.
  - 3. The ceremony cannot stop a custodian from sharing the key with an outsider by hand.
  - 4. It cannot detect a custodian whose device is compromised while the key is unwrapped in memory.
  - 5. It cannot recover content if every custodian loses their device and no recovery key was escrowed.
  - 6. A test asserts the limits text lists these five points and that the custodian list links to it.
- **Data:** none.
- **API and events:** none.
- **UI:** The limits text on the workspace security page.
- **Repo placement:** `packages/core/src/vault/workspace-key.ts` (new).
- **Dependencies:** ENC-290, ENC-294, ENC-296.
- **Acceptance:**
  - [ ] Full read by a custodian is stated.
  - [ ] Copied keys are stated.
  - [ ] Hand sharing is stated.
  - [ ] Compromised devices are stated.
  - [ ] Total loss without escrow is stated.
  - [ ] The limits test exists.
- **Test plan:** unit test on the constant, manual read with a reviewer.
- **Sources:** our design.
- **Baseline:** `[~]` Verified 2026-12-05 at main 02520e002e: code tagged with this id exists in `packages/core/src/private-vault/workspace-key.ts`. 1 tagged test file(s). Not every acceptance box was run, so the boxes are untouched. Earlier note, stale: no limits copy for the ceremony.
- **Arabic and RTL:** The five limits are Arabic sentences, each naming the case.
