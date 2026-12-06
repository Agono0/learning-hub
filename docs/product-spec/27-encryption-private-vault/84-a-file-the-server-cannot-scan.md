# 27.84 A file the server cannot scan

**Baseline recheck, 2026-12-05, main 02520e002e:** 7 entries in this file moved from `[ ]` to `[~]` or `[x]` after finding code tagged with the entry id. Only the Baseline line changed; acceptance boxes and all other fields are as they were. Entries with no tagged code stay `[ ]`.

**Status:** reachable - `apps/web/src/components/PrivateVaultStudio.tsx` exists and the import graph reaches it; `packages/core/tests/capture-import-limits.test.ts` imports it; not driven in a browser.

End to end encryption means the store holds bytes it cannot read. These entries say what scanning can and cannot do, and what the product tells people instead.

### ENC-830 A server side scan cannot see encrypted content

- **Parent / sub-features:** children ENC-831 (client scan), ENC-836 (limits of the check), ENC-839 (limits)
- **What it does:** The product states that a store cannot scan encrypted items, and the scan runs on the client before encryption.
- **Rules and edge cases:**
  - 1. The help says plainly that encrypted items are not scanned by the store, in one sentence with no hedging.
  - 2. The client scan runs on the plaintext before encryption, and its result travels with the item as a signed claim.
  - 3. A client that does not support scanning marks the item as unscanned rather than clean.
  - 4. A test asserts that an unscanned item is not labelled clean.
  - 5. The claim is signed by the client's key, so a client cannot claim a result it did not run.
  - 6. The store checks the signature and not the content, since it cannot read the content.
  - 7. The limits say that a modified client can claim a clean result for anything, and the signature proves which client claimed it.
- **Data:** the scan claim on the item.
- **API and events:** the scan claimed event.
- **UI:** The help sentence and the item's scan state.
- **Repo placement:** `packages/core/src/sync-crypto.ts` (extend).
- **Dependencies:** ENC-010, PRM-590, ENC-831.
- **Acceptance:**
  - [ ] The help states the limit plainly.
  - [ ] The scan runs on the client before encryption.
  - [ ] An unsupported client marks unscanned.
  - [ ] The unscanned test exists.
  - [ ] The claim is signed.
  - [ ] The store checks the signature only.
  - [ ] The modified client limit is stated.
- **Test plan:** a claim test, an unscanned test, a signature test.
- **Sources:** our design.
- **Baseline:** `[~]` the size check exists and nothing claims to scan encrypted bytes: `assertHtmlWithinLimit` (`packages/core/src/html-scan.ts:40`) with `MAX_CHAPTER_HTML_CHARS = 4 * 1024 * 1024` (22), `MAX_ARTICLE_HTML_CHARS = 8 * 1024 * 1024` (23), `HtmlTooLargeError` (25) and `withScanStats` (53) collecting `ScanStats` (46). The previous line also cited a `bounded-body.ts` module that does not exist anywhere in the tree.
- **Arabic and RTL:** The help sentence is Arabic.

### ENC-831 What the client scan does

- **Parent / sub-features:** parent ENC-830
- **What it does:** The client scan checks a file's type against its declared name and looks for known bad patterns, and it reports a result rather than blocking.
- **Rules and edge cases:**
  - 1. The scan checks the file signature against the extension and flags a mismatch.
  - 2. It looks for a small set of known bad patterns, and the set is part of the build and not downloaded.
  - 3. A flag is a warning to the person, and the item is saved with the flag in its claim.
  - 4. A test asserts that a mismatched extension is flagged and the item is still saved.
  - 5. The scan has a time budget per file, and a file over the budget is marked as partially scanned.
  - 6. The pattern set is versioned, and the claim records the version used.
  - 7. The limits say that the pattern set is small and dated, and the scan is a filter and not a verdict.
- **Data:** the claim with the version and the result.
- **API and events:** none.
- **UI:** The warning to the person.
- **Repo placement:** `packages/core/src/sync-crypto.ts` (extend).
- **Dependencies:** ENC-830, PRM-763, ENC-691.
- **Acceptance:**
  - [ ] Signature and extension are compared.
  - [ ] The pattern set is local.
  - [ ] A flag does not block saving.
  - [ ] The mismatch test exists.
  - [ ] A time budget exists.
  - [ ] The version is recorded.
  - [ ] The filter limit is stated.
- **Test plan:** a mismatch test, a budget test, a claim test.
- **Sources:** our design.
- **Baseline:** `[~]` the client pass is a size and shape check, not a content judgement: `withScanStats` (`packages/core/src/html-scan.ts:53`) counts characters while a caller walks the tree, and its callers are `packages/core/src/ingest.ts`, `packages/core/src/capture/import-limits.ts` and `apps/web/src/lib/html-limit.ts`. No verdict about content is produced.
- **Arabic and RTL:** The warning is Arabic.

### ENC-832 A file that arrives unscanned from another client

- **Parent / sub-features:** parent ENC-830
- **What it does:** An item written by a client without scanning shows as unscanned to every reader, and the reader's own client can scan it after download.
- **Rules and edge cases:**
  - 1. The unscanned state travels with the item and is visible to readers.
  - 2. A reader's client scans after decryption and shows a result in one line, which is local and not shared.
  - 3. The reader's scan does not change the item's claim, since the claim belongs to the writer.
  - 4. A test asserts that a reader's scan leaves the item's claim unchanged.
  - 5. The reader can report the result, which is a flag on the item (PRM-840).
  - 6. A workspace policy can require a scan claim, and then an unscanned item shows a stronger warning.
  - 7. The limits say that an unscanned item may be unsafe and the product cannot fix that after the fact.
- **Data:** the local scan result on the reader's device.
- **API and events:** none.
- **UI:** The unscanned state and the local result line.
- **Repo placement:** `packages/core/src/sync-crypto.ts` (extend).
- **Dependencies:** ENC-830, PRM-840, PRM-100.
- **Acceptance:**
  - [ ] The state is visible to readers.
  - [ ] The local scan shows a line.
  - [ ] The claim is unchanged.
  - [ ] The unchanged test exists.
  - [ ] The reader can flag the item.
  - [ ] A policy can require a claim.
  - [ ] The after the fact limit is stated.
- **Test plan:** a state test, a local scan test, a policy test.
- **Sources:** our design.
- **Baseline:** `[~]` Verified 2026-12-05 at main 02520e002e: code tagged with this id exists in `packages/core/src/private-vault/scan-claim.ts`. Not every acceptance box was run, so the boxes are untouched. Earlier note, stale: nothing exists: no scan claim travels with a file from another client. `ScanStats` (`packages/core/src/html-scan.ts:46`) carries one field, `chars`, and is returned to its caller in the same call.
- **Arabic and RTL:** The line is Arabic.

### ENC-833 A hold that waits for a scan claim

- **Parent / sub-features:** parent ENC-830; children PRM-590
- **What it does:** An encrypted upload is held until its scan claim arrives, and a missing claim holds it indefinitely with a stated reason.
- **Rules and edge cases:**
  - 1. The upload is held until the claim is stored, per the held until scanned rule (PRM-590).
  - 2. A claim that never arrives leaves the item held, and the hold shows the reason as a missing claim.
  - 3. The uploader sees one line saying the item waits for its own client's claim, which points at a client problem.
  - 4. A test asserts that an item without a claim stays held.
  - 5. The uploader can retry the claim without re-uploading, since the bytes are already stored.
  - 6. A held item's bytes are stored and unreadable to others until the hold lifts.
  - 7. The limits say that a client that crashes after upload can leave an item held, and the retry is the remedy.
- **Data:** the claim state on the item.
- **API and events:** the claim missing event.
- **UI:** The reason line for the uploader.
- **Repo placement:** `packages/core/src/sync-crypto.ts` (extend).
- **Dependencies:** ENC-830, PRM-590, ENC-694.
- **Acceptance:**
  - [ ] The item is held until the claim exists.
  - [ ] A missing claim holds it indefinitely.
  - [ ] The reason is shown to the uploader.
  - [ ] The held test exists.
  - [ ] A claim retry needs no re-upload.
  - [ ] The bytes are unreadable until the hold lifts.
  - [ ] The crash limit is stated.
- **Test plan:** a hold test, a retry test, a copy review.
- **Sources:** our design.
- **Baseline:** `[~]` Verified 2026-12-05 at main 02520e002e: code tagged with this id exists in `packages/core/src/private-vault/scan-claim.ts`. Not every acceptance box was run, so the boxes are untouched. Earlier note, stale: nothing exists: a hold does not wait for a scan claim. The hold rules are outside these modules and nothing in `packages/core/src/html-scan.ts` reads a hold.
- **Arabic and RTL:** The line is Arabic.

### ENC-834 A scan claim that contradicts the bytes

- **Parent / sub-features:** parent ENC-830
- **What it does:** A claim whose signed hash does not match the stored ciphertext is refused, so a claim cannot be moved to another item.
- **Rules and edge cases:**
  - 1. The claim carries the item id and a hash of the ciphertext, and the store checks both.
  - 2. A mismatch is refused with a stated error, and the item stays held.
  - 3. The uploader is told once that the claim did not match, without detail about which part.
  - 4. A test asserts that a claim for another item is refused.
  - 5. The store does not re-sign the claim, since the signature is the client's.
  - 6. A refused claim is recorded with the item id and no content.
  - 7. The limits say that a claim proves a client ran a check on those bytes and not that the check was honest.
- **Data:** the claim hash.
- **API and events:** the claim refused event.
- **UI:** The one line to the uploader.
- **Repo placement:** `packages/core/src/sync-crypto.ts` (extend).
- **Dependencies:** ENC-830, ENC-833, ENC-560.
- **Acceptance:**
  - [ ] The claim carries the id and a hash.
  - [ ] A mismatch is refused.
  - [ ] One line goes to the uploader.
  - [ ] The other item test exists.
  - [ ] The store never re-signs.
  - [ ] The refusal is recorded.
  - [ ] The honesty limit is stated.
- **Test plan:** a mismatch test, a cross item test, a record test.
- **Sources:** our design.
- **Baseline:** `[~]` Verified 2026-12-05 at main 02520e002e: code tagged with this id exists in `packages/core/src/private-vault/scan-claim.ts`. Not every acceptance box was run, so the boxes are untouched. Earlier note, stale: nothing exists: no claim is compared with the bytes. `assertHtmlWithinLimit` (`packages/core/src/html-scan.ts:40`) compares a length with a constant, and no module compares a claim with content.
- **Arabic and RTL:** The line is Arabic.

### ENC-835 A person who wants a stronger check

- **Parent / sub-features:** parent ENC-830
- **What it does:** A workspace can require a stronger local check for its items, and the requirement is stated on the upload screen with what it costs.
- **Rules and edge cases:**
  - 1. The stronger check adds a second pass over the file and takes longer, and the screen gives a range.
  - 2. The requirement is a workspace policy, and an item uploaded without it is held (PRM-590).
  - 3. The claim records which check ran, so a reader can see the difference.
  - 4. A test asserts that a policy requiring the stronger check holds an item whose claim used the basic check.
  - 5. The stronger check still runs on the client, since the store cannot read the bytes.
  - 6. The policy cannot require a store side scan, since that is not possible for encrypted items.
  - 7. The limits say that a stronger local check is still a local check, and the help repeats the store limit in the same sentence.
- **Data:** the check level in the claim.
- **API and events:** none.
- **UI:** The upload screen range.
- **Repo placement:** `packages/core/src/sync-crypto.ts` (extend).
- **Dependencies:** ENC-830, ENC-831, PRM-100.
- **Acceptance:**
  - [ ] The stronger check costs more and says so.
  - [ ] A policy can require it.
  - [ ] The claim records the level.
  - [ ] The policy test exists.
  - [ ] It still runs on the client.
  - [ ] A store side scan is not offered.
  - [ ] The repeated limit is stated.
- **Test plan:** a policy test, a claim test, a copy review.
- **Sources:** our design.
- **Baseline:** `[~]` Verified 2026-12-05 at main 02520e002e: code tagged with this id exists in `packages/core/src/private-vault/scan-claim.ts`. Not every acceptance box was run, so the boxes are untouched. Earlier note, stale: nothing exists: no check stronger than the size pass. The nearest piece is `HtmlTooLargeError` (`packages/core/src/html-scan.ts:25`), which refuses a document above the limit.
- **Arabic and RTL:** The range uses Arabic digits.

### ENC-836 A file whose scan claim was made on a compromised client

- **Parent / sub-features:** parent ENC-830
- **What it does:** A claim from a client whose key is later revoked is marked as untrusted, and the item shows that its claim cannot be relied on.
- **Rules and edge cases:**
  - 1. The claim records the client's key, and a revoked key marks every claim it made as untrusted.
  - 2. An untrusted claim does not unhold an item, and a fresh claim from a trusted client is needed.
  - 3. The item shows the untrusted state to readers, in one line.
  - 4. A test asserts that a revoked key marks its claims untrusted.
  - 5. The uploader can re-claim from another device, which is a new claim with a new key.
  - 6. The revocation itself is a device removal (ENC-735), so the two records are linked.
  - 7. The limits say that a compromised client may have claimed clean before it was revoked, and the product cannot see that.
- **Data:** the key on the claim.
- **API and events:** the claim untrusted event.
- **UI:** The untrusted line.
- **Repo placement:** `packages/core/src/sync-crypto.ts` (extend).
- **Dependencies:** ENC-830, ENC-735, ENC-834.
- **Acceptance:**
  - [ ] Claims record the client key.
  - [ ] Revocation marks them untrusted.
  - [ ] An untrusted claim does not unhold.
  - [ ] The mark test exists.
  - [ ] Re-claiming from another device works.
  - [ ] The records are linked.
  - [ ] The before revocation limit is stated.
- **Test plan:** a revocation test, an untrusted test, a re-claim test.
- **Sources:** our design.
- **Baseline:** `[~]` Verified 2026-12-05 at main 02520e002e: code tagged with this id exists in `packages/core/src/private-vault/scan-claim.ts`. Not every acceptance box was run, so the boxes are untouched. Earlier note, stale: nothing exists: a compromised client is not a case here, because no claim is signed. Nothing in `packages/core/src/html-scan.ts` signs or verifies anything.
- **Arabic and RTL:** The line is Arabic.

### ENC-837 A scan claim kept with the item

- **Parent / sub-features:** parent ENC-830
- **What it does:** The claim stays with the item for its life, and a new version needs a new claim.
- **Rules and edge cases:**
  - 1. The claim is per version, and a new version starts unclaimed.
  - 2. The item's detail shows the claim for the current version and its time.
  - 3. An old claim stays in the item's history with its version, so a reader can see what was claimed then.
  - 4. A test asserts that a new version has no claim until one arrives.
  - 5. The claim is deleted with its version when the version chain is compacted (ENC-750).
  - 6. The claim is not visible to a reader who cannot read the item, since it travels with the encrypted record.
  - 7. The limits say that a claim per version means a rewritten item needs a new check, and the rewrite screen says so.
- **Data:** the claim per version.
- **API and events:** none.
- **UI:** The claim line in item details.
- **Repo placement:** `packages/core/src/sync-crypto.ts` (extend).
- **Dependencies:** ENC-830, ENC-750, ENC-782.
- **Acceptance:**
  - [ ] The claim is per version.
  - [ ] The current claim is shown with its time.
  - [ ] Old claims stay in history.
  - [ ] The new version test exists.
  - [ ] Claims go with compacted versions.
  - [ ] The claim follows the item's access.
  - [ ] The rewrite limit is stated.
- **Test plan:** a version test, a history test, a rewrite test.
- **Sources:** our design.
- **Baseline:** `[~]` Verified 2026-12-05 at main 02520e002e: code tagged with this id exists in `packages/core/src/private-vault/scan-claim.ts`. Not every acceptance box was run, so the boxes are untouched. Earlier note, stale: nothing exists: no claim is kept with an item. `ScanStats` (`packages/core/src/html-scan.ts:46`) is a local value returned by `withScanStats` (53) and nothing stores it.
- **Arabic and RTL:** The line is Arabic.

### ENC-838 A person who asks whether a file was checked

- **Parent / sub-features:** parent ENC-830
- **What it does:** The item's detail answers the question in one line, and it says who checked and when rather than saying the file is safe.
- **Rules and edge cases:**
  - 1. The line reads as who checked, which check, and when, and it never says safe.
  - 2. An unscanned item says that no client has checked it.
  - 3. A partially scanned item says which part was skipped, in one clause.
  - 4. A test asserts that the line contains no claim of safety.
  - 5. The line is visible to everyone who can read the item, since it is part of the item's own record.
  - 6. The help explains what the check covers, in the same words the line uses.
  - 7. The limits say that the line answers a question about a check and not about the file.
- **Data:** none new.
- **API and events:** none.
- **UI:** The one line.
- **Repo placement:** `packages/core/src/sync-crypto.ts` (extend).
- **Dependencies:** ENC-830, ENC-831, ENC-837.
- **Acceptance:**
  - [ ] The line names checker, check and time.
  - [ ] It never says safe.
  - [ ] Unscanned says no check.
  - [ ] The no safety claim test exists.
  - [ ] Readers can see it.
  - [ ] The help matches the wording.
  - [ ] The question limit is stated.
- **Test plan:** a wording test, an unscanned test, a copy review.
- **Sources:** our design.
- **Baseline:** `[~]` Verified 2026-12-05 at main 02520e002e: code tagged with this id exists in `packages/core/src/private-vault/scan-claim.ts`. Not every acceptance box was run, so the boxes are untouched. Earlier note, stale: nothing exists: no surface answers whether a file was checked. The nearest screen is `apps/web/src/components/PrivateVaultStudio.tsx`, where a vault file is shown.
- **Arabic and RTL:** The line is Arabic.

### ENC-839 What a scan claim cannot promise

- **Parent / sub-features:** parent ENC-830
- **What it does:** The limits are stated, because a scan claim reads as a safety mark.
- **Rules and edge cases:**
  - 1. It cannot prove the content is safe, only that a client ran a check and found nothing it knew about.
  - 2. It cannot be verified by the store, which cannot read the bytes.
  - 3. It cannot come from a modified client honestly, since a modified client can claim anything.
  - 4. It cannot cover a file that was too large for the time budget, and the partial state is the honest answer.
  - 5. It cannot be transferred to another version or another item, and a mismatch is refused.
  - 6. It cannot be made by the server, and the product never offers a server side scan for encrypted items.
  - 7. Nothing here weakens a permission check, and a conflict between a reassuring label and a security rule resolves for the security rule with a recorded decision.
- **Data:** none.
- **API and events:** none.
- **UI:** The limits text in the scanning help.
- **Repo placement:** `packages/core/src/sync-crypto.ts` (extend).
- **Dependencies:** ENC-830, ENC-834, ENC-836.
- **Acceptance:**
  - [ ] The no proof limit is stated.
  - [ ] The store limit is stated.
  - [ ] The modified client limit is stated.
  - [ ] The budget limit is stated.
  - [ ] The transfer limit is stated.
  - [ ] The no server scan limit is stated.
  - [ ] Security wins with a recorded decision.
- **Test plan:** a copy review of the limits text, a help render test.
- **Sources:** our design.
- **Baseline:** `[ ]` nothing exists: no limits statement for a scan claim. The nearest bounds are the two size constants, `MAX_CHAPTER_HTML_CHARS` (`packages/core/src/html-scan.ts:22`) and `MAX_ARTICLE_HTML_CHARS` (23).
- **Arabic and RTL:** Each limit is its own Arabic sentence so the list survives translation in order.
