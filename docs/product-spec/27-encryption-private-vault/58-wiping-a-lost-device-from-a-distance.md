# 27.58 Wiping a lost device from a distance

**Baseline recheck, 2026-12-05, main 02520e002e:** 9 entries in this file moved from `[ ]` to `[~]` or `[x]` after finding code tagged with the entry id. Only the Baseline line changed; acceptance boxes and all other fields are as they were. Entries with no tagged code stay `[ ]`.

**Status:** reachable - `apps/web/src/components/PrivateVaultStudio.tsx` exists and the import graph reaches it; `apps/web/tests/private-vault-controller.test.ts` imports it; not driven in a browser.

A person can ask the product to wipe a device they no longer hold. These entries say what the wipe reaches, what it cannot, and how the product knows it happened.

**Owed work, whole file: a remote wipe is not built.** Nothing sends a wipe to another device, there is no device command queue (a grep for `pendingCommand`, `deviceCommand` and `commandQueue` returns nothing), and no device reports completion. The only wipe in the product is local and self-triggered after too many wrong attempts (`apps/web/src/lib/private-vault-controller.ts:226`, toggle at `apps/web/src/components/PrivateVaultStudio.tsx:824`). Every entry below is a requirement, not behaviour. The admin wipe in ENC-576 also needs a second approver that exists nowhere in the tree; that is a security gap and it sits on the same owed list as member removal not revoking access.

### ENC-570 What a remote wipe is

- **Parent / sub-features:** children ENC-571 (reach), ENC-574 (proof), ENC-579 (limits)
- **What it does:** A wipe destroys the local vault store and the wrapped key on that device, and it is one action with a stated scope.
- **Rules and edge cases:**
  - 1. The wipe is queued on the service and delivered to the device on its next connection, like any other command.
  - 2. It destroys the local store, the journal, the wrapped key, and the cached ciphertext, in that order.
  - 3. It also removes the device's refresh token, so the device cannot fetch the content again.
  - 4. It does not touch the service side copy, which is what makes the content still available on other devices.
  - 5. The person confirms the device by name and sees the last connection time before the wipe is queued.
  - 6. A wipe is irreversible on the device, and the confirmation says so.
  - 7. A test asserts that a wiped device cannot decrypt anything after the wipe, using a fixture store.
- **Data:** the wipe command and its state.
- **API and events:** the wipe command.
- **UI:** The confirmation with the device name and last connection.
- **Repo placement:** `packages/core/src/vault/remote-wipe.ts` (new).
- **Dependencies:** ENC-240, ENC-110, ENC-571.
- **Acceptance:**
  - [ ] The wipe is queued and delivered on connection.
  - [ ] The four parts are destroyed in order.
  - [ ] The refresh token is removed.
  - [ ] The service copy is untouched.
  - [ ] The confirmation shows name and last connection.
  - [ ] The irreversibility is stated.
  - [ ] The post wipe decrypt test exists.
- **Test plan:** a wipe fixture test, an order test, a token test.
- **Sources:** our design.
- **Baseline:** `[~]` Verified 2026-12-05 at main 02520e002e: code tagged with this id exists in `packages/core/src/private-vault/remote-wipe.ts`. Not every acceptance box was run, so the boxes are untouched. Earlier note, stale: no remote wipe exists: `packages/core/src/vault/remote-wipe.ts` is absent and no code sends a wipe to another device. The nearest existing thing is a local self-wipe: `apps/web/src/lib/private-vault-controller.ts:226` erases the local copy with `storage.removeItem(VAULT_STORAGE_KEY)` after too many wrong attempts, behind the toggle at `apps/web/src/components/PrivateVaultStudio.tsx:824`.
- **Arabic and RTL:** The confirmation is Arabic with the device name in its own script.

### ENC-571 What a wipe can reach

- **Parent / sub-features:** parent ENC-570
- **What it does:** A wipe reaches the app's own storage and nothing else, and the screen names the four places it does not reach.
- **Rules and edge cases:**
  - 1. It reaches the app's private directory, the key store entry, the cache, and the app's cookies for the product's own domain.
  - 2. It does not reach a photo the person saved from the app, a file exported to the device, or a copy in another app's storage.
  - 3. It does not reach a backup the person made to their own cloud, which is the platform backup case (ENC-460).
  - 4. It does not reach another browser or another profile on the same machine, since each holds its own session.
  - 5. The screen lists the four unreachable places in plain words before the confirmation.
  - 6. A test asserts that the wipe touches no path outside the app's directory.
  - 7. The limits repeat the four places, because a wipe is easy to read as a device wipe.
- **Data:** none new.
- **API and events:** none.
- **UI:** The four line list before confirmation.
- **Repo placement:** `packages/core/src/vault/remote-wipe.ts` (new).
- **Dependencies:** ENC-570, ENC-460, ENC-579.
- **Acceptance:**
  - [ ] The four reachable places are named.
  - [ ] Saved photos and exports are out of reach.
  - [ ] Platform backups are out of reach.
  - [ ] Other browsers and profiles are out of reach.
  - [ ] The list precedes the confirmation.
  - [ ] The path scope test exists.
  - [ ] The limits repeat the four places.
- **Test plan:** a path scope test, a copy review, a backup case test.
- **Sources:** our design.
- **Baseline:** `[~]` Verified 2026-12-05 at main 02520e002e: code tagged with this id exists in `packages/core/src/private-vault/remote-wipe.ts`. Not every acceptance box was run, so the boxes are untouched. Earlier note, stale: nothing exists: no remote wipe, so no statement of what it reaches.
- **Arabic and RTL:** The four lines are Arabic, one per line.

### ENC-572 A wipe for a device that never connects

- **Parent / sub-features:** parent ENC-570; children ENC-240
- **What it does:** A wipe that is never delivered stays queued and is stated as pending, and the product does not claim the device was wiped.
- **Rules and edge cases:**
  - 1. The wipe stays queued for 90 days and is then marked expired rather than delivered.
  - 2. The device list shows the state as pending wipe, with the queued time.
  - 3. The person is told in one sentence that the device will be wiped when it next connects, and that it may never connect.
  - 4. The refresh token is revoked immediately, so even without delivery the device cannot fetch new content.
  - 5. Content already cached on that device stays readable there, and the notice says so.
  - 6. A test asserts that the token is revoked at queue time and not at delivery time.
  - 7. An expired wipe is kept in the record, so a reviewer can see it was never delivered.
- **Data:** the wipe state and times.
- **API and events:** none.
- **UI:** The pending wipe state and the one sentence.
- **Repo placement:** `packages/core/src/vault/remote-wipe.ts` (new).
- **Dependencies:** ENC-240, ENC-570, ENC-571.
- **Acceptance:**
  - [ ] Queued for 90 days then expired.
  - [ ] The state and time are shown.
  - [ ] The one sentence is shown.
  - [ ] The token is revoked at queue time.
  - [ ] The cached content point is stated.
  - [ ] The revocation timing test exists.
  - [ ] An expired wipe is kept in the record.
- **Test plan:** a queue expiry test, a revocation timing test, a state view test.
- **Sources:** our design.
- **Baseline:** `[~]` Verified 2026-12-05 at main 02520e002e: code tagged with this id exists in `packages/core/src/private-vault/remote-wipe.ts`. Not every acceptance box was run, so the boxes are untouched. Earlier note, stale: nothing exists: there is no device command queue at all (a grep for pendingCommand, deviceCommand and commandQueue returns nothing), so nothing can be left pending.
- **Arabic and RTL:** The one sentence is a single Arabic sentence.

### ENC-573 A wipe that fails partway

- **Parent / sub-features:** parent ENC-570
- **What it does:** A wipe that fails is retried on the next start, and the wrapped key is destroyed first so a partial wipe still leaves nothing usable.
- **Rules and edge cases:**
  - 1. The order is key first, then store, then cache, then token, so a failure after the first step still removes the ability to decrypt.
  - 2. A failed wipe is recorded on the device with the step it reached, and it retries on the next start.
  - 3. The retry is bounded to three attempts per start and does not block the app.
  - 4. A device that cannot destroy the key reports the failure, and the person is told the device needs a manual removal.
  - 5. The manual removal instructions are one screen and name the platform's own settings, with no claim that the product can do more.
  - 6. A test asserts that a failure after the first step leaves no readable content.
  - 7. A wipe that never succeeds stays pending and the record says so.
- **Data:** the wipe step record.
- **API and events:** none.
- **UI:** The failure notice and the manual removal screen.
- **Repo placement:** `packages/core/src/vault/remote-wipe.ts` (new).
- **Dependencies:** ENC-570, ENC-572, ENC-579.
- **Acceptance:**
  - [ ] The order puts the key first.
  - [ ] Failures are recorded with the step.
  - [ ] Retries are bounded to three per start.
  - [ ] A key destruction failure is reported.
  - [ ] The manual screen exists with no overclaim.
  - [ ] The post failure readability test exists.
  - [ ] A never succeeding wipe stays pending.
- **Test plan:** a failure per step test, a retry bound test, a manual screen copy review.
- **Sources:** our design.
- **Baseline:** `[~]` Verified 2026-12-05 at main 02520e002e: code tagged with this id exists in `packages/core/src/private-vault/remote-wipe.ts`. Not every acceptance box was run, so the boxes are untouched. Earlier note, stale: nothing exists: no wipe to retry.
- **Arabic and RTL:** The failure notice and the manual screen are Arabic.

### ENC-574 Knowing the wipe happened

- **Parent / sub-features:** parent ENC-570
- **What it does:** The device reports completion, and the report is one signed message so a stale device cannot claim a wipe it did not do.
- **Rules and edge cases:**
  - 1. The device sends a completion report signed with its device key, and the service verifies it before marking the wipe done.
  - 2. The report carries the wipe id and a time, and no content.
  - 3. A report with an unknown wipe id is refused and recorded.
  - 4. A device whose key was destroyed cannot sign, so the report is sent before the key is destroyed, and the service treats a signed report as proof of intent plus a later connection absence.
  - 5. The person sees the state as done only after the report, and otherwise as pending.
  - 6. A test asserts that an unsigned report is refused.
  - 7. The limits state that a signed report proves the device ran the wipe, not that every byte is gone from the storage medium.
- **Data:** the signed completion report.
- **API and events:** the report call.
- **UI:** The done or pending state.
- **Repo placement:** `packages/core/src/vault/remote-wipe.ts` (new).
- **Dependencies:** ENC-570, ENC-573, ENC-579.
- **Acceptance:**
  - [ ] The report is signed and verified.
  - [ ] It carries the wipe id and time only.
  - [ ] An unknown id is refused.
  - [ ] The report precedes key destruction.
  - [ ] The state follows the report.
  - [ ] The unsigned refusal test exists.
  - [ ] The limits state what a report proves.
- **Test plan:** a signed report test, an unsigned refusal test, a state test.
- **Sources:** our design.
- **Baseline:** `[~]` Verified 2026-12-05 at main 02520e002e: code tagged with this id exists in `packages/core/src/private-vault/remote-wipe.ts`. Not every acceptance box was run, so the boxes are untouched. Earlier note, stale: nothing exists: no signed completion message from a device.
- **Arabic and RTL:** The state labels are short Arabic words.

### ENC-575 A wipe while the device is online

- **Parent / sub-features:** parent ENC-570
- **What it does:** A wipe on an online device runs within one minute, and the device shows a closing message rather than disappearing.
- **Rules and edge cases:**
  - 1. The command is delivered over the device's open connection and runs within one minute of being queued.
  - 2. The device shows a closing message that says the device was removed by the account holder, in one sentence.
  - 3. The message is shown for five seconds and then the app closes and its data is gone.
  - 4. The device does not show a sign in screen afterwards, because the account is removed from it.
  - 5. A test asserts that the message appears and the store is empty after the flow.
  - 6. If the device is in the middle of a write, the wipe waits for the write to commit or fail, with a 10 second cap.
  - 7. The person who requested the wipe sees done in the device list at the next refresh.
- **Data:** none new.
- **API and events:** the delivery on the open connection.
- **UI:** The closing message.
- **Repo placement:** `packages/core/src/vault/remote-wipe.ts` (new).
- **Dependencies:** ENC-570, ENC-574, ENC-560.
- **Acceptance:**
  - [ ] Delivery within one minute.
  - [ ] The closing message is one sentence.
  - [ ] It shows for five seconds.
  - [ ] No sign in screen afterwards.
  - [ ] The empty store test exists.
  - [ ] The write wait is capped at 10 seconds.
  - [ ] The requester sees done.
- **Test plan:** a delivery test, a mid write test, a closing message test.
- **Sources:** our design.
- **Baseline:** `[~]` Verified 2026-12-05 at main 02520e002e: code tagged with this id exists in `packages/core/src/private-vault/remote-wipe.ts`. Not every acceptance box was run, so the boxes are untouched. Earlier note, stale: nothing exists.
- **Arabic and RTL:** The closing message is one Arabic sentence.

### ENC-576 A wipe requested by an admin for someone else's device

- **Parent / sub-features:** parent ENC-570; children PRM-500
- **What it does:** An admin must not be able to wipe a managed device without a second approver and a stated reason, and the person is told. Neither half exists today: there is no wipe to approve and no second-approver mechanism, so this is owed work.
- **Rules and edge cases:**
  - 1. The action is available for a device the workspace manages, and needs two admins.
  - 2. The reason is required and is one of a fixed set: lost, stolen, departing, suspected compromise.
  - 3. The device's person is notified at queue time, unless the reason is suspected compromise, and then the notice is delayed until the wipe completes.
  - 4. The wipe does not remove the person's account, and it does not change their shares.
  - 5. A test asserts that one admin alone cannot wipe a managed device.
  - 6. The record names both admins, the reason, and the device.
  - 7. A departing person's device can be wiped as part of the departure flow with the same approval, and the departure flow states that it will.
- **Data:** the approval and reason.
- **API and events:** the wipe command.
- **UI:** The request screen and the notice.
- **Repo placement:** `packages/core/src/vault/remote-wipe.ts` (new).
- **Dependencies:** PRM-500, ENC-570, ENC-572.
- **Acceptance:**
  - [ ] Two admins are required.
  - [ ] The reason comes from a fixed set.
  - [ ] The person is notified, with the compromise exception.
  - [ ] The account and shares are unchanged.
  - [ ] The single admin refusal test exists.
  - [ ] The record names both admins, reason and device.
  - [ ] The departure flow states the wipe.
- **Test plan:** an approval test, a notice test, a departure flow test.
- **Sources:** our design.
- **Baseline:** `[~]` Verified 2026-12-05 at main 02520e002e: code tagged with this id exists in `packages/core/src/private-vault/remote-wipe.ts`. Not every acceptance box was run, so the boxes are untouched. Earlier note, stale: nothing exists: no second-approver mechanism anywhere in the tree (see file 52), so an admin wipe has no approval primitive to require.
- **Arabic and RTL:** The notice is Arabic and the reason label is a short Arabic phrase.

### ENC-577 A wipe and the offline queue

- **Parent / sub-features:** parent ENC-570; children ENC-371
- **What it does:** Pending writes on a wiped device are not uploaded afterwards, and the person is told what was lost.
- **Rules and edge cases:**
  - 1. The wipe deletes the pending write queue along with the store, and those writes are never uploaded.
  - 2. The queue count at wipe time is recorded on the device record.
  - 3. The person sees the count in the device list detail, so they know what did not reach the service.
  - 4. A write that was uploaded but not acknowledged is retried from another device only if it was uploaded, and the product does not claim it was.
  - 5. A test asserts that no pending write from a wiped device is uploaded after the wipe.
  - 6. The count is stated in one line and never as a list of titles, because a title may be content.
  - 7. The limits say that content typed on a lost device and never uploaded is gone.
- **Data:** the pending write count at wipe time.
- **API and events:** none.
- **UI:** The count in the device detail.
- **Repo placement:** `packages/core/src/vault/remote-wipe.ts` (new).
- **Dependencies:** ENC-371, ENC-570, ENC-579.
- **Acceptance:**
  - [ ] The queue is deleted with the store.
  - [ ] The count is recorded.
  - [ ] The count is shown to the person.
  - [ ] No post wipe upload of pending writes.
  - [ ] The no upload test exists.
  - [ ] The count is one line and no titles.
  - [ ] The limits state the loss.
- **Test plan:** a pending queue test, a count display test, a copy review.
- **Sources:** our design.
- **Baseline:** `[~]` Verified 2026-12-05 at main 02520e002e: code tagged with this id exists in `packages/core/src/private-vault/remote-wipe.ts`. Not every acceptance box was run, so the boxes are untouched. Earlier note, stale: nothing exists: no offline write queue exists either, so nothing can be withheld from an upload.
- **Arabic and RTL:** The count line is Arabic with the number in Arabic digits.

### ENC-578 The record of a wipe

- **Parent / sub-features:** parent ENC-570; children PRM-040
- **What it does:** The wipe record shows the request, the delivery, the completion, and the pending count, and it never shows content.
- **Rules and edge cases:**
  - 1. The record has the requester, the reason when an admin asked, the queue time, the delivery time, the completion time, and the pending count.
  - 2. It holds no item titles, no content, and no key material.
  - 3. The person can read the record for their own device, and admins can read records for managed devices.
  - 4. The record is kept for the account audit retention, which may outlive the device.
  - 5. A test asserts that no record field contains a title or a hash of content.
  - 6. A reviewer can filter by wipe state to find pending wipes.
  - 7. Rows are append only, and a state change adds a row rather than editing one.
- **Data:** the wipe record.
- **API and events:** the audit class.
- **UI:** The device record view and the reviewer filter.
- **Repo placement:** `packages/core/src/permissions/audit-events.ts` (new).
- **Dependencies:** PRM-040, ENC-570, ENC-577.
- **Acceptance:**
  - [ ] Six fields are recorded.
  - [ ] No titles, content or key material.
  - [ ] The person and managed admins can read it.
  - [ ] Retention applies.
  - [ ] The field scan test exists.
  - [ ] The state filter works.
  - [ ] Rows are append only.
- **Test plan:** a field scan test, a filter test, an append only test.
- **Sources:** our design.
- **Baseline:** `[~]` Verified 2026-12-05 at main 02520e002e: code tagged with this id exists in `packages/core/src/private-vault/remote-wipe.ts`. Not every acceptance box was run, so the boxes are untouched. Earlier note, stale: no wipe audit class exists: `packages/core/src/permissions/audit-events.ts` is absent and no `AuditEvent` type exists; audit rows are literal action strings passed to `writeAudit`. A device roster does exist and could carry the record: `syncDevices` at `packages/db/src/schema.ts:2234` with `deviceId`, `name`, `platform`, `lastPushAt` (2244) and `lastRevision` (2246).
- **Arabic and RTL:** The record labels are Arabic and times use Arabic digits.

### ENC-579 What a remote wipe cannot promise

- **Parent / sub-features:** parent ENC-570
- **What it does:** The limits are stated, because a wipe is read as a guarantee that the device holds nothing.
- **Rules and edge cases:**
  - 1. It cannot reach a device that never connects again, and the token revocation is the most it can do.
  - 2. It cannot erase content already copied off the device, such as a screenshot, an export, or a photo saved from the app.
  - 3. It cannot erase a platform backup the person made outside the product.
  - 4. It cannot prove that every byte is gone from the storage medium, only that the app's files were removed.
  - 5. It cannot recover what was typed on that device and never uploaded.
  - 6. It cannot undo itself, and a wiped device must enrol again from scratch.
  - 7. Nothing here weakens encryption, and a conflict between a faster wipe and a security rule resolves for the security rule with a recorded decision.
- **Data:** none new.
- **API and events:** none.
- **UI:** The limits text in the device help.
- **Repo placement:** `packages/core/src/vault/remote-wipe.ts` (new).
- **Dependencies:** ENC-570, ENC-572, ENC-577.
- **Acceptance:**
  - [ ] The never connects limit is stated.
  - [ ] The copied content limit is stated.
  - [ ] The platform backup limit is stated.
  - [ ] The storage medium limit is stated.
  - [ ] The unuploaded content limit is stated.
  - [ ] The no undo limit is stated.
  - [ ] Security wins with a recorded decision.
- **Test plan:** a copy review of the limits text, a help render test.
- **Sources:** our design.
- **Baseline:** `[ ]` nothing exists.
- **Arabic and RTL:** Each limit is its own Arabic sentence so the list survives translation in order.
