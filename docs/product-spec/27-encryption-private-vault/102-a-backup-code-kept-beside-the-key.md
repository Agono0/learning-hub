# 27.102 A backup code kept beside the key

**Baseline recheck, 2026-12-05, main 02520e002e:** 3 entries in this file moved from `[ ]` to `[~]` or `[x]` after finding code tagged with the entry id. Only the Baseline line changed; acceptance boxes and all other fields are as they were. Entries with no tagged code stay `[ ]`.

A person keeps a second way in. These entries say how a backup code is made and what it is worth.

### ENC-1010 A backup code is a second copy of the key

- **Parent / sub-features:** children ENC-1011 (code), ENC-1015 (use), ENC-1019 (limits)
- **What it does:** The product offers a backup code that is the vault key in a compact form, and it says plainly that the code is the key.
- **Rules and edge cases:**
  - 1. The code is the key in the same grouping as a printed sheet (ENC-671), with a checksum.
  - 2. The code is generated only while the vault is unlocked, since the key is needed to make it.
  - 3. A test asserts that the code opens the vault exactly as the key does.
  - 4. The code is not stored by the product, and the screen says so.
  - 5. A person can generate a new code, and the old code stops working only when the key itself is rotated (ENC-600).
  - 6. The screen carries one line saying that the code is the key and belongs where the key belongs.
  - 7. The limits say that a backup code is not a weaker secret and is not a recovery path that bypasses the key, since it is the key.
- **Data:** none.
- **API and events:** the backup code shown event.
- **UI:** The code screen.
- **Repo placement:** `packages/core/src/vault/backup-code.ts` (new).
- **Dependencies:** ENC-671, ENC-600, ENC-1011.
- **Acceptance:**
  - [ ] The code is grouped with a checksum.
  - [ ] It needs an unlock.
  - [ ] The open test exists.
  - [ ] Nothing is stored.
  - [ ] A new code is possible.
  - [ ] The line appears.
  - [ ] The is the key limit is stated.
- **Test plan:** an open test, a storage scan test, a copy review.
- **Sources:** our design.
- **Baseline:** `[~]` a recovery key is the second secret that exists (`private-vault/recovery-key.ts:12-14`, five groups of eight, Crockford alphabet at `:18`); there is no separate backup code.
- **Arabic and RTL:** The screen is Arabic.

### ENC-1011 A code that a person writes on paper

- **Parent / sub-features:** parent ENC-1010
- **What it does:** The code screen offers a print sheet with the same grouping and the same warnings as a key sheet (ENC-860).
- **Rules and edge cases:**
  - 1. The sheet is the key sheet with the code's own label, per the print rule (ENC-861).
  - 2. The sheet names the vault and the date and no address (ENC-863).
  - 3. A test asserts that the code sheet carries no address.
  - 4. The print count is recorded on the key's own details (ENC-864).
  - 5. The sheet says that the code is the key, so a finder knows what it is.
  - 6. The product does not offer to save the code as a file, per the print trace rule (ENC-865).
  - 7. The limits say that a written code on paper is the same exposure as a printed key, and the sheet says so.
- **Data:** none new.
- **API and events:** none.
- **UI:** The sheet.
- **Repo placement:** `packages/core/src/vault/backup-code.ts` (new).
- **Dependencies:** ENC-1010, ENC-861, ENC-863.
- **Acceptance:**
  - [ ] The sheet follows the print rule.
  - [ ] No address appears.
  - [ ] The address test exists.
  - [ ] The count is recorded.
  - [ ] The sheet says it is the key.
  - [ ] No file save exists.
  - [ ] The paper limit is stated.
- **Test plan:** an address scan test, a count test, a copy review.
- **Sources:** our design.
- **Baseline:** `[~]` the recovery key is built to be written down (`recovery-key.ts:12-14,18`) and there is no sheet for it: `vault/print.ts:18` prints the vault, not the key.
- **Arabic and RTL:** The sheet is Arabic.

### ENC-1012 A code that a person types into a new device

- **Parent / sub-features:** parent ENC-1010
- **What it does:** A new device accepts the code on the sign in screen, checks the checksum, and unlocks the vault without a pairing.
- **Rules and edge cases:**
  - 1. The sign in screen offers the code path beside the recovery path (ENC-975).
  - 2. The typed code is checked for its checksum before any network call, so a typo is refused locally.
  - 3. A test asserts that a bad checksum is refused before a request.
  - 4. A valid code unlocks the local copy if one exists and syncs if not.
  - 5. The device records the code path as its setup path, per the device rule (ENC-975).
  - 6. A failed entry names the failing group by position (ENC-867).
  - 7. The limits say that a typed code is a full key on a keyboard, and the phone keyboard limits apply (ENC-919).
- **Data:** the setup path.
- **API and events:** none.
- **UI:** The sign in screen.
- **Repo placement:** `packages/core/src/vault/backup-code.ts` (new).
- **Dependencies:** ENC-1010, ENC-975, ENC-867.
- **Acceptance:**
  - [ ] The path is offered.
  - [ ] The checksum is local.
  - [ ] The local check test exists.
  - [ ] A valid code unlocks.
  - [ ] The setup path is recorded.
  - [ ] A failure names a group.
  - [ ] The keyboard limit is stated.
- **Test plan:** a checksum test, an unlock test, a copy review.
- **Sources:** our design.
- **Baseline:** `[~]` `normalizeRecoveryInput` (`recovery-key.ts:68`) accepts a typed key, and the other route in is pairing (`auth/pairing.ts:61`), which carries no key.
- **Arabic and RTL:** The screen is Arabic.

### ENC-1013 A code that a person shares by mistake

- **Parent / sub-features:** parent ENC-1010
- **What it does:** A shared code is a shared key, and the remedy is a key rotation, which the product names on the code screen.
- **Rules and edge cases:**
  - 1. The code screen names rotation as the remedy and links to it (ENC-600).
  - 2. A rotation makes every old code and sheet useless, and the product says so.
  - 3. A test asserts that a rotation invalidates an old code.
  - 4. The rotation needs the current key, so a person who shared the code still has a path if they hold the key elsewhere.
  - 5. A person with no other copy cannot rotate, since a rotation is a re-encryption under a new key (ENC-1019).
  - 6. The help says that a rotation does not reach a copy someone already took.
  - 7. The limits say that a shared code is a shared vault until a rotation, and the product cannot recall it.
- **Data:** none new.
- **API and events:** none.
- **UI:** The remedy line.
- **Repo placement:** `packages/core/src/vault/backup-code.ts` (new).
- **Dependencies:** ENC-1010, ENC-600, ENC-1019.
- **Acceptance:**
  - [ ] Rotation is named.
  - [ ] Old codes stop working.
  - [ ] The invalidation test exists.
  - [ ] Rotation needs the current key.
  - [ ] No other copy means no rotation.
  - [ ] The taken copy point is made.
  - [ ] The shared vault limit is stated.
- **Test plan:** an invalidation test, a rotation test, a copy review.
- **Sources:** our design.
- **Baseline:** `[~]` Verified 2026-12-05 at main 02520e002e: code tagged with this id exists in `packages/core/src/vault/backup-code.ts`. Not every acceptance box was run, so the boxes are untouched. Earlier note, stale: nothing detects or revokes a code shared by mistake; rotation happens only when asked (`key-ring.ts:334`).
- **Arabic and RTL:** The line is Arabic.

### ENC-1014 A code on a device that is lost

- **Parent / sub-features:** parent ENC-1010
- **What it does:** A code stored on a lost device is a lost key, and the product says so on the code screen rather than offering a remote wipe.
- **Rules and edge cases:**
  - 1. The code screen says that a code kept on a phone is a code on a phone, with the device's own risks.
  - 2. The product offers no remote wipe of a device's local copy, per the device rule (ENC-886).
  - 3. A test asserts that no wipe action exists for a local copy.
  - 4. Removing the device from the account stops its sync, per the device rule (ENC-886).
  - 5. The remedy for a lost device with a code is a rotation (ENC-1013).
  - 6. The device list shows the last seen time, so a person can judge the risk.
  - 7. The limits say that a code on a lost device is a real loss, and the rotation is the answer.
- **Data:** none new.
- **API and events:** none.
- **UI:** The code screen line.
- **Repo placement:** `packages/core/src/vault/backup-code.ts` (new).
- **Dependencies:** ENC-1010, ENC-886, ENC-1013.
- **Acceptance:**
  - [ ] The line appears.
  - [ ] No wipe action exists.
  - [ ] The absent action test exists.
  - [ ] Removal stops sync.
  - [ ] Rotation is the remedy.
  - [ ] The last seen time is shown.
  - [ ] The real loss limit is stated.
- **Test plan:** an absent action test, a removal test, a copy review.
- **Sources:** our design.
- **Baseline:** `[~]` Verified 2026-12-05 at main 02520e002e: code tagged with this id exists in `packages/core/src/vault/backup-code.ts`. Not every acceptance box was run, so the boxes are untouched. Earlier note, stale: nothing; a recovery key is not bound to a device.
- **Arabic and RTL:** The line is Arabic.

### ENC-1015 A code that is used from another country

- **Parent / sub-features:** parent ENC-1010
- **What it does:** The product records a successful unlock from a new region and tells the person once, since a code can travel.
- **Rules and edge cases:**
  - 1. A region is derived from the network's country and not from an address, and it is coarse.
  - 2. The first unlock from a new country sends one line to the person.
  - 3. A test asserts that a new country sends one line and a repeat sends none.
  - 4. The line names the country and the time and no address.
  - 5. The person can turn the line off, and it is on by default.
  - 6. The line does not block the unlock, since a person who travels should not be locked out.
  - 7. The limits say that a region is a weak signal and a false alarm is expected, and the line is a heads up.
- **Data:** the last country per device.
- **API and events:** the new region sign in event.
- **UI:** The line.
- **Repo placement:** `packages/core/src/vault/backup-code.ts` (new).
- **Dependencies:** ENC-1010, ENC-520, ENC-886.
- **Acceptance:**
  - [ ] The region is coarse.
  - [ ] One line per new country.
  - [ ] The line test exists.
  - [ ] No address appears.
  - [ ] The setting exists.
  - [ ] The unlock is not blocked.
  - [ ] The weak signal limit is stated.
- **Test plan:** a region test, a repeat test, a copy review.
- **Sources:** our design.
- **Baseline:** `[~]` Verified 2026-12-05 at main 02520e002e: code tagged with this id exists in `packages/core/src/vault/backup-code.ts`. Not every acceptance box was run, so the boxes are untouched. Earlier note, stale: nothing; no unlock path checks a location (`key-ring.ts:243,254`).
- **Arabic and RTL:** The line is Arabic.

### ENC-1016 A code that a person stores in the vault

- **Parent / sub-features:** parent ENC-1010
- **What it does:** The product refuses to store the vault's own key or code inside the vault, since that is a lock with its key taped to it.
- **Rules and edge cases:**
  - 1. The field check refuses a value that matches the vault's own key or code, and it says why in one line.
  - 2. The check runs on the client against the key the vault holds, per the field rule (ENC-530).
  - 3. A test asserts that the vault's own key is refused as an item value.
  - 4. The refusal offers the print sheet as the place for a key (ENC-860).
  - 5. The check is exact and does not use a fuzzy match, since a fuzzy match on a key is noise.
  - 6. A rotated key's old value is no longer refused, since it is no longer the key, and the item may hold a historical note.
  - 7. The limits say that the check catches the obvious case and cannot catch a key written with a character changed.
- **Data:** none new.
- **API and events:** none.
- **UI:** The refusal.
- **Repo placement:** `packages/core/src/vault/backup-code.ts` (new).
- **Dependencies:** ENC-1010, ENC-530, ENC-860.
- **Acceptance:**
  - [ ] The check refuses the own key.
  - [ ] It runs on the client.
  - [ ] The refusal test exists.
  - [ ] The sheet is offered.
  - [ ] The match is exact.
  - [ ] A rotated key is allowed.
  - [ ] The obvious case limit is stated.
- **Test plan:** a refusal test, an exact match test, a copy review.
- **Sources:** our design.
- **Baseline:** `[~]` the vault seals a text body (`private-vault/vault-key.ts:201,210`) and nothing warns about keeping a key inside the thing it opens.
- **Arabic and RTL:** The refusal is Arabic.

### ENC-1017 A code that a person regenerates

- **Parent / sub-features:** parent ENC-1010
- **What it does:** A new code is generated from the same key and is not a new key, and the screen says that an old code still works.
- **Rules and edge cases:**
  - 1. The new code is the same key with a new grouping and a new checksum, which changes nothing about access.
  - 2. The screen says in one line that old codes still open the vault, since the key did not change.
  - 3. A test asserts that a regenerated code and the old code both open the vault.
  - 4. The generation is recorded with the time and no code value.
  - 5. A person who wants old codes to stop uses rotation (ENC-1013).
  - 6. The screen does not count generated codes, since a count implies control the product does not have.
  - 7. The limits say that regeneration is a formatting action and not a security action, and the line says so.
- **Data:** the generation time.
- **API and events:** the code regenerated event.
- **UI:** The line.
- **Repo placement:** `packages/core/src/vault/backup-code.ts` (new).
- **Dependencies:** ENC-1010, ENC-1013, ENC-1019.
- **Acceptance:**
  - [ ] The key does not change.
  - [ ] The line appears.
  - [ ] The both open test exists.
  - [ ] The time is recorded.
  - [ ] Rotation is the way to stop old codes.
  - [ ] No count is shown.
  - [ ] The formatting limit is stated.
- **Test plan:** a regeneration test, a line test, a copy review.
- **Sources:** our design.
- **Baseline:** `[~]` rotation exists for the recovery key (`key-ring.ts:334`) and there is no backup code to regenerate.
- **Arabic and RTL:** The line is Arabic.

### ENC-1018 A code for a vault whose key a person cannot find

- **Parent / sub-features:** parent ENC-1010
- **What it does:** A person with no key and no code has no path from the product, and the screen says so plainly instead of offering a form.
- **Rules and edge cases:**
  - 1. The sign in screen's no path state names the two things that would have worked: a printed sheet and a code (ENC-975).
  - 2. The product offers no form, since a form would imply a review that cannot end in an unlock.
  - 3. A test asserts that the no path state offers no form.
  - 4. Support holds no key and cannot help, per the support rule (ENC-927).
  - 5. The screen offers the account's own item list, so a person can see the vault still exists.
  - 6. The state is not an error and shows no error styling.
  - 7. The limits say that a lost key with no code is a loss, and the product says it once and plainly.
- **Data:** none new.
- **API and events:** none.
- **UI:** The no path state.
- **Repo placement:** `packages/core/src/vault/backup-code.ts` (new).
- **Dependencies:** ENC-1010, ENC-975, ENC-927.
- **Acceptance:**
  - [ ] Two things are named.
  - [ ] No form exists.
  - [ ] The absent form test exists.
  - [ ] Support cannot help.
  - [ ] The item list is offered.
  - [ ] No error styling.
  - [ ] The plain loss limit is stated.
- **Test plan:** an absent form test, a state test, a copy review.
- **Sources:** our design.
- **Baseline:** `[~]` `resetPassphraseWithRecovery` (`key-ring.ts:301`) is the only path when the passphrase is lost, and it needs the recovery key, which is the same class of secret as a backup code.
- **Arabic and RTL:** The state is Arabic.

### ENC-1019 What a backup code cannot promise

- **Parent / sub-features:** parent ENC-1010
- **What it does:** The limits are stated, because a backup code sounds like a safety net rather than a second key.
- **Rules and edge cases:**
  - 1. It cannot open the vault without the vault it belongs to, since the code is the key and not a credential.
  - 2. It cannot be revoked without a rotation, and a rotation needs the key.
  - 3. It cannot be made weaker or shorter, since a shorter code is a weaker key.
  - 4. It cannot reach a copy of the vault someone already took.
  - 5. It cannot be stored inside the vault, by the field check.
  - 6. It cannot be replaced by a support unlock, and support holds no key.
  - 7. Nothing here weakens a permission check, and a conflict between a convenient recovery and a security rule resolves for the security rule with a recorded decision.
- **Data:** none.
- **API and events:** none.
- **UI:** The limits text in the code help.
- **Repo placement:** `packages/core/src/vault/backup-code.ts` (new).
- **Dependencies:** ENC-1010, ENC-1013, ENC-1016.
- **Acceptance:**
  - [ ] The vault limit is stated.
  - [ ] The revocation limit is stated.
  - [ ] The length limit is stated.
  - [ ] The taken copy limit is stated.
  - [ ] The inside the vault limit is stated.
  - [ ] The support limit is stated.
  - [ ] Security wins with a recorded decision.
- **Test plan:** a copy review of the limits text, a help render test.
- **Sources:** our design.
- **Baseline:** `[ ]` no limits copy for a backup code.
- **Arabic and RTL:** Each limit is its own Arabic sentence so the list survives translation in order.
