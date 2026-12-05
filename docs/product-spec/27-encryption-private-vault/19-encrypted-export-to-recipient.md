# 27.19 Sending an encrypted item to one person

**Status:** reachable - `apps/web/src/components/PairedDevicesPanel.tsx` exists and the import graph reaches it; `packages/core/tests/auth-member-sessions.test.ts` imports it; not driven in a browser.

Sometimes a secret has to reach one other person. These entries keep that path end to end encrypted and make the limits visible.

### ENC-180 An item can be wrapped for one recipient

- **Parent / sub-features:** children ENC-181 (keys), ENC-182 (link), ENC-185 (server role)
- **What it does:** The sender can wrap a copy of an item for one recipient's public key, and the recipient opens it with their own private key.
- **Rules and edge cases:**
  - 1. The sender must have the vault unlocked, since the copy is made from decrypted content.
  - 2. The copy is wrapped to the recipient's published key (ENC-028), not to a password the sender invents.
  - 3. The wrapped copy is a separate object with its own id and does not modify the original item.
  - 4. One recipient per export in release 1, so the flow has one key and one link.
  - 5. The recipient must have an account with a published key, which the sender sees as a verification step (ENC-181).
  - 6. The export is refused for a vault item that is itself a shared or forwarded copy, since chaining would confuse who is accountable.
- **Data:** `vault_exports` (new): `id`, `item_id`, `sender_id`, `recipient_id`, `wrapped_blob`, `created_at`, `expires_at`, `opened_at`.
- **API and events:** `POST /api/vault/exports`; audit `vault.exported_to_recipient`.
- **UI:** A send action on a vault item with a recipient picker.
- **Repo placement:** `packages/core/src/vault/exports.ts` (new), `apps/web/src/app/(app)/vault/`.
- **Dependencies:** ENC-028, ENC-032, ENC-020.
- **Acceptance:**
  - [ ] The sender must be unlocked.
  - [ ] Wrapping uses the recipient's published key.
  - [ ] The copy is separate from the item.
  - [ ] One recipient per export.
  - [ ] The recipient needs a published key.
  - [ ] Forwarded copies cannot be re-exported.
- **Test plan:** integration test per rule, manual script (export between two fixture accounts).
- **Sources:** our design.
- **Baseline:** `[~]` BUILT: `computeEnvelopeChecksum` (`packages/core/src/share/index.ts:46`), `encodeShareString` (54), `decodeShareString` (68), `createShareEnvelope` (90). NOT BUILT: wrapping for one recipient key.
- **Arabic and RTL:** The send action label is two Arabic words and the recipient picker shows names as authored.

### ENC-181 Verifying the recipient's key

- **Parent / sub-features:** children ENC-181.1 (fingerprint), ENC-181.2 (change), ENC-181.3 (no shortcut)
- **What it does:** The sender sees a short fingerprint of the recipient's key before sending, and a key that changed since the last send is shown as changed rather than accepted silently.
- **Rules and edge cases:**
  - 1. The fingerprint is the first 8 bytes of the SHA-256 of the public key, shown as 16 hex characters grouped in fours.
  - 2. The sender can compare it out of band, and the dialog says so in one line.
  - 3. A key that differs from the last key seen for that recipient shows a changed warning and requires an explicit confirmation.
  - 4. The warning names the time the key changed and nothing about why.
  - 5. There is no way to send without seeing the fingerprint, and no remembered "do not ask again" for a changed key.
  - 6. The last seen key is stored locally per recipient, not on the server.
- **Data:** local per recipient key record.
- **API and events:** the recipient key comes from the published key route.
- **UI:** The fingerprint, the changed warning and the confirm.
- **Repo placement:** `packages/core/src/vault/exports.ts`, `apps/web/src/app/(app)/vault/`.
- **Dependencies:** ENC-180, ENC-028, ENC-010.
- **Acceptance:**
  - [ ] The fingerprint format is stated.
  - [ ] Out of band comparison is suggested.
  - [ ] A changed key warns and needs confirmation.
  - [ ] The warning names the change time only.
  - [ ] No bypass and no persistent dismissal.
  - [ ] The record is local.
- **Test plan:** unit test on the fingerprint format, manual script (change a fixture key and export again).
- **Sources:** our design; SHA-256 for fingerprints is the rule in ENC-010.
- **Baseline:** `[ ]` NOT BUILT: no recipient fingerprint display. Nearest is the paired-device fingerprint (`apps/web/src/components/PairedDevicesPanel.tsx:22`) and `isValidDeviceId` (`packages/core/src/device-discovery/identity.ts:38`).
- **Arabic and RTL:** The fingerprint is Latin hex shown in a fixed width, with an Arabic label above it.

### ENC-182 The one-time link

- **Parent / sub-features:** children ENC-182.1 (token), ENC-182.2 (one open), ENC-182.3 (expiry)
- **What it does:** The recipient gets a link with a single-use token, and the wrapped copy is deleted from the server after the first successful download or when it expires.
- **Rules and edge cases:**
  - 1. The token is at least 32 random bytes, base64url encoded, and stored hashed.
  - 2. The first successful download marks the export opened and schedules the blob for deletion within 60 seconds.
  - 3. A second download attempt after the first success returns `gone`, and the recipient is told to ask for a new copy.
  - 4. The link expires after 7 days (`proposal`) whether or not it was opened.
  - 5. A failed download, such as a dropped connection mid-transfer, does not count as an open, and the link stays usable until a complete transfer.
  - 6. The sender sees opened or not opened, and no download count beyond that.
- **Data:** `vault_exports.token_hash`, `opened_at`, `expires_at`.
- **API and events:** `GET /api/vault/exports/:token`; audit `vault.export_opened`.
- **UI:** The link with a copy action for the sender.
- **Repo placement:** `packages/core/src/vault/exports.ts`.
- **Dependencies:** ENC-180, ENC-017, ENC-126.
- **Acceptance:**
  - [ ] 32 byte tokens stored hashed.
  - [ ] The blob is deleted within 60 seconds of a successful open.
  - [ ] A second attempt returns `gone`.
  - [ ] 7 day expiry.
  - [ ] Partial transfers do not count as opened.
  - [ ] The sender sees only opened or not.
- **Test plan:** integration test with an interrupted transfer, manual script (open a link twice).
- **Sources:** our design.
- **Baseline:** `[ ]` NOT BUILT: no one-time link. Nearest are `ChannelVisibilitySchema = 'link' | 'invite'` (`packages/core/src/share-channels/engine.ts:51`), `isInviteTokenFormat` and `hashInviteToken` (`packages/core/src/share-channels/invites.ts:21`, 26).
- **Arabic and RTL:** The copy action label is one Arabic word and the link is shown in Latin.

### ENC-183 Opening an export

- **Parent / sub-features:** children ENC-183.1 (requirements), ENC-183.2 (no account), ENC-183.3 (state)
- **What it does:** The recipient opens the export in the app with their own key, and the copy lands in their vault as a new item with a note naming the sender.
- **Rules and edge cases:**
  - 1. Opening requires the recipient to be signed in and to have their device key available (ENC-020).
  - 2. The copy is created in the recipient's vault as a normal item of the same kind, with a note naming the sender and the export time.
  - 3. The sender's note is inside the ciphertext, so the server does not learn who sent what.
  - 4. If the recipient's vault is locked, the export page asks them to unlock and then completes the open.
  - 5. A recipient whose device key is missing is sent to the join path (ENC-124) and the export stays available until it expires.
  - 6. The opened copy is independent of the original, so a later edit or deletion by the sender does not change it.
- **Data:** `vault_exports.opened_at`, `vault_items`.
- **API and events:** the open route.
- **UI:** The export page with an unlock prompt when needed.
- **Repo placement:** `packages/core/src/vault/exports.ts`, `apps/web/src/app/(app)/vault/`.
- **Dependencies:** ENC-182, ENC-020, ENC-124.
- **Acceptance:**
  - [ ] Sign-in and device key are required.
  - [ ] The copy is a normal item with a sender note.
  - [ ] The note is inside the ciphertext.
  - [ ] A locked vault prompts and then completes.
  - [ ] A missing key leads to the join path.
  - [ ] The copy is independent.
- **Test plan:** integration test on the locked case, manual script (open an export end to end).
- **Sources:** our design.
- **Baseline:** `[~]` BUILT: `decodeShareString` (`packages/core/src/share/index.ts:68`) and `packages/core/src/share-channels/import.ts`. NOT BUILT: opening an export addressed to a key.
- **Arabic and RTL:** The sender note is Arabic and the sender name is as authored.

### ENC-184 Revoking an export

- **Parent / sub-features:** children ENC-184.1 (who), ENC-184.2 (effect), ENC-184.3 (limits)
- **What it does:** The sender can revoke an unopened export, which deletes the wrapped copy, and cannot revoke one already opened.
- **Rules and edge cases:**
  - 1. Revocation is available to the sender while the export is unopened and unexpired.
  - 2. Revocation deletes the blob immediately and marks the row revoked, so the link returns `gone`.
  - 3. An opened export cannot be revoked, and the dialog says the copy is in the recipient's vault.
  - 4. Revocation is audited with the sender as actor.
  - 5. The recipient is not notified of a revocation, since a notice would confirm the export existed and was withdrawn.
  - 6. A revoked export keeps its row for the sender's record, without the blob.
- **Data:** `vault_exports.revoked_at`.
- **API and events:** `POST /api/vault/exports/:id/revoke`; audit `vault.export_revoked`.
- **UI:** A revoke action on the export row.
- **Repo placement:** `packages/core/src/vault/exports.ts`.
- **Dependencies:** ENC-182, ENC-183.
- **Acceptance:**
  - [ ] Revocation only before opening.
  - [ ] The blob is deleted immediately.
  - [ ] The link returns `gone`.
  - [ ] Opened exports cannot be revoked and the dialog says so.
  - [ ] No recipient notice.
  - [ ] The row stays without the blob.
- **Test plan:** integration test on both states, manual script (revoke and then open the link).
- **Sources:** our design.
- **Baseline:** `[ ]` NOT BUILT: no revocation. Nearest are `expireBundles` (`packages/db/src/repos/export-bundles.ts:62`) and `SessionState` including `'revoked'` (`packages/core/src/auth/session.ts:86`).
- **Arabic and RTL:** The dialog sentence is one Arabic line.

### ENC-185 The server's part is storage and a token

- **Parent / sub-features:** children ENC-185.1 (stored), ENC-185.2 (not stored), ENC-185.3 (check)
- **What it does:** For an export the server stores a wrapped blob, a hashed token and times, and it can neither read the blob nor learn the item's content.
- **Rules and edge cases:**
  - 1. Stored: the wrapped blob, the token hash, sender id, recipient id, created time, expiry and opened time.
  - 2. Not stored: the plaintext, the item title, the item kind and the note.
  - 3. The recipient id is stored, which means the server knows who received an export even though it cannot read it, and the entry states that.
  - 4. A database dump plus the recipient's private key would open the blob, which is why the blob is deleted after opening.
  - 5. The server never accepts a plaintext upload on this route, and a request with a plaintext field is rejected.
  - 6. A test asserts that the export route rejects any body field other than the wrapped blob and the recipient id.
- **Data:** `vault_exports`.
- **API and events:** the create route.
- **UI:** none.
- **Repo placement:** `packages/core/src/vault/exports.ts`, tests `packages/core/tests/export-shape.test.ts` (new).
- **Dependencies:** ENC-180, ENC-160, ENC-017.
- **Acceptance:**
  - [ ] Seven things are stored.
  - [ ] Four things are not.
  - [ ] The recipient id visibility is stated.
  - [ ] The dump-and-key case is stated.
  - [ ] Plaintext fields are rejected.
  - [ ] The shape test exists.
- **Test plan:** the shape test in CI, manual script (post an extra field and expect a rejection).
- **Sources:** our design.
- **Baseline:** `[~]` BUILT: `createBundle` (`packages/db/src/repos/export-bundles.ts:85`), `getBundleBytes` (160), `packages/db/src/migrations/106-export-bundles.ts`. NOT BUILT: a token that gates one open.
- **Arabic and RTL:** No interface text.

### ENC-186 A recipient with no published key

- **Parent / sub-features:** children ENC-186.1 (search), ENC-186.2 (message), ENC-186.3 (no fallback)
- **What it does:** A recipient who has no published key cannot receive an export, and the sender is told to ask them to set up their vault first rather than offered a weaker path.
- **Rules and edge cases:**
  - 1. The picker shows people who have a published key and marks others as not ready with no action.
  - 2. No password-protected fallback exists in release 1, since a shared password would be a second secret with weaker handling.
  - 3. The message names the step the recipient must complete, in one sentence.
  - 4. A recipient who revokes their key (ENC-025) becomes not ready, and an export created earlier stays valid until it expires.
  - 5. The sender cannot see whether the recipient has a vault beyond the key presence, which is the minimum needed to decide.
  - 6. A test asserts that no route creates an export for a recipient without a key.
- **Data:** no new table.
- **API and events:** the create route checks key presence.
- **UI:** The picker with a not-ready state.
- **Repo placement:** `packages/core/src/vault/exports.ts`.
- **Dependencies:** ENC-181, ENC-028, ENC-025.
- **Acceptance:**
  - [ ] Not-ready people are marked and cannot be chosen.
  - [ ] No password fallback.
  - [ ] One sentence names the missing step.
  - [ ] A revoked key makes the person not ready.
  - [ ] Only key presence is visible.
  - [ ] The no-key test exists.
- **Test plan:** the no-key test in CI, manual script (try to export to a person without a vault).
- **Sources:** our design.
- **Baseline:** `[ ]` NOT BUILT: no key directory. Nearest are `packages/core/src/device-discovery/identity.ts` and the fingerprint the pairing panel shows.
- **Arabic and RTL:** The not-ready label is one Arabic word and the sentence is one line.

### ENC-187 Exporting several items

- **Parent / sub-features:** children ENC-187.1 (manifest), ENC-187.2 (one blob), ENC-187.3 (limits)
- **What it does:** Several items can go in one export as a single wrapped archive with a manifest that the recipient reads after opening.
- **Rules and edge cases:**
  - 1. The archive is a zip of per-item encrypted payloads plus a manifest, and the whole archive is then wrapped for the recipient.
  - 2. The manifest lists item kinds, titles and sizes, and it is inside the outer wrap, so the server does not see it.
  - 3. Up to 50 items or 25 MB (`proposal`) per export, and a larger set is refused with a sentence naming the cap.
  - 4. Opening creates one item per manifest entry in a folder named after the sender and the date.
  - 5. A duplicate title within one export is allowed, and the folder keeps both with a numeric suffix.
  - 6. A test asserts that a 51 item export is refused and creates no rows.
- **Data:** `vault_exports` with a manifest size field.
- **API and events:** the create route accepts an item id list.
- **UI:** A multi-select and the cap sentence.
- **Repo placement:** `packages/core/src/vault/exports.ts`.
- **Dependencies:** ENC-180, ENC-183, ENC-071.
- **Acceptance:**
  - [ ] One outer wrap over an archive.
  - [ ] The manifest is inside the wrap.
  - [ ] Two caps with a sentence.
  - [ ] Opening creates a named folder.
  - [ ] Duplicate titles get suffixes.
  - [ ] The 51 item test exists.
- **Test plan:** the cap test in CI, manual script (export five items).
- **Sources:** our design.
- **Baseline:** `[~]` BUILT: `listBundles` (`packages/db/src/repos/export-bundles.ts:142`), `setPinned` (181), `setSchedule` (218) over `BundleView` (43). NOT BUILT: several vault items in one export.
- **Arabic and RTL:** The folder name is Arabic with the date in the app's digit style.

### ENC-188 What the export reveals to the server

- **Parent / sub-features:** children ENC-188.1 (list), ENC-188.2 (statement), ENC-188.3 (no claim)
- **What it does:** The entry lists what the server learns from an export, and the sender sees that list before confirming.
- **Rules and edge cases:**
  - 1. Learned: sender, recipient, time, blob size, item count when the manifest size is stored, and whether it was opened.
  - 2. Not learned: titles, kinds, values and the note.
  - 3. The confirmation dialog shows the list in two lines, learned and not learned, with the same words as the security note.
  - 4. The sender can cancel from that dialog with no record created.
  - 5. The list is reviewed with ENC-089 and with ENC-160 when the inference list changes.
  - 6. A test asserts that the dialog text matches the catalog entry used by the security note.
- **Data:** no table.
- **API and events:** none.
- **UI:** The confirmation dialog.
- **Repo placement:** `apps/web/src/app/(app)/vault/`, `apps/web/src/i18n/`.
- **Dependencies:** ENC-185, ENC-160, ENC-089.
- **Acceptance:**
  - [ ] Five things are learned and stated.
  - [ ] Four things are not.
  - [ ] The dialog uses the same words as the note.
  - [ ] Cancelling creates no record.
  - [ ] The list is reviewed with both entries.
  - [ ] The text-match test exists.
- **Test plan:** the text-match test in CI, manual script (open the dialog).
- **Sources:** our design.
- **Baseline:** `[ ]` NOT BUILT: no dialog. Nearest is `BundleView` (`packages/db/src/repos/export-bundles.ts:43`), the row the server holds.
- **Arabic and RTL:** Both lines are Arabic and the learned line comes first.

### ENC-189 The export record

- **Parent / sub-features:** children ENC-189.1 (fields), ENC-189.2 (readers), ENC-189.3 (retention)
- **What it does:** Every export leaves one row that the sender can read, with what was sent, to whom, and whether it was opened.
- **Rules and edge cases:**
  - 1. Fields: export id, sender, recipient, item count, created time, expiry, opened time, revoked time.
  - 2. Readers are the sender and the recipient, each seeing the same fields, and nobody else.
  - 3. The row holds no title and no blob after deletion, so a later reader learns who sent something and when.
  - 4. The row is deleted 90 days after expiry (`proposal`), since it is a convenience record and not an audit event.
  - 5. The audit events for export and open are separate and follow the audit retention rule (PRM-116).
  - 6. A test asserts that the row is deleted by the retention job and the audit events remain.
- **Data:** `vault_exports`.
- **API and events:** a daily retention job.
- **UI:** The sender's export list.
- **Repo placement:** `packages/core/src/vault/exports.ts`.
- **Dependencies:** ENC-180, PRM-116, ENC-184.
- **Acceptance:**
  - [ ] Eight fields.
  - [ ] Two readers only.
  - [ ] No title or blob after deletion.
  - [ ] 90 day deletion after expiry.
  - [ ] Audit events are separate.
  - [ ] The retention test exists.
- **Test plan:** the retention test in CI, manual script (read the export list).
- **Sources:** our design.
- **Baseline:** `[~]` BUILT: export bundle rows (`packages/db/src/repos/export-bundles.ts:62`, 142) and `ACCESS_LOG_ACTIONS` (`packages/core/src/private-vault/access-log.ts:11`). NOT BUILT: a record tying an export to its recipient.
- **Arabic and RTL:** The export list headers are Arabic and recipient names are as authored.
