# 27.64 Encrypted mail in a shared inbox

**Baseline recheck, 2026-12-05, main 02520e002e:** 8 entries in this file moved from `[ ]` to `[~]` or `[x]` after finding code tagged with the entry id. Only the Baseline line changed; acceptance boxes and all other fields are as they were. Entries with no tagged code stay `[ ]`.

**Status:** reachable - `packages/core/src/online/content-safety.ts` exists and the import graph reaches it; `packages/core/tests/online-content-safety.test.ts` imports it; not driven in a browser.

A shared address receives mail that several people handle. These entries say who can decrypt a message, how a forwarded message behaves, and what the service keeps.

### ENC-630 A message arrives encrypted to the inbox

- **Parent / sub-features:** children ENC-631 (who reads), ENC-634 (forwarding), ENC-639 (limits)
- **What it does:** Mail to a shared address is encrypted to an inbox key, and access to that key is the inbox's membership.
- **Rules and edge cases:**
  - 1. The inbox has one inbox key, wrapped for each member of the inbox, and a message is encrypted to that key on arrival.
  - 2. The service stores ciphertext and the envelope fields it needs to route, and no body.
  - 3. A member who leaves the inbox loses the key on the next request and cannot decrypt new or old messages from their device.
  - 4. Adding a member wraps the inbox key for them, and they can read the whole history, which the screen states.
  - 5. A test asserts that a non member cannot decrypt a message even with the message id.
  - 6. The inbox key is rotated on a stated schedule of 90 days, and old messages stay under the old key (ENC-531).
  - 7. The envelope fields the service keeps are sender, recipient, time, size band, and thread id.
- **Data:** the inbox key wrappings.
- **API and events:** none.
- **UI:** The membership screen with the history statement.
- **Repo placement:** `packages/core/src/vault/inbox.ts` (new).
- **Dependencies:** ENC-110, ENC-531, ENC-631.
- **Acceptance:**
  - [ ] One inbox key per inbox.
  - [ ] The service stores no body.
  - [ ] A departing member loses the key.
  - [ ] A new member reads history and is told.
  - [ ] The non member test exists.
  - [ ] Rotation is 90 days.
  - [ ] The envelope field list is fixed.
- **Test plan:** a membership test, a rotation test, an envelope field check.
- **Sources:** our design.
- **Baseline:** `[~]` Verified 2026-12-05 at main 02520e002e: code tagged with this id exists in `packages/core/src/private-vault/encrypted-inbox.ts`. Not every acceptance box was run, so the boxes are untouched. Earlier note, stale: no shared inbox module exists: `packages/core/src/vault/inbox.ts` is absent and there is no mail module in `packages/core/src`. The only `inbox` in the tree is the task bucket for untagged work (`packages/core/src/tasks/shared.ts:39`).
- **Arabic and RTL:** The membership screen is Arabic and addresses stay in Latin characters.

### ENC-631 A member who should not read one thread

- **Parent / sub-features:** parent ENC-630
- **What it does:** A thread can be restricted to named members, and then it carries its own key rather than the inbox key.
- **Rules and edge cases:**
  - 1. A restricted thread has a thread key wrapped for the named members only.
  - 2. A member without the thread key sees the thread in the list with subject and time, and the body as unavailable.
  - 3. The restriction is set by the inbox owner or by the person who started the thread, and it is recorded.
  - 4. Adding a member to a restricted thread wraps the thread key for them, and they read the whole thread.
  - 5. A test asserts that an inbox member without the thread key cannot read the body.
  - 6. The subject stays visible because the envelope carries it, and the limits say so plainly.
  - 7. A restricted thread's key is rotated with the inbox key schedule, and the two rotations are independent.
- **Data:** the thread key wrappings.
- **API and events:** none.
- **UI:** The unavailable body and the restriction control.
- **Repo placement:** `packages/core/src/vault/inbox.ts` (new).
- **Dependencies:** ENC-630, PRM-010, ENC-639.
- **Acceptance:**
  - [ ] A restricted thread has its own key.
  - [ ] Non members see subject and time only.
  - [ ] The setter and the record are defined.
  - [ ] Adding wraps the key.
  - [ ] The body refusal test exists.
  - [ ] The subject visibility limit is stated.
  - [ ] Rotations are independent.
- **Test plan:** a thread key test, an addition test, a rotation test.
- **Sources:** our design.
- **Baseline:** `[~]` Verified 2026-12-05 at main 02520e002e: code tagged with this id exists in `packages/core/src/private-vault/encrypted-inbox.ts`, `packages/core/src/private-vault/inbox.ts`. Not every acceptance box was run, so the boxes are untouched. Earlier note, stale: nothing exists: no per-thread key.
- **Arabic and RTL:** The unavailable body text is one Arabic sentence.

### ENC-632 An attachment on an encrypted message

- **Parent / sub-features:** parent ENC-630; children ENC-610
- **What it does:** An attachment is encrypted with the message key and scanned before it is served, and the scan sees plaintext only on a device.
- **Rules and edge cases:**
  - 1. The attachment is encrypted with a key derived from the message key, so reading the message is enough to read the attachment.
  - 2. The scan of an encrypted attachment happens on the recipient's device after decryption, and the result is local.
  - 3. A file the device scan marks as dangerous is not opened, and the person is told once.
  - 4. The service cannot scan an encrypted attachment, and the limits say that server side scanning does not apply.
  - 5. A test asserts that the attachment cannot be fetched and decrypted with a different message key.
  - 6. The attachment's size band appears in the envelope, and its exact size does not.
  - 7. A person who forwards the message re-encrypts the attachment under the new recipient's key, and the old copy stays with the original message.
- **Data:** none new.
- **API and events:** none.
- **UI:** The local scan result.
- **Repo placement:** `packages/core/src/vault/inbox.ts` (new).
- **Dependencies:** ENC-610, ENC-630, ENC-634.
- **Acceptance:**
  - [ ] The attachment key derives from the message key.
  - [ ] Scanning happens on device.
  - [ ] A dangerous file is not opened.
  - [ ] The server side limit is stated.
  - [ ] The wrong key test exists.
  - [ ] Only a size band is in the envelope.
  - [ ] Forwarding re-encrypts.
- **Test plan:** a key derivation test, a scan test, a forward test.
- **Sources:** our design.
- **Baseline:** `[~]` Verified 2026-12-05 at main 02520e002e: code tagged with this id exists in `packages/core/src/private-vault/encrypted-inbox.ts`. Not every acceptance box was run, so the boxes are untouched. Earlier note, stale: nothing exists: no encrypted attachment path and no scanning service. A grep for malware, virusScan and clamav finds only content-safety word lists (`packages/core/src/online/content-safety.ts:27`), and the only attachments field in the product schema is a JSON string array on a row (`packages/db/src/schema.ts:6373`).
- **Arabic and RTL:** The scan result is one Arabic sentence.

### ENC-633 A message from outside the workspace

- **Parent / sub-features:** parent ENC-630; children PRM-110
- **What it does:** Mail from outside arrives with a sender that cannot be verified, and the product marks it rather than trusting it.
- **Rules and edge cases:**
  - 1. An outside sender has no key relationship with the inbox, so the message arrives under the inbox key with the sender address in the envelope.
  - 2. The message shows an outside marker and the sender address, and no display name claim from the sender.
  - 3. A sender name in the headers is shown only as an unverified label, never as the identity.
  - 4. A test asserts that an outside message shows the unverified label and the raw address.
  - 5. A reply to an outside sender is encrypted only if the sender has a key relationship, and otherwise the product refuses to send a secret in the clear.
  - 6. The refusal offers to send a plain message with a warning, and the choice is recorded.
  - 7. The limits say that a plain reply leaves the product's protection.
- **Data:** none new.
- **API and events:** none.
- **UI:** The outside marker and the unverified label.
- **Repo placement:** `packages/core/src/vault/inbox.ts` (new).
- **Dependencies:** PRM-110, ENC-630, ENC-639.
- **Acceptance:**
  - [ ] Outside mail arrives under the inbox key.
  - [ ] The marker and raw address are shown.
  - [ ] The display name is unverified.
  - [ ] The label test exists.
  - [ ] A reply needs a key relationship.
  - [ ] The plain choice is offered and recorded.
  - [ ] The plain reply limit is stated.
- **Test plan:** an outside message test, a reply test, a copy review.
- **Sources:** our design.
- **Baseline:** `[~]` a sender-verified field already exists on the online message schema (`senderVerified` at `packages/core/src/online/index.ts:69`), and nothing in the product marks an unverified sender to a reader. There is no inbox to mark it in.
- **Arabic and RTL:** The unverified label is a short Arabic phrase.

### ENC-634 Forwarding an encrypted message

- **Parent / sub-features:** parent ENC-630
- **What it does:** Forwarding is a new message encrypted to the new recipient, and the original stays with its own key.
- **Rules and edge cases:**
  - 1. The forward decrypts on the sender's device and re-encrypts for the recipient, and the service sees two separate messages.
  - 2. The forwarded copy records that it was forwarded, with the original sender and time, so the recipient knows the provenance.
  - 3. The original message keeps its key and its recipients, and forwarding does not widen its audience.
  - 4. A test asserts that the original message's recipient list is unchanged after a forward.
  - 5. A forward to an address without a key relationship follows the plain reply rule (ENC-633).
  - 6. The forwarded copy cannot be restricted by the original's thread rule, since it is a new message.
  - 7. The forward is recorded with the sender and the new recipient, and the record carries no body.
- **Data:** none new.
- **API and events:** none.
- **UI:** The provenance line on a forwarded copy.
- **Repo placement:** `packages/core/src/vault/inbox.ts` (new).
- **Dependencies:** ENC-630, ENC-633, ENC-639.
- **Acceptance:**
  - [ ] Forwarding is a new message.
  - [ ] The provenance line is present.
  - [ ] The original keeps its recipients.
  - [ ] The unchanged list test exists.
  - [ ] A plain forward follows ENC-633.
  - [ ] Thread restriction does not carry.
  - [ ] The record has no body.
- **Test plan:** a forward test, a recipient list test, a provenance test.
- **Sources:** our design.
- **Baseline:** `[~]` Verified 2026-12-05 at main 02520e002e: code tagged with this id exists in `packages/core/src/private-vault/encrypted-inbox.ts`. Not every acceptance box was run, so the boxes are untouched. Earlier note, stale: nothing exists: no forwarding path for an encrypted message.
- **Arabic and RTL:** The provenance line is one Arabic sentence.

### ENC-635 Search over an encrypted inbox

- **Parent / sub-features:** parent ENC-630; children ENC-250
- **What it does:** Search runs on the device over decrypted messages the person may read, and the service sees no query and no index.
- **Rules and edge cases:**
  - 1. The local index covers messages whose key the device holds, and a restricted thread the person cannot read is not indexed.
  - 2. The query never leaves the device, and there is no server side search endpoint for encrypted inboxes.
  - 3. A result for a restricted thread shows the subject and not a snippet.
  - 4. A test asserts that a search for a body phrase in a restricted thread returns no body match.
  - 5. The index is rebuilt on a new device after the keys are fetched, with a stated time per thousand messages.
  - 6. A departing member's device keeps its index until the app removes it, and the product cannot reach it (ENC-572).
  - 7. The limits say that search covers what the device holds, so a new device searches nothing until it syncs.
- **Data:** the local index.
- **API and events:** none.
- **UI:** The restricted thread result.
- **Repo placement:** `packages/core/src/vault/inbox.ts` (new).
- **Dependencies:** ENC-250, ENC-630, ENC-631.
- **Acceptance:**
  - [ ] The index covers readable messages.
  - [ ] No server side search endpoint exists.
  - [ ] A restricted result has no snippet.
  - [ ] The phrase test exists.
  - [ ] The rebuild time is stated.
  - [ ] A departed device keeps its index, stated.
  - [ ] The scope limit is stated.
- **Test plan:** an index scope test, a query path test, a rebuild test.
- **Sources:** our design.
- **Baseline:** `[~]` Verified 2026-12-05 at main 02520e002e: code tagged with this id exists in `packages/core/src/private-vault/encrypted-inbox.ts`. Not every acceptance box was run, so the boxes are untouched. Earlier note, stale: nothing exists: no device-side search over messages (`packages/core/src/search/` holds only `packages/core/src/search/query-parser.ts` and `packages/core/src/search/tag-chips.ts`).
- **Arabic and RTL:** The search box is Arabic.

### ENC-636 Retention of an encrypted message

- **Parent / sub-features:** parent ENC-630; children PRM-330
- **What it does:** Retention deletes the ciphertext on a schedule and destroys the key when the last message under it is gone.
- **Rules and edge cases:**
  - 1. The inbox sets a retention period, and a message older than it is deleted with a deletion record (ENC-620).
  - 2. The inbox key is destroyed only when no message and no thread under it remains.
  - 3. A legal hold suspends deletion for the messages it covers, and the key stays while a held message needs it.
  - 4. A test asserts that the key survives while a held message references it.
  - 5. Retention is per inbox and cannot be set per message, so a person cannot keep one message longer.
  - 6. The deletion record for a message carries the size band and no subject.
  - 7. The limits say that a person's own copy outside the product is not affected by retention.
- **Data:** the retention setting.
- **API and events:** the deletion job.
- **UI:** The retention setting.
- **Repo placement:** `packages/core/src/vault/inbox.ts` (new).
- **Dependencies:** PRM-330, ENC-620, ENC-630.
- **Acceptance:**
  - [ ] A retention period is set per inbox.
  - [ ] The key is destroyed when nothing references it.
  - [ ] A hold suspends deletion and keeps the key.
  - [ ] The held key test exists.
  - [ ] No per message retention.
  - [ ] The deletion record has a band and no subject.
  - [ ] The copy limit is stated.
- **Test plan:** a retention test, a hold test, a key reference test.
- **Sources:** our design.
- **Baseline:** `[~]` Verified 2026-12-05 at main 02520e002e: code tagged with this id exists in `packages/core/src/private-vault/encrypted-inbox.ts`. Not every acceptance box was run, so the boxes are untouched. Earlier note, stale: nothing exists: no retention for messages, and no key destruction at all (see file 59).
- **Arabic and RTL:** The retention setting is Arabic with the period in Arabic digits.

### ENC-637 An inbox member's device is lost

- **Parent / sub-features:** parent ENC-630; children ENC-570
- **What it does:** A lost device is wiped and the inbox key is rotated so the lost device cannot read new mail.
- **Rules and edge cases:**
  - 1. The wipe runs as for any device (ENC-570), and the inbox key is rotated in the same flow.
  - 2. The rotation wraps the new key for every remaining member and not for the lost device.
  - 3. Old messages stay readable to remaining members under the old key, and the lost device's cached copy is out of reach.
  - 4. A test asserts that the lost device's key cannot decrypt a message that arrives after the rotation.
  - 5. The rotation is recorded with the inbox and the reason, and the members are told once.
  - 6. The rotation does not change the inbox's membership.
  - 7. The limits repeat that cached mail on the lost device may be readable there until the wipe runs.
- **Data:** none new.
- **API and events:** the rotation event.
- **UI:** The member notice.
- **Repo placement:** `packages/core/src/vault/inbox.ts` (new).
- **Dependencies:** ENC-570, ENC-531, ENC-630.
- **Acceptance:**
  - [ ] The wipe and rotation run together.
  - [ ] The new key excludes the lost device.
  - [ ] Old mail stays readable to others.
  - [ ] The post rotation decrypt test exists.
  - [ ] The rotation is recorded and members are told.
  - [ ] Membership is unchanged.
  - [ ] The cached mail limit is stated.
- **Test plan:** a rotation test, a notice test, a decrypt test.
- **Sources:** our design.
- **Baseline:** `[~]` Verified 2026-12-05 at main 02520e002e: code tagged with this id exists in `packages/core/src/private-vault/encrypted-inbox.ts`. Not every acceptance box was run, so the boxes are untouched. Earlier note, stale: nothing exists: no remote wipe (see file 58) and no inbox key to rotate.
- **Arabic and RTL:** The notice is Arabic.

### ENC-638 The audit record of an inbox

- **Parent / sub-features:** parent ENC-630; children PRM-040
- **What it does:** The inbox records membership changes, restrictions, and key rotations, and not who read what.
- **Rules and edge cases:**
  - 1. The record covers adding and removing members, setting a restriction, rotation, and retention changes.
  - 2. A read is not recorded, because the volume is high and the value low for an inbox.
  - 3. An admin can request a read report for a specific member over the last 30 days, and the request is audited with a reason (PRM-668).
  - 4. The record never carries a subject or a body.
  - 5. A test asserts that no audit row contains a subject.
  - 6. The record is readable by the inbox owner and by workspace admins.
  - 7. Retention follows the account's audit retention.
- **Data:** the audit rows.
- **API and events:** the audit class.
- **UI:** The read report request.
- **Repo placement:** `packages/core/src/vault/inbox.ts` (new).
- **Dependencies:** PRM-040, PRM-668, ENC-630.
- **Acceptance:**
  - [ ] Four kinds of change are recorded.
  - [ ] Reads are not recorded.
  - [ ] The read report exists with a reason.
  - [ ] No subject or body in rows.
  - [ ] The no subject test exists.
  - [ ] Owner and admins can read it.
  - [ ] Retention applies.
- **Test plan:** an audit test, a subject scan test, a report test.
- **Sources:** our design.
- **Baseline:** `[~]` Verified 2026-12-05 at main 02520e002e: code tagged with this id exists in `packages/core/src/private-vault/encrypted-inbox.ts`. Not every acceptance box was run, so the boxes are untouched. Earlier note, stale: no inbox audit class exists: `packages/core/src/permissions/audit-events.ts` is absent and no `AuditEvent` type exists in apps/web/src, packages/core/src or packages/db/src; audit rows are literal actions passed to `writeAudit`, for example `member.removed` at `packages/db/src/repos/workspace-admin.ts:456`.
- **Arabic and RTL:** The report screen is Arabic.

### ENC-639 What an encrypted inbox cannot promise

- **Parent / sub-features:** parent ENC-630
- **What it does:** The limits are stated, because an encrypted inbox still has an envelope and a server that routes it.
- **Rules and edge cases:**
  - 1. It cannot hide the envelope, so sender, recipient, time and size band are visible to the service.
  - 2. It cannot hide a subject, which travels in the envelope so the list works before unlock.
  - 3. It cannot scan an attachment on the server, so a malicious file reaches the device before it is checked.
  - 4. It cannot stop a member copying a message they can read.
  - 5. It cannot protect mail sent in the clear to an outside sender who has no key relationship.
  - 6. It cannot reach a departed member's device or its cache, beyond wiping it if it connects.
  - 7. Nothing here weakens encryption, and a conflict between a smoother inbox and a security rule resolves for the security rule with a recorded decision.
- **Data:** none new.
- **API and events:** none.
- **UI:** The limits text in the inbox help.
- **Repo placement:** `packages/core/src/vault/inbox.ts` (new).
- **Dependencies:** ENC-630, ENC-632, ENC-633.
- **Acceptance:**
  - [ ] The envelope limit is stated.
  - [ ] The subject limit is stated.
  - [ ] The server scan limit is stated.
  - [ ] The copy limit is stated.
  - [ ] The clear mail limit is stated.
  - [ ] The departed device limit is stated.
  - [ ] Security wins with a recorded decision.
- **Test plan:** a copy review of the limits text, a help render test.
- **Sources:** our design.
- **Baseline:** `[ ]` nothing exists.
- **Arabic and RTL:** Each limit is its own Arabic sentence so the list survives translation in order.
