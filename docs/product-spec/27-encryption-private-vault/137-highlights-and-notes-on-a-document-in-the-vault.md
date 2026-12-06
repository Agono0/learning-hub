# 27.137 Highlights and notes on a document in the vault

**Baseline recheck, 2026-12-05, main 02520e002e:** 6 entries in this file moved from `[ ]` to `[~]` or `[x]` after finding code tagged with the entry id. Only the Baseline line changed; acceptance boxes and all other fields are as they were. Entries with no tagged code stay `[ ]`.

**Status:** reachable - `packages/core/src/reading/ink-rtl.ts` exists and the import graph reaches it; `packages/core/tests/ink-rtl.test.ts` imports it; not driven in a browser.

A person may mark up a private document. These entries say how marks are stored and shared.

### ENC-1292 Marks are stored beside the document, encrypted

- **Parent / sub-features:** children ENC-1293, ENC-1294, ENC-1295, ENC-1299
- **What it does:** A highlight or note on a vault document is stored as an encrypted record with the document's key, and not inside the file.
- **Rules and edge cases:**
  - 1. A mark holds a range, a colour, and an optional note.
  - 2. The range is by position and a short anchor text hash.
  - 3. A test asserts that no note text reaches the server in plain form.
  - 4. A mark does not change the file.
  - 5. A document replaced by a new version keeps marks if the anchors match.
  - 6. A mark with no match is kept as orphaned.
  - 7. The limits say that the number of marks is visible.
- **Data:** an encrypted mark list.
- **API and events:** mark added event.
- **UI:** The reader.
- **Repo placement:** `packages/core/src/vault/highlights.ts` (new).
- **Dependencies:** ENC-560, ENC-1293, ENC-1294, ENC-1295, ENC-1299
- **Acceptance:**
  - [ ] Marks hold three fields.
  - [ ] Anchors use hashes.
  - [ ] The server test exists.
  - [ ] Files do not change.
  - [ ] Matching marks move to new versions.
  - [ ] Orphans are kept.
  - [ ] The count limit is stated.
- **Test plan:** a mark test, an anchor test, a copy review.
- **Sources:** our design.
- **Baseline:** `[~]` Verified 2026-12-05 at main 02520e002e: code tagged with this id exists in `packages/core/src/private-vault/document-marks.ts`. Not every acceptance box was run, so the boxes are untouched. Earlier note, stale: nothing exists: no highlight or note record for a vault document. The nearest stroke data is page ink (`strokesForDirection`, `packages/core/src/reading/ink-rtl.ts:67`), which is not a mark on a document.
- **Arabic and RTL:** Marks work on right to left text by character range.

### ENC-1293 Sharing marks

- **Parent / sub-features:** parent ENC-1292
- **What it does:** A person can share their marks on a document with another person without sharing the document.
- **Rules and edge cases:**
  - 1. Marks are shared as a separate bundle with its own key.
  - 2. The recipient sees marks only with the document they already have.
  - 3. A test asserts that a marks bundle holds no document text.
  - 4. The anchor hash does not reveal text.
  - 5. A recipient without the document sees marks as orphaned.
  - 6. The limits say that an anchor hash can be tested by someone who has the text.
- **Data:** a bundle key.
- **API and events:** marks shared event.
- **UI:** The share dialog.
- **Repo placement:** `packages/core/src/vault/highlights.ts` (new).
- **Dependencies:** ENC-1292
- **Acceptance:**
  - [ ] Bundles have their own key.
  - [ ] Recipients need the document.
  - [ ] The test exists.
  - [ ] Hashes do not reveal text.
  - [ ] Missing documents show orphans.
  - [ ] The hash limit is stated.
- **Test plan:** a bundle test, an anchor test, a copy review.
- **Sources:** our design.
- **Baseline:** `[~]` Verified 2026-12-05 at main 02520e002e: code tagged with this id exists in `packages/core/src/private-vault/document-marks.ts`. Not every acceptance box was run, so the boxes are untouched. Earlier note, stale: nothing exists: no share of marks apart from the document.
- **Arabic and RTL:** The screen text is Arabic.

### ENC-1294 Notes with attachments

- **Parent / sub-features:** parent ENC-1292
- **What it does:** A note can hold an image or an audio snippet, encrypted with the same rules as other media.
- **Rules and edge cases:**
  - 1. Media follows the media rules (ENC-1068).
  - 2. A note with media shows a placeholder while locked.
  - 3. A test asserts that no media is cached in plain form.
  - 4. A media cap of 10 MB applies, our number.
  - 5. Removing a note removes its media.
  - 6. The limits say that media in memory is plain while shown.
- **Data:** media blobs.
- **API and events:** note media added event.
- **UI:** The note editor.
- **Repo placement:** `packages/core/src/vault/highlights.ts` (new).
- **Dependencies:** ENC-1292, ENC-1068
- **Acceptance:**
  - [ ] Media follows the rules.
  - [ ] Locked notes show a placeholder.
  - [ ] The cache test exists.
  - [ ] The cap is 10 MB.
  - [ ] Removal deletes media.
  - [ ] The memory limit is stated.
- **Test plan:** a media test, a cache test, a copy review.
- **Sources:** our design.
- **Baseline:** `[~]` Verified 2026-12-05 at main 02520e002e: code tagged with this id exists in `packages/core/src/private-vault/document-marks.ts`. Not every acceptance box was run, so the boxes are untouched. Earlier note, stale: nothing exists: no note that holds media.
- **Arabic and RTL:** The screen text is Arabic.

### ENC-1295 Searching marks

- **Parent / sub-features:** parent ENC-1292
- **What it does:** Search over marks uses the local index and returns after unlock only.
- **Rules and edge cases:**
  - 1. The index holds note text and colours.
  - 2. A locked search returns nothing.
  - 3. A test asserts that locking clears the index.
  - 4. Results show the anchor text after unlock.
  - 5. Search does not log queries.
  - 6. The limits say that the index grows with marks.
- **Data:** none.
- **API and events:** none.
- **UI:** The search box.
- **Repo placement:** `packages/core/src/vault/highlights.ts` (new).
- **Dependencies:** ENC-1292
- **Acceptance:**
  - [ ] The index holds text and colours.
  - [ ] Locked returns nothing.
  - [ ] The test exists.
  - [ ] Results show anchors.
  - [ ] Queries are not logged.
  - [ ] The growth limit is stated.
- **Test plan:** a search test, a log test, a copy review.
- **Sources:** our design.
- **Baseline:** `[~]` Verified 2026-12-05 at main 02520e002e: code tagged with this id exists in `packages/core/src/private-vault/document-marks.ts`. Not every acceptance box was run, so the boxes are untouched. Earlier note, stale: nothing exists: no local index over marks.
- **Arabic and RTL:** The screen text is Arabic.

### ENC-1296 Exporting marks

- **Parent / sub-features:** parent ENC-1292
- **What it does:** An export of marks is text with the anchors, and the person confirms that it will hold their notes in plain form.
- **Rules and edge cases:**
  - 1. The export holds anchor text and notes.
  - 2. The confirm names the number of notes.
  - 3. A test asserts that no export is made without the confirm.
  - 4. An encrypted export keeps everything inside.
  - 5. A bundle export holds hashes only.
  - 6. The limits say that a plain export is a copy.
- **Data:** none.
- **API and events:** marks exported event.
- **UI:** The export dialog.
- **Repo placement:** `packages/core/src/vault/highlights.ts` (new).
- **Dependencies:** ENC-1292, ENC-1293
- **Acceptance:**
  - [ ] Exports hold anchors and notes.
  - [ ] The confirm names a count.
  - [ ] The test exists.
  - [ ] Encrypted exports stay inside.
  - [ ] Bundle exports hold hashes.
  - [ ] The copy limit is stated.
- **Test plan:** an export test, a confirm test, a copy review.
- **Sources:** our design.
- **Baseline:** `[~]` vault export exists (`buildVaultArchive`, `packages/core/src/vault/export.ts:130`); there are no marks to export.
- **Arabic and RTL:** The screen text is Arabic.

### ENC-1297 Marks and the assistant

- **Parent / sub-features:** parent ENC-1292
- **What it does:** Marks are not sent to an assistant unless picked, and a pick covers named marks only.
- **Rules and edge cases:**
  - 1. The assistant rules apply (ENC-1020).
  - 2. A pick names the marks.
  - 3. A test asserts that unpicked marks are absent from the context.
  - 4. The sheet shows the destination.
  - 5. A pick is single use.
  - 6. The limits say that a sent mark has left the device.
- **Data:** none.
- **API and events:** none.
- **UI:** The pick sheet.
- **Repo placement:** `packages/core/src/vault/highlights.ts` (new).
- **Dependencies:** ENC-1292, ENC-1020
- **Acceptance:**
  - [ ] Assistant rules apply.
  - [ ] A pick names marks.
  - [ ] The test exists.
  - [ ] The sheet shows the destination.
  - [ ] A pick is single use.
  - [ ] The leave limit is stated.
- **Test plan:** a pick test, a context test, a copy review.
- **Sources:** our design.
- **Baseline:** `[~]` Verified 2026-12-05 at main 02520e002e: code tagged with this id exists in `packages/core/src/private-vault/document-marks.ts`. Not every acceptance box was run, so the boxes are untouched. Earlier note, stale: nothing exists: no assistant path into vault content.
- **Arabic and RTL:** The screen text is Arabic.

### ENC-1298 Marks after the key rotates

- **Parent / sub-features:** parent ENC-1292
- **What it does:** When the document key rotates, marks are re encrypted with it and anchors stay the same.
- **Rules and edge cases:**
  - 1. A rotation re encrypts the marks.
  - 2. The anchors are unchanged.
  - 3. A test asserts that marks open with the new key and not the old.
  - 4. A rotation that stops keeps both under the old key.
  - 5. The status counts marks left.
  - 6. The limits say that a removed person keeps what they read.
- **Data:** a key id.
- **API and events:** marks rotated event.
- **UI:** The status.
- **Repo placement:** `packages/core/src/vault/highlights.ts` (new).
- **Dependencies:** ENC-1292
- **Acceptance:**
  - [ ] Marks are re encrypted.
  - [ ] Anchors stay.
  - [ ] The test exists.
  - [ ] Stopped rotations keep the old key.
  - [ ] The status counts marks.
  - [ ] The read limit is stated.
- **Test plan:** a rotation test, a stop test, a copy review.
- **Sources:** our design.
- **Baseline:** `[~]` Verified 2026-12-05 at main 02520e002e: code tagged with this id exists in `packages/core/src/private-vault/document-marks.ts`. Not every acceptance box was run, so the boxes are untouched. Earlier note, stale: nothing exists: no key rotation at all, so no re-encryption of anything.
- **Arabic and RTL:** The screen text is Arabic.

### ENC-1299 What this cannot promise

- **Parent / sub-features:** parent ENC-1292
- **What it does:** The entries above state their limits plainly in one place.
- **Rules and edge cases:**
  - 1. A mark cannot hide how many marks exist.
  - 2. A mark cannot hide an anchor from someone who has the text.
  - 3. A mark cannot stop a plain export being a copy.
  - 4. A mark cannot take back what a removed person read.
  - 5. A mark cannot keep media safe in memory while shown.
  - 6. A mark cannot unsend a picked mark.
  - 7. The screen shows this list.
- **Data:** none.
- **API and events:** none.
- **UI:** The settings screen.
- **Repo placement:** `packages/core/src/vault/highlights.ts` (new).
- **Dependencies:** ENC-1292
- **Acceptance:**
  - [ ] The limits are stated.
  - [ ] The screen shows them.
  - [ ] The wording is plain.
  - [ ] No promise exceeds the design.
  - [ ] The list is reviewed with each change.
  - [ ] The copy is tested.
  - [ ] Arabic is reviewed.
- **Test plan:** a copy review.
- **Sources:** our design.
- **Baseline:** `[ ]` nothing exists: no limits text for this area.
- **Arabic and RTL:** The limits text is Arabic.
