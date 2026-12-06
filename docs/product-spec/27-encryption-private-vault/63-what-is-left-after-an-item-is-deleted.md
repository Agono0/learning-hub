# 27.63 What is left after an item is deleted

**Baseline recheck, 2026-12-05, main 02520e002e:** 9 entries in this file moved from `[ ]` to `[~]` or `[x]` after finding code tagged with the entry id. Only the Baseline line changed; acceptance boxes and all other fields are as they were. Entries with no tagged code stay `[ ]`.

Deleting content leaves a trace on the service. These entries say exactly what remains, for how long, and what it can tell a reader of the logs.

### ENC-620 The deletion record is a row without content

- **Parent / sub-features:** children ENC-621 (fields), ENC-624 (retention), ENC-629 (limits)
- **What it does:** A deleted item leaves one record with an id, a time, a size band, and a reason class, and no title and no content hash.
- **Rules and edge cases:**
  - 1. The record holds the item id, the deletion time, the actor or the job name, and a size band.
  - 2. It holds no title, no excerpt, no content hash, and no ciphertext hash, because a hash of known content confirms the content.
  - 3. The size band is one of five coarse bands, not a byte count.
  - 4. The reason class is one of a fixed set: person, retention, workspace deletion, key destruction, moderation.
  - 5. A test asserts that the record has no field from the content set.
  - 6. The record is written in the same transaction as the item's removal from the live set, so a deletion cannot be invisible.
  - 7. The record is readable by the person who deleted it and by workspace admins.
- **Data:** the deletion record.
- **API and events:** the deletion event.
- **UI:** The deletion in the item activity.
- **Repo placement:** `packages/core/src/vault/deletion-record.ts` (new).
- **Dependencies:** ENC-110, ENC-470, ENC-621.
- **Acceptance:**
  - [ ] The record has four fields.
  - [ ] No title, excerpt or hash.
  - [ ] Five size bands.
  - [ ] Five reason classes.
  - [ ] The no content field test exists.
  - [ ] It is written with the removal.
  - [ ] The person and admins can read it.
- **Test plan:** a field set test, a band test, a transaction test.
- **Sources:** our design.
- **Baseline:** `[~]` Verified 2026-12-05 at main 02520e002e: code tagged with this id exists in `packages/core/src/private-vault/deletion-record.ts`. Not every acceptance box was run, so the boxes are untouched. Earlier note, stale: no deletion record exists: `packages/core/src/vault/deletion-record.ts` is absent, and a deletion leaves a soft-delete tombstone on the row instead (`deletedAt`, for example `packages/db/src/schema.ts:3277`, described at line 3259 as soft-deleted so tombstones sync). The nearest log entry is the `item_deleted` action at `packages/core/src/private-vault/access-log.ts:18`, whose row carries no size band and no reason class.
- **Arabic and RTL:** The reason labels are short Arabic phrases.

### ENC-621 Why a hash is not kept

- **Parent / sub-features:** parent ENC-620
- **What it does:** The product refuses to keep a content hash after deletion, and the reason is stated so a reviewer does not ask for one.
- **Rules and edge cases:**
  - 1. A hash of deleted content lets anyone with a candidate confirm the content, which defeats the deletion.
  - 2. The same applies to a ciphertext hash, which lets a reader confirm which ciphertext was removed.
  - 3. Integrity checks before deletion use hashes held only for the life of the item.
  - 4. An audit requirement for a hash is met instead by the record's id and time, which are enough to prove a deletion happened.
  - 5. A test asserts that no hash column is written on a deletion.
  - 6. The help says that a hash cannot be provided after deletion, in one sentence.
  - 7. The limits repeat the reason, because a security team often asks for a hash by habit.
- **Data:** none new.
- **API and events:** none.
- **UI:** The one sentence in the help.
- **Repo placement:** `packages/core/src/vault/deletion-record.ts` (new).
- **Dependencies:** ENC-620, ENC-470, ENC-629.
- **Acceptance:**
  - [ ] The content hash reason is stated.
  - [ ] The ciphertext hash reason is stated.
  - [ ] Hashes exist only for the item's life.
  - [ ] Id and time prove the deletion.
  - [ ] The no hash test exists.
  - [ ] The one sentence is shown.
  - [ ] The limits repeat it.
- **Test plan:** a hash absence test, a copy review, an audit adequacy review.
- **Sources:** our design.
- **Baseline:** `[~]` Verified 2026-12-05 at main 02520e002e: code tagged with this id exists in `packages/core/src/private-vault/deletion-record.ts`. Not every acceptance box was run, so the boxes are untouched. Earlier note, stale: nothing exists: no deletion record, so no rule about keeping a hash.
- **Arabic and RTL:** The one sentence is a single Arabic sentence.

### ENC-622 The record of a deleted version

- **Parent / sub-features:** parent ENC-620; children ENC-380
- **What it does:** Deleting one version records the version number and the item id, and the item itself keeps its own record.
- **Rules and edge cases:**
  - 1. The record holds the item id, the version number, the time, and the actor.
  - 2. It does not delete the item's record, and the two are separate rows.
  - 3. A version deleted by retention names the retention rule rather than a person.
  - 4. A test asserts that deleting a version leaves the item readable and its record intact.
  - 5. The item's history shows the version as removed, with the reason class.
  - 6. A destroyed key for a version is recorded on the version's row, not on the deletion record (ENC-583).
  - 7. The record is kept as long as the item's record is kept.
- **Data:** the version deletion record.
- **API and events:** none.
- **UI:** The history entry.
- **Repo placement:** `packages/core/src/vault/deletion-record.ts` (new).
- **Dependencies:** ENC-380, ENC-620, ENC-583.
- **Acceptance:**
  - [ ] Four fields on the version record.
  - [ ] The item record is separate.
  - [ ] Retention deletions name the rule.
  - [ ] The item stays readable, tested.
  - [ ] The history shows the removal with a class.
  - [ ] Key destruction is recorded separately.
  - [ ] Retention matches the item.
- **Test plan:** a version deletion test, a history test, a retention test.
- **Sources:** our design.
- **Baseline:** `[~]` Verified 2026-12-05 at main 02520e002e: code tagged with this id exists in `packages/core/src/private-vault/deletion-record.ts`. Not every acceptance box was run, so the boxes are untouched. Earlier note, stale: nothing exists: no per-version deletion record, and `packages/core/src/vault/` has no versions module.
- **Arabic and RTL:** The history entry is Arabic.

### ENC-623 The record of a workspace deletion

- **Parent / sub-features:** parent ENC-620; children PRM-510
- **What it does:** A workspace deletion records counts and not item records, so a deleted workspace does not leave a list of what was in it.
- **Rules and edge cases:**
  - 1. The record holds the workspace id, the time, the actor, and counts by item type.
  - 2. Individual item records for a deleted workspace are deleted with it, and the counts remain.
  - 3. The counts are coarse, with the smallest band being under ten, so a small workspace's contents are not implied.
  - 4. A test asserts that a deleted workspace leaves no per item rows.
  - 5. The account audit export keeps the counts record, per PRM-510.
  - 6. A workspace deleted by retention names the rule, and one deleted by a person names the person.
  - 7. The limits say that a reviewer can learn that content existed and not what it was.
- **Data:** the counts record.
- **API and events:** the deletion events.
- **UI:** The deletion summary in the account audit.
- **Repo placement:** `packages/core/src/vault/deletion-record.ts` (new).
- **Dependencies:** PRM-510, ENC-620, ENC-629.
- **Acceptance:**
  - [ ] Four fields on the workspace record.
  - [ ] Per item rows are deleted.
  - [ ] Counts are coarse with a smallest band.
  - [ ] The no per item rows test exists.
  - [ ] The export keeps the counts.
  - [ ] The actor or rule is named.
  - [ ] The limit is stated.
- **Test plan:** a workspace deletion test, a band test, an export test.
- **Sources:** our design.
- **Baseline:** `[~]` Verified 2026-12-05 at main 02520e002e: code tagged with this id exists in `packages/core/src/private-vault/deletion-record.ts`. Not every acceptance box was run, so the boxes are untouched. Earlier note, stale: nothing exists: no workspace deletion record. Membership operations exist (`removeMember` at `packages/db/src/repos/workspace-admin.ts:417`, `transferOwnership` at `:471`) and neither records counts of deleted content.
- **Arabic and RTL:** The summary is Arabic with counts in Arabic digits.

### ENC-624 How long a deletion record lives

- **Parent / sub-features:** parent ENC-620
- **What it does:** A deletion record lives as long as the audit log and no longer, and the period is stated on the deletion screen.
- **Rules and edge cases:**
  - 1. The record follows the account audit retention, which is the same period for every record of its class.
  - 2. A workspace with a longer audit retention keeps deletion records longer, and the screen states the period in days.
  - 3. A record is not deleted early when the person deletes their account, and the account deletion keeps the audit rows it must (PRM-017).
  - 4. A test asserts that the stated period matches the retention setting.
  - 5. A legal hold extends the period for the records it covers, and the screen says so when a hold is active.
  - 6. After the period the record is deleted by the same job that trims the audit log.
  - 7. The period is shown before the deletion is confirmed, not after.
- **Data:** the retention period per workspace.
- **API and events:** none.
- **UI:** The period on the deletion screen.
- **Repo placement:** `packages/core/src/vault/deletion-record.ts` (new).
- **Dependencies:** PRM-040, PRM-017, PRM-330.
- **Acceptance:**
  - [ ] The record follows audit retention.
  - [ ] The period is stated in days.
  - [ ] Account deletion does not remove required rows.
  - [ ] The period matches the setting, tested.
  - [ ] A hold extends it and is stated.
  - [ ] The same trim job deletes it.
  - [ ] The period is shown before confirmation.
- **Test plan:** a retention test, a hold test, a screen copy review.
- **Sources:** our design.
- **Baseline:** `[~]` Verified 2026-12-05 at main 02520e002e: code tagged with this id exists in `packages/core/src/private-vault/deletion-record.ts`. Not every acceptance box was run, so the boxes are untouched. Earlier note, stale: nothing exists: no retention period for a deletion record. The retention that does exist is the access log's cap and window (`ACCESS_LOG_MAX_ROWS`, `ACCESS_LOG_RETENTION_DAYS` in `packages/core/src/private-vault/access-log.ts`).
- **Arabic and RTL:** The period uses Arabic digits and the day label is Arabic.

### ENC-625 A deletion that fails after the record is written

- **Parent / sub-features:** parent ENC-620; children ENC-560
- **What it does:** A record written before a failed deletion is corrected by a second row, and the item stays readable.
- **Rules and edge cases:**
  - 1. The record and the removal are one transaction, so a failure leaves neither.
  - 2. If the removal of the ciphertext fails after the transaction, the item is already out of the live set and a repair job removes the bytes.
  - 3. The repair job writes its own row with the count of bytes removed, and the two rows are linked by the item id.
  - 4. A test asserts that a failed byte removal does not restore the item.
  - 5. The person is not told about the byte removal, since it changes nothing they can see.
  - 6. A byte removal that keeps failing for 24 hours raises an alert to the operators, not to the workspace.
  - 7. The limits say that the record can precede the byte removal, and that the item is unreadable in between.
- **Data:** the repair row.
- **API and events:** none.
- **UI:** None.
- **Repo placement:** `packages/core/src/vault/deletion-record.ts` (new).
- **Dependencies:** ENC-560, ENC-620, ENC-629.
- **Acceptance:**
  - [ ] Record and removal are one transaction.
  - [ ] A failed byte removal is repaired by a job.
  - [ ] The repair row is linked by item id.
  - [ ] The no restore test exists.
  - [ ] The person is not told.
  - [ ] A 24 hour failure alerts operators.
  - [ ] The limit is stated.
- **Test plan:** a failure test, a repair test, an alert test.
- **Sources:** our design.
- **Baseline:** `[~]` Verified 2026-12-05 at main 02520e002e: code tagged with this id exists in `packages/core/src/private-vault/deletion-record.ts`. Not every acceptance box was run, so the boxes are untouched. Earlier note, stale: nothing exists: no deletion record, so no correcting second row.
- **Arabic and RTL:** Not applicable.

### ENC-626 A deletion record and a legal hold

- **Parent / sub-features:** parent ENC-620; children PRM-330
- **What it does:** A hold blocks the deletion, so no record is written, and the attempt is recorded instead.
- **Rules and edge cases:**
  - 1. A deletion attempt on a held item is refused with the hold reason and the hold's reference.
  - 2. The attempt is recorded with the actor and the item id, because attempts matter during an investigation.
  - 3. The item stays readable, and the hold remains in place.
  - 4. A test asserts that no deletion record exists after a refused attempt.
  - 5. The person who tried is told which hold blocked it, by reference and not by a description.
  - 6. When the hold is released, a deletion proceeds normally and writes the normal record.
  - 7. The refusal is visible in the workspace's audit log as a count, so an admin can see pressure to delete held content.
- **Data:** the refused attempt record.
- **API and events:** the refusal event.
- **UI:** The refusal with the hold reference.
- **Repo placement:** `packages/core/src/vault/deletion-record.ts` (new).
- **Dependencies:** PRM-330, ENC-620, PRM-040.
- **Acceptance:**
  - [ ] The attempt is refused with the reference.
  - [ ] The attempt is recorded.
  - [ ] The item stays readable.
  - [ ] The no deletion record test exists.
  - [ ] The refusal names the reference only.
  - [ ] A released hold allows deletion.
  - [ ] The attempt count is visible to admins.
- **Test plan:** a refusal test, a release test, an audit count test.
- **Sources:** our design.
- **Baseline:** `[~]` Verified 2026-12-05 at main 02520e002e: code tagged with this id exists in `packages/core/src/private-vault/deletion-record.ts`. Not every acceptance box was run, so the boxes are untouched. Earlier note, stale: nothing exists: no legal hold anywhere in the tree (a grep for legalHold and legal_hold returns nothing), so nothing blocks a deletion today.
- **Arabic and RTL:** The refusal is Arabic.

### ENC-627 A deletion record that a person asks about

- **Parent / sub-features:** parent ENC-620; children PRM-017
- **What it does:** A person can ask what was deleted from their account, and the answer is the records with ids and times and no titles.
- **Rules and edge cases:**
  - 1. The request returns the deletion records for items the person deleted or owned, with ids, times and reason classes.
  - 2. It returns no titles and no size bands, since a band plus a time can identify a document in a small workspace.
  - 3. The response is a file, and it is generated within 30 days per the data request rules (PRM-017).
  - 4. A test asserts that the response contains no titles.
  - 5. The file is delivered through the same channel as other data requests and is not emailed in the clear.
  - 6. The request is recorded as a data request.
  - 7. The limits say that an id alone may be enough for a person to recognise an item, and that the product does not try to prevent that.
- **Data:** none new.
- **API and events:** the data request.
- **UI:** The request entry point.
- **Repo placement:** `packages/core/src/vault/deletion-record.ts` (new).
- **Dependencies:** PRM-017, ENC-620, ENC-629.
- **Acceptance:**
  - [ ] Ids, times and classes are returned.
  - [ ] No titles and no bands.
  - [ ] The file is generated within 30 days.
  - [ ] The no titles test exists.
  - [ ] Delivery matches the data request channel.
  - [ ] The request is recorded.
  - [ ] The id recognition limit is stated.
- **Test plan:** a response field test, a delivery test, a copy review.
- **Sources:** our design.
- **Baseline:** `[~]` Verified 2026-12-05 at main 02520e002e: code tagged with this id exists in `packages/core/src/private-vault/deletion-record.ts`. Not every acceptance box was run, so the boxes are untouched. Earlier note, stale: nothing exists: no record to answer the question with. The nearest is the device-local `item_deleted` entry at `packages/core/src/private-vault/access-log.ts:18`.
- **Arabic and RTL:** The file is generated in Arabic on request.

### ENC-628 A deletion record for a secret field

- **Parent / sub-features:** parent ENC-620; children ENC-610
- **What it does:** Deleting a secret field records the field label and no value, and the field's key is destroyed in the same action.
- **Rules and edge cases:**
  - 1. The record holds the item id, the field label, the time, and the actor.
  - 2. The field's key is destroyed as part of the deletion, so the value is unreadable immediately (ENC-580).
  - 3. The label is kept because it is not the secret, and the record is useful only with it.
  - 4. A test asserts that the record has no value and that a reveal after deletion fails.
  - 5. A field label that itself contains a secret is the person's own choice, and the limits say the product cannot detect it.
  - 6. The field's people list is deleted with it, and the wrappings are removed.
  - 7. The record is kept with the item's records for the same period.
- **Data:** the field deletion record.
- **API and events:** none.
- **UI:** The field deletion in the item activity.
- **Repo placement:** `packages/core/src/vault/deletion-record.ts` (new).
- **Dependencies:** ENC-610, ENC-580, ENC-620.
- **Acceptance:**
  - [ ] Four fields on the record.
  - [ ] The key is destroyed in the same action.
  - [ ] The label is kept.
  - [ ] The reveal fails after deletion, tested.
  - [ ] The label secret limit is stated.
  - [ ] The people list and wrappings are removed.
  - [ ] Retention matches the item.
- **Test plan:** a field deletion test, a reveal test, a wrapping removal test.
- **Sources:** our design.
- **Baseline:** `[~]` Verified 2026-12-05 at main 02520e002e: code tagged with this id exists in `packages/core/src/private-vault/deletion-record.ts`. Not every acceptance box was run, so the boxes are untouched. Earlier note, stale: nothing exists: no secret field and no field key, so there is nothing to destroy in the same action.
- **Arabic and RTL:** The field label is shown in its own script.

### ENC-629 What a deletion record cannot promise

- **Parent / sub-features:** parent ENC-620
- **What it does:** The limits are stated, because a record that proves a deletion also proves something existed.
- **Rules and edge cases:**
  - 1. It cannot hide that content existed, since the record itself says so.
  - 2. It cannot prove what was deleted, because it holds no hash and no title by design.
  - 3. It cannot be kept shorter than the audit retention for the account.
  - 4. It cannot be produced for a workspace that was deleted, beyond the counts record.
  - 5. It cannot be removed by the person who deleted the item, and a request to remove it goes through the data request route.
  - 6. It cannot be used to confirm a candidate document, which is the reason for ENC-621.
  - 7. Nothing here weakens encryption, and a conflict between a stronger deletion proof and a security rule resolves for the security rule with a recorded decision.
- **Data:** none new.
- **API and events:** none.
- **UI:** The limits text in the deletion help.
- **Repo placement:** `packages/core/src/vault/deletion-record.ts` (new).
- **Dependencies:** ENC-620, ENC-621, ENC-624.
- **Acceptance:**
  - [ ] The existence limit is stated.
  - [ ] The no proof of content limit is stated.
  - [ ] The retention floor is stated.
  - [ ] The workspace case is stated.
  - [ ] The no self removal limit is stated.
  - [ ] The no confirmation limit is stated.
  - [ ] Security wins with a recorded decision.
- **Test plan:** a copy review of the limits text, a help render test.
- **Sources:** our design.
- **Baseline:** `[ ]` nothing exists.
- **Arabic and RTL:** Each limit is its own Arabic sentence so the list survives translation in order.
