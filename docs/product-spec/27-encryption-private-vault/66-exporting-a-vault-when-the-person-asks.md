# 27.66 Exporting a vault when the person asks for their data

**Baseline recheck, 2026-12-05, main 02520e002e:** 6 entries in this file moved from `[ ]` to `[~]` or `[x]` after finding code tagged with the entry id. Only the Baseline line changed; acceptance boxes and all other fields are as they were. Entries with no tagged code stay `[ ]`.

**Status:** reachable - `packages/core/src/vault/export.ts` exists and the import graph reaches it; `packages/db/tests/l7-export-bundles.test.ts` imports it; not driven in a browser.

A person can ask for a copy of their data. These entries say how that works when the content is encrypted and the service cannot read it.

### ENC-650 The export is assembled on a device

- **Parent / sub-features:** children ENC-651 (contents), ENC-654 (partial), ENC-659 (limits)
- **What it does:** The vault part of a data export is decrypted and packed on a device the person holds, because the service cannot read the content.
- **Rules and edge cases:**
  - 1. The service assembles the metadata part, which it can read, and lists the item ids the device must fetch.
  - 2. The device decrypts each item and packs it into the export archive, in batches of 50.
  - 3. The archive is encrypted with a passphrase the person sets, and the passphrase never leaves the device.
  - 4. A test asserts that no plaintext leaves the device during an export.
  - 5. The job is resumable from the last packed batch, and the metadata part is generated once.
  - 6. The export is offered within 30 days of the request, per the data request rules (PRM-017).
  - 7. The device shows progress as items packed and items total.
- **Data:** the export job record.
- **API and events:** the job progress events.
- **UI:** The export screen with progress.
- **Repo placement:** `packages/core/src/vault/data-export.ts` (new).
- **Dependencies:** PRM-017, ENC-190, ENC-651.
- **Acceptance:**
  - [ ] The service assembles metadata only.
  - [ ] The device decrypts in batches of 50.
  - [ ] The passphrase stays on the device.
  - [ ] The no plaintext test exists.
  - [ ] The job is resumable.
  - [ ] The 30 day window applies.
  - [ ] Progress is shown.
- **Test plan:** an egress test, a resume test, a progress test.
- **Sources:** our design.
- **Baseline:** `[~]` a vault archive builder exists and is not the account-level export this entry describes: `packages/core/src/vault/export.ts` exports `VaultExportInput` (line 50), `VaultExportResult` (65), `pageFrontmatter` (77), `markdownAttachmentLinks` (115) and `buildVaultArchive` (130). `packages/core/src/vault/data-export.ts` is absent, and nothing states where the packing happens.
- **Arabic and RTL:** The export screen is Arabic with counts in Arabic digits.

### ENC-651 What the export contains

- **Parent / sub-features:** parent ENC-650
- **What it does:** The export contains content, versions, and metadata, and never key material.
- **Rules and edge cases:**
  - 1. The archive holds item content, the version history, and the item metadata the service keeps.
  - 2. It holds no key material, no wrapped key, and no device record.
  - 3. Secret fields are excluded unless the person chooses to include them, per ENC-613.
  - 4. A test asserts that the archive contains no key material field.
  - 5. The metadata part lists items the person could not decrypt, by id and epoch, so the export is honest about gaps.
  - 6. The archive carries a manifest with a hash per file, so a recipient can check completeness.
  - 7. The limits say that an item whose key is destroyed is listed and not included.
- **Data:** the manifest.
- **API and events:** none.
- **UI:** The contents summary before packing.
- **Repo placement:** `packages/core/src/vault/data-export.ts` (new).
- **Dependencies:** ENC-650, ENC-613, ENC-580.
- **Acceptance:**
  - [ ] Content, versions and metadata are included.
  - [ ] No key material or device record.
  - [ ] Secret fields need an explicit choice.
  - [ ] The no key test exists.
  - [ ] Undecryptable items are listed with ids and epochs.
  - [ ] The manifest has per file hashes.
  - [ ] The destroyed key case is stated.
- **Test plan:** a contents test, a key absence test, a manifest test.
- **Sources:** our design.
- **Baseline:** `[~]` Verified 2026-12-05 at main 02520e002e: code tagged with this id exists in `packages/core/src/private-vault/vault-export.ts`. Not every acceptance box was run, so the boxes are untouched. Earlier note, stale: nothing exists at account level: no export manifest and no statement of what it contains. The item-level builder is `buildVaultArchive` (`packages/core/src/vault/export.ts:130`).
- **Arabic and RTL:** The summary is Arabic.

### ENC-652 An export when a device is unavailable

- **Parent / sub-features:** parent ENC-650; children ENC-572
- **What it does:** With no device holding the keys, the export waits and the person is told, rather than the service producing a partial readable file.
- **Rules and edge cases:**
  - 1. The request stays open for 30 days and the person is told that a device is needed.
  - 2. The export starts when a device with the keys next connects and is unlocked.
  - 3. The service never decrypts to fill the gap, and there is no server side fallback.
  - 4. A test asserts that the export produces no file when no device is available.
  - 5. If the 30 days pass, the request is closed with the device reason, and the person can request again.
  - 6. A person who has lost every device is offered the recovery route first (ENC-070).
  - 7. The limits say that an export is impossible without key material, by design.
- **Data:** the request state.
- **API and events:** none.
- **UI:** The waiting state with the reason.
- **Repo placement:** `packages/core/src/vault/data-export.ts` (new).
- **Dependencies:** ENC-572, ENC-070, ENC-650.
- **Acceptance:**
  - [ ] The request stays open 30 days.
  - [ ] It starts on the next unlocked device.
  - [ ] No server side decryption.
  - [ ] The no file test exists.
  - [ ] The closure reason is stated.
  - [ ] The recovery route is offered.
  - [ ] The impossibility limit is stated.
- **Test plan:** a no device test, a closure test, a recovery test.
- **Sources:** our design.
- **Baseline:** `[~]` Verified 2026-12-05 at main 02520e002e: code tagged with this id exists in `packages/core/src/private-vault/vault-export.ts`. Not every acceptance box was run, so the boxes are untouched. Earlier note, stale: nothing exists: no waiting state for a device that holds no keys.
- **Arabic and RTL:** The waiting state is Arabic.

### ENC-653 An export that is interrupted

- **Parent / sub-features:** parent ENC-650; children ENC-560
- **What it does:** An interrupted export resumes from the last packed batch, and a partial archive is never delivered as complete.
- **Rules and edge cases:**
  - 1. The archive is written in parts, and a part is kept only when its manifest entry is written.
  - 2. A restart resumes from the last complete part and re-packs the incomplete one.
  - 3. A delivered archive always has a complete manifest, and a partial archive has none and is not offered.
  - 4. A test asserts that a kill between parts leaves a resumable state and no offered archive.
  - 5. The person is told how many items remain after a restart, in one line.
  - 6. A cancelled export deletes its parts after 24 hours and the record says it was cancelled.
  - 7. The limits say that a very large export may take several sessions, and the person must keep a device available.
- **Data:** the part records.
- **API and events:** none.
- **UI:** The remaining count line.
- **Repo placement:** `packages/core/src/vault/data-export.ts` (new).
- **Dependencies:** ENC-560, ENC-650, ENC-651.
- **Acceptance:**
  - [ ] Parts are kept only with manifest entries.
  - [ ] A restart resumes and re-packs the incomplete part.
  - [ ] A delivered archive has a complete manifest.
  - [ ] The kill test exists.
  - [ ] The remaining count is shown.
  - [ ] Cancelled parts are deleted in 24 hours.
  - [ ] The multi session limit is stated.
- **Test plan:** an interruption test, a manifest test, a cancel test.
- **Sources:** our design.
- **Baseline:** `[~]` Verified 2026-12-05 at main 02520e002e: code tagged with this id exists in `packages/core/src/private-vault/vault-export.ts`. Not every acceptance box was run, so the boxes are untouched. Earlier note, stale: nothing exists: no batch resume for an export.
- **Arabic and RTL:** The remaining count line is Arabic.

### ENC-654 A partial export the person accepts

- **Parent / sub-features:** parent ENC-650
- **What it does:** A person can accept an export that omits items they cannot decrypt, and the omission is listed in the manifest.
- **Rules and edge cases:**
  - 1. The option appears only when some items cannot be decrypted, and it names the count.
  - 2. Accepting writes a manifest section listing the omitted ids and epochs, with a reason of key unavailable.
  - 3. The archive is marked partial in its name, so a recipient is not misled.
  - 4. A test asserts that a partial archive carries the partial marker and the omission list.
  - 5. The person cannot accept a partial export that omits items they can decrypt, since that would be a silent loss.
  - 6. The acceptance is recorded with the count and the time.
  - 7. The limits say that a partial export is a deliberate choice and not a fault.
- **Data:** the omission list.
- **API and events:** none.
- **UI:** The partial option with a count.
- **Repo placement:** `packages/core/src/vault/data-export.ts` (new).
- **Dependencies:** ENC-650, ENC-651, ENC-659.
- **Acceptance:**
  - [ ] The option appears only with undecryptable items.
  - [ ] The omission list is written.
  - [ ] The archive name carries the marker.
  - [ ] The marker test exists.
  - [ ] Readable items cannot be omitted.
  - [ ] The acceptance is recorded.
  - [ ] The deliberate choice point is stated.
- **Test plan:** a partial export test, a marker test, a refusal test.
- **Sources:** our design.
- **Baseline:** `[~]` Verified 2026-12-05 at main 02520e002e: code tagged with this id exists in `packages/core/src/private-vault/vault-export.ts`. Not every acceptance box was run, so the boxes are untouched. Earlier note, stale: nothing exists: no manifest that lists what an export omitted.
- **Arabic and RTL:** The option text is Arabic with the count in Arabic digits.

### ENC-655 An export that includes a workspace the person left

- **Parent / sub-features:** parent ENC-650; children PRM-460
- **What it does:** An export covers content the person can still read and not content from workspaces they left, unless the workspace keeps their access to their own items.
- **Rules and edge cases:**
  - 1. Items in a workspace the person left are excluded, because the person no longer has access.
  - 2. An item the person created that stayed with the workspace is excluded, and the manifest does not list its id.
  - 3. A workspace that grants departing people access to their own items keeps them in the export, and the item says so.
  - 4. A test asserts that an item from a left workspace is absent from the export.
  - 5. The export screen states the exclusion in one line, so a person is not surprised by a smaller archive.
  - 6. A read report (PRM-668) is a separate request and is not part of the export.
  - 7. The limits say that a workspace's data belongs to the workspace, and the export reflects that.
- **Data:** none new.
- **API and events:** none.
- **UI:** The exclusion line.
- **Repo placement:** `packages/core/src/vault/data-export.ts` (new).
- **Dependencies:** PRM-460, PRM-668, ENC-650.
- **Acceptance:**
  - [ ] Left workspace items are excluded.
  - [ ] Created items that stayed are excluded and unlisted.
  - [ ] The keep access case is honored.
  - [ ] The absence test exists.
  - [ ] The exclusion line is shown.
  - [ ] Read reports are separate.
  - [ ] The ownership limit is stated.
- **Test plan:** an exclusion test, a keep access test, a copy review.
- **Sources:** our design.
- **Baseline:** `[~]` Verified 2026-12-05 at main 02520e002e: code tagged with this id exists in `packages/core/src/private-vault/vault-export.ts`. Not every acceptance box was run, so the boxes are untouched. Earlier note, stale: nothing exists: no scope rule for content in workspaces a person left. Membership removal is a label rather than a revocation (`packages/db/src/repos/workspace-admin.ts:417`), so what a departed person can still read is not settled by code.
- **Arabic and RTL:** The exclusion line is one Arabic sentence.

### ENC-656 How the export is delivered

- **Parent / sub-features:** parent ENC-650
- **What it does:** The archive is delivered by a download link that expires, and it is never sent as an email attachment.
- **Rules and edge cases:**
  - 1. The link is available for 7 days and can be used three times, and the counts are shown.
  - 2. The link requires a signed in session and a step up check before the download starts.
  - 3. The archive is never attached to an email, because an attachment outlives the session.
  - 4. A test asserts that the download requires a step up check.
  - 5. The download is recorded with the time and the device, and the record carries no content.
  - 6. An expired link returns a stated message and a way to request a new one, which regenerates the archive.
  - 7. The limits say that a downloaded archive is outside the product's protection.
- **Data:** the download record.
- **API and events:** none.
- **UI:** The link with its counts and expiry.
- **Repo placement:** `packages/core/src/vault/data-export.ts` (new).
- **Dependencies:** ENC-650, PRM-310, ENC-659.
- **Acceptance:**
  - [ ] The link lasts 7 days and three uses.
  - [ ] A session and step up are required.
  - [ ] No email attachment delivery.
  - [ ] The step up test exists.
  - [ ] The download is recorded without content.
  - [ ] An expired link offers a new archive.
  - [ ] The outside protection limit is stated.
- **Test plan:** an expiry test, a step up test, a delivery test.
- **Sources:** our design.
- **Baseline:** `[~]` expiring delivery bundles already exist for other payloads: `packages/db/src/repos/export-bundles.ts` has `createBundle` (85), `expireBundles` (62), `getBundleBytes` (160) and `setSchedule` (218). No vault export is wired to them.
- **Arabic and RTL:** The link screen is Arabic.

### ENC-657 An export requested by someone else

- **Parent / sub-features:** parent ENC-650
- **What it does:** An admin cannot export another person's vault content, and the only route is a legal process with the person's own participation.
- **Rules and edge cases:**
  - 1. There is no admin initiated vault export for another person's content.
  - 2. A legal request is handled by the legal process (PRM-017) and produces what the service can read, which is metadata.
  - 3. The person is told that a request concerning their data was received, unless a law forbids telling them, and the notice is recorded.
  - 4. A test asserts that no admin endpoint produces a decrypted archive for another person.
  - 5. A workspace export covers workspace content the requester can read, and an admin export of a workspace does not include personal vault items.
  - 6. The person's own export remains available to them during such a request.
  - 7. The limits say that the product cannot produce content it cannot decrypt, whatever the request.
- **Data:** none new.
- **API and events:** none.
- **UI:** The notice to the person.
- **Repo placement:** `packages/core/src/vault/data-export.ts` (new).
- **Dependencies:** PRM-017, PRM-040, ENC-650.
- **Acceptance:**
  - [ ] No admin export exists for another person.
  - [ ] Legal requests produce metadata only.
  - [ ] The person is told unless forbidden, and the notice is recorded.
  - [ ] The endpoint absence test exists.
  - [ ] A workspace export excludes personal items.
  - [ ] The person's export stays available.
  - [ ] The decrypt limit is stated.
- **Test plan:** an endpoint absence test, a workspace export test, a notice test.
- **Sources:** our design.
- **Baseline:** `[~]` an admin export path exists for a roster and an audit log, not for content: `exportRoster` (`packages/db/src/repos/admin-export.ts:46`), `exportAuditLog` (96) and `listAuditExports` (144). Nothing exports another person's vault content.
- **Arabic and RTL:** The notice is Arabic.

### ENC-658 The record of an export

- **Parent / sub-features:** parent ENC-650; children PRM-040
- **What it does:** The export record covers the request, the packing, the delivery and the expiry, and it never holds content or the passphrase.
- **Rules and edge cases:**
  - 1. The record holds the request time, the item counts, the part count, the delivery times, and the expiry.
  - 2. It holds no item titles, no content, and no passphrase or passphrase hint.
  - 3. The record is readable by the person and by workspace admins for workspace scoped parts.
  - 4. A test asserts that no record field contains a passphrase or a title.
  - 5. The record is kept with the account audit retention.
  - 6. A cancelled or failed export records the reason class, and the record stays.
  - 7. The limits say that the record shows that a copy left the product and not what it contained.
- **Data:** the export record.
- **API and events:** the audit class.
- **UI:** The export history.
- **Repo placement:** `packages/core/src/vault/data-export.ts` (new).
- **Dependencies:** PRM-040, ENC-650, ENC-656.
- **Acceptance:**
  - [ ] The record has counts and times.
  - [ ] No titles, content or passphrase.
  - [ ] The person and admins can read it.
  - [ ] The field scan test exists.
  - [ ] Retention applies.
  - [ ] A cancelled export keeps a reason class.
  - [ ] The copy limit is stated.
- **Test plan:** a field scan test, a retention test, a cancellation test.
- **Sources:** our design.
- **Baseline:** `[~]` Verified 2026-12-05 at main 02520e002e: code tagged with this id exists in `packages/core/src/private-vault/vault-export.ts`. Not every acceptance box was run, so the boxes are untouched. Earlier note, stale: no export audit class exists: `packages/core/src/permissions/audit-events.ts` is absent and no `AuditEvent` type exists in apps/web/src, packages/core/src or packages/db/src; audit rows are literal actions passed to `writeAudit`. The nearest record surface is `listAuditExports` (`packages/db/src/repos/admin-export.ts:144`), which lists export records for a workspace.
- **Arabic and RTL:** The history is Arabic.

### ENC-659 What a vault export cannot promise

- **Parent / sub-features:** parent ENC-650
- **What it does:** The limits are stated, because an export request sounds like the service can always produce a copy.
- **Rules and edge cases:**
  - 1. It cannot produce content without a device holding the keys.
  - 2. It cannot include items whose keys were destroyed, and it lists them instead.
  - 3. It cannot include content from workspaces the person left.
  - 4. It cannot protect an archive after it is downloaded.
  - 5. It cannot recover a forgotten passphrase, and there is no reset.
  - 6. It cannot produce another person's content for an admin or for a request that the product cannot satisfy.
  - 7. Nothing here weakens encryption, and a conflict between a faster export and a security rule resolves for the security rule with a recorded decision.
- **Data:** none new.
- **API and events:** none.
- **UI:** The limits text in the export help.
- **Repo placement:** `packages/core/src/vault/data-export.ts` (new).
- **Dependencies:** ENC-650, ENC-652, ENC-654.
- **Acceptance:**
  - [ ] The device requirement is stated.
  - [ ] The destroyed key limit is stated.
  - [ ] The left workspace limit is stated.
  - [ ] The after download limit is stated.
  - [ ] The passphrase limit is stated.
  - [ ] The no other person limit is stated.
  - [ ] Security wins with a recorded decision.
- **Test plan:** a copy review of the limits text, a help render test.
- **Sources:** our design.
- **Baseline:** `[ ]` nothing exists.
- **Arabic and RTL:** Each limit is its own Arabic sentence so the list survives translation in order.
