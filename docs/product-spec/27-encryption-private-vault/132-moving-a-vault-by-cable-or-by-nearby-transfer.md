# 27.132 Moving a vault by cable or by nearby transfer

A person may move a vault to a new phone without the network. These entries say how the key is carried.

### ENC-1252 A transfer wraps the key for the new device only

- **Parent / sub-features:** children ENC-1253, ENC-1254, ENC-1255, ENC-1259
- **What it does:** A nearby transfer wraps the vault key to a key made on the new device and never sends the key in plain form.
- **Rules and edge cases:**
  - 1. The new device makes a key pair and shows a short code.
  - 2. The old device wraps the vault key to the new device's public key.
  - 3. A test asserts that the wrapped key cannot be opened by any other device.
  - 4. The code is checked on both screens by the person.
  - 5. The wrap is sent over a local link and is useless without the new device's private key.
  - 6. The old device stays signed in until the person ends it.
  - 7. The limits say that a person who confirms a wrong code can send a key to the wrong device.
- **Data:** a wrap for one device.
- **API and events:** device added event.
- **UI:** The pairing screen.
- **Repo placement:** `packages/core/src/vault/transfer-device.ts` (new).
- **Dependencies:** ENC-560, ENC-1253, ENC-1254, ENC-1255, ENC-1259
- **Acceptance:**
  - [ ] The new device makes a key pair.
  - [ ] The old device wraps to it.
  - [ ] The wrap test exists.
  - [ ] The code is checked on both.
  - [ ] The wrap is useless alone.
  - [ ] The old device stays until ended.
  - [ ] The wrong code limit is stated.
- **Test plan:** a wrap test, a code test, a copy review.
- **Sources:** our design.
- **Baseline:** `[~]` device pairing exists and moves no vault key: `PAIRING_CODE_ALPHABET` (`packages/core/src/device-discovery/types.ts:75`), `PAIRING_CODE_LENGTH = 8` (76), `DEFAULT_PAIRING_TTL_MS` (89), `MAX_PAIRING_ATTEMPTS = 5` (90), with the code drawn from the platform source at `packages/core/src/device-discovery/pairing-code.ts:20`. What the entry adds is wrapping the vault key to the new device's key.
- **Arabic and RTL:** The screen text is Arabic.

### ENC-1253 The short code

- **Parent / sub-features:** parent ENC-1252
- **What it does:** The code has 6 digits, our number, and is valid for 2 minutes and for one try.
- **Rules and edge cases:**
  - 1. The code is made from the key exchange and is not typed into the other device.
  - 2. A mismatch cancels the transfer.
  - 3. A test asserts that a mismatch cancels the transfer.
  - 4. A new transfer needs a new code.
  - 5. The code is not logged.
  - 6. The limits say that 6 digits can be guessed by luck, and one try makes that rare.
- **Data:** none stored.
- **API and events:** code compared event.
- **UI:** The code display.
- **Repo placement:** `packages/core/src/vault/transfer-device.ts` (new).
- **Dependencies:** ENC-1252
- **Acceptance:**
  - [ ] The code has 6 digits.
  - [ ] It lasts 2 minutes.
  - [ ] The cancel test exists.
  - [ ] A new code is made each time.
  - [ ] Nothing is logged.
  - [ ] The luck limit is stated.
- **Test plan:** a code test, an expiry test, a copy review.
- **Sources:** our design.
- **Baseline:** `[~]` a short code with a time limit exists and its numbers differ from the entry's: 8 characters, 5 minutes, 5 attempts (`packages/core/src/device-discovery/types.ts:76`, 89, 90). The 6 digits, 2 minutes and one try are new numbers with that precedent beside them.
- **Arabic and RTL:** The digits show in the app locale.

### ENC-1254 Transfer by cable

- **Parent / sub-features:** parent ENC-1252
- **What it does:** A cable transfer uses the same wrap and treats the cable as untrusted.
- **Rules and edge cases:**
  - 1. The wrap is the same as a nearby transfer.
  - 2. The cable carries ciphertext only.
  - 3. A test asserts that no plain key crosses the cable.
  - 4. A transfer interrupted midway leaves the old device unchanged.
  - 5. A new device that fails keeps no partial key.
  - 6. The limits say that a cable can be tapped but sees only ciphertext.
- **Data:** none.
- **API and events:** cable transfer event.
- **UI:** The cable screen.
- **Repo placement:** `packages/core/src/vault/transfer-device.ts` (new).
- **Dependencies:** ENC-1252
- **Acceptance:**
  - [ ] The wrap is the same.
  - [ ] Ciphertext only crosses.
  - [ ] The test exists.
  - [ ] Interrupts leave the old device alone.
  - [ ] Failures leave no key.
  - [ ] The tap limit is stated.
- **Test plan:** a cable test, an interrupt test, a copy review.
- **Sources:** our design.
- **Baseline:** `[ ]` nothing exists: no cable transfer path.
- **Arabic and RTL:** The screen text is Arabic.

### ENC-1255 What moves and what does not

- **Parent / sub-features:** parent ENC-1252
- **What it does:** A transfer moves the wrapped key and the encrypted vault and not the platform backups or caches.
- **Rules and edge cases:**
  - 1. Caches are rebuilt on the new device.
  - 2. The history of unlock failures is not moved.
  - 3. A test asserts that no cache moves.
  - 4. The device list is updated on both.
  - 5. The old device offers to be wiped.
  - 6. The limits say that a transfer does not clear the old device.
- **Data:** none.
- **API and events:** transfer done event.
- **UI:** The summary.
- **Repo placement:** `packages/core/src/vault/transfer-device.ts` (new).
- **Dependencies:** ENC-1252, ENC-1253
- **Acceptance:**
  - [ ] Caches are rebuilt.
  - [ ] Failure history stays.
  - [ ] The test exists.
  - [ ] The device list updates.
  - [ ] A wipe is offered.
  - [ ] The old device limit is stated.
- **Test plan:** a cache test, a list test, a copy review.
- **Sources:** our design.
- **Baseline:** `[ ]` nothing exists: nothing defines what a transfer moves.
- **Arabic and RTL:** The screen text is Arabic.

### ENC-1256 Offline transfer

- **Parent / sub-features:** parent ENC-1252
- **What it does:** A transfer works with no network, and the service is told only at the next sync.
- **Rules and edge cases:**
  - 1. The devices find each other by a local method.
  - 2. The service learns of the new device at sync.
  - 3. A test asserts that a transfer completes offline.
  - 4. The new device cannot sync until it has told the service.
  - 5. A wrong time on either device does not stop the transfer.
  - 6. The limits say that the service sees a new device appear.
- **Data:** none.
- **API and events:** device announced event.
- **UI:** The status.
- **Repo placement:** `packages/core/src/vault/transfer-device.ts` (new).
- **Dependencies:** ENC-1252
- **Acceptance:**
  - [ ] Devices find each other locally.
  - [ ] The service learns later.
  - [ ] The offline test exists.
  - [ ] Sync waits for the notice.
  - [ ] Clocks do not block.
  - [ ] The appear limit is stated.
- **Test plan:** an offline test, a sync test, a copy review.
- **Sources:** our design.
- **Baseline:** `[ ]` nothing exists: no offline transfer.
- **Arabic and RTL:** The screen text is Arabic.

### ENC-1257 A transfer that is a trap

- **Parent / sub-features:** parent ENC-1252
- **What it does:** A device asking for a vault key while the person did not start a transfer is refused and the person is told.
- **Rules and edge cases:**
  - 1. An incoming request must match a transfer the person started.
  - 2. An unmatched request shows a refusal and a notice.
  - 3. A test asserts that an unmatched request gets no wrap.
  - 4. The notice shows a fixed line.
  - 5. Three unmatched requests an hour pause pairing for a day.
  - 6. The limits say that a person can start a transfer by mistake.
- **Data:** a pairing state.
- **API and events:** pairing refused event.
- **UI:** The notice.
- **Repo placement:** `packages/core/src/vault/transfer-device.ts` (new).
- **Dependencies:** ENC-1252
- **Acceptance:**
  - [ ] Requests match a start.
  - [ ] Unmatched ones are refused.
  - [ ] The test exists.
  - [ ] The notice is fixed.
  - [ ] Three requests pause pairing.
  - [ ] The mistake limit is stated.
- **Test plan:** a refusal test, a pause test, a copy review.
- **Sources:** our design.
- **Baseline:** `[ ]` nothing exists: no refusal path for an unexpected key request.
- **Arabic and RTL:** The screen text is Arabic.

### ENC-1258 Ending the old device

- **Parent / sub-features:** parent ENC-1252
- **What it does:** After a transfer the person can end the old device, and its access ends at the next sync.
- **Rules and edge cases:**
  - 1. Ending removes the old device's wrap on the service.
  - 2. The old device clears its key at the next contact.
  - 3. A test asserts that an ended device cannot unlock after sync.
  - 4. An offline old device keeps access until it syncs.
  - 5. The person can wipe the old device first.
  - 6. The limits say that an offline device keeps access until contact.
- **Data:** a removed wrap.
- **API and events:** device ended event.
- **UI:** The device list.
- **Repo placement:** `packages/core/src/vault/transfer-device.ts` (new).
- **Dependencies:** ENC-1252, ENC-1255
- **Acceptance:**
  - [ ] Ending removes the wrap.
  - [ ] The old device clears its key.
  - [ ] The test exists.
  - [ ] Offline devices wait.
  - [ ] A wipe is offered first.
  - [ ] The contact limit is stated.
- **Test plan:** an end test, an offline test, a copy review.
- **Sources:** our design.
- **Baseline:** `[ ]` nothing exists: no end-the-old-device path.
- **Arabic and RTL:** The screen text is Arabic.

### ENC-1259 What this cannot promise

- **Parent / sub-features:** parent ENC-1252
- **What it does:** The entries above state their limits plainly in one place.
- **Rules and edge cases:**
  - 1. A transfer cannot protect against a confirmed wrong code.
  - 2. A transfer cannot clear an old device that is offline.
  - 3. A transfer cannot hide that a device appeared from the service.
  - 4. A transfer cannot stop a tap on a cable seeing ciphertext.
  - 5. A transfer cannot guard against a person who starts one by mistake.
  - 6. A transfer cannot move platform backups.
  - 7. The screen shows this list.
- **Data:** none.
- **API and events:** none.
- **UI:** The settings screen.
- **Repo placement:** `packages/core/src/vault/transfer-device.ts` (new).
- **Dependencies:** ENC-1252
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
