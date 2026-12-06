# 27.20 Binary content in the vault

**Baseline recheck, 2026-12-05, main 02520e002e:** 5 entries in this file moved from `[ ]` to `[~]` or `[x]` after finding code tagged with the entry id. Only the Baseline line changed; acceptance boxes and all other fields are as they were. Entries with no tagged code stay `[ ]`.

**Status:** reachable - `apps/web/src/components/PrivateVaultStudio.tsx` exists and the import graph reaches it; `apps/web/tests/storage.test.ts` imports it; not driven in a browser.

Screenshots, scans and documents are the most common vault content after passwords. These entries cover previews, derived data and the processing that must stay local.

### ENC-190 A binary item is encrypted like any other

- **Parent / sub-features:** children ENC-191 (previews), ENC-192 (local OCR), ENC-196 (deletion)
- **What it does:** A binary item carries its bytes inside the encrypted payload with the same envelope and padding rules as text, so no separate binary scheme exists.
- **Rules and edge cases:**
  - 1. The bytes are part of the item payload and are encrypted with the item's data key.
  - 2. Padding and size buckets apply to the payload as a whole (ENC-161), so a binary item's bucket is derived the same way.
  - 3. An item over 1 MiB is split into parts, each with its own envelope, and the manifest in the first part names the part count and each part's hash.
  - 4. The file name and MIME type live inside the payload, per ENC-168.
  - 5. There is no separate binary endpoint, so the server cannot tell a text item from a binary one.
  - 6. A test asserts that a text item and a binary item of the same plaintext length produce the same bucket.
- **Data:** vault tables.
- **API and events:** none.
- **UI:** none.
- **Repo placement:** `packages/core/src/vault/items.ts` (new or existing).
- **Dependencies:** ENC-168, ENC-161, ENC-032.
- **Acceptance:**
  - [ ] Bytes are inside the payload.
  - [ ] Buckets are derived the same way.
  - [ ] Large items split with a manifest.
  - [ ] Name and type are inside.
  - [ ] No separate binary endpoint.
  - [ ] The bucket-equality test exists.
- **Test plan:** the bucket test in CI, manual script (add an image and a note of the same size).
- **Sources:** our design.
- **Baseline:** `[~]` BUILT: binary items are stored and served - `GET`/`POST` (`apps/web/src/server/handlers/vault/files/route.ts:22`, 33), `GET`/`DELETE`/`PATCH` (`apps/web/src/server/handlers/vault/files/[id]/route.ts:15`, 45, 56), `ImageStore`/`DbImageStore` (`apps/web/src/server/storage.ts:39`, 67), and the content type comes from the extension and never from the upload (`packages/core/src/vault/mime.ts:42`, 47). The database file is encrypted at rest by the at-rest job (`packages/core/src/private-vault/at-rest.ts:158`, 186). NOT BUILT: per-item encryption with its own key.
- **Arabic and RTL:** No interface text.

### ENC-191 Previews are encrypted too

- **Parent / sub-features:** children ENC-191.1 (thumbnails), ENC-191.2 (cache), ENC-191.3 (no server render)
- **What it does:** A thumbnail is generated on the device and stored encrypted with the item, and the server never renders a preview.
- **Rules and edge cases:**
  - 1. Thumbnails are generated locally at a maximum of 256 pixels on the long edge, in a lossy format that does not carry metadata.
  - 2. The thumbnail is a separate encrypted object with its own key wrapped by the item key, so it can be dropped without touching the original.
  - 3. The decrypted thumbnail lives in memory only and is never written to the browser cache or the service worker cache.
  - 4. A thumbnail request for a locked vault returns `locked` (ENC-121) and the list shows a neutral placeholder.
  - 5. Deleting the thumbnail leaves the item intact and the next view regenerates it.
  - 6. A test asserts that the thumbnail object has no plaintext header, no EXIF and no file name.
- **Data:** `vault_thumbnails` (new): `item_id`, `object_key`, `wrapped_key`, `bytes`, `created_at`.
- **API and events:** none.
- **UI:** The list placeholder and the preview.
- **Repo placement:** `packages/core/src/vault/thumbnails.ts` (new).
- **Dependencies:** ENC-190, ENC-077, ENC-168.
- **Acceptance:**
  - [ ] Local generation with a size cap.
  - [ ] A separate encrypted object.
  - [ ] Memory only when decrypted.
  - [ ] Locked returns `locked` with a placeholder.
  - [ ] Deleting a thumbnail is safe.
  - [ ] The metadata test exists.
- **Test plan:** the metadata test in CI, manual script (lock the vault and open the list).
- **Sources:** our design.
- **Baseline:** `[~]` Verified 2026-12-05 at main 02520e002e: code tagged with this id exists in `packages/core/src/private-vault/binary-content.ts`. Not every acceptance box was run, so the boxes are untouched. Earlier note, stale: NOT BUILT: no preview or thumbnail of a vault file. `thumbnail|thumb` over `packages/core/src/private-vault`, `packages/core/src/vault` and `apps/web/src/components/PrivateVaultStudio.tsx`: 0 hits; the 21 hits elsewhere are the marketplace cache and a recent-apps rule. Control: `thumbnailKey` (`packages/core/src/marketplace/offline.ts:60`). Nearest is `DbImageStore` (`apps/web/src/server/storage.ts:67`), which stores the image itself.
- **Arabic and RTL:** The placeholder has no text and the item title is masked while locked.

### ENC-192 Reading text out of an image stays local

- **Parent / sub-features:** children ENC-192.1 (local only), ENC-192.2 (result), ENC-192.3 (opt-in)
- **What it does:** Text recognition on a vault image runs on the device, and the image is never sent to a service for recognition.
- **Rules and edge cases:**
  - 1. Recognition uses a local capability of the platform or a bundled model, and no network call is made during recognition.
  - 2. The recognized text is stored inside the item payload as a searchable field, so search over images works when unlocked (ENC-033).
  - 3. Recognition is opt-in per install and off by default, because it is slow on large images.
  - 4. A failed recognition stores nothing and shows one line, without a retry loop.
  - 5. The recognized text can be deleted from an item while keeping the image, and the delete is immediate.
  - 6. A test asserts that the recognition path performs no network request.
- **Data:** recognized text inside the payload.
- **API and events:** none.
- **UI:** The toggle, the one-line failure and the delete action.
- **Repo placement:** `packages/core/src/vault/ocr.ts` (new).
- **Dependencies:** ENC-191, ENC-033, ENC-162.
- **Acceptance:**
  - [ ] No network call during recognition.
  - [ ] Text is stored in the payload.
  - [ ] Opt-in and off by default.
  - [ ] Failure shows one line and no loop.
  - [ ] Recognized text can be deleted alone.
  - [ ] The no-network test exists.
- **Test plan:** the no-network test in CI, manual script (recognize a fixture image).
- **Sources:** our design.
- **Baseline:** `[~]` Verified 2026-12-05 at main 02520e002e: code tagged with this id exists in `packages/core/src/private-vault/binary-content.ts`. Not every acceptance box was run, so the boxes are untouched. Earlier note, stale: NOT BUILT: nothing reads text out of an image. `\bocr\b|recognizeText|textRecognition` over `packages/core/src` and `apps/web/src`: 0 hits; the wider `ocr` matched 110 lines only because it sits inside words such as "endocrine". Control: `embedKindForName` (`packages/core/src/vault/mime.ts:47`).
- **Arabic and RTL:** The failure line is one Arabic sentence and the toggle label is two words.

### ENC-193 Viewing a binary item

- **Parent / sub-features:** children ENC-193.1 (viewer), ENC-193.2 (unsupported), ENC-193.3 (external open)
- **What it does:** Supported formats open in an in-app viewer from decrypted bytes, and unsupported formats can be saved to the device with a warning.
- **Rules and edge cases:**
  - 1. Supported in the viewer: JPEG, PNG, WebP, PDF and plain text.
  - 2. The viewer receives bytes from memory through a blob URL that is revoked when the viewer closes, and no blob URL is reused.
  - 3. An unsupported format shows the type and size with a save action, and saving writes the file to the device with the name from the payload.
  - 4. The save action carries the one-line warning that the saved copy is outside the vault.
  - 5. A PDF is rendered by the platform viewer, and the app states that the platform may cache a rendered page, since it cannot control that.
  - 6. The viewer closes and clears its blob on lock, on blur beyond the lock delay, and on navigation.
- **Data:** no table.
- **API and events:** none.
- **UI:** The viewer and the save action.
- **Repo placement:** `apps/web/src/app/(app)/vault/`, `packages/core/src/vault/viewer.ts` (new).
- **Dependencies:** ENC-190, ENC-134, ENC-094.
- **Acceptance:**
  - [ ] Five supported formats.
  - [ ] Blob URLs are revoked and not reused.
  - [ ] Unsupported formats show type, size and save.
  - [ ] Saving warns once.
  - [ ] The platform cache limit is stated.
  - [ ] The viewer clears on three events.
- **Test plan:** manual script per format, integration test on the blob revocation.
- **Sources:** our design.
- **Baseline:** `[~]` Verified 2026-12-05 at main 02520e002e: code tagged with this id exists in `packages/core/src/private-vault/binary-content.ts`. Not every acceptance box was run, so the boxes are untouched. Earlier note, stale: NOT BUILT: no viewer component for a vault file; no file under `apps/web/src/components` is named for a vault file or a preview. Nearest is the file route (`apps/web/src/server/handlers/vault/files/[id]/route.ts:15`).
- **Arabic and RTL:** The warning line is Arabic and the file name is as authored.

### ENC-194 Large files in the vault

- **Parent / sub-features:** children ENC-194.1 (cap), ENC-194.2 (split), ENC-194.3 (progress)
- **What it does:** A binary item over the part limit is stored as parts with resumable upload, and the vault refuses files above a stated total cap.
- **Rules and edge cases:**
  - 1. The per-item cap is 25 MB (`proposal`) and the per-vault cap is 500 MB, both stated in settings.
  - 2. A file above the per-item cap is refused with a sentence naming the cap, and no part is written.
  - 3. A file within the cap but above 1 MiB is split into parts, and each part uploads independently with its own hash.
  - 4. An interrupted upload resumes at the first missing part, and the item does not appear in the list until all parts are present.
  - 5. Progress shows parts completed out of total, not a percentage of bytes, so a stalled part is visible.
  - 6. The vault cap is enforced on write, and the settings page shows used and total with the largest items listed.
- **Data:** `vault_items.part_count`, `vault_parts` (new): `item_id`, `index`, `object_key`, `hash`, `bytes`.
- **API and events:** part upload routes.
- **UI:** The progress line and the storage section.
- **Repo placement:** `packages/core/src/vault/parts.ts` (new), `apps/web/src/app/(settings)/storage/`.
- **Dependencies:** ENC-190, ENC-126, ENC-161.
- **Acceptance:**
  - [ ] Two caps are stated.
  - [ ] Over-cap files are refused whole.
  - [ ] Parts upload independently with hashes.
  - [ ] Resume starts at the first missing part.
  - [ ] Progress counts parts.
  - [ ] The storage section lists the largest items.
- **Test plan:** integration test with an interrupted upload, manual script (upload a 20 MB file).
- **Sources:** our design.
- **Baseline:** `[~]` BUILT: chunk framing for transfer - `packages/core/src/local-sync/chunks.ts`, frame contract at 9-16. NOT BUILT: parts of one stored vault file.
- **Arabic and RTL:** Progress shows two numerals with the Arabic part noun.

### ENC-195 Metadata inside the file

- **Parent / sub-features:** children ENC-195.1 (strip), ENC-195.2 (location), ENC-195.3 (statement)
- **What it does:** Metadata that can identify a device or a place is stripped from a stored image before encryption, and the person is told once what was removed.
- **Rules and edge cases:**
  - 1. Stripped from images: GPS coordinates, device make and model, serial numbers, and the original timestamp.
  - 2. Kept: orientation, color profile and the pixel dimensions, since removing them changes how the image looks.
  - 3. Stripping happens on the device before encryption, so the original metadata never leaves the device.
  - 4. The strip action shows one line the first time naming the four removed fields.
  - 5. A PDF keeps its internal metadata, because rewriting a PDF risks breaking it, and the entry says so.
  - 6. A test asserts that a fixture image with GPS data produces a stored payload with no GPS string.
- **Data:** no table.
- **API and events:** none.
- **UI:** The one-time line.
- **Repo placement:** `packages/core/src/vault/metadata.ts` (new).
- **Dependencies:** ENC-190, ENC-168, ENC-164.
- **Acceptance:**
  - [ ] Four fields are stripped.
  - [ ] Three fields are kept.
  - [ ] Stripping is local and before encryption.
  - [ ] The line appears once.
  - [ ] The PDF exception is stated.
  - [ ] The GPS test exists.
- **Test plan:** the GPS test in CI, manual script (add a phone photo).
- **Sources:** our design.
- **Baseline:** `[~]` Verified 2026-12-05 at main 02520e002e: code tagged with this id exists in `packages/core/src/private-vault/binary-content.ts`. Not every acceptance box was run, so the boxes are untouched. Earlier note, stale: NOT BUILT: nothing strips metadata from a file. `exif|stripMetadata|metadataStrip` over both trees: 0. Nearest is `mimeForName` (`packages/core/src/vault/mime.ts:42`), which reads the extension.
- **Arabic and RTL:** The line is one Arabic sentence listing four items.

### ENC-196 Deleting a binary item and its derived data

- **Parent / sub-features:** children ENC-196.1 (targets), ENC-196.2 (order), ENC-196.3 (verify)
- **What it does:** Deleting a binary item shreds its key and removes the parts, the thumbnail, the recognized text and any cached blob together.
- **Rules and edge cases:**
  - 1. Targets: the item payload, each part, the thumbnail object, the thumbnail key, the recognized text, and the local blob cache entry.
  - 2. The item's data key is destroyed first (ENC-039), which makes any remaining ciphertext unreadable even if a delete fails.
  - 3. The delete is recorded as complete only when every target is gone, and a partial delete is retried by a daily job.
  - 4. A part that cannot be deleted after three retries is reported to the person as a residual object, with its size and no content.
  - 5. The local blob cache entry is dropped immediately, even if the server delete is retried.
  - 6. A test asserts that after a delete no part row and no thumbnail row remain for the item.
- **Data:** vault tables, `vault_parts`, `vault_thumbnails`.
- **API and events:** the delete route; audit `vault.item_deleted`.
- **UI:** The delete confirmation naming the derived data.
- **Repo placement:** `packages/core/src/vault/delete.ts` (new).
- **Dependencies:** ENC-039, ENC-191, ENC-194.
- **Acceptance:**
  - [ ] Six targets.
  - [ ] The key is destroyed first.
  - [ ] Completion requires all targets gone.
  - [ ] Residual objects are reported after three retries.
  - [ ] The local cache is dropped immediately.
  - [ ] The no-rows test exists.
- **Test plan:** the no-rows test in CI, manual script (delete an item with a thumbnail and parts).
- **Sources:** our design.
- **Baseline:** `[~]` BUILT: deleting a stored file - `DELETE` (`apps/web/src/server/handlers/vault/files/[id]/route.ts:45`). NOT BUILT: derived data to delete, because none is made (ENC-191).
- **Arabic and RTL:** The confirmation lists the derived data with four Arabic nouns.

### ENC-197 Sharing a binary item is not supported in release 1

- **Parent / sub-features:** children ENC-197.1 (rule), ENC-197.2 (reason), ENC-197.3 (alternative)
- **What it does:** A vault binary item cannot be shared or sent in release 1, and the entry records why so the limit is not discovered as a bug.
- **Rules and edge cases:**
  - 1. The share and send actions are absent on a binary item, and a crafted request is refused with the typed denial.
  - 2. The reason is that the recipient export (ENC-180) and the vault share paths are single-recipient and text shaped in release 1.
  - 3. The supported alternative is to move the file out of the vault into a workspace page and share there, which the dialog offers as a link.
  - 4. Moving out of the vault is a deliberate act with the warning from ENC-117.
  - 5. The limit is listed in the security note so nobody assumes a hidden share path.
  - 6. The refusal is counted in denial telemetry under the action, so demand is visible.
- **Data:** no table.
- **API and events:** the share route refuses binary items.
- **UI:** No share action, and the alternative link in the item menu.
- **Repo placement:** `packages/core/src/vault/items.ts`, `apps/web/src/app/(app)/vault/`.
- **Dependencies:** ENC-037, ENC-117, ENC-180.
- **Acceptance:**
  - [ ] No share action and the request is refused.
  - [ ] The reason is written.
  - [ ] The alternative is offered as a link.
  - [ ] Moving out warns.
  - [ ] The limit is in the note.
  - [ ] Refusals are counted.
- **Test plan:** integration test on the refused route, manual script (open a binary item's menu).
- **Sources:** our design.
- **Baseline:** `[~]` BUILT: the share surface has no binary type - `ChannelContentTypeSchema = ['deck', 'course', 'template']` (`packages/core/src/share-channels/engine.ts:54`). NOT BUILT: a stated refusal for a binary item.
- **Arabic and RTL:** The alternative link label is two Arabic words.

### ENC-198 Importing a file into the vault

- **Parent / sub-features:** children ENC-198.1 (source), ENC-198.2 (checks), ENC-198.3 (failure)
- **What it does:** A file picked from the device is read into memory, checked against the caps, stripped of metadata and encrypted, and nothing is written until all of that succeeds.
- **Rules and edge cases:**
  - 1. The file is read through a file input, and the bytes stay in memory; no temporary file is written.
  - 2. Checks run in order: size against the cap, type against the allowed list, and a decode attempt for images.
  - 3. A file that fails a check produces one sentence naming the check and writes nothing.
  - 4. The allowed types are the five supported viewer formats plus a generic binary type for anything else, so the type never blocks an import by itself.
  - 5. The import writes the payload and the thumbnail in one transaction boundary in the app, and a failure leaves neither.
  - 6. A test asserts that a rejected file leaves no row and no object.
- **Data:** vault tables.
- **API and events:** none.
- **UI:** The file picker and the one-sentence failure.
- **Repo placement:** `packages/core/src/vault/import-file.ts` (new).
- **Dependencies:** ENC-190, ENC-195, ENC-194.
- **Acceptance:**
  - [ ] Bytes stay in memory.
  - [ ] Three checks in order.
  - [ ] One sentence per failure.
  - [ ] The generic type is allowed.
  - [ ] Payload and thumbnail are written together.
  - [ ] The rejected-file test exists.
- **Test plan:** the rejected-file test in CI, manual script (import a file over the cap).
- **Sources:** our design.
- **Baseline:** `[~]` BUILT: importing a file - `POST` (`apps/web/src/server/handlers/vault/files/route.ts:33`), with the stored content type taken from the extension (route note, line 5). NOT BUILT: import that inspects the file.
- **Arabic and RTL:** The failure sentence names the check with one Arabic word and the cap as a numeral.

### ENC-199 A binary item's searchable text

- **Parent / sub-features:** children ENC-199.1 (fields), ENC-199.2 (size), ENC-199.3 (no server index)
- **What it does:** What search can find about a binary item is stated: the title, the file name and recognized text if enabled, and nothing else.
- **Rules and edge cases:**
  - 1. Searchable fields: title, file name, and recognized text when the feature is on.
  - 2. Recognized text is capped at 20,000 characters per item, and the cap is applied at recognition time with a note in the item.
  - 3. The index is local (ENC-111) and no server-side index exists for binary items.
  - 4. A search hit on recognized text shows the item with a snippet, and the snippet is rendered from decrypted text only.
  - 5. Deleting recognized text removes it from the local index on the next index write.
  - 6. A test asserts that a search for a string present only in the image pixels, with recognition off, returns nothing.
- **Data:** local index.
- **API and events:** none.
- **UI:** The snippet in the result row.
- **Repo placement:** `packages/core/src/vault/search.ts`.
- **Dependencies:** ENC-192, ENC-111, ENC-033.
- **Acceptance:**
  - [ ] Three searchable fields.
  - [ ] The 20,000 character cap.
  - [ ] The index is local.
  - [ ] Snippets come from decrypted text.
  - [ ] Deleting text updates the index.
  - [ ] The pixels-only test exists.
- **Test plan:** the pixels-only test in CI, manual script (search for a word in an image).
- **Sources:** our design.
- **Baseline:** `[~]` Verified 2026-12-05 at main 02520e002e: code tagged with this id exists in `packages/core/src/private-vault/binary-content.ts`. Not every acceptance box was run, so the boxes are untouched. Earlier note, stale: NOT BUILT: no searchable text is kept for a vault file. `extractedText|extracted_text` over both trees: 0 for the vault; `searchText` in `packages/core/src/marketplace/catalog.ts:36` and `packages/core/src/pages/shortcut-help.ts:124` are unrelated. Nearest is the file route above.
- **Arabic and RTL:** Snippets follow the recognized text's own direction.
