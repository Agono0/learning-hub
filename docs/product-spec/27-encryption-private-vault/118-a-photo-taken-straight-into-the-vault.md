# 27.118 A photo taken straight into the vault

**Baseline recheck, 2026-12-05, main 02520e002e:** 6 entries in this file moved from `[ ]` to `[~]` or `[x]` after finding code tagged with the entry id. Only the Baseline line changed; acceptance boxes and all other fields are as they were. Entries with no tagged code stay `[ ]`.

**Status:** reachable - `apps/web/src/lib/stt-client.ts` exists and the import graph reaches it; `apps/web/tests/stt-client.test.ts` imports it; not driven in a browser.

A photo taken for the vault should not pass through the camera roll. These entries say how it is kept out.

### ENC-1140 The photo goes to the vault and not the camera roll

- **Parent / sub-features:** children ENC-1141, ENC-1142, ENC-1143, ENC-1147
- **What it does:** A photo taken from the vault camera is encrypted in memory and never written to the platform photo library.
- **Rules and edge cases:**
  - 1. The camera view is the app's own and not the system picker where the platform allows.
  - 2. The frame is encrypted before it is written.
  - 3. A test asserts that no image file reaches the shared photo folder.
  - 4. A failed write leaves no partial plain file.
  - 5. The photo gets its own item key.
  - 6. The vault must be open to start the camera.
  - 7. The limits say that the platform may keep a preview of the camera session.
- **Data:** an encrypted image blob.
- **API and events:** photo captured event.
- **UI:** The camera view.
- **Repo placement:** `packages/core/src/vault/capture.ts` (new).
- **Dependencies:** ENC-560, ENC-1141, ENC-1142, ENC-1143, ENC-1147
- **Acceptance:**
  - [ ] The camera is the app's own.
  - [ ] Frames are encrypted first.
  - [ ] The folder test exists.
  - [ ] Failures leave no plain file.
  - [ ] The photo has a key.
  - [ ] The vault is open.
  - [ ] The preview limit is stated.
- **Test plan:** a folder test, a failure test, a copy review.
- **Sources:** our design.
- **Baseline:** `[~]` the vault has an attachment route but no camera: `apps/web/src/server/handlers/vault/files/[id]/route.ts:15` serves a stored file with `nosniff` and a sandboxing CSP, and the bytes come from the workspace file store as they are, unencrypted. The only capture code in the tree is audio (`apps/web/src/lib/stt-client.ts:89`). The entry adds an in-memory camera path that never writes to the photo library. `packages/core/src/vault/capture.ts` is absent.
- **Arabic and RTL:** The screen text is Arabic.

### ENC-1141 Metadata removed on capture

- **Parent / sub-features:** parent ENC-1140
- **What it does:** The stored photo drops location, device, and exact time, and keeps size and a rounded time.
- **Rules and edge cases:**
  - 1. Location is dropped by default.
  - 2. Orientation is applied and not stored as a tag.
  - 3. A test asserts that no location field remains.
  - 4. A person can keep the location for one photo.
  - 5. The time is rounded to the minute.
  - 6. The limits say that the picture itself can show a place.
- **Data:** a small field set.
- **API and events:** none.
- **UI:** The details sheet.
- **Repo placement:** `packages/core/src/vault/capture.ts` (new).
- **Dependencies:** ENC-1140
- **Acceptance:**
  - [ ] Location is dropped.
  - [ ] Orientation is applied.
  - [ ] The test exists.
  - [ ] A person can keep it.
  - [ ] Time is rounded.
  - [ ] The picture limit is stated.
- **Test plan:** a field test, a keep test, a copy review.
- **Sources:** our design.
- **Baseline:** `[~]` Verified 2026-12-05 at main 02520e002e: code tagged with this id exists in `packages/core/src/private-vault/capture.ts`. Not every acceptance box was run, so the boxes are untouched. Earlier note, stale: nothing exists: no image metadata handling anywhere in `apps/web/src` or `packages/core/src` (a grep for exif, createImageBitmap and Tesseract returns nothing outside the audio client).
- **Arabic and RTL:** The screen text is Arabic.

### ENC-1142 Documents scanned into the vault

- **Parent / sub-features:** parent ENC-1140
- **What it does:** A scan can be several pages and is stored as one item with ordered pages.
- **Rules and edge cases:**
  - 1. Each page is an encrypted blob.
  - 2. The page order is part of the item.
  - 3. A test asserts that the pages decrypt only with the item key.
  - 4. Edge detection runs on the device.
  - 5. A scan can be exported as a PDF only with the export confirm.
  - 6. The limits say that edge detection can fail.
- **Data:** a page list.
- **API and events:** scan saved event.
- **UI:** The scan view.
- **Repo placement:** `packages/core/src/vault/capture.ts` (new).
- **Dependencies:** ENC-1140
- **Acceptance:**
  - [ ] Pages are encrypted.
  - [ ] Order is stored.
  - [ ] The test exists.
  - [ ] Detection is local.
  - [ ] Export needs a confirm.
  - [ ] The failure limit is stated.
- **Test plan:** a page test, a detect test, a copy review.
- **Sources:** our design.
- **Baseline:** `[~]` Verified 2026-12-05 at main 02520e002e: code tagged with this id exists in `packages/core/src/private-vault/capture.ts`. Not every acceptance box was run, so the boxes are untouched. Earlier note, stale: nothing exists: no multi-page scan item.
- **Arabic and RTL:** The screen text is Arabic.

### ENC-1143 Text found in a photo

- **Parent / sub-features:** parent ENC-1140
- **What it does:** Text recognition is done on the device and stored encrypted, and is off by default.
- **Rules and edge cases:**
  - 1. Recognition is opt in per item.
  - 2. No image leaves the device.
  - 3. A test asserts that no network call carries an image.
  - 4. The text is a field with the mask rule.
  - 5. The person can delete the text and keep the photo.
  - 6. The limits say that recognised text can be wrong.
- **Data:** an encrypted text field.
- **API and events:** text found event.
- **UI:** The switch.
- **Repo placement:** `packages/core/src/vault/capture.ts` (new).
- **Dependencies:** ENC-1140
- **Acceptance:**
  - [ ] Recognition is opt in.
  - [ ] Images stay local.
  - [ ] The test exists.
  - [ ] The mask rule applies.
  - [ ] The text can be deleted.
  - [ ] The wrong limit is stated.
- **Test plan:** a network test, a delete test, a copy review.
- **Sources:** our design.
- **Baseline:** `[~]` Verified 2026-12-05 at main 02520e002e: code tagged with this id exists in `packages/core/src/private-vault/capture.ts`. Not every acceptance box was run, so the boxes are untouched. Earlier note, stale: nothing exists: no text recognition in the tree.
- **Arabic and RTL:** Recognition supports Arabic script.

### ENC-1144 Faces and people

- **Parent / sub-features:** parent ENC-1140
- **What it does:** The vault does not group photos by face.
- **Rules and edge cases:**
  - 1. No face model runs on vault photos.
  - 2. A person can tag a photo by hand.
  - 3. A test asserts that no face model is called.
  - 4. Tags are stored encrypted with the item.
  - 5. A workspace cannot turn on face grouping for vault photos.
  - 6. The limits say that a person can still be seen in a picture.
- **Data:** encrypted tags.
- **API and events:** none.
- **UI:** The tag field.
- **Repo placement:** `packages/core/src/vault/capture.ts` (new).
- **Dependencies:** ENC-1140
- **Acceptance:**
  - [ ] No face model runs.
  - [ ] Tags are manual.
  - [ ] The test exists.
  - [ ] Tags are encrypted.
  - [ ] Workspaces cannot turn it on.
  - [ ] The seen limit is stated.
- **Test plan:** a model test, a tag test, a copy review.
- **Sources:** our design.
- **Baseline:** `[~]` Verified 2026-12-05 at main 02520e002e: code tagged with this id exists in `packages/core/src/private-vault/capture.ts`. Not every acceptance box was run, so the boxes are untouched. Earlier note, stale: nothing exists: no face grouping.
- **Arabic and RTL:** The screen text is Arabic.

### ENC-1145 Deleting the original

- **Parent / sub-features:** parent ENC-1140
- **What it does:** If a person shot a photo outside the vault and moves it in, the app offers to delete the original and explains what that does not do.
- **Rules and edge cases:**
  - 1. Moving in reads the photo and writes ciphertext.
  - 2. The app asks to delete the original and the platform may ask too.
  - 3. A test asserts that the move does not delete without the ask.
  - 4. The explanation says that a recently deleted folder may hold it.
  - 5. The app does not claim the original is gone.
  - 6. The limits say that the platform cloud may have a copy.
- **Data:** none.
- **API and events:** original delete asked event.
- **UI:** The delete ask.
- **Repo placement:** `packages/core/src/vault/capture.ts` (new).
- **Dependencies:** ENC-1140
- **Acceptance:**
  - [ ] Moving writes ciphertext.
  - [ ] Deleting needs an ask.
  - [ ] The test exists.
  - [ ] The folder note is shown.
  - [ ] No false claim is made.
  - [ ] The cloud limit is stated.
- **Test plan:** a move test, an ask test, a copy review.
- **Sources:** our design.
- **Baseline:** `[~]` Verified 2026-12-05 at main 02520e002e: code tagged with this id exists in `packages/core/src/private-vault/capture.ts`. Not every acceptance box was run, so the boxes are untouched. Earlier note, stale: nothing exists: no move-in flow and no original-deletion prompt.
- **Arabic and RTL:** The screen text is Arabic.

### ENC-1146 Sharing a photo

- **Parent / sub-features:** parent ENC-1140
- **What it does:** A photo is shared as a wrap and the recipient sees it in the app and not in their library.
- **Rules and edge cases:**
  - 1. The recipient app shows the photo in its own viewer.
  - 2. Saving to the library needs a confirm in the recipient's app.
  - 3. A test asserts that a share never writes to a library on its own.
  - 4. A share can be set view only in the app and the limits say that a screenshot is still possible.
  - 5. Ending a share removes the wrap.
  - 6. The limits say that a saved photo is outside the vault.
- **Data:** a wrap per recipient.
- **API and events:** photo shared event.
- **UI:** The viewer.
- **Repo placement:** `packages/core/src/vault/capture.ts` (new).
- **Dependencies:** ENC-1140, ENC-1141
- **Acceptance:**
  - [ ] The viewer is the app's own.
  - [ ] Saving needs a confirm.
  - [ ] The test exists.
  - [ ] View only is stated honestly.
  - [ ] Ending removes the wrap.
  - [ ] The saved limit is stated.
- **Test plan:** a library test, a share test, a copy review.
- **Sources:** our design.
- **Baseline:** `[~]` Verified 2026-12-05 at main 02520e002e: code tagged with this id exists in `packages/core/src/private-vault/capture.ts`. Not every acceptance box was run, so the boxes are untouched. Earlier note, stale: nothing exists: no photo sharing.
- **Arabic and RTL:** The screen text is Arabic.

### ENC-1147 What this cannot promise

- **Parent / sub-features:** parent ENC-1140
- **What it does:** The entries above state their limits plainly in one place.
- **Rules and edge cases:**
  - 1. A photo cannot hide what the picture shows.
  - 2. A photo cannot be gone from the platform's recent deletes.
  - 3. A photo cannot stop a screenshot.
  - 4. A photo cannot stop a saved copy.
  - 5. A photo cannot make text recognition right.
  - 6. A photo cannot control a cloud backup of the original.
  - 7. The screen shows this list.
- **Data:** none.
- **API and events:** none.
- **UI:** The settings screen.
- **Repo placement:** `packages/core/src/vault/capture.ts` (new).
- **Dependencies:** ENC-1140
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
