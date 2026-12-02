# 27.96 A file held in the vault

A vault holds a document, not only text. These entries say how a file is protected and what a download means.

### ENC-950 A file is encrypted like the rest of the payload

- **Parent / sub-features:** children ENC-951 (file), ENC-955 (download), ENC-959 (limits)
- **What it does:** A file's bytes are encrypted under the vault key before they leave the device, and the server stores ciphertext with a size and a type it cannot read.
- **Rules and edge cases:**
  - 1. The file is encrypted with the vault key and a per file nonce, per the envelope rule (ENC-560).
  - 2. The stored record holds the ciphertext, its length, and an encrypted name and type, and no plain name.
  - 3. A test asserts that the stored record holds no plain file name.
  - 4. The file's size is visible to the server, since storage needs it, and the help says so.
  - 5. The file's type is inside the encrypted header, so a preview needs the key.
  - 6. A file is written in chunks with a stated maximum, so a large file does not need one buffer (ENC-951).
  - 7. The limits say that a file's size and the times of its writes are visible to the server.
- **Data:** the file record.
- **API and events:** the file stored event.
- **UI:** The file list.
- **Repo placement:** `packages/core/src/vault/files.ts` (new).
- **Dependencies:** ENC-560, ENC-951, ENC-700.
- **Acceptance:**
  - [ ] Files are encrypted under the vault key.
  - [ ] No plain name is stored.
  - [ ] The name test exists.
  - [ ] The size is visible and stated.
  - [ ] The type is inside the header.
  - [ ] Chunked writes apply.
  - [ ] The size visibility limit is stated.
- **Test plan:** a storage scan test, a chunk test, a copy review.
- **Sources:** our design.
- **Baseline:** `[~]` a vault file route and store exist: `GET`, `DELETE` and `PATCH` at `apps/web/src/server/handlers/vault/files/[id]/route.ts:15`, 45, 56, over `ImageStore` (`apps/web/src/server/storage.ts:39`) with `DbImageStore` (67), `NodeFsImageStore` (94), `getImageStore` (131) and `setImageStore` (136). Nothing in that route reaches the crypto module, so a stored file is not encrypted like the payload.
- **Arabic and RTL:** The file list is Arabic.

### ENC-951 A file that is too large

- **Parent / sub-features:** parent ENC-950
- **What it does:** A file above the stated maximum is refused before any upload, and the limit is shown with the file's size.
- **Rules and edge cases:**
  - 1. The maximum is twenty five megabytes per file, which is our number.
  - 2. The refusal names the file's size and the maximum.
  - 3. A test asserts that a large file is refused before a chunk is sent.
  - 4. The refusal is per file, so a person can add the rest of a selection.
  - 5. A workspace can lower the maximum, and the lower limit is the one shown (PRM-580).
  - 6. The maximum is stated on the item's file section before a person picks a file.
  - 7. The limits say that a large document needs another channel, and the product does not offer one.
- **Data:** none new.
- **API and events:** none.
- **UI:** The refusal and the stated maximum.
- **Repo placement:** `packages/core/src/vault/files.ts` (new).
- **Dependencies:** ENC-950, PRM-580, ENC-952.
- **Acceptance:**
  - [ ] Twenty five megabytes is stated.
  - [ ] The refusal names both numbers.
  - [ ] The pre upload test exists.
  - [ ] The refusal is per file.
  - [ ] A workspace limit applies.
  - [ ] The maximum is shown first.
  - [ ] The other channel limit is stated.
- **Test plan:** a size test, a workspace limit test, a copy review.
- **Sources:** our design.
- **Baseline:** `[ ]` nothing exists: no size limit for a vault file. The nearest bounds are for HTML (`MAX_ARTICLE_HTML_CHARS`, `packages/core/src/html-scan.ts:23`), not for a stored file.
- **Arabic and RTL:** The refusal is Arabic.

### ENC-952 A file whose type the product cannot show

- **Parent / sub-features:** parent ENC-950
- **What it does:** A file whose type the product cannot render is offered as a download, and the item says that a download leaves the vault.
- **Rules and edge cases:**
  - 1. The product renders images, plain text, and PDF, and offers everything else as a download.
  - 2. The download action states that the file leaves the vault's protection.
  - 3. A test asserts that an unknown type offers a download and no preview.
  - 4. The preview is rendered from the decrypted bytes in the client, and nothing is sent to a rendering service.
  - 5. The type comes from the encrypted header and not from the file name, since a name can lie.
  - 6. A file with a type that does not match its bytes is shown as unknown and offered as a download.
  - 7. The limits say that a downloaded file is an ordinary file on the disk, and the product cannot protect it there.
- **Data:** none new.
- **API and events:** none.
- **UI:** The download action and its line.
- **Repo placement:** `packages/core/src/vault/files.ts` (new).
- **Dependencies:** ENC-950, ENC-955, ENC-700.
- **Acceptance:**
  - [ ] Three types render.
  - [ ] The download line appears.
  - [ ] The unknown type test exists.
  - [ ] Preview is local.
  - [ ] The type comes from the header.
  - [ ] A mismatch is treated as unknown.
  - [ ] The disk limit is stated.
- **Test plan:** a type test, a preview test, a copy review.
- **Sources:** our design.
- **Baseline:** `[ ]` nothing exists: no type the product cannot show. The nearest piece is `StoredImage` (`apps/web/src/server/storage.ts:33`), which types an image and nothing else.
- **Arabic and RTL:** The line is Arabic.

### ENC-953 A file with metadata inside it

- **Parent / sub-features:** parent ENC-950
- **What it does:** The product does not strip metadata from a file, and the item says that a photo or a document can carry a name, a place, or an author.
- **Rules and edge cases:**
  - 1. The file is stored as it is, since rewriting a file can corrupt it and stripping is not always safe.
  - 2. The item shows one line saying that a file can carry its own metadata.
  - 3. A test asserts that the stored bytes equal the uploaded bytes.
  - 4. The help names the common cases: a photo's location, a document's author, a spreadsheet's last editor.
  - 5. The product does not offer a strip action, since a stripped file may break a signature or a form.
  - 6. The person can strip a file outside the product before adding it, and the help says so.
  - 7. The limits say that metadata inside a file is invisible to the product's own encryption story, and the help is the whole answer.
- **Data:** none new.
- **API and events:** none.
- **UI:** The line.
- **Repo placement:** `packages/core/src/vault/files.ts` (new).
- **Dependencies:** ENC-950, ENC-951, ENC-700.
- **Acceptance:**
  - [ ] Files are stored unchanged.
  - [ ] The line appears.
  - [ ] The byte equality test exists.
  - [ ] Three cases are named.
  - [ ] No strip action exists.
  - [ ] The outside strip path is named.
  - [ ] The metadata limit is stated.
- **Test plan:** a byte test, a copy review, a render test.
- **Sources:** our design.
- **Baseline:** `[ ]` nothing exists: metadata inside a file is not read or stripped. `NodeFsImageStore` (`apps/web/src/server/storage.ts:94`) writes the bytes it is given.
- **Arabic and RTL:** The line is Arabic.

### ENC-954 A file that a person replaces

- **Parent / sub-features:** parent ENC-950
- **What it does:** Replacing a file keeps the item and adds a version, and the old bytes are kept for the item's own history.
- **Rules and edge cases:**
  - 1. The replacement adds a version with the new ciphertext and its own nonce.
  - 2. The old version stays readable to people with access, since an item's history is the item's.
  - 3. A test asserts that a replaced file keeps two versions.
  - 4. The version list shows each version's size and time and no plain name.
  - 5. A person can remove an old version, and that removal is a delete of ciphertext (ENC-920).
  - 6. The item's version increments, so a conflict check sees the replacement (ENC-873).
  - 7. The limits say that a replaced file's old version is still in the vault, and the version list is how a person removes it.
- **Data:** the file versions.
- **API and events:** the file replaced event.
- **UI:** The version list.
- **Repo placement:** `packages/core/src/vault/files.ts` (new).
- **Dependencies:** ENC-950, ENC-920, ENC-873.
- **Acceptance:**
  - [ ] A version is added.
  - [ ] Old versions stay readable.
  - [ ] The two version test exists.
  - [ ] Sizes and times are shown.
  - [ ] Old versions can be removed.
  - [ ] The item version moves.
  - [ ] The old bytes limit is stated.
- **Test plan:** a version test, a removal test, a copy review.
- **Sources:** our design.
- **Baseline:** `[~]` replacement exists: `PATCH` (`apps/web/src/server/handlers/vault/files/[id]/route.ts:56`) replaces a stored file. Nothing records what the previous bytes were.
- **Arabic and RTL:** The list is Arabic.

### ENC-955 What a download leaves behind

- **Parent / sub-features:** parent ENC-950
- **What it does:** A download writes a plain file to the device, and the item names that fact before the download and records it as an event.
- **Rules and edge cases:**
  - 1. The download action shows one line saying the file will be unprotected on the device.
  - 2. The download is recorded as an event with the item and the time and no content.
  - 3. A test asserts that a download writes a plain file.
  - 4. The product does not keep a copy in its own storage, per the storage rule (ENC-884).
  - 5. The file's name on the device is the item's own name, and the help says to rename it if the name matters.
  - 6. The download of a file on a shared device shows the shared setting line first (ENC-881).
  - 7. The limits say that a downloaded file is out of the vault's reach, and the event is the only trace.
- **Data:** the download event.
- **API and events:** the file downloaded event.
- **UI:** The download line.
- **Repo placement:** `packages/core/src/vault/files.ts` (new).
- **Dependencies:** ENC-950, ENC-884, ENC-881.
- **Acceptance:**
  - [ ] The line appears before the download.
  - [ ] The event is recorded.
  - [ ] The plain file test exists.
  - [ ] No product copy is kept.
  - [ ] The name rule is stated.
  - [ ] The shared device line comes first.
  - [ ] The out of reach limit is stated.
- **Test plan:** a download test, an event test, a copy review.
- **Sources:** our design.
- **Baseline:** `[ ]` nothing exists: no statement of what a download leaves on a device. The nearest piece is `GET` (`apps/web/src/server/handlers/vault/files/[id]/route.ts:15`), which serves the bytes.
- **Arabic and RTL:** The line is Arabic.

### ENC-956 A file that a person shares outside the workspace

- **Parent / sub-features:** parent ENC-950
- **What it does:** A file cannot be shared by a link that bypasses the item's grants, and the item's share rules apply to the file.
- **Rules and edge cases:**
  - 1. The file has no separate share control, and the item's grants govern it.
  - 2. A share link, where the item offers one, covers the item and its files together (ENC-560).
  - 3. A test asserts that a file has no share action of its own.
  - 4. A person who can read the item can download the file, and the download line applies (ENC-955).
  - 5. A link that expires takes the file with it, since the link is the grant.
  - 6. A guest with an item grant can download the file, per the guest rule (PRM-801).
  - 7. The limits say that a downloaded file can be passed on by hand, and no grant can reach it.
- **Data:** none new.
- **API and events:** none.
- **UI:** The item's share controls.
- **Repo placement:** `packages/core/src/vault/files.ts` (new).
- **Dependencies:** ENC-950, ENC-560, PRM-801.
- **Acceptance:**
  - [ ] No separate file share exists.
  - [ ] A link covers files.
  - [ ] The absent control test exists.
  - [ ] The download line applies.
  - [ ] An expired link takes the file.
  - [ ] Guests can download with a grant.
  - [ ] The by hand limit is stated.
- **Test plan:** an absent control test, a link test, a copy review.
- **Sources:** our design.
- **Baseline:** `[ ]` nothing exists: a vault file cannot be shared outside the workspace. The nearest piece is the share link (`buildShareLink`, `packages/core/src/share-channels/links.ts:67`), which carries decks and courses.
- **Arabic and RTL:** The controls are Arabic.

### ENC-957 A file that fails its integrity check

- **Parent / sub-features:** parent ENC-950
- **What it does:** Each chunk carries a tag, and a chunk that fails is refused and reported rather than shown as a corrupt file.
- **Rules and edge cases:**
  - 1. Each chunk is authenticated under the vault key, per the envelope rule (ENC-560).
  - 2. A failed chunk stops the read and names the file and the chunk's position.
  - 3. A test asserts that a corrupted chunk is refused.
  - 4. The report offers a retry, which re-reads the chunks from the server.
  - 5. A file that fails twice is marked as damaged on the item, and the person can remove it (ENC-954).
  - 6. The product does not show a partial file, since a partial file is a wrong file.
  - 7. The limits say that a damaged ciphertext chunk cannot be repaired, and the item's history may hold an earlier version.
- **Data:** the damage mark.
- **API and events:** the file damaged event.
- **UI:** The report.
- **Repo placement:** `packages/core/src/vault/files.ts` (new).
- **Dependencies:** ENC-950, ENC-560, ENC-954.
- **Acceptance:**
  - [ ] Chunks are authenticated.
  - [ ] A failure names the file and position.
  - [ ] The corruption test exists.
  - [ ] A retry is offered.
  - [ ] Two failures mark the file.
  - [ ] No partial file is shown.
  - [ ] The repair limit is stated.
- **Test plan:** a corruption test, a retry test, a copy review.
- **Sources:** our design.
- **Baseline:** `[ ]` nothing exists: no integrity check over a stored file. The nearest piece is `computeEnvelopeChecksum` (`packages/core/src/share/index.ts:46`), which checks a share envelope.
- **Arabic and RTL:** The report is Arabic.

### ENC-958 A file in an item that is deleted

- **Parent / sub-features:** parent ENC-950; children ENC-920
- **What it does:** Deleting an item takes its files to the trash with it, and emptying the trash removes the ciphertext.
- **Rules and edge cases:**
  - 1. The delete writes tombstones for the item and each of its files.
  - 2. A restore from the trash brings the files back with their versions (ENC-922).
  - 3. A test asserts that a restore brings a file back.
  - 4. Emptying the trash removes the file ciphertext, per the delete rule (ENC-920).
  - 5. A file version removed before the item's delete stays removed, since it was already gone.
  - 6. The item's file count is shown on the delete confirmation, so a person knows what goes.
  - 7. The limits say that a file's ciphertext can live in a backup the product does not control, and the delete cannot reach it.
- **Data:** none new.
- **API and events:** none.
- **UI:** The confirmation's file count.
- **Repo placement:** `packages/core/src/vault/files.ts` (new).
- **Dependencies:** ENC-950, ENC-920, ENC-922.
- **Acceptance:**
  - [ ] Files get tombstones.
  - [ ] A restore brings files back.
  - [ ] The restore test exists.
  - [ ] Emptying removes the ciphertext.
  - [ ] Earlier removals stay.
  - [ ] The count is shown.
  - [ ] The backup limit is stated.
- **Test plan:** a delete test, a restore test, a copy review.
- **Sources:** our design.
- **Baseline:** `[~]` deletion exists: `DELETE` (`apps/web/src/server/handlers/vault/files/[id]/route.ts:45`) removes a stored file. Nothing ties it to the item that referenced it.
- **Arabic and RTL:** The confirmation is Arabic.

### ENC-959 What a file in the vault cannot promise

- **Parent / sub-features:** parent ENC-950
- **What it does:** The limits are stated, because a vault file feels protected wherever it goes.
- **Rules and edge cases:**
  - 1. It cannot protect a downloaded file on a device.
  - 2. It cannot strip or hide the metadata inside a file.
  - 3. It cannot keep the file's size and write times from the server.
  - 4. It cannot repair a damaged ciphertext chunk.
  - 5. It cannot reach a copy in a backup the product does not control.
  - 6. It cannot preview every type, and an unknown type is a download.
  - 7. Nothing here weakens a permission check, and a conflict between a convenient preview and a security rule resolves for the security rule with a recorded decision.
- **Data:** none.
- **API and events:** none.
- **UI:** The limits text in the file help.
- **Repo placement:** `packages/core/src/vault/files.ts` (new).
- **Dependencies:** ENC-950, ENC-955, ENC-953.
- **Acceptance:**
  - [ ] The download limit is stated.
  - [ ] The metadata limit is stated.
  - [ ] The size limit is stated.
  - [ ] The repair limit is stated.
  - [ ] The backup limit is stated.
  - [ ] The preview limit is stated.
  - [ ] Security wins with a recorded decision.
- **Test plan:** a copy review of the limits text, a help render test.
- **Sources:** our design.
- **Baseline:** `[ ]` nothing exists: no limits statement for a stored file. The nearest pieces are `ImageStore` (`apps/web/src/server/storage.ts:39`) and `getImageStore` (131).
- **Arabic and RTL:** Each limit is its own Arabic sentence so the list survives translation in order.
