# 27.139 A secret scanned from a QR code

**Baseline recheck, 2026-12-05, main 02520e002e:** 7 entries in this file moved from `[ ]` to `[~]` or `[x]` after finding code tagged with the entry id. Only the Baseline line changed; acceptance boxes and all other fields are as they were. Entries with no tagged code stay `[ ]`.

**Status:** reachable - `apps/web/src/lib/stt-client.ts` exists and the import graph reaches it; `apps/web/tests/stt-client.test.ts` imports it; not driven in a browser.

A setup code on a screen or a page can be scanned by the camera. These entries say how a scanned secret is read, stored and kept from leaking.

### ENC-1308 The scan stays in memory

- **Parent / sub-features:** children ENC-1309, ENC-1310, ENC-1311, ENC-1315
- **What it does:** The camera reads a code and the bytes go straight into the vault without being saved as a picture.
- **Rules and edge cases:**
  - 1. No frame of the camera is written to disk or to the photo library.
  - 2. The scanner reads in memory and stops at the first valid code.
  - 3. A test asserts that no image file is created during a scan.
  - 4. The preview is not recorded by the screen recorder where the platform allows blocking.
  - 5. The camera stops as soon as a code is read.
  - 6. The limits say that a person nearby can see the screen with the code.
- **Data:** none, since the code is stored encrypted.
- **API and events:** scan completed event with a kind and no content.
- **UI:** The camera view.
- **Repo placement:** `packages/core/src/vault/scan-secret.ts` (new).
- **Dependencies:** ENC-560, ENC-1309, ENC-1310, ENC-1311, ENC-1315
- **Acceptance:**
  - [ ] No frame is saved.
  - [ ] The scanner stops at one code.
  - [ ] The file test exists.
  - [ ] Recording is blocked where allowed.
  - [ ] The camera stops.
  - [ ] The onlooker limit is stated.
- **Test plan:** a file test, a stop test, a copy review.
- **Sources:** our design.
- **Baseline:** `[~]` Verified 2026-12-05 at main 02520e002e: code tagged with this id exists in `packages/core/src/private-vault/scanned-code.ts`. Not every acceptance box was run, so the boxes are untouched. Earlier note, stale: nothing exists: no camera path. The only capture code in the tree is audio (`apps/web/src/lib/stt-client.ts:89`) and no scannable-code library is present (a grep for qrcode and BarcodeDetector returns nothing).
- **Arabic and RTL:** The camera help text is Arabic.

### ENC-1309 Checking what the code is

- **Parent / sub-features:** parent ENC-1308
- **What it does:** The app reads the form of the code before it stores anything and refuses forms it does not know.
- **Rules and edge cases:**
  - 1. Known forms are one time password setup links and a plain secret string.
  - 2. A code that holds a web address to open is shown as text and is never opened.
  - 3. A test asserts that a scanned address is not fetched.
  - 4. A code over 4 KB is refused, our number.
  - 5. The person sees the kind and the issuer name before saving.
  - 6. The limits say that an issuer name inside the code is not proof of the issuer.
- **Data:** a parsed kind and fields.
- **API and events:** scan parsed event.
- **UI:** The confirm screen.
- **Repo placement:** `packages/core/src/vault/scan-secret.ts` (new).
- **Dependencies:** ENC-1308
- **Acceptance:**
  - [ ] Known forms are accepted.
  - [ ] Addresses are never opened.
  - [ ] The test exists.
  - [ ] Large codes are refused.
  - [ ] Kind and issuer are shown.
  - [ ] The issuer limit is stated.
- **Test plan:** a form test, a size test, a copy review.
- **Sources:** our design.
- **Baseline:** `[~]` Verified 2026-12-05 at main 02520e002e: code tagged with this id exists in `packages/core/src/private-vault/scanned-code.ts`. Not every acceptance box was run, so the boxes are untouched. Earlier note, stale: nothing exists: no code form to check.
- **Arabic and RTL:** The screen text is Arabic.

### ENC-1310 Storing the scanned secret

- **Parent / sub-features:** parent ENC-1308
- **What it does:** The secret is encrypted with the vault key and saved as a vault item with the issuer as the title.
- **Rules and edge cases:**
  - 1. The secret is sealed with AES-256-GCM and a fresh nonce.
  - 2. The title is sealed too and the server sees a random item id.
  - 3. A test asserts that the stored record has no plaintext of the secret.
  - 4. A second scan of the same secret asks before it makes a copy.
  - 5. Saving needs the vault to be open.
  - 6. The limits say that the issuer name is data the person typed or scanned and is sealed with the rest.
- **Data:** a sealed item.
- **API and events:** item created event with the id only.
- **UI:** The save button.
- **Repo placement:** `packages/core/src/vault/scan-secret.ts` (new).
- **Dependencies:** ENC-1308, ENC-1309
- **Acceptance:**
  - [ ] The secret is sealed.
  - [ ] The title is sealed.
  - [ ] The plaintext test exists.
  - [ ] A repeat asks first.
  - [ ] The vault must be open.
  - [ ] The title limit is stated.
- **Test plan:** a seal test, a repeat test, a copy review.
- **Sources:** our design.
- **Baseline:** `[~]` Verified 2026-12-05 at main 02520e002e: code tagged with this id exists in `packages/core/src/private-vault/scanned-code.ts`. Not every acceptance box was run, so the boxes are untouched. Earlier note, stale: nothing exists: no vault item created from a scan.
- **Arabic and RTL:** The screen text is Arabic.

### ENC-1311 Reading a code from a screenshot

- **Parent / sub-features:** parent ENC-1308
- **What it does:** A person can pick an image from the library, and the app reads it once and does not keep it.
- **Rules and edge cases:**
  - 1. The picker gives the app one image the person chose.
  - 2. The app reads the code and drops the image bytes.
  - 3. A test asserts that the image is not copied into app storage.
  - 4. The app asks the person to delete the screenshot when the library allows it.
  - 5. A picture with many codes asks which one.
  - 6. The limits say that the screenshot stays in the library until the person deletes it.
- **Data:** none.
- **API and events:** image scan event.
- **UI:** The picker button.
- **Repo placement:** `packages/core/src/vault/scan-secret.ts` (new).
- **Dependencies:** ENC-1308
- **Acceptance:**
  - [ ] One image is chosen.
  - [ ] The image is dropped.
  - [ ] The copy test exists.
  - [ ] The delete ask is made.
  - [ ] Many codes ask which.
  - [ ] The library limit is stated.
- **Test plan:** a picker test, a many test, a copy review.
- **Sources:** our design.
- **Baseline:** `[~]` Verified 2026-12-05 at main 02520e002e: code tagged with this id exists in `packages/core/src/private-vault/scanned-code.ts`. Not every acceptance box was run, so the boxes are untouched. Earlier note, stale: nothing exists: no image picking for a scan.
- **Arabic and RTL:** The screen text is Arabic.

### ENC-1312 Showing a code again later

- **Parent / sub-features:** parent ENC-1308
- **What it does:** A saved secret can be shown again as a code for a new device, and the screen guards against copying.
- **Rules and edge cases:**
  - 1. The person unlocks again before the code is shown.
  - 2. The code is shown for 30 seconds, our number, then hidden.
  - 3. A test asserts that the screen capture is blocked where the platform allows.
  - 4. The act is logged on the device with the time.
  - 5. The code is not placed on the clipboard.
  - 6. The limits say that a camera can photograph the code.
- **Data:** a device log row.
- **API and events:** code shown event.
- **UI:** The show screen.
- **Repo placement:** `packages/core/src/vault/scan-secret.ts` (new).
- **Dependencies:** ENC-1308
- **Acceptance:**
  - [ ] The person unlocks again.
  - [ ] 30 seconds is the limit.
  - [ ] The capture test exists.
  - [ ] The act is logged.
  - [ ] The clipboard is not used.
  - [ ] The camera limit is stated.
- **Test plan:** a time test, a capture test, a copy review.
- **Sources:** our design.
- **Baseline:** `[~]` Verified 2026-12-05 at main 02520e002e: code tagged with this id exists in `packages/core/src/private-vault/scanned-code.ts`. Not every acceptance box was run, so the boxes are untouched. Earlier note, stale: nothing exists: no code shown again for a new device.
- **Arabic and RTL:** The screen text is Arabic.

### ENC-1313 A code that has been used

- **Parent / sub-features:** parent ENC-1308
- **What it does:** A one use code that was scanned once is marked used, and a second scan warns the person.
- **Rules and edge cases:**
  - 1. The mark is local and holds a hash of the code.
  - 2. A second scan shows a warning and offers to stop.
  - 3. A test asserts that the hash is of the sealed bytes and not the plain code.
  - 4. The mark is removed when the item is deleted.
  - 5. The warning never shows the first use time to another person.
  - 6. The limits say that the issuer decides if the code still works.
- **Data:** a hash mark in the sealed index.
- **API and events:** used code warning event.
- **UI:** The warning.
- **Repo placement:** `packages/core/src/vault/scan-secret.ts` (new).
- **Dependencies:** ENC-1308
- **Acceptance:**
  - [ ] The mark is local.
  - [ ] A repeat warns.
  - [ ] The hash test exists.
  - [ ] Delete removes the mark.
  - [ ] The time is private.
  - [ ] The issuer limit is stated.
- **Test plan:** a mark test, a delete test, a copy review.
- **Sources:** our design.
- **Baseline:** `[~]` Verified 2026-12-05 at main 02520e002e: code tagged with this id exists in `packages/core/src/private-vault/scanned-code.ts`. Not every acceptance box was run, so the boxes are untouched. Earlier note, stale: nothing exists: no used mark on a scanned code.
- **Arabic and RTL:** The screen text is Arabic.

### ENC-1314 Scanning on a shared device

- **Parent / sub-features:** parent ENC-1308
- **What it does:** On a shared device the scan screen warns and refuses to save when the vault is in guest mode.
- **Rules and edge cases:**
  - 1. Guest mode is detected from the device profile.
  - 2. The refusal gives a reason and an alternative.
  - 3. A test asserts that no write happens in guest mode.
  - 4. The camera is not started in guest mode.
  - 5. The person can save later from their own profile.
  - 6. The limits say that a device with no profile signal cannot be told apart.
- **Data:** none.
- **API and events:** scan refused event.
- **UI:** The refusal screen.
- **Repo placement:** `packages/core/src/vault/scan-secret.ts` (new).
- **Dependencies:** ENC-1308, ENC-1108
- **Acceptance:**
  - [ ] Guest mode is detected.
  - [ ] A reason is given.
  - [ ] The write test exists.
  - [ ] The camera stays off.
  - [ ] Saving later works.
  - [ ] The signal limit is stated.
- **Test plan:** a guest test, a camera test, a copy review.
- **Sources:** our design.
- **Baseline:** `[~]` Verified 2026-12-05 at main 02520e002e: code tagged with this id exists in `packages/core/src/private-vault/scanned-code.ts`. Not every acceptance box was run, so the boxes are untouched. Earlier note, stale: nothing exists: no guest mode anywhere (a grep for guestMode returns nothing).
- **Arabic and RTL:** The screen text is Arabic.

### ENC-1315 What this cannot promise

- **Parent / sub-features:** parent ENC-1308
- **What it does:** The entries above state their limits plainly in one place.
- **Rules and edge cases:**
  - 1. A scan cannot hide the screen from an onlooker.
  - 2. A scan cannot prove who issued a code.
  - 3. A scan cannot take back a screenshot in the library.
  - 4. A scan cannot see if the issuer still accepts the code.
  - 5. A scan cannot guard against a camera pointed at the shown code.
  - 6. A scan cannot work on a device with no camera.
  - 7. The screen shows this list.
- **Data:** none.
- **API and events:** none.
- **UI:** The settings screen.
- **Repo placement:** `packages/core/src/vault/scan-secret.ts` (new).
- **Dependencies:** ENC-1308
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
