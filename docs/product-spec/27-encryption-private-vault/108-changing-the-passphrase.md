# 27.108 Changing the passphrase

**Status:** reachable - `apps/web/src/components/PrivateVaultStudio.tsx` exists and the import graph reaches it; `apps/web/tests/private-vault-controller.test.ts` imports it; not driven in a browser.

A new passphrase must re wrap the keys safely. These entries say how it is done without losing the vault.

### ENC-1060 A change re wraps the key and leaves the data alone

- **Parent / sub-features:** children ENC-1061, ENC-1062, ENC-1063, ENC-1067
- **What it does:** Changing the passphrase wraps the same vault key under a new key derived from the new passphrase, and the items are not re encrypted.
- **Rules and edge cases:**
  - 1. The old passphrase is asked first and must be right.
  - 2. The new key is derived with a fresh salt.
  - 3. A test asserts that item ciphertext is byte equal after a change.
  - 4. The wrapped key is replaced in one atomic write.
  - 5. An interrupted change leaves the old wrap in place.
  - 6. The change is not complete until every signed in device has the new wrap.
  - 7. The limits say that a change does not help if the vault key itself leaked (ENC-560 covers link rules, and rotation entries cover key leaks).
- **Data:** the wrapped key blob and its salt.
- **API and events:** passphrase changed event with no input.
- **UI:** The change screen.
- **Repo placement:** `packages/core/src/vault/passphrase.ts` (new).
- **Dependencies:** ENC-560, ENC-1061, ENC-1062, ENC-1063, ENC-1067
- **Acceptance:**
  - [ ] The old passphrase is required.
  - [ ] The salt is fresh.
  - [ ] The byte equal test exists.
  - [ ] The write is atomic.
  - [ ] Interrupted changes keep the old wrap.
  - [ ] All devices get the new wrap.
  - [ ] The leak limit is stated.
- **Test plan:** a wrap test, an interrupt test, a copy review.
- **Sources:** our design.
- **Baseline:** `[~]` BUILT: `changePassphrase` (`packages/core/src/private-vault/key-ring.ts:260`), called from the controller (`apps/web/src/lib/private-vault-controller.ts:378`) and the studio (`apps/web/src/components/PrivateVaultStudio.tsx:761`); the note beside the passphrase change says one 32-byte key is rewrapped and no item is re-encrypted (`packages/core/src/private-vault/vault-key.ts:172`).
- **Arabic and RTL:** The screen is Arabic.

### ENC-1061 Strength guidance

- **Parent / sub-features:** parent ENC-1060
- **What it does:** The screen shows guidance on length and not rules about character kinds.
- **Rules and edge cases:**
  - 1. The minimum is 12 characters, our number.
  - 2. The screen estimates strength from length and a list of common passphrases kept on the device.
  - 3. A test asserts that a common passphrase is refused.
  - 4. The passphrase is never sent for checking.
  - 5. A passphrase that matches the account email is refused.
  - 6. The limits say that an estimate cannot prove strength.
- **Data:** a bundled list of common values.
- **API and events:** none.
- **UI:** The strength bar.
- **Repo placement:** `packages/core/src/vault/passphrase.ts` (new).
- **Dependencies:** ENC-1060
- **Acceptance:**
  - [ ] The minimum is 12.
  - [ ] Estimates use length and a list.
  - [ ] The test exists.
  - [ ] Nothing is sent.
  - [ ] Email matches are refused.
  - [ ] The estimate limit is stated.
- **Test plan:** a list test, a network test, a copy review.
- **Sources:** our design.
- **Baseline:** `[~]` BUILT: `MIN_PASSPHRASE_LENGTH = 12` (`packages/core/src/private-vault/key-ring.ts:85`). NOT BUILT: guidance beyond a minimum.
- **Arabic and RTL:** The bar text is Arabic and the input accepts Arabic letters.

### ENC-1062 Normalising what is typed

- **Parent / sub-features:** parent ENC-1060
- **What it does:** The passphrase is normalised in one fixed way before it is used so that the same text types the same on every device.
- **Rules and edge cases:**
  - 1. The text is normalised with Unicode form NFKC and then encoded as UTF-8.
  - 2. Leading and trailing spaces are kept as typed.
  - 3. A test asserts that the same text typed with composed and decomposed forms gives the same key.
  - 4. The rule is written into the vault format and never changes silently.
  - 5. A change of rule needs a new format version.
  - 6. The limits say that a keyboard on another platform may type a different character.
- **Data:** the format version marker.
- **API and events:** none.
- **UI:** The format note.
- **Repo placement:** `packages/core/src/vault/passphrase.ts` (new).
- **Dependencies:** ENC-1060
- **Acceptance:**
  - [ ] NFKC is used.
  - [ ] Spaces are kept.
  - [ ] The form test exists.
  - [ ] The rule is in the format.
  - [ ] Changes need a version.
  - [ ] The keyboard limit is stated.
- **Test plan:** a form test, a version test, a copy review.
- **Sources:** our design.
- **Baseline:** `[~]` BUILT: normalising typed input - `normalizeRecoveryInput` (`packages/core/src/private-vault/recovery-key.ts:68`). NOT BUILT: the same for a passphrase.
- **Arabic and RTL:** Arabic letters with different forms normalise the same way.

### ENC-1063 Other devices after a change

- **Parent / sub-features:** parent ENC-1060
- **What it does:** A device that still holds the old wrap is asked for the new passphrase on its next unlock.
- **Rules and edge cases:**
  - 1. The device learns of the new wrap at the next sync.
  - 2. The old passphrase stops working on that device after the sync.
  - 3. A test asserts that the old passphrase fails after the sync.
  - 4. A device offline keeps the old passphrase until it syncs.
  - 5. The person is told which devices have not yet taken the change.
  - 6. The limits say that an offline device holds the old passphrase until it returns.
- **Data:** a wrap version number.
- **API and events:** wrap adopted event.
- **UI:** The device list.
- **Repo placement:** `packages/core/src/vault/passphrase.ts` (new).
- **Dependencies:** ENC-1060, ENC-1061
- **Acceptance:**
  - [ ] Devices learn at sync.
  - [ ] Old fails after sync.
  - [ ] The test exists.
  - [ ] Offline devices keep the old one.
  - [ ] The list shows pending devices.
  - [ ] The offline limit is stated.
- **Test plan:** a sync test, an offline test, a copy review.
- **Sources:** our design.
- **Baseline:** `[ ]` NOT BUILT: no fan-out to other devices after a change. Nearest are `rotateRecoveryKey` (`packages/core/src/private-vault/key-ring.ts:324`) and `packages/core/src/local-sync/`.
- **Arabic and RTL:** The screen text is Arabic.

### ENC-1064 A change after a suspected leak

- **Parent / sub-features:** parent ENC-1060
- **What it does:** If the person thinks the passphrase leaked, the screen offers the change and the key rotation together.
- **Rules and edge cases:**
  - 1. The screen explains that a change of passphrase alone does not protect against a copied wrapped key.
  - 2. The rotation option re encrypts the items under a new vault key.
  - 3. A test asserts that rotation changes item ciphertext.
  - 4. The rotation can run later, in the background.
  - 5. The old wrapped key is destroyed on every device.
  - 6. The limits say that data copied earlier stays readable by the one who copied it under the old key.
- **Data:** a rotation flag.
- **API and events:** rotation offered event.
- **UI:** The choice screen.
- **Repo placement:** `packages/core/src/vault/passphrase.ts` (new).
- **Dependencies:** ENC-1060
- **Acceptance:**
  - [ ] Both options are shown.
  - [ ] The explanation is plain.
  - [ ] The rotation test exists.
  - [ ] Rotation can run later.
  - [ ] Old wraps are destroyed.
  - [ ] The copy limit is stated.
- **Test plan:** a rotation test, a destroy test, a copy review.
- **Sources:** our design.
- **Baseline:** `[ ]` NOT BUILT: no path for a change after a suspected leak. Nearest is `rotateRecoveryKey` (`packages/core/src/private-vault/key-ring.ts:324`).
- **Arabic and RTL:** The screen text is Arabic.

### ENC-1065 Hints

- **Parent / sub-features:** parent ENC-1060
- **What it does:** A passphrase hint is off by default and, if used, is stored encrypted apart from the passphrase.
- **Rules and edge cases:**
  - 1. The hint is stored only on the device and in the vault's encrypted settings.
  - 2. The hint is never shown before the vault is unlocked on a trusted device.
  - 3. A test asserts that no hint is sent to the server in the clear.
  - 4. The screen warns that a hint can give the passphrase away.
  - 5. A hint that contains the passphrase is refused.
  - 6. The limits say that a hint helps an attacker who sees it.
- **Data:** an encrypted hint.
- **API and events:** hint set event.
- **UI:** The hint field.
- **Repo placement:** `packages/core/src/vault/passphrase.ts` (new).
- **Dependencies:** ENC-1060
- **Acceptance:**
  - [ ] Hints are off by default.
  - [ ] Hints are encrypted.
  - [ ] The test exists.
  - [ ] The warning is shown.
  - [ ] A hint with the passphrase is refused.
  - [ ] The attacker limit is stated.
- **Test plan:** a hint test, a refusal test, a copy review.
- **Sources:** our design.
- **Baseline:** `[ ]` NOT BUILT: no hints. `passphraseHint|hint` over `packages/core/src/private-vault`: 0.
- **Arabic and RTL:** The screen text is Arabic.

### ENC-1066 Recording that a change happened

- **Parent / sub-features:** parent ENC-1060
- **What it does:** The vault keeps a short note of when the passphrase last changed and tells the person if it changed without them.
- **Rules and edge cases:**
  - 1. The note holds the time and the device name.
  - 2. A change from a device the person does not recognise raises a notice on the others.
  - 3. A test asserts that a notice reaches other devices after a change.
  - 4. The notice has a link to review devices.
  - 5. The note holds no part of any passphrase.
  - 6. The limits say that a notice arrives after the change.
- **Data:** the last change note.
- **API and events:** change notice event.
- **UI:** The notice.
- **Repo placement:** `packages/core/src/vault/passphrase.ts` (new).
- **Dependencies:** ENC-1060
- **Acceptance:**
  - [ ] The note has two facts.
  - [ ] Other devices are told.
  - [ ] The test exists.
  - [ ] A review link is present.
  - [ ] No passphrase text is held.
  - [ ] The after limit is stated.
- **Test plan:** a notice test, a note test, a copy review.
- **Sources:** our design.
- **Baseline:** `[ ]` NOT BUILT: no access-log action for a passphrase change. `ACCESS_LOG_ACTIONS` (`packages/core/src/private-vault/access-log.ts:11`) lists unlock, unlock_failed, lock, copy, item writes, export, import, clipboard_clear and reveal, and no key action.
- **Arabic and RTL:** The screen text is Arabic.

### ENC-1067 What this cannot promise

- **Parent / sub-features:** parent ENC-1060
- **What it does:** The entries above state their limits plainly in one place.
- **Rules and edge cases:**
  - 1. A change cannot recover data if the old passphrase is forgotten.
  - 2. A change cannot revoke a copied wrapped key.
  - 3. A change cannot make a weak passphrase strong.
  - 4. A change cannot reach an offline device.
  - 5. A change cannot hide that it happened from other devices.
  - 6. A change cannot protect against a keylogger.
  - 7. The screen shows this list.
- **Data:** none.
- **API and events:** none.
- **UI:** The settings screen.
- **Repo placement:** `packages/core/src/vault/passphrase.ts` (new).
- **Dependencies:** ENC-1060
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
- **Baseline:** `[ ]` NOT BUILT: no statement of what a change cannot promise. Nearest is `AT_REST_LIMITS` (`packages/core/src/private-vault/at-rest.ts:198`).
- **Arabic and RTL:** The limits text is Arabic.
