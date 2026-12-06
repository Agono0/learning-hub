# 27.67 Answers to a form, encrypted

**Baseline recheck, 2026-12-05, main 02520e002e:** 4 entries in this file moved from `[ ]` to `[~]` or `[x]` after finding code tagged with the entry id. Only the Baseline line changed; acceptance boxes and all other fields are as they were. Entries with no tagged code stay `[ ]`.

A form can collect answers that the service should not read. These entries say how a response is encrypted and who can open it.

### ENC-660 A response is encrypted to the form owner

- **Parent / sub-features:** children ENC-661 (anonymous), ENC-664 (reviewers), ENC-669 (limits)
- **What it does:** A response is encrypted to the form owner's key, and the service stores ciphertext with a submission record.
- **Rules and edge cases:**
  - 1. The form publishes the owner's public key, and the responder encrypts the answers on their device before sending.
  - 2. The service stores the ciphertext and a submission record with the time, the form id, and a size band.
  - 3. Only the owner's key opens the response, and the service has no copy of that key.
  - 4. A test asserts that the stored response body is not readable without the owner's key.
  - 5. The responder's device keeps no copy after submit unless the responder saves one, and the confirmation says so.
  - 6. A response is opened on the owner's device and shown there, and the plaintext never goes back to the service.
  - 7. The submission record holds no answers and no field names.
- **Data:** the submission record.
- **API and events:** none.
- **UI:** The confirmation and the owner's reading view.
- **Repo placement:** `packages/core/src/vault/form-response.ts` (new).
- **Dependencies:** ENC-110, PRM-730, ENC-661.
- **Acceptance:**
  - [ ] The public key is published per form.
  - [ ] The service stores ciphertext and a record.
  - [ ] Only the owner's key opens it.
  - [ ] The no key test exists.
  - [ ] No copy is kept by default and the confirmation says so.
  - [ ] Plaintext never returns to the service.
  - [ ] The record has no answers or field names.
- **Test plan:** a decrypt test, a record field check, a confirmation review.
- **Sources:** our design.
- **Baseline:** `[~]` Verified 2026-12-05 at main 02520e002e: code tagged with this id exists in `packages/core/src/private-vault/form-response.ts`. Not every acceptance box was run, so the boxes are untouched. Earlier note, stale: no encrypted form responses exist: `packages/core/src/vault/form-response.ts` is absent, and a submission stores its answers in the clear: `formSubmissions` at `packages/db/src/schema.ts:4270` carries `values` as JSON, plus `title`, `status` and `editPrevious`. The submission record the entry asks for already exists in plaintext form.
- **Arabic and RTL:** The confirmation is Arabic and the answers keep their own script.

### ENC-661 An anonymous responder

- **Parent / sub-features:** parent ENC-660
- **What it does:** An anonymous responder needs no account, and the encryption uses a key the form publishes rather than a key the responder holds.
- **Rules and edge cases:**
  - 1. The responder's device generates a one time symmetric key, encrypts the answers, and encrypts that key to the owner's public key.
  - 2. The one time key is deleted on the responder's device after submit, and nothing on the device can decrypt the response afterwards.
  - 3. The service sees the submission and cannot open it, and it cannot tell two anonymous responses apart beyond their records.
  - 4. A test asserts that a responder's device cannot decrypt its own submitted response afterwards.
  - 5. The responder gets a reference that lets them ask for removal, and the reference is not a decryption key.
  - 6. The reference is shown once and the confirmation says it cannot be recovered.
  - 7. The limits say that an anonymous response is anonymous to the owner too, unless the responder adds their address.
- **Data:** none new.
- **API and events:** none.
- **UI:** The reference and its one time display.
- **Repo placement:** `packages/core/src/vault/form-response.ts` (new).
- **Dependencies:** ENC-660, PRM-731, ENC-669.
- **Acceptance:**
  - [ ] A one time key is generated per response.
  - [ ] It is deleted after submit.
  - [ ] The service cannot open the response.
  - [ ] The own response decrypt test exists.
  - [ ] The reference is not a key.
  - [ ] The reference is shown once.
  - [ ] The anonymity limit is stated.
- **Test plan:** a key lifetime test, a reference test, a copy review.
- **Sources:** our design.
- **Baseline:** `[~]` anonymous submission already has machinery and no key: `formSubmissionTokens` (`packages/db/src/schema.ts:4178`) stores single-purpose hashed tokens with an `expiresAt`, and a form is reachable without an account through `getFormByPublicId` (`packages/db/src/repos/forms.ts:87`). No published form key exists.
- **Arabic and RTL:** The reference stays in Latin characters and the surrounding text is Arabic.

### ENC-662 A response the owner cannot open

- **Parent / sub-features:** parent ENC-660; children ENC-500
- **What it does:** A response stays unreadable when the owner's key is unavailable, and the product lists it rather than pretending it is empty.
- **Rules and edge cases:**
  - 1. The response list shows an unreadable entry with its submission time and size band.
  - 2. The reason is one of: key not on this device, key destroyed, key changed since the form was published.
  - 3. A form published under an old key still receives responses encrypted to that key, and the owner needs the old key to read them.
  - 4. A test asserts that a response to an old key is listed as unreadable on a device with only the new key.
  - 5. The owner is warned before rotating a key that a published form still uses, in one line on the rotation screen.
  - 6. A destroyed key makes its responses permanently unreadable, and the list says so.
  - 7. The limits say that a form's published key is public and a rotation does not change what was already submitted.
- **Data:** the key reference per response.
- **API and events:** none.
- **UI:** The unreadable entry with its reason.
- **Repo placement:** `packages/core/src/vault/form-response.ts` (new).
- **Dependencies:** ENC-500, ENC-580, ENC-660.
- **Acceptance:**
  - [ ] Unreadable entries are listed with time and band.
  - [ ] Three reasons exist.
  - [ ] Old key responses need the old key.
  - [ ] The old key test exists.
  - [ ] The rotation warning is shown.
  - [ ] A destroyed key is permanent and stated.
  - [ ] The public key limit is stated.
- **Test plan:** a reason test per case, a rotation warning test, a copy review.
- **Sources:** our design.
- **Baseline:** `[~]` Verified 2026-12-05 at main 02520e002e: code tagged with this id exists in `packages/core/src/private-vault/form-response.ts`. Not every acceptance box was run, so the boxes are untouched. Earlier note, stale: nothing exists: no owner-key path, so no unreadable-response state to list.
- **Arabic and RTL:** The reason labels are short Arabic phrases.

### ENC-663 A reviewer who may read responses

- **Parent / sub-features:** parent ENC-660; children ENC-610
- **What it does:** Adding a reviewer wraps a per response key for them, so a reviewer reads only responses they were given.
- **Rules and edge cases:**
  - 1. Each response has its own content key, wrapped to the owner and to any reviewer the owner names.
  - 2. Adding a reviewer wraps the keys for the responses the owner selects, and not for the whole form by default.
  - 3. Removing a reviewer does not unwrap what they already read, and the help says so once.
  - 4. A test asserts that a reviewer added to one response cannot read another.
  - 5. The reviewer's read happens on the reviewer's device, and the plaintext does not return to the service.
  - 6. The wrapping list is shown per response, so the owner can see who can open it.
  - 7. The limits say that the owner can always open every response, because the form publishes their key.
- **Data:** the per response wrapping list.
- **API and events:** none.
- **UI:** The wrapping list per response.
- **Repo placement:** `packages/core/src/vault/form-response.ts` (new).
- **Dependencies:** ENC-610, ENC-660, ENC-669.
- **Acceptance:**
  - [ ] Each response has its own content key.
  - [ ] Reviewer addition is per response.
  - [ ] Removal does not unsee, stated once.
  - [ ] The one response test exists.
  - [ ] Reading happens on the reviewer's device.
  - [ ] The wrapping list is shown.
  - [ ] The owner access limit is stated.
- **Test plan:** a wrapping test, a per response test, a copy review.
- **Sources:** our design.
- **Baseline:** `[~]` Verified 2026-12-05 at main 02520e002e: code tagged with this id exists in `packages/core/src/private-vault/form-response.ts`. Not every acceptance box was run, so the boxes are untouched. Earlier note, stale: nothing exists: no per-response key wrapping for a reviewer.
- **Arabic and RTL:** The wrapping list is Arabic.

### ENC-664 Exporting encrypted responses

- **Parent / sub-features:** parent ENC-660
- **What it does:** An export is assembled on the owner's device and encrypted to a passphrase, and the service never sees plaintext answers.
- **Rules and edge cases:**
  - 1. The export decrypts on the owner's device and packs the answers in batches of 50.
  - 2. The archive is encrypted with a passphrase the owner sets, per ENC-190.
  - 3. The service receives no plaintext during the export, and the archive is stored encrypted if it is stored at all.
  - 4. A test asserts that no plaintext answer reaches the service during an export.
  - 5. A response the owner cannot open is listed in the manifest as unreadable (ENC-662).
  - 6. The export is recorded with the count and the actor, and no answers.
  - 7. The limits say that a forgotten passphrase makes the archive unreadable, and there is no reset.
- **Data:** the export record.
- **API and events:** none.
- **UI:** The export screen and the passphrase step.
- **Repo placement:** `packages/core/src/vault/form-response.ts` (new).
- **Dependencies:** ENC-190, ENC-660, ENC-662.
- **Acceptance:**
  - [ ] The export runs on the device in batches.
  - [ ] The archive is passphrase encrypted.
  - [ ] No plaintext reaches the service, tested.
  - [ ] The no plaintext test exists.
  - [ ] Unreadable responses are in the manifest.
  - [ ] The record has count and actor only.
  - [ ] The passphrase limit is stated.
- **Test plan:** an egress test, a manifest test, a record test.
- **Sources:** our design.
- **Baseline:** `[~]` a response export exists and is not encrypted: `packages/core/src/forms/export.ts` exports `responsesToCsv` (line 45). Nothing encrypts an export to a passphrase.
- **Arabic and RTL:** The passphrase step is Arabic.

### ENC-665 A response with an attachment

- **Parent / sub-features:** parent ENC-660; children ENC-632
- **What it does:** An attachment on a response is encrypted with the response key, so a reviewer who can read the response can read the file.
- **Rules and edge cases:**
  - 1. The attachment key derives from the response content key, so the wrapping set is the same.
  - 2. The attachment is scanned on the owner's device after decryption, and a dangerous file is not opened.
  - 3. The service cannot scan the attachment, and the limits say so.
  - 4. A test asserts that the attachment cannot be decrypted with another response's key.
  - 5. The attachment's size band is in the submission record and its exact size is not.
  - 6. The attachment is deleted with the response, and the deletion removes both blobs.
  - 7. The limits say that a file from an unknown responder is scanned on a device and not in a sandbox.
  - 8. Encrypted responses get no content-hash dedupe. Content-hash dedupe reveals that the same file appears in two submissions, which is not on the learnable list, so each attachment is encrypted with its own key material and the same bytes are stored more than once. That cost is accepted here as a decision, so anyone who wants dedupe later knows what they are trading away. Non-vault forms keep dedupe, because there the owner can already read every submission.
  - 9. Encryption covers all four storage paths together: `form_submissions.values`, `form_drafts.answers`, the upload rows and their blob bytes, and the CSV built by `responsesToCsv`. Encrypting three of the four leaves one readable and looks done.
- **Data:** none new.
- **API and events:** none.
- **UI:** The local scan result.
- **Repo placement:** `packages/core/src/vault/form-response.ts` (new).
- **Dependencies:** ENC-632, ENC-660, ENC-663.
- **Acceptance:**
  - [ ] The key derives from the response key.
  - [ ] Scanning happens on the owner's device.
  - [ ] No server scan, stated.
  - [ ] The wrong key test exists.
  - [ ] Only a size band is recorded.
  - [ ] Deletion removes both blobs.
  - [ ] No content-hash dedupe for an encrypted response, and the cost is stated.
  - [ ] All four storage paths are covered, not three.
  - [ ] The device scan limit is stated.
- **Test plan:** a key test, a scan test, a deletion test.
- **Sources:** our design.
- **Baseline:** `[~]` response attachments already exist, unencrypted and content-addressed: `formUploads` (`packages/db/src/schema.ts:4240`, with `hash`, `filename`, `mime`, `bytes` and `submissionId`) and `formUploadBlobs` (4340), which keeps bytes as base64 by content hash because the schema has no blob column type.
- **Arabic and RTL:** The scan result is one Arabic sentence.

### ENC-666 A response and the retention clock

- **Parent / sub-features:** parent ENC-660; children ENC-620
- **What it does:** Retention deletes the response ciphertext and the response key together, and the record keeps a count.
- **Rules and edge cases:**
  - 1. The retention period is per form, defaulting to 90 days for a sensitive form (PRM-732).
  - 2. At expiry the ciphertext and the response key wrappings are deleted in one action.
  - 3. The submission record keeps the time, the size band, and the reason class.
  - 4. A test asserts that no response key survives its retention deletion.
  - 5. A legal hold suspends the deletion and keeps the key while it is held.
  - 6. A response removed at a responder's request follows the same deletion path (PRM-733).
  - 7. The limits say that a copy the owner exported is not affected by retention.
- **Data:** the retention setting and the deletion record.
- **API and events:** the deletion job.
- **UI:** The retention setting.
- **Repo placement:** `packages/core/src/vault/form-response.ts` (new).
- **Dependencies:** ENC-620, PRM-732, PRM-733.
- **Acceptance:**
  - [ ] Retention is per form with the sensitive default.
  - [ ] Ciphertext and keys go together.
  - [ ] The record keeps time, band and reason.
  - [ ] The no key survives test exists.
  - [ ] A hold suspends deletion and keeps the key.
  - [ ] Responder removal uses the same path.
  - [ ] The exported copy limit is stated.
- **Test plan:** a retention test, a hold test, a removal test.
- **Sources:** our design.
- **Baseline:** `[~]` Verified 2026-12-05 at main 02520e002e: code tagged with this id exists in `packages/core/src/private-vault/form-response.ts`. Not every acceptance box was run, so the boxes are untouched. Earlier note, stale: nothing exists: no retention clock for a submission and no key to delete with it. Drafts do expire: `formDrafts` (`packages/db/src/schema.ts:4199`) carries `expiresAt`, described as kept 30 days and deleted on submit.
- **Arabic and RTL:** The setting is Arabic with the period in Arabic digits.

### ENC-667 A form whose owner leaves

- **Parent / sub-features:** parent ENC-660; children PRM-631
- **What it does:** A departing owner's form stops accepting responses, and the responses become unreadable because the key goes with the owner. That is a property of the design, decided, not a gap: deleting a form makes its encrypted responses unreadable on purpose.
- **Rules and edge cases:**
  - 1. The form closes when its owner leaves the workspace, and the link shows a closed message.
  - 2. The owner's key is destroyed with their account or their departure, and the responses become unreadable.
  - 3. An admin cannot open the responses, because the key is not theirs.
  - 4. The form can be republished under a new owner's key for future responses, and old responses stay under the old key.
  - 5. A test asserts that a republished form does not make old responses readable.
  - 6. The admin sees a count of unreadable responses and a note that the key is gone.
  - 7. The limits say that a form's responses die with the owner's key unless the owner handed over the key first.
  - 8. Deleting a form makes its encrypted responses unreadable, and the form-deletion confirmation says so before the person confirms: one sentence in the confirmation, not a dismissible warning. That sentence is the only obligation this property puts on the product.
- **Data:** the owner reference per form.
- **API and events:** the closure event.
- **UI:** The closed message and the unreadable count.
- **Repo placement:** `packages/core/src/vault/form-response.ts` (new).
- **Dependencies:** PRM-631, ENC-640, ENC-660.
- **Acceptance:**
  - [ ] The form closes on departure.
  - [ ] The key is destroyed with the account.
  - [ ] An admin cannot open responses.
  - [ ] Republishing affects future responses only.
  - [ ] The republish test exists.
  - [ ] The unreadable count is shown.
  - [ ] The key death limit is stated.
- **Test plan:** a departure test, a republish test, a count test.
- **Sources:** our design.
- **Baseline:** `[~]` a submission already outlives its form by design and nothing stops a departing owner's form: `formSubmissions` (`packages/db/src/schema.ts:4270`) has no foreign key to `forms`, and the schema comment says deleting a form deletes no rows so a submission can outlive it. No departure path stops a form accepting responses.
- **Arabic and RTL:** The closed message is Arabic.

### ENC-668 The record of an encrypted form

- **Parent / sub-features:** parent ENC-660; children PRM-040
- **What it does:** The record covers submissions, key wrapping changes, and deletions, and never an answer.
- **Rules and edge cases:**
  - 1. The record holds the submission time, the size band, the key reference, and the wrapping changes.
  - 2. It holds no answers and no field names.
  - 3. A read by a reviewer is not recorded per read, and a read report covers it like any read (PRM-668).
  - 4. A test asserts that no record field contains an answer or a field name.
  - 5. The record is readable by the owner and by workspace admins.
  - 6. The record follows the account audit retention.
  - 7. The limits say that the record shows a submission happened and not what it said.
- **Data:** the audit rows.
- **API and events:** the audit class.
- **UI:** The form history.
- **Repo placement:** `packages/core/src/vault/form-response.ts` (new).
- **Dependencies:** PRM-040, PRM-668, ENC-660.
- **Acceptance:**
  - [ ] Four kinds of data are recorded.
  - [ ] No answers or field names.
  - [ ] Reads go through the read report.
  - [ ] The field scan test exists.
  - [ ] Owner and admins can read it.
  - [ ] Retention applies.
  - [ ] The existence limit is stated.
- **Test plan:** a field scan test, a read report test, a retention test.
- **Sources:** our design.
- **Baseline:** `[~]` a form audit log exists and knows nothing about encryption: `formAuditLog` (`packages/db/src/schema.ts:4320`) with `formId`, `actor`, `action`, `detail` and `createdAt`. It records form events, not key wrapping or the deletion of an encrypted response.
- **Arabic and RTL:** The history is Arabic.

### ENC-669 What an encrypted form cannot promise

- **Parent / sub-features:** parent ENC-660
- **What it does:** The limits are stated, because an encrypted form sounds like a sealed box and the box has an owner.
- **Rules and edge cases:**
  - 1. It cannot hide a response from the owner, who holds the key by design.
  - 2. It cannot keep responses readable after the owner's key is destroyed.
  - 3. It cannot stop the owner exporting and then sharing answers.
  - 4. It cannot verify a responder's identity, and an address check is the most it offers.
  - 5. It cannot scan an attachment on the server, so a dangerous file reaches a device first.
  - 6. It cannot anonymise a response from a person who adds their address.
  - 7. Nothing here weakens encryption, and a conflict between a convenient review flow and a security rule resolves for the security rule with a recorded decision.
- **Data:** none new.
- **API and events:** none.
- **UI:** The limits text in the forms help.
- **Repo placement:** `packages/core/src/vault/form-response.ts` (new).
- **Dependencies:** ENC-660, ENC-663, ENC-667.
- **Acceptance:**
  - [ ] The owner limit is stated.
  - [ ] The key destruction limit is stated.
  - [ ] The export limit is stated.
  - [ ] The identity limit is stated.
  - [ ] The server scan limit is stated.
  - [ ] The anonymity limit is stated.
  - [ ] Security wins with a recorded decision.
- **Test plan:** a copy review of the limits text, a help render test.
- **Sources:** our design.
- **Baseline:** `[ ]` nothing exists.
- **Arabic and RTL:** Each limit is its own Arabic sentence so the list survives translation in order.
