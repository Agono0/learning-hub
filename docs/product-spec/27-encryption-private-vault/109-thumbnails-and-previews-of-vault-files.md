# 27.109 Thumbnails and previews of vault files

**Status:** reachable - `apps/web/src/server/handlers/vault/files/route.ts` exists and the import graph reaches it; `apps/web/tests/storage.test.ts` imports it; not driven in a browser.

A preview is a second copy of a file. These entries say where a preview is kept and how it is protected.

### ENC-1068 A preview is part of the vault

- **Parent / sub-features:** children ENC-1069, ENC-1070, ENC-1071, ENC-1075
- **What it does:** A thumbnail or preview of a vault file is made on the device, encrypted with the item key, and stored with the item.
- **Rules and edge cases:**
  - 1. A preview is never made by the server.
  - 2. A preview is encrypted with the same item key as the file and has its own nonce.
  - 3. A test asserts that no preview is stored in plain form on disk.
  - 4. The preview is at most 256 pixels on the long side, our number.
  - 5. The preview is removed with the file.
  - 6. A file type the device cannot render has a fixed icon and no preview.
  - 7. The limits say that a preview still shows what the file looks like once opened.
- **Data:** an encrypted preview blob beside the file.
- **API and events:** preview made event with no content.
- **UI:** The file tile.
- **Repo placement:** `packages/core/src/vault/thumbs.ts` (new).
- **Dependencies:** ENC-560, ENC-1069, ENC-1070, ENC-1071, ENC-1075
- **Acceptance:**
  - [ ] Previews are made on device.
  - [ ] They use the item key.
  - [ ] The plain file test exists.
  - [ ] The size is capped.
  - [ ] They are removed with the file.
  - [ ] Unknown types get an icon.
  - [ ] The look limit is stated.
- **Test plan:** a disk test, a size test, a copy review.
- **Sources:** our design.
- **Baseline:** `[~]` BUILT: an image is stored and served from the vault - `ImageStore`/`DbImageStore` (`apps/web/src/server/storage.ts:39`, 67) over the files route (`apps/web/src/server/handlers/vault/files/route.ts:22`). NOT BUILT: a preview distinct from the file.
- **Arabic and RTL:** The screen text is Arabic.

### ENC-1069 The platform thumbnail cache

- **Parent / sub-features:** parent ENC-1068
- **What it does:** The app keeps its preview out of the platform's shared thumbnail cache.
- **Rules and edge cases:**
  - 1. The app draws previews itself and does not hand a file to a system previewer.
  - 2. A file opened by the system opens through a private temporary path.
  - 3. A test asserts that no vault file is written to a shared thumbnail folder.
  - 4. A temporary copy is removed when the viewer closes.
  - 5. A crash leaves a copy only in a private folder that is removed at the next start.
  - 6. The limits say that a platform that keeps its own cache cannot be controlled.
- **Data:** none.
- **API and events:** temp copy removed event.
- **UI:** none.
- **Repo placement:** `packages/core/src/vault/thumbs.ts` (new).
- **Dependencies:** ENC-1068
- **Acceptance:**
  - [ ] The app draws its own previews.
  - [ ] Opens use a private path.
  - [ ] The folder test exists.
  - [ ] Copies are removed on close.
  - [ ] Crashes are cleaned at start.
  - [ ] The platform limit is stated.
- **Test plan:** a folder test, a crash test, a copy review.
- **Sources:** our design.
- **Baseline:** `[ ]` NOT BUILT: nothing writes a platform thumbnail cache for the vault. Nearest are `thumbnailKey` (`packages/core/src/marketplace/offline.ts:60`) and the recent-apps rule (`packages/core/src/platform-lock/policy.ts:55`).
- **Arabic and RTL:** The screen text is Arabic.

### ENC-1070 Search by file name and image text

- **Parent / sub-features:** parent ENC-1068
- **What it does:** A vault file's name and text are not indexed by the platform or the server.
- **Rules and edge cases:**
  - 1. The device keeps its own index in encrypted form.
  - 2. The index is built only while the vault is open.
  - 3. A test asserts that locking clears the index key.
  - 4. An image text pass runs only on the device and only if the person turns it on.
  - 5. The text is stored encrypted with the item key.
  - 6. The limits say that a local index grows with the vault.
- **Data:** an encrypted index.
- **API and events:** index built event.
- **UI:** The search box.
- **Repo placement:** `packages/core/src/vault/thumbs.ts` (new).
- **Dependencies:** ENC-1068
- **Acceptance:**
  - [ ] The index is local and encrypted.
  - [ ] It is built when open.
  - [ ] The lock test exists.
  - [ ] Image text is opt in.
  - [ ] The text is encrypted.
  - [ ] The growth limit is stated.
- **Test plan:** an index test, an opt in test, a copy review.
- **Sources:** our design.
- **Baseline:** `[ ]` NOT BUILT: no search over file names or image text. Nearest is `mimeForName` (`packages/core/src/vault/mime.ts:42`).
- **Arabic and RTL:** The screen text is Arabic.

### ENC-1071 Sharing a file with a preview

- **Parent / sub-features:** parent ENC-1068
- **What it does:** A shared vault file carries its preview wrapped to each recipient with the file.
- **Rules and edge cases:**
  - 1. The preview and the file are wrapped to the recipient in one step.
  - 2. A recipient without the key sees an icon.
  - 3. A test asserts that the server cannot read the preview.
  - 4. A removed recipient loses the wrap for both.
  - 5. A preview is regenerated if the file changes.
  - 6. The limits say that a recipient may save the preview.
- **Data:** none new.
- **API and events:** none.
- **UI:** The share dialog.
- **Repo placement:** `packages/core/src/vault/thumbs.ts` (new).
- **Dependencies:** ENC-1068, ENC-1069
- **Acceptance:**
  - [ ] One step wraps both.
  - [ ] No key means an icon.
  - [ ] The server test exists.
  - [ ] Removal drops both.
  - [ ] Edits regenerate previews.
  - [ ] The save limit is stated.
- **Test plan:** a wrap test, a removal test, a copy review.
- **Sources:** our design.
- **Baseline:** `[ ]` NOT BUILT: no sharing of a file with its preview. Nearest is `ChannelContentTypeSchema` (`packages/core/src/share-channels/engine.ts:54`).
- **Arabic and RTL:** The screen text is Arabic.

### ENC-1072 Video and audio previews

- **Parent / sub-features:** parent ENC-1068
- **What it does:** A vault audio or video file has no preview frame by default, and the person can choose a frame.
- **Rules and edge cases:**
  - 1. The default tile shows an icon.
  - 2. A chosen frame is stored encrypted like any preview.
  - 3. A test asserts that no frame is made without a choice.
  - 4. Playback uses a private buffer and is cleared at lock.
  - 5. A file over 2 GB, our number, has no frame choice.
  - 6. The limits say that a frame can show a face.
- **Data:** an optional frame.
- **API and events:** frame chosen event.
- **UI:** The frame picker.
- **Repo placement:** `packages/core/src/vault/thumbs.ts` (new).
- **Dependencies:** ENC-1068
- **Acceptance:**
  - [ ] The default is an icon.
  - [ ] Chosen frames are encrypted.
  - [ ] The test exists.
  - [ ] Buffers clear at lock.
  - [ ] A cap of 2 GB exists.
  - [ ] The face limit is stated.
- **Test plan:** a frame test, a buffer test, a copy review.
- **Sources:** our design.
- **Baseline:** `[~]` BUILT: an embed kind per name - `embedKindForName` (`packages/core/src/vault/mime.ts:47`). NOT BUILT: a video or audio preview surface.
- **Arabic and RTL:** The screen text is Arabic.

### ENC-1073 A preview after the key rotates

- **Parent / sub-features:** parent ENC-1068
- **What it does:** When the item key rotates, previews are re encrypted with it.
- **Rules and edge cases:**
  - 1. A rotation re encrypts the file and the preview together.
  - 2. A preview with an old key is never kept after rotation finishes.
  - 3. A test asserts that no preview opens with the old key afterward.
  - 4. A rotation that stops midway leaves both under the old key.
  - 5. The status of a rotation shows how many previews are left.
  - 6. The limits say that a rotation cannot recall a preview already copied.
- **Data:** a key id on the preview.
- **API and events:** rotation progress event.
- **UI:** The rotation status.
- **Repo placement:** `packages/core/src/vault/thumbs.ts` (new).
- **Dependencies:** ENC-1068
- **Acceptance:**
  - [ ] Both are re encrypted.
  - [ ] Old key previews are removed.
  - [ ] The test exists.
  - [ ] Stopped rotations stay on the old key.
  - [ ] The status shows counts.
  - [ ] The copy limit is stated.
- **Test plan:** a rotation test, a stop test, a copy review.
- **Sources:** our design.
- **Baseline:** `[ ]` NOT BUILT: nothing re-derives a preview after a key change. Nearest is `rotateRecoveryKey` (`packages/core/src/private-vault/key-ring.ts:324`).
- **Arabic and RTL:** The screen text is Arabic.

### ENC-1074 Previews in backups and exports

- **Parent / sub-features:** parent ENC-1068
- **What it does:** Backups hold previews only in encrypted form, and an export to plain form has them off by default.
- **Rules and edge cases:**
  - 1. A backup copies the encrypted preview blob.
  - 2. A plain export leaves out previews unless the person adds them.
  - 3. A test asserts that a default plain export has no preview.
  - 4. A preview in an export is labelled with its source file.
  - 5. A recipient of a plain export has no key and no control.
  - 6. The limits say that a plain export is outside the vault.
- **Data:** none.
- **API and events:** export previews event.
- **UI:** The export options.
- **Repo placement:** `packages/core/src/vault/thumbs.ts` (new).
- **Dependencies:** ENC-1068
- **Acceptance:**
  - [ ] Backups hold encrypted previews.
  - [ ] Plain exports omit them.
  - [ ] The test exists.
  - [ ] Previews are labelled.
  - [ ] The plain limit is stated.
- **Test plan:** a backup test, an export test, a copy review.
- **Sources:** our design.
- **Baseline:** `[~]` BUILT: the backup knows which tables never leave the device - `DEVICE_LOCAL_TABLES` (`packages/db/src/backup.ts:89`). NOT BUILT: previews in an export, because no preview exists.
- **Arabic and RTL:** The screen text is Arabic.

### ENC-1075 What this cannot promise

- **Parent / sub-features:** parent ENC-1068
- **What it does:** The entries above state their limits plainly in one place.
- **Rules and edge cases:**
  - 1. A preview cannot be smaller than the information it shows.
  - 2. A preview cannot hide a face from a person who opens it.
  - 3. A preview cannot control the platform's cache.
  - 4. A preview cannot be recalled from a recipient.
  - 5. A preview cannot be exact in the index of a lost device.
  - 6. A preview cannot protect a file after a plain export.
  - 7. The screen shows this list.
- **Data:** none.
- **API and events:** none.
- **UI:** The settings screen.
- **Repo placement:** `packages/core/src/vault/thumbs.ts` (new).
- **Dependencies:** ENC-1068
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
- **Baseline:** `[ ]` NOT BUILT: no statement of what a preview cannot promise. Nearest is `AT_REST_LIMITS` (`packages/core/src/private-vault/at-rest.ts:198`).
- **Arabic and RTL:** The limits text is Arabic.
