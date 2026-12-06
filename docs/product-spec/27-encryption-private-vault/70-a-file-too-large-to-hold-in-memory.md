# 27.70 A file too large to hold in memory

**Baseline recheck, 2026-12-05, main 02520e002e:** 6 entries in this file moved from `[ ]` to `[~]` or `[x]` after finding code tagged with the entry id. Only the Baseline line changed; acceptance boxes and all other fields are as they were. Entries with no tagged code stay `[ ]`.

**Status:** reachable - `apps/web/src/server/handlers/vault/files/[id]/route.ts` exists and the import graph reaches it; `apps/web/tests/storage.test.ts` imports it; not driven in a browser.

The vault encrypts bytes, and some files do not fit in memory. These entries say how a large item is split, written, and checked without trusting a single buffer.

### ENC-690 A large file is encrypted in chunks

- **Parent / sub-features:** children ENC-691 (chunk size), ENC-694 (resume), ENC-699 (limits)
- **What it does:** A file above the in memory limit is split into fixed chunks, and each chunk is encrypted with its own nonce under the item key.
- **Rules and edge cases:**
  - 1. Files up to 4 MiB are encrypted in one pass, and anything larger is chunked, with the threshold named in the help.
  - 2. Each chunk carries its index and the total count, and the nonce is derived from the item key, the index, and a random per file value.
  - 3. A chunk presented with an index that does not match its position fails to decrypt.
  - 4. A test asserts that swapping two chunks makes the file fail to open.
  - 5. The chunk index is authenticated, so a truncated file is detected and not silently short.
  - 6. The plaintext of one chunk is cleared after it is written, so the peak memory stays near one chunk.
  - 7. The limits say that chunking makes partial reads possible, and the reader is trusted to request whole files.
- **Data:** the chunk manifest with index, count and nonce inputs.
- **API and events:** none.
- **UI:** Progress by chunk count.
- **Repo placement:** `packages/core/src/sync-crypto.ts` (extend).
- **Dependencies:** ENC-010, ENC-020, ENC-691.
- **Acceptance:**
  - [ ] The 4 MiB threshold applies.
  - [ ] Nonce inputs include the index.
  - [ ] A wrong index fails.
  - [ ] The swap test exists.
  - [ ] Truncation is detected.
  - [ ] One chunk of plaintext is held at a time.
  - [ ] The partial read limit is stated.
- **Test plan:** a chunk test, a swap test, a truncation test.
- **Sources:** our design.
- **Baseline:** `[~]` AES-256-GCM exists (`packages/core/src/sync-crypto.ts:13`, 27, 40) and chunking does not: the only chunk loop in the crypto file is a base64 conversion over 0x8000 bytes (`packages/core/src/sync-crypto.ts:55`-57), and the upload chunker is for request bodies (`apps/web/src/server/storage.ts:48`).
- **Arabic and RTL:** The progress text is Arabic and the numbers use Arabic digits.

### ENC-691 Choosing the chunk size

- **Parent / sub-features:** parent ENC-690
- **What it does:** The chunk size is fixed at 1 MiB for new writes and read as stored for old ones, so a change never breaks an existing item.
- **Rules and edge cases:**
  - 1. New writes use 1 MiB chunks, and the manifest records the size used.
  - 2. The reader takes the size from the manifest and never assumes the current default.
  - 3. A file written with an older size opens with that size, and the item is not rewritten on read.
  - 4. A test asserts that a manifest with a 512 KiB size opens correctly.
  - 5. A rewrite, which happens on a new version, uses the current size and produces a new manifest.
  - 6. The last chunk may be shorter than the size, and a zero length final chunk is not written.
  - 7. The limits say that a small chunk size multiplies the per chunk overhead, and the product does not tune it per file.
- **Data:** the chunk size in the manifest.
- **API and events:** none.
- **UI:** none.
- **Repo placement:** `packages/core/src/sync-crypto.ts` (extend).
- **Dependencies:** ENC-690, ENC-640, ENC-020.
- **Acceptance:**
  - [ ] New writes use 1 MiB.
  - [ ] The reader uses the manifest size.
  - [ ] Old items are not rewritten on read.
  - [ ] The 512 KiB test exists.
  - [ ] A rewrite uses the current size.
  - [ ] No zero length final chunk.
  - [ ] The overhead limit is stated.
- **Test plan:** a size test, an old manifest test, a rewrite test.
- **Sources:** our design.
- **Baseline:** `[~]` Verified 2026-12-05 at main 02520e002e: code tagged with this id exists in `packages/core/src/private-vault/large-file.ts`. Not every acceptance box was run, so the boxes are untouched. Earlier note, stale: nothing exists: no chunk size for a vault item, so nothing to read as stored.
- **Arabic and RTL:** No user facing text beyond the help, which is Arabic.

### ENC-692 A file that grows while it is being read

- **Parent / sub-features:** parent ENC-690
- **What it does:** The chunk count is fixed when encryption starts, and a file that changes during the read is refused rather than half encrypted.
- **Rules and edge cases:**
  - 1. The writer reads the file's size and modified time before it starts and again at the end.
  - 2. A changed size or modified time fails the operation with a stated error and removes the partial output.
  - 3. The count in the manifest comes from the first read, so a growing file cannot produce a manifest that outlives it.
  - 4. A test asserts that appending to the file during encryption fails the operation.
  - 5. The partial output is removed on failure, so no half file is left for a later reader.
  - 6. The person can retry, and the retry reads the file fresh.
  - 7. The limits say that a change made without touching the size or modified time, which is rare, is not detected.
- **Data:** none new.
- **API and events:** none.
- **UI:** The error.
- **Repo placement:** `packages/core/src/sync-crypto.ts` (extend).
- **Dependencies:** ENC-690, ENC-560, ENC-020.
- **Acceptance:**
  - [ ] Size and modified time are checked at both ends.
  - [ ] A change fails with a stated error.
  - [ ] The count comes from the first read.
  - [ ] The append test exists.
  - [ ] Partial output is removed.
  - [ ] Retry reads fresh.
  - [ ] The undetected change limit is stated.
- **Test plan:** an append test, a removal test, a retry test.
- **Sources:** our design.
- **Baseline:** `[~]` Verified 2026-12-05 at main 02520e002e: code tagged with this id exists in `packages/core/src/private-vault/large-file.ts`. Not every acceptance box was run, so the boxes are untouched. Earlier note, stale: nothing exists: nothing detects a file changing during a read.
- **Arabic and RTL:** The error is Arabic.

### ENC-693 A chunk that arrives corrupted

- **Parent / sub-features:** parent ENC-690
- **What it does:** Each chunk authenticates its own ciphertext, so a corrupted chunk fails alone and the file is refused as a whole.
- **Rules and edge cases:**
  - 1. The tag covers the chunk ciphertext, the index, the count and the item id.
  - 2. A single bad chunk fails the open, and the product does not return the chunks that passed.
  - 3. The failure names the chunk index, so a person can report which part failed.
  - 4. A test asserts that a flipped byte in chunk 3 fails the open and names index 3.
  - 5. The reader keeps no partial plaintext after a failure, since a half file could be mistaken for the real one.
  - 6. A retry re-fetches the chunk, and a second failure ends the attempt for that session.
  - 7. The limits say that a chunk which was replaced with a valid chunk from the same item at a different index is caught, but a chunk from another item is caught only by the item id in the tag.
- **Data:** none new.
- **API and events:** none.
- **UI:** The failure with the index.
- **Repo placement:** `packages/core/src/sync-crypto.ts` (extend).
- **Dependencies:** ENC-690, ENC-560, ENC-640.
- **Acceptance:**
  - [ ] The tag covers index, count and item id.
  - [ ] One bad chunk fails the whole open.
  - [ ] The index is named.
  - [ ] The flipped byte test exists.
  - [ ] No partial plaintext is kept.
  - [ ] One retry per session.
  - [ ] The cross item limit is stated.
- **Test plan:** a corruption test, a retry test, a copy review.
- **Sources:** our design.
- **Baseline:** `[~]` each message authenticates its own ciphertext (AES-GCM at `packages/core/src/sync-crypto.ts:13`, 27, 40); per-chunk authentication inside an item does not exist.
- **Arabic and RTL:** The failure text is Arabic with the index in Arabic digits.

### ENC-694 Resuming a large upload

- **Parent / sub-features:** parent ENC-690
- **What it does:** A large upload resumes from the last chunk the store confirmed, and a chunk is only confirmed after it is written durably.
- **Rules and edge cases:**
  - 1. The manifest is written last, so a manifest present means every chunk is present.
  - 2. The writer records the highest confirmed index and resumes after it.
  - 3. A resume re-derives the nonces from the same per file value, so the chunks stay consistent.
  - 4. A test asserts that an interrupted upload resumes without re-encrypting earlier chunks.
  - 5. A chunk written twice is detected by its index and replaced, and the manifest count does not change.
  - 6. An interrupted upload that is not resumed within 24 hours is removed, and its chunks are removed with it.
  - 7. The limits say that a resume trusts the store's confirmation, and a store that lost a chunk shows up as a failed open (ENC-693).
- **Data:** the confirmed index.
- **API and events:** none.
- **UI:** Progress and the resume action.
- **Repo placement:** `packages/core/src/sync-crypto.ts` (extend).
- **Dependencies:** ENC-690, ENC-560, ENC-693.
- **Acceptance:**
  - [ ] The manifest is written last.
  - [ ] The confirmed index drives the resume.
  - [ ] Nonces are re-derived from the same value.
  - [ ] The resume test exists.
  - [ ] A duplicate chunk is replaced.
  - [ ] Stale uploads are removed after 24 hours.
  - [ ] The store trust limit is stated.
- **Test plan:** a resume test, a duplicate test, a cleanup test.
- **Sources:** our design.
- **Baseline:** `[~]` Verified 2026-12-05 at main 02520e002e: code tagged with this id exists in `packages/core/src/private-vault/large-file.ts`. Not every acceptance box was run, so the boxes are untouched. Earlier note, stale: nothing exists: no resumable upload for vault content.
- **Arabic and RTL:** The resume action is Arabic.

### ENC-695 A large file opened in a browser tab

- **Parent / sub-features:** parent ENC-690
- **What it does:** The browser tab holds one chunk at a time and hands the assembled file to a download stream, so a large file does not exhaust the tab.
- **Rules and edge cases:**
  - 1. The tab decrypts chunk by chunk and appends to a stream, and it never assembles the whole file in memory.
  - 2. A tab that cannot stream falls back to a file handle write where the platform offers one.
  - 3. A tab with neither shows a stated message that the file is too large to open there, with the desktop app offered.
  - 4. A test asserts that the tab's peak buffer stays under two chunks for a file of 200 chunks.
  - 5. Closing the tab mid stream leaves a partial file and marks it as incomplete in the download list.
  - 6. The download name carries no item id and no key material.
  - 7. The limits say that the operating system may page the stream to disk, which is outside the vault.
- **Data:** none.
- **API and events:** none.
- **UI:** The too large message and the desktop offer.
- **Repo placement:** `packages/core/src/sync-crypto.ts` (extend).
- **Dependencies:** ENC-690, ENC-520, ENC-556.
- **Acceptance:**
  - [ ] Streaming is used in the tab.
  - [ ] A file handle fallback exists.
  - [ ] A too large message offers the desktop app.
  - [ ] The buffer test exists.
  - [ ] A closed tab marks the file incomplete.
  - [ ] The name carries no id or key.
  - [ ] The disk paging limit is stated.
- **Test plan:** a stream test, a fallback test, a name test.
- **Sources:** our design.
- **Baseline:** `[~]` Verified 2026-12-05 at main 02520e002e: code tagged with this id exists in `packages/core/src/private-vault/large-file.ts`. Not every acceptance box was run, so the boxes are untouched. Earlier note, stale: nothing exists: no streaming download in a tab.
- **Arabic and RTL:** The message is Arabic and the file name keeps its direction.

### ENC-696 A file that is one byte over the limit

- **Parent / sub-features:** parent ENC-690
- **What it does:** The product states its largest item size and refuses a larger file before it starts, rather than failing halfway.
- **Rules and edge cases:**
  - 1. The limit is stated in the help and on the upload screen, as a size a person can compare with their file.
  - 2. The check runs before encryption starts and uses the file's size, so a refusal costs nothing.
  - 3. A refusal names the limit and the file's size, and it offers nothing else, since the product cannot split a file across items.
  - 4. A test asserts that a file one byte over is refused before any chunk is written.
  - 5. The limit is the same for every account, since it is a storage and time bound and not a plan feature.
  - 6. A file under the limit but with a huge chunk count, which the fixed size prevents, is still checked for the count.
  - 7. The limits say that a person can split a large file themselves, and the product does not do it for them.
- **Data:** none.
- **API and events:** none.
- **UI:** The limit on the upload screen.
- **Repo placement:** `packages/core/src/sync-crypto.ts` (extend).
- **Dependencies:** ENC-690, ENC-691, ENC-600.
- **Acceptance:**
  - [ ] The limit is stated in two places.
  - [ ] The check precedes encryption.
  - [ ] The refusal names both sizes.
  - [ ] The one byte test exists.
  - [ ] The limit is the same for all accounts.
  - [ ] The chunk count is checked.
  - [ ] The self split limit is stated.
- **Test plan:** a limit test, a refusal test, a copy review.
- **Sources:** our design.
- **Baseline:** `[~]` size caps exist for other payloads (`DIAGNOSTICS_BUNDLE_MAX_BYTES`, `packages/core/src/platform-recovery/index.ts:100`, 25 MB) and the vault file route has no cap of its own (`apps/web/src/server/handlers/vault/files/[id]/route.ts:15`).
- **Arabic and RTL:** The limit text uses Arabic digits.

### ENC-697 Deleting a large item while it is being written

- **Parent / sub-features:** parent ENC-690
- **What it does:** A delete during a write wins, and the write's chunks are removed rather than left orphaned.
- **Rules and edge cases:**
  - 1. The delete marks the item deleted, and a write that finishes afterwards sees the mark and removes its chunks.
  - 2. The chunk cleanup runs on the next sync if the writer is gone, since a manifest without an item is removed.
  - 3. A test asserts that no chunk survives a delete during a write.
  - 4. The delete is immediate for the person, and the cleanup may lag, which the help states.
  - 5. The key material for the item is destroyed with the delete (ENC-580), so a surviving chunk is unreadable.
  - 6. A cleanup that fails is retried on the next sync, up to three times, and then reported in the workspace's storage report.
  - 7. The limits say that a chunk on a device that is offline stays until that device syncs.
- **Data:** the deleted mark.
- **API and events:** the cleanup event.
- **UI:** The immediate delete with a help note.
- **Repo placement:** `packages/core/src/sync-crypto.ts` (extend).
- **Dependencies:** ENC-690, ENC-580, ENC-694.
- **Acceptance:**
  - [ ] A late write removes its chunks.
  - [ ] A sync cleans a manifest without an item.
  - [ ] The no survivor test exists.
  - [ ] The delete is immediate and cleanup may lag.
  - [ ] The key is destroyed with the item.
  - [ ] Cleanup retries three times then reports.
  - [ ] The offline device limit is stated.
- **Test plan:** a delete during write test, a cleanup test, a key destruction test.
- **Sources:** our design.
- **Baseline:** `[~]` Verified 2026-12-05 at main 02520e002e: code tagged with this id exists in `packages/core/src/private-vault/large-file.ts`. Not every acceptance box was run, so the boxes are untouched. Earlier note, stale: nothing exists: no delete-during-write handling.
- **Arabic and RTL:** The help note is Arabic.

### ENC-698 A large item copied between vaults

- **Parent / sub-features:** parent ENC-690
- **What it does:** A large item moved between vaults is re-encrypted chunk by chunk under the destination key, and the source chunks are removed only after the destination manifest exists.
- **Rules and edge cases:**
  - 1. The move decrypts and re-encrypts chunk by chunk, since the keys differ.
  - 2. The source is removed after the destination manifest is written and verified, and never before.
  - 3. An interrupted move leaves the source intact and a partial destination, which the cleanup rule removes after 24 hours (ENC-694).
  - 4. A test asserts that a failed move leaves the source readable.
  - 5. The move records both vaults and the item id in each, so a later question can be answered.
  - 6. The destination's chunk size is used, so a move can change the chunk size (ENC-691).
  - 7. The limits say that a move doubles the storage during the operation, and the product does not reserve it in advance.
- **Data:** the move record.
- **API and events:** the move completed event.
- **UI:** Progress across both sides.
- **Repo placement:** `packages/core/src/sync-crypto.ts` (extend).
- **Dependencies:** ENC-690, ENC-280, ENC-694.
- **Acceptance:**
  - [ ] Chunks are re-encrypted.
  - [ ] The source goes only after the destination manifest.
  - [ ] An interrupted move keeps the source.
  - [ ] The failure test exists.
  - [ ] Both vaults are recorded.
  - [ ] The destination chunk size is used.
  - [ ] The double storage limit is stated.
- **Test plan:** a move test, a failure test, a size test.
- **Sources:** our design.
- **Baseline:** `[~]` Verified 2026-12-05 at main 02520e002e: code tagged with this id exists in `packages/core/src/private-vault/large-file.ts`. Not every acceptance box was run, so the boxes are untouched. Earlier note, stale: nothing exists: no copy of an item between vaults.
- **Arabic and RTL:** The progress text is Arabic.

### ENC-699 What chunked encryption cannot promise

- **Parent / sub-features:** parent ENC-690
- **What it does:** The limits are stated, because chunking is where a reader starts to trust parts of a file.
- **Rules and edge cases:**
  - 1. It cannot hide the file's approximate size, since the chunk count and sizes reveal it.
  - 2. It cannot hide how many chunks were read by a client that asks for them, when the store logs requests.
  - 3. It cannot make a partial read safe, and a client that asks for one chunk gets one chunk of a file it cannot verify as a whole.
  - 4. It cannot detect a file changed on disk in a way that keeps its size and modified time (ENC-692).
  - 5. It cannot keep the peak memory under one chunk when the platform's stream buffer is larger than the chunk.
  - 6. It cannot recover a file whose manifest is lost, since the chunks have no order without it.
  - 7. Nothing here weakens a permission check, and a conflict between faster large file handling and a security rule resolves for the security rule with a recorded decision.
- **Data:** none.
- **API and events:** none.
- **UI:** The limits text in the large files help.
- **Repo placement:** `packages/core/src/sync-crypto.ts` (extend).
- **Dependencies:** ENC-690, ENC-692, ENC-698.
- **Acceptance:**
  - [ ] The size limit is stated.
  - [ ] The request logging limit is stated.
  - [ ] The partial read limit is stated.
  - [ ] The undetected change limit is stated.
  - [ ] The buffer limit is stated.
  - [ ] The lost manifest limit is stated.
  - [ ] Security wins with a recorded decision.
- **Test plan:** a copy review of the limits text, a help render test.
- **Sources:** our design.
- **Baseline:** `[ ]` nothing exists: no limits text for this area.
- **Arabic and RTL:** Each limit is its own Arabic sentence so the list survives translation in order.
