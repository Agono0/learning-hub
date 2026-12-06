# 27.128 One time codes kept in the vault

**Baseline recheck, 2026-12-05, main 02520e002e:** 6 entries in this file moved from `[ ]` to `[~]` or `[x]` after finding code tagged with the entry id. Only the Baseline line changed; acceptance boxes and all other fields are as they were. Entries with no tagged code stay `[ ]`.

A vault can hold the seed for a time based code. These entries say how the seed is kept and how a code is shown.

### ENC-1220 A seed is a secret field

- **Parent / sub-features:** children ENC-1221, ENC-1222, ENC-1223, ENC-1227
- **What it does:** A code seed is stored as a secret field in an item, and codes are computed on the device when asked.
- **Rules and edge cases:**
  - 1. A code is made from the seed and the time with a standard algorithm and a 30 second step.
  - 2. The seed is never shown after saving unless revealed.
  - 3. A test asserts that the same seed and time give the known test code.
  - 4. A code is shown with a countdown.
  - 5. A code is not logged and not copied automatically.
  - 6. The device clock is checked against server time when online.
  - 7. The limits say that a seed and its password in one vault share one failure.
- **Data:** an encrypted seed field.
- **API and events:** code shown event with no code.
- **UI:** The code view.
- **Repo placement:** `packages/core/src/vault/codes.ts` (new).
- **Dependencies:** ENC-560, ENC-1221, ENC-1222, ENC-1223, ENC-1227
- **Acceptance:**
  - [ ] Codes use a standard step.
  - [ ] The seed is hidden.
  - [ ] The vector test exists.
  - [ ] A countdown shows.
  - [ ] Nothing is logged.
  - [ ] The clock is checked.
  - [ ] The one failure limit is stated.
- **Test plan:** a vector test, a clock test, a copy review.
- **Sources:** our design.
- **Baseline:** `[~]` Verified 2026-12-05 at main 02520e002e: code tagged with this id exists in `packages/core/src/private-vault/one-time-codes.ts`. Not every acceptance box was run, so the boxes are untouched. Earlier note, stale: nothing exists: no code seed and no code computation. The nearest pieces are the authenticator surface named per platform (`packages/core/src/platform-passkeys/index.ts:12`) and the Crockford base32 key format (`packages/core/src/private-vault/recovery-key.ts:12`); neither computes a code.
- **Arabic and RTL:** The screen text is Arabic.

### ENC-1221 Clock errors

- **Parent / sub-features:** parent ENC-1220
- **What it does:** If the device clock is off by more than 20 seconds, the vault warns and shows the likely cause.
- **Rules and edge cases:**
  - 1. The check uses a server time header when online.
  - 2. The warning offers the settings link.
  - 3. A test asserts that a 30 second offset shows a warning.
  - 4. An offline device cannot check and says so.
  - 5. The vault does not change the clock.
  - 6. The limits say that a warning can be wrong if the server time is wrong.
- **Data:** none.
- **API and events:** clock warning event.
- **UI:** The warning.
- **Repo placement:** `packages/core/src/vault/codes.ts` (new).
- **Dependencies:** ENC-1220
- **Acceptance:**
  - [ ] The check uses server time.
  - [ ] A link is offered.
  - [ ] The offset test exists.
  - [ ] Offline devices say so.
  - [ ] The clock is not changed.
  - [ ] The wrong server limit is stated.
- **Test plan:** an offset test, an offline test, a copy review.
- **Sources:** our design.
- **Baseline:** `[~]` clock skew is recorded in one place and never used to warn: `clockSkewMs` (`packages/core/src/exam-packs/types.ts:31`, stored at `packages/db/src/schema.ts:8187`), and a test that the app never signs out on skew (`packages/core/tests/platform-auth.test.ts:68`). What the entry adds is the vault's own warning and its cause text.
- **Arabic and RTL:** The screen text is Arabic.

### ENC-1222 Adding a seed

- **Parent / sub-features:** parent ENC-1220
- **What it does:** A seed is added by scanning a code or typing it, and the scan is cleared after use.
- **Rules and edge cases:**
  - 1. A scan reads the seed into memory only.
  - 2. A typed seed is checked for valid characters.
  - 3. A test asserts that an invalid seed is refused.
  - 4. A first code is shown to confirm it matches the site.
  - 5. A camera frame is not kept.
  - 6. The limits say that a person must confirm on the site.
- **Data:** none stored until saved.
- **API and events:** seed added event.
- **UI:** The add screen.
- **Repo placement:** `packages/core/src/vault/codes.ts` (new).
- **Dependencies:** ENC-1220
- **Acceptance:**
  - [ ] Scans stay in memory.
  - [ ] Typed seeds are checked.
  - [ ] The invalid test exists.
  - [ ] A first code is shown.
  - [ ] Frames are not kept.
  - [ ] The site limit is stated.
- **Test plan:** a scan test, a check test, a copy review.
- **Sources:** our design.
- **Baseline:** `[~]` Verified 2026-12-05 at main 02520e002e: code tagged with this id exists in `packages/core/src/private-vault/one-time-codes.ts`. Not every acceptance box was run, so the boxes are untouched. Earlier note, stale: nothing exists: no scan path and no seed entry. No scannable code library is present anywhere (a grep for qrcode and BarcodeDetector returns nothing).
- **Arabic and RTL:** The screen text is Arabic.

### ENC-1223 Backup codes beside seeds

- **Parent / sub-features:** parent ENC-1220
- **What it does:** Backup codes are stored as a list with used marks and are shown one at a time.
- **Rules and edge cases:**
  - 1. Each code is a secret field.
  - 2. A used mark does not remove the code.
  - 3. A test asserts that revealing one code shows no other.
  - 4. The list shows how many are unused.
  - 5. A count under 3 shows a reminder to make more.
  - 6. The limits say that a stored code is as sensitive as the seed.
- **Data:** a list of fields.
- **API and events:** backup code used event.
- **UI:** The list.
- **Repo placement:** `packages/core/src/vault/codes.ts` (new).
- **Dependencies:** ENC-1220, ENC-1180
- **Acceptance:**
  - [ ] Codes are secret fields.
  - [ ] Used marks exist.
  - [ ] The test exists.
  - [ ] The unused count shows.
  - [ ] A low count reminds.
  - [ ] The sensitivity limit is stated.
- **Test plan:** a list test, a count test, a copy review.
- **Sources:** our design.
- **Baseline:** `[~]` Verified 2026-12-05 at main 02520e002e: code tagged with this id exists in `packages/core/src/private-vault/one-time-codes.ts`. Not every acceptance box was run, so the boxes are untouched. Earlier note, stale: nothing exists: no backup-code list and no used marks.
- **Arabic and RTL:** The screen text is Arabic.

### ENC-1224 Sharing a code

- **Parent / sub-features:** parent ENC-1220
- **What it does:** A code can be shown to another person on screen and is never sent as a stored seed.
- **Rules and edge cases:**
  - 1. A shared code is a one time reading of the current code.
  - 2. The seed is not shared unless the item is shared.
  - 3. A test asserts that a one time reading carries no seed.
  - 4. The reading expires with its step.
  - 5. The screen warns that a code can be reused within the step.
  - 6. The limits say that a code seen is a code known.
- **Data:** none.
- **API and events:** code read event.
- **UI:** The show screen.
- **Repo placement:** `packages/core/src/vault/codes.ts` (new).
- **Dependencies:** ENC-1220
- **Acceptance:**
  - [ ] A reading is one code.
  - [ ] The seed is not shared.
  - [ ] The test exists.
  - [ ] A reading expires.
  - [ ] A warning shows.
  - [ ] The known limit is stated.
- **Test plan:** a reading test, an expiry test, a copy review.
- **Sources:** our design.
- **Baseline:** `[~]` Verified 2026-12-05 at main 02520e002e: code tagged with this id exists in `packages/core/src/private-vault/one-time-codes.ts`. Not every acceptance box was run, so the boxes are untouched. Earlier note, stale: nothing exists: no screen showing a code to another person.
- **Arabic and RTL:** The screen text is Arabic.

### ENC-1225 Seeds on a lost device

- **Parent / sub-features:** parent ENC-1220
- **What it does:** A seed on a lost device is protected by the vault lock and can be rotated at the site once the person is back.
- **Rules and edge cases:**
  - 1. The vault says that the seed may need rotation if the device was unlocked.
  - 2. A list of sites with seeds is available to the person.
  - 3. A test asserts that the list holds no seeds.
  - 4. Rotation is done at each site.
  - 5. The vault marks a seed as to rotate.
  - 6. The limits say that the vault cannot rotate a seed at a site.
- **Data:** a to rotate mark.
- **API and events:** seed marked event.
- **UI:** The list.
- **Repo placement:** `packages/core/src/vault/codes.ts` (new).
- **Dependencies:** ENC-1220
- **Acceptance:**
  - [ ] The vault advises rotation.
  - [ ] A site list is shown.
  - [ ] The test exists.
  - [ ] Rotation is done at sites.
  - [ ] Marks exist.
  - [ ] The site limit is stated.
- **Test plan:** a list test, a mark test, a copy review.
- **Sources:** our design.
- **Baseline:** `[~]` Verified 2026-12-05 at main 02520e002e: code tagged with this id exists in `packages/core/src/private-vault/one-time-codes.ts`. Not every acceptance box was run, so the boxes are untouched. Earlier note, stale: nothing exists: no rotation help after a lost device.
- **Arabic and RTL:** The screen text is Arabic.

### ENC-1226 Showing codes to a screen reader

- **Parent / sub-features:** parent ENC-1220
- **What it does:** A code is read digit by digit on request and not announced on its own.
- **Rules and edge cases:**
  - 1. The reader announces a label until the person asks.
  - 2. A request reads digits and the time left.
  - 3. A test asserts that the tree has no code until asked.
  - 4. A code refresh does not announce again.
  - 5. The reading is not repeated aloud automatically.
  - 6. The limits say that a spoken code can be heard.
- **Data:** none.
- **API and events:** none.
- **UI:** The code view.
- **Repo placement:** `packages/core/src/vault/codes.ts` (new).
- **Dependencies:** ENC-1220
- **Acceptance:**
  - [ ] The label is announced.
  - [ ] A request reads digits.
  - [ ] The test exists.
  - [ ] Refreshes stay quiet.
  - [ ] No auto repeat.
  - [ ] The heard limit is stated.
- **Test plan:** a tree test, a refresh test, a copy review.
- **Sources:** our design.
- **Baseline:** `[~]` Verified 2026-12-05 at main 02520e002e: code tagged with this id exists in `packages/core/src/private-vault/one-time-codes.ts`. Not every acceptance box was run, so the boxes are untouched. Earlier note, stale: nothing exists: no screen-reader handling for a code.
- **Arabic and RTL:** The digits are read in the app locale.

### ENC-1227 What this cannot promise

- **Parent / sub-features:** parent ENC-1220
- **What it does:** The entries above state their limits plainly in one place.
- **Rules and edge cases:**
  - 1. A code seed cannot be safer than the vault around it.
  - 2. A code seed cannot rotate itself at a site.
  - 3. A code seed cannot stop a code being seen.
  - 4. A code seed cannot fix a wrong clock.
  - 5. A code seed cannot protect a shared reading.
  - 6. A code seed cannot recover a lost site.
  - 7. The screen shows this list.
- **Data:** none.
- **API and events:** none.
- **UI:** The settings screen.
- **Repo placement:** `packages/core/src/vault/codes.ts` (new).
- **Dependencies:** ENC-1220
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
