# 27.65 When a person deletes their account

**Baseline recheck, 2026-12-05, main 02520e002e:** 7 entries in this file moved from `[ ]` to `[~]` or `[x]` after finding code tagged with the entry id. Only the Baseline line changed; acceptance boxes and all other fields are as they were. Entries with no tagged code stay `[ ]`.

**Status:** reachable - `packages/core/src/private-vault/recovery-key.ts` exists and the import graph reaches it; `apps/web/tests/vault-shred-api.test.ts` imports it; not driven in a browser.

Deleting an account destroys key material that other things depend on. These entries say what is destroyed, in what order, and what the workspace keeps.

### ENC-640 Account deletion is a key destruction event

- **Parent / sub-features:** children ENC-641 (order), ENC-644 (workspaces), ENC-649 (limits)
- **What it does:** Deleting an account destroys the account's key material after the content it owns is transferred or deleted, and the order matters.
- **Rules and edge cases:**
  - 1. The flow is: confirm, list what will be lost, transfer or delete owned content, destroy account keys, close the account.
  - 2. Account keys are the personal vault key, the recovery route, and every device wrapping.
  - 3. The confirmation lists the workspaces the person belongs to and what happens in each, before the person confirms.
  - 4. A test asserts that no account key survives the flow.
  - 5. The flow is irreversible and the confirmation says so with a typed word.
  - 6. A hold on content the person owns pauses the deletion and the screen states which hold.
  - 7. The deletion is recorded in the account audit export, which the person receives before the account closes.
- **Data:** the deletion record and the key destruction record.
- **API and events:** the deletion events.
- **UI:** The confirmation with the workspace list.
- **Repo placement:** `packages/core/src/vault/account-deletion.ts` (new).
- **Dependencies:** ENC-110, ENC-580, ENC-641.
- **Acceptance:**
  - [ ] Five steps in order.
  - [ ] The three key kinds are listed.
  - [ ] The workspace list is shown first.
  - [ ] The no key survives test exists.
  - [ ] A typed word is required.
  - [ ] A hold pauses it and is named.
  - [ ] The export precedes closure.
- **Test plan:** an order test, a key destruction test, a hold test.
- **Sources:** our design.
- **Baseline:** `[~]` Verified 2026-12-05 at main 02520e002e: code tagged with this id exists in `packages/core/src/private-vault/account-deletion.ts`. Not every acceptance box was run, so the boxes are untouched. Earlier note, stale: no account deletion flow exists: `packages/core/src/vault/account-deletion.ts` is absent, and a grep for deleteAccount, accountDeletion, closeAccount and deleteUser over apps/web/src, packages/core/src and packages/db/src returns nothing. The case is named only in the shred scope list, `'account_delete'` in `ShredScope` (`packages/core/src/private-vault/shred.ts:13`), and that plan has no executor (see file 59).
- **Arabic and RTL:** The confirmation is Arabic and the typed word stays in Latin characters.

### ENC-641 What happens to content the person owns alone

- **Parent / sub-features:** parent ENC-640
- **What it does:** Content owned alone is deleted, and content in a workspace becomes the workspace's, and the person chooses which before confirming.
- **Rules and edge cases:**
  - 1. A personal item is deleted with the account, and the deletion record carries its counts (ENC-620).
  - 2. An item in a workspace is transferred to the workspace, because the workspace keeps working after the person leaves.
  - 3. The person can choose to delete workspace items they created, and the choice is offered per workspace with a count.
  - 4. A test asserts that a workspace item survives and a personal item does not.
  - 5. Deleting workspace items needs the workspace owner's agreement when the items are referenced by others, and the screen shows the reference count.
  - 6. The transfer changes the owner field and records the change, and it does not change any share.
  - 7. The limits say that a workspace item the person deletes takes its history with it, per the deletion rules.
- **Data:** the transfer record.
- **API and events:** none.
- **UI:** The per workspace choice with counts.
- **Repo placement:** `packages/core/src/vault/account-deletion.ts` (new).
- **Dependencies:** ENC-620, PRM-013, ENC-640.
- **Acceptance:**
  - [ ] Personal items are deleted.
  - [ ] Workspace items transfer.
  - [ ] A per workspace choice with counts exists.
  - [ ] The survive and delete test exists.
  - [ ] Referenced items need the owner's agreement.
  - [ ] The owner field changes and is recorded.
  - [ ] The history limit is stated.
- **Test plan:** a transfer test, a choice test, a reference test.
- **Sources:** our design.
- **Baseline:** `[~]` Verified 2026-12-05 at main 02520e002e: code tagged with this id exists in `packages/core/src/private-vault/account-deletion.ts`. Not every acceptance box was run, so the boxes are untouched. Earlier note, stale: nothing exists: no deletion flow, so no choice about owned content. Membership removal exists and is a label rather than a revocation (`packages/db/src/repos/workspace-admin.ts:417`).
- **Arabic and RTL:** The choice screen is Arabic with counts in Arabic digits.

### ENC-642 The keys of a device that is never wiped

- **Parent / sub-features:** parent ENC-640; children ENC-572
- **What it does:** An account deletion cannot reach a device that never connects, and the product states what that device can still read.
- **Rules and edge cases:**
  - 1. The device keeps its cached content and its wrapped key until it connects or is wiped.
  - 2. The account's refresh tokens are revoked at deletion, so the device cannot fetch new content.
  - 3. A device that never connects keeps a copy of what it cached, and the confirmation says so.
  - 4. A test asserts that the token is revoked at deletion and not at wipe delivery.
  - 5. The deletion record lists the devices that did not acknowledge, without names the person does not own.
  - 6. The person can queue wipes for their devices before deleting, and the queue runs as usual (ENC-572).
  - 7. The limits repeat the cached copy point, because it is the one people assume away.
- **Data:** the device acknowledgement list.
- **API and events:** the revocation.
- **UI:** The queue wipe offer.
- **Repo placement:** `packages/core/src/vault/account-deletion.ts` (new).
- **Dependencies:** ENC-572, ENC-640, ENC-649.
- **Acceptance:**
  - [ ] The device keeps cache and key until it connects.
  - [ ] Tokens are revoked at deletion.
  - [ ] The cached copy point is stated.
  - [ ] The revocation timing test exists.
  - [ ] Unacknowledged devices are listed.
  - [ ] Wipes can be queued first.
  - [ ] The limits repeat it.
- **Test plan:** a revocation test, a wipe queue test, a copy review.
- **Sources:** our design.
- **Baseline:** `[~]` Verified 2026-12-05 at main 02520e002e: code tagged with this id exists in `packages/core/src/private-vault/account-deletion.ts`. Not every acceptance box was run, so the boxes are untouched. Earlier note, stale: nothing exists: no reach to a device and no statement of what a disconnected device keeps.
- **Arabic and RTL:** The offer is Arabic.

### ENC-643 The recovery route of a deleted account

- **Parent / sub-features:** parent ENC-640; children ENC-070
- **What it does:** The recovery route is destroyed with the account, so a later attempt cannot bring the account back.
- **Rules and edge cases:**
  - 1. The recovery key material is destroyed in the same step as the account keys.
  - 2. A recovery attempt after deletion fails at the address check, because the account no longer exists.
  - 3. The address is kept on a suppression list so a new account with the same address does not inherit anything.
  - 4. A test asserts that a recovery attempt after deletion fails and creates no account.
  - 5. The suppression entry holds the address hash and the deletion time, and no name.
  - 6. A new account with the same address starts empty, and the person is told that on signup.
  - 7. The limits say that the suppression list is kept for the period the audit log requires.
- **Data:** the suppression entry.
- **API and events:** none.
- **UI:** The signup note.
- **Repo placement:** `packages/core/src/vault/account-deletion.ts` (new).
- **Dependencies:** ENC-070, ENC-640, ENC-649.
- **Acceptance:**
  - [ ] Recovery material is destroyed with the account keys.
  - [ ] Recovery after deletion fails at the address check.
  - [ ] The suppression list exists.
  - [ ] The recovery attempt test exists.
  - [ ] The entry holds a hash and a time.
  - [ ] A new account starts empty and is told.
  - [ ] The retention limit is stated.
- **Test plan:** a recovery attempt test, a suppression test, a signup note test.
- **Sources:** our design.
- **Baseline:** `[~]` a recovery key exists to be destroyed: `packages/core/src/private-vault/recovery-key.ts` (`RECOVERY_KEY_BYTES` line 12, `encodeCrockford` 28, `decodeCrockford` 46). Nothing destroys it on account deletion, because no account deletion exists.
- **Arabic and RTL:** The signup note is Arabic.

### ENC-644 A workspace where the person is the only owner

- **Parent / sub-features:** parent ENC-640; children PRM-013
- **What it does:** Account deletion is blocked while the person is the only owner of a workspace, and the screen offers the succession step first.
- **Rules and edge cases:**
  - 1. The deletion is refused with the workspace named and the succession path offered.
  - 2. Succession transfers ownership to a named person, who must accept (PRM-655).
  - 3. Once ownership moves, the deletion proceeds normally.
  - 4. A workspace with no other member cannot be handed over, and the person must delete the workspace first (PRM-510).
  - 5. A test asserts that deletion is refused while the person is the only owner.
  - 6. The refusal lists every workspace where the person is the only owner, so the person can plan.
  - 7. The limits say that the product will not delete a workspace implicitly through an account deletion.
- **Data:** none new.
- **API and events:** none.
- **UI:** The refusal with the workspace list.
- **Repo placement:** `packages/core/src/vault/account-deletion.ts` (new).
- **Dependencies:** PRM-013, PRM-655, PRM-510.
- **Acceptance:**
  - [ ] Deletion is refused with the workspace named.
  - [ ] Succession is offered.
  - [ ] It proceeds after a transfer.
  - [ ] A solo workspace must be deleted first.
  - [ ] The refusal test exists.
  - [ ] Every such workspace is listed.
  - [ ] The no implicit deletion limit is stated.
- **Test plan:** a refusal test, a succession test, a solo workspace test.
- **Sources:** our design.
- **Baseline:** `[~]` Verified 2026-12-05 at main 02520e002e: code tagged with this id exists in `packages/core/src/private-vault/account-deletion.ts`. Not every acceptance box was run, so the boxes are untouched. Earlier note, stale: nothing exists: no succession step. The nearest code is `transferOwnership` (`packages/db/src/repos/workspace-admin.ts:471`), which is a transfer, not a block on deletion.
- **Arabic and RTL:** The refusal list is Arabic and workspace names keep their own script.

### ENC-645 A deletion that a workspace must approve

- **Parent / sub-features:** parent ENC-640; children PRM-500
- **What it does:** A workspace can require that a member's account deletion be approved, and then the deletion waits rather than being blocked.
- **Rules and edge cases:**
  - 1. The requirement applies only to members with a role at or above a stated level, which the workspace sets.
  - 2. The approval is by the owner and a second admin, and the person is told who must approve.
  - 3. The deletion proceeds after approval, and it proceeds after 30 days if nobody decides, because a person may not be held indefinitely.
  - 4. A test asserts that the 30 day default applies and that approval shortens it.
  - 5. The person is told the reason class when a workspace sets the requirement, without naming the person who asked for it.
  - 6. The approval cannot refuse the deletion permanently, and a refusal restarts the 30 day clock once.
  - 7. The limits say that a person can always leave a workspace and then delete the account.
- **Data:** the approval record.
- **API and events:** the approval events.
- **UI:** The waiting screen with the approvers.
- **Repo placement:** `packages/core/src/vault/account-deletion.ts` (new).
- **Dependencies:** PRM-500, PRM-013, ENC-640.
- **Acceptance:**
  - [ ] The requirement applies by role level.
  - [ ] Owner plus one admin approve.
  - [ ] The 30 day default applies.
  - [ ] The default test exists.
  - [ ] The reason class is shown without a name.
  - [ ] A refusal restarts the clock once.
  - [ ] The leave first path is stated.
- **Test plan:** an approval test, a 30 day test, a refusal restart test.
- **Sources:** our design.
- **Baseline:** `[~]` Verified 2026-12-05 at main 02520e002e: code tagged with this id exists in `packages/core/src/private-vault/account-deletion.ts`. Not every acceptance box was run, so the boxes are untouched. Earlier note, stale: nothing exists: no approval for a member's deletion, and no second-approver mechanism anywhere in the tree (see file 52).
- **Arabic and RTL:** The waiting screen is Arabic with dates in Arabic digits.

### ENC-646 What the person takes with them

- **Parent / sub-features:** parent ENC-640; children ENC-190
- **What it does:** The person gets an encrypted export before the account closes, and the export is the only copy they will have.
- **Rules and edge cases:**
  - 1. The export is offered at the start of the flow and generated before any key is destroyed.
  - 2. The export is encrypted with a passphrase the person sets, and the product does not keep the passphrase.
  - 3. The export includes personal items, and workspace items only where the workspace allows export.
  - 4. A test asserts that the export exists before key destruction and that no key is destroyed until the export completes or the person declines.
  - 5. Declining the export is recorded, and the confirmation says the content will be lost.
  - 6. The export excludes secret fields unless the person chooses to include them (ENC-613).
  - 7. The limits say that a forgotten passphrase makes the export unreadable, and there is no reset.
- **Data:** the export record.
- **API and events:** none.
- **UI:** The export step and the decline.
- **Repo placement:** `packages/core/src/vault/account-deletion.ts` (new).
- **Dependencies:** ENC-190, ENC-613, ENC-640.
- **Acceptance:**
  - [ ] The export is offered first and generated before destruction.
  - [ ] It is passphrase encrypted with no stored passphrase.
  - [ ] Workspace items follow workspace policy.
  - [ ] The ordering test exists.
  - [ ] A decline is recorded.
  - [ ] Secret fields need an explicit choice.
  - [ ] The forgotten passphrase limit is stated.
- **Test plan:** an ordering test, a decline test, a passphrase test.
- **Sources:** our design.
- **Baseline:** `[~]` export exists for items and bundles, not as a pre-closure account export: `packages/core/src/vault/export.ts`, `packages/db/src/repos/export-bundles.ts` and `packages/db/src/repos/admin-export.ts`.
- **Arabic and RTL:** The export step is Arabic.

### ENC-647 An account deletion during an incident

- **Parent / sub-features:** parent ENC-640; children PRM-150
- **What it does:** An account under investigation can be deleted, and the investigation's records survive because they are the workspace's.
- **Rules and edge cases:**
  - 1. The deletion is allowed, because a person cannot be held by an investigation alone.
  - 2. The investigation record, the audit rows, and the evidence copies are kept under the workspace's retention, and they are not the person's content.
  - 3. The evidence copies were made before deletion and are encrypted to the workspace key, not the person's key.
  - 4. A test asserts that an investigation record survives the deletion of the investigated account.
  - 5. The person is told that an investigation record exists and will be kept, without its contents.
  - 6. The deletion record and the investigation record are linked by the account id, so a reviewer can connect them.
  - 7. The limits say that evidence held this way is subject to the workspace's retention and not the person's deletion.
- **Data:** the link between records.
- **API and events:** none.
- **UI:** The notice about the investigation record.
- **Repo placement:** `packages/core/src/vault/account-deletion.ts` (new).
- **Dependencies:** PRM-150, PRM-040, ENC-640.
- **Acceptance:**
  - [ ] Deletion is allowed.
  - [ ] Investigation records are kept under workspace retention.
  - [ ] Evidence is encrypted to the workspace key.
  - [ ] The survival test exists.
  - [ ] The notice states existence without contents.
  - [ ] The records are linked.
  - [ ] The retention limit is stated.
- **Test plan:** a survival test, a key ownership test, a notice review.
- **Sources:** our design.
- **Baseline:** `[~]` Verified 2026-12-05 at main 02520e002e: code tagged with this id exists in `packages/core/src/private-vault/account-deletion.ts`. Not every acceptance box was run, so the boxes are untouched. Earlier note, stale: nothing exists: no investigation record and no deletion flow for one to survive.
- **Arabic and RTL:** The notice is one Arabic sentence.

### ENC-648 A deletion that fails after keys are destroyed

- **Parent / sub-features:** parent ENC-640; children ENC-560
- **What it does:** Key destruction is the last destructive step and it is recorded, so a failure after it leaves a closed account with no keys and a stated state.
- **Rules and edge cases:**
  - 1. The order is content, then keys, then account closure, and each step records its completion.
  - 2. A failure after key destruction leaves the account in a closed pending state, and a retry only finishes the closure.
  - 3. The retry never needs a key, so it works after destruction.
  - 4. A test asserts that a retry after key destruction completes without keys.
  - 5. The person is told the account is closed even if the final step is pending, and that no content remains readable.
  - 6. A closure that keeps failing for 24 hours raises an operator alert.
  - 7. The limits say that a partially closed account holds no readable content, which is why the order puts keys before closure.
- **Data:** the step record.
- **API and events:** none.
- **UI:** The closed state.
- **Repo placement:** `packages/core/src/vault/account-deletion.ts` (new).
- **Dependencies:** ENC-560, ENC-640, ENC-649.
- **Acceptance:**
  - [ ] The three step order is recorded.
  - [ ] A failure after destruction leaves closed pending.
  - [ ] The retry needs no key.
  - [ ] The retry test exists.
  - [ ] The person is told the account is closed.
  - [ ] A 24 hour failure alerts operators.
  - [ ] The ordering reason is stated.
- **Test plan:** a failure test, a retry test, an alert test.
- **Sources:** our design.
- **Baseline:** `[~]` Verified 2026-12-05 at main 02520e002e: code tagged with this id exists in `packages/core/src/private-vault/account-deletion.ts`. Not every acceptance box was run, so the boxes are untouched. Earlier note, stale: nothing exists: no key destruction step at all.
- **Arabic and RTL:** The closed state label is a short Arabic phrase.

### ENC-649 What account deletion cannot promise

- **Parent / sub-features:** parent ENC-640
- **What it does:** The limits are stated, because deleting an account sounds like deleting everything.
- **Rules and edge cases:**
  - 1. It cannot reach a device that never connects, and cached content stays there.
  - 2. It cannot remove workspace content that the workspace keeps, which is the workspace's data.
  - 3. It cannot remove audit rows the workspace or the law requires.
  - 4. It cannot recover anything after key destruction, and the export is the only copy.
  - 5. It cannot be undone, and a new account with the same address starts empty.
  - 6. It cannot delete a workspace the person is the only owner of, and that must be done first.
  - 7. Nothing here weakens encryption, and a conflict between a faster deletion and a security rule resolves for the security rule with a recorded decision.
- **Data:** none new.
- **API and events:** none.
- **UI:** The limits text in the account help.
- **Repo placement:** `packages/core/src/vault/account-deletion.ts` (new).
- **Dependencies:** ENC-640, ENC-642, ENC-644.
- **Acceptance:**
  - [ ] The never connecting device limit is stated.
  - [ ] The workspace content limit is stated.
  - [ ] The audit retention limit is stated.
  - [ ] The no recovery limit is stated.
  - [ ] The no undo limit is stated.
  - [ ] The sole owner limit is stated.
  - [ ] Security wins with a recorded decision.
- **Test plan:** a copy review of the limits text, a help render test.
- **Sources:** our design.
- **Baseline:** `[ ]` nothing exists.
- **Arabic and RTL:** Each limit is its own Arabic sentence so the list survives translation in order.
