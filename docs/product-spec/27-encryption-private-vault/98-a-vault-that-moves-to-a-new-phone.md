# 27.98 A vault that moves to a new phone

**Baseline recheck, 2026-12-05, main 02520e002e:** 5 entries in this file moved from `[ ]` to `[~]` or `[x]` after finding code tagged with the entry id. Only the Baseline line changed; acceptance boxes and all other fields are as they were. Entries with no tagged code stay `[ ]`.

**Status:** reachable - `apps/web/src/lib/private-vault-controller.ts` exists and the import graph reaches it; `apps/web/tests/private-vault-controller.test.ts` imports it; not driven in a browser.

A person replaces a phone. These entries say how the vault arrives without a key crossing a server.

### ENC-970 A new device is set up from an old one

- **Parent / sub-features:** children ENC-971 (pairing), ENC-975 (no old device), ENC-979 (limits)
- **What it does:** The new device gets the vault through a pairing code from the old device, and the key travels inside an encrypted channel between the two devices.
- **Rules and edge cases:**
  - 1. The old device shows a code and a short confirmation phrase, and the new device scans or types it.
  - 2. The channel is a direct connection between the two devices, and the key is encrypted under a key derived from the pairing code (ENC-565).
  - 3. A test asserts that the server never holds the key in plain during a pairing.
  - 4. Both devices show the same confirmation phrase, and a mismatch stops the pairing.
  - 5. The code expires in five minutes, which is our number, and it works once.
  - 6. The old device records the pairing and can revoke the new device afterwards (ENC-886).
  - 7. The limits say that a pairing needs both devices present, and the no old device path is separate (ENC-975).
- **Data:** the pairing record.
- **API and events:** the device paired event.
- **UI:** The pairing screen.
- **Repo placement:** `packages/core/src/vault/device-move.ts` (new).
- **Dependencies:** ENC-565, ENC-560, ENC-971.
- **Acceptance:**
  - [ ] A code and phrase are used.
  - [ ] The key is encrypted in transit.
  - [ ] The server test exists.
  - [ ] A phrase mismatch stops it.
  - [ ] Five minutes and one use.
  - [ ] The pairing is recorded.
  - [ ] The both devices limit is stated.
- **Test plan:** a pairing test, a mismatch test, a copy review.
- **Sources:** our design.
- **Baseline:** `[~]` pairing exists (`packages/core/src/auth/pairing.ts:61` `newPairing`, `:18` a ten minute TTL, `:32` `fresh` or `adopt`); it adopts an actor and moves no vault key.
- **Arabic and RTL:** The pairing screen is Arabic.

### ENC-971 What the old device sends

- **Parent / sub-features:** parent ENC-970
- **What it does:** The old device sends the vault key and the encrypted payload's location, and it sends no item text and no account token.
- **Rules and edge cases:**
  - 1. The message carries the key, the vault id, and the payload's location, and nothing else.
  - 2. The account token is not sent, since the new device signs in itself.
  - 3. A test asserts that the pairing message has exactly those three fields.
  - 4. Item text arrives from the server under the key, which the new device can now decrypt.
  - 5. The message is not stored on either device after the pairing completes.
  - 6. The old device shows one line saying what it sent, so the person knows the scope.
  - 7. The limits say that a paired device has the key and therefore the items, and the pairing is a real grant.
- **Data:** none new.
- **API and events:** none.
- **UI:** The line.
- **Repo placement:** `packages/core/src/vault/device-move.ts` (new).
- **Dependencies:** ENC-970, ENC-560, ENC-884.
- **Acceptance:**
  - [ ] Three fields are sent.
  - [ ] No account token is sent.
  - [ ] The field test exists.
  - [ ] Item text comes from the server.
  - [ ] Nothing is stored after.
  - [ ] The line names the scope.
  - [ ] The real grant limit is stated.
- **Test plan:** a message test, a token test, a copy review.
- **Sources:** our design.
- **Baseline:** `[~]` the pairing record carries a hashed secret (`auth/pairing.ts:52`) and no key material.
- **Arabic and RTL:** The line is Arabic.

### ENC-972 A pairing that a person starts on the wrong device

- **Parent / sub-features:** parent ENC-970
- **What it does:** Either device can cancel a pairing, and a cancel leaves the new device with no key and no copy.
- **Rules and edge cases:**
  - 1. The cancel is available on both devices while the pairing is open.
  - 2. A cancel clears the new device's partial state and the code stops working.
  - 3. A test asserts that a cancel leaves no key on the new device.
  - 4. The old device shows one line after a cancel and no notice is sent elsewhere.
  - 5. A pairing that times out behaves as a cancel.
  - 6. A person can start a new pairing at once, since nothing is left behind.
  - 7. The limits say that a cancel is safe on both sides, and the key is only ever in the message in flight.
- **Data:** none new.
- **API and events:** the pairing cancelled event.
- **UI:** The cancel action.
- **Repo placement:** `packages/core/src/vault/device-move.ts` (new).
- **Dependencies:** ENC-970, ENC-971, ENC-886.
- **Acceptance:**
  - [ ] Both sides can cancel.
  - [ ] The new device is cleared.
  - [ ] The no key test exists.
  - [ ] One line on the old device.
  - [ ] A timeout behaves as a cancel.
  - [ ] A new pairing works at once.
  - [ ] The in flight limit is stated.
- **Test plan:** a cancel test, a timeout test, a copy review.
- **Sources:** our design.
- **Baseline:** `[~]` refusals are typed (`auth/pairing.ts:45` `PairingRefusal`) and there is no vault-specific wrong-device case.
- **Arabic and RTL:** The action is Arabic.

### ENC-973 A new device that already has another account

- **Parent / sub-features:** parent ENC-970
- **What it does:** A new device with another account keeps both, and the two vaults stay apart per the account rule (ENC-883).
- **Rules and edge cases:**
  - 1. The pairing adds an account slot and does not replace the existing one.
  - 2. The two accounts' keys are stored apart, per the shared device rule (ENC-883).
  - 3. A test asserts that a pairing leaves the other account's items readable.
  - 4. The switch screen shows both accounts after a pairing.
  - 5. A person can remove the old account from the device at any time.
  - 6. The pairing does not sign the other account out, since a pairing is about one vault.
  - 7. The limits say that one device can hold two people's vaults, and each needs its own key.
- **Data:** none new.
- **API and events:** none.
- **UI:** The switch screen.
- **Repo placement:** `packages/core/src/vault/device-move.ts` (new).
- **Dependencies:** ENC-970, ENC-883, ENC-884.
- **Acceptance:**
  - [ ] A slot is added.
  - [ ] Keys are stored apart.
  - [ ] The other account test exists.
  - [ ] Both accounts appear.
  - [ ] Removal is available.
  - [ ] No sign out happens.
  - [ ] The two vaults limit is stated.
- **Test plan:** a slot test, an other account test, a copy review.
- **Sources:** our design.
- **Baseline:** `[~]` `PairingOwnerChoice` names an `adopt` actor (`:32`) and nothing handles a vault already present on the new device.
- **Arabic and RTL:** The screen is Arabic.

### ENC-974 A pairing on a shared device

- **Parent / sub-features:** parent ENC-970; children ENC-880
- **What it does:** A pairing on a shared device is allowed and turns the shared setting on for the new account, so a borrowed phone does not keep an unlocked vault.
- **Rules and edge cases:**
  - 1. The pairing screen offers the shared setting, and it is on when the device already has it on for another account.
  - 2. The new account inherits the device setting, per the shared device rule (ENC-880).
  - 3. A test asserts that a pairing on a shared device sets the shared setting.
  - 4. The person can turn it off, and that needs the key, per the setting rule (ENC-896).
  - 5. The device's clear action removes both accounts' storage, per the clear rule (ENC-885).
  - 6. The pairing screen says that a shared device holds the vault only while the person needs it.
  - 7. The limits say that a paired vault on a borrowed phone is a risk the setting narrows and cannot remove.
- **Data:** none new.
- **API and events:** none.
- **UI:** The setting on the pairing screen.
- **Repo placement:** `packages/core/src/vault/device-move.ts` (new).
- **Dependencies:** ENC-970, ENC-880, ENC-885.
- **Acceptance:**
  - [ ] The setting is offered.
  - [ ] It is inherited.
  - [ ] The inheritance test exists.
  - [ ] Turning it off needs the key.
  - [ ] The clear action covers both.
  - [ ] The screen says the vault is temporary.
  - [ ] The borrowed phone limit is stated.
- **Test plan:** an inheritance test, a clear test, a copy review.
- **Sources:** our design.
- **Baseline:** `[~]` Verified 2026-12-05 at main 02520e002e: code tagged with this id exists in `packages/core/src/private-vault/device-move.ts`. Not every acceptance box was run, so the boxes are untouched. Earlier note, stale: nothing; `newPairing` (`:61`) takes no shared-device input.
- **Arabic and RTL:** The screen is Arabic.

### ENC-975 A person with no old device

- **Parent / sub-features:** parent ENC-970
- **What it does:** Without the old device, the person uses the recovery key or a printed sheet, and the product offers no path that bypasses the key.
- **Rules and edge cases:**
  - 1. The new device's sign in screen offers the recovery key path (ENC-790) and the printed sheet path (ENC-860).
  - 2. The product does not offer a support unlock, since support holds no key (ENC-927).
  - 3. A test asserts that no support path appears on the sign in screen.
  - 4. A person with neither a key nor a sheet has no path, and the screen says so in one line.
  - 5. The old device can be removed from the account afterwards, per the device rule (ENC-886).
  - 6. The new device records the recovery as its setup path, so the device list shows why it holds a copy.
  - 7. The limits say that a lost device plus a lost key is a loss, and the product says so plainly (ENC-929).
- **Data:** the setup path on the device record.
- **API and events:** none.
- **UI:** The sign in screen.
- **Repo placement:** `packages/core/src/vault/device-move.ts` (new).
- **Dependencies:** ENC-970, ENC-790, ENC-860.
- **Acceptance:**
  - [ ] Two paths are offered.
  - [ ] No support unlock exists.
  - [ ] The absent path test exists.
  - [ ] The no path case is stated.
  - [ ] The old device can be removed.
  - [ ] The setup path is recorded.
  - [ ] The loss limit is stated.
- **Test plan:** an absent path test, a recovery test, a copy review.
- **Sources:** our design.
- **Baseline:** `[~]` Verified 2026-12-05 at main 02520e002e: code tagged with this id exists in `packages/core/src/private-vault/device-move.ts`. Not every acceptance box was run, so the boxes are untouched. Earlier note, stale: nothing; recovery is the only path (`key-ring.ts:301`) and it needs the person's own secret.
- **Arabic and RTL:** The screen is Arabic.

### ENC-976 A new device that cannot reach the old one

- **Parent / sub-features:** parent ENC-970
- **What it does:** A pairing that cannot connect shows a stated cause and offers the recovery path, rather than retrying silently.
- **Rules and edge cases:**
  - 1. The pairing shows a connecting state and a stated failure after thirty seconds, which is our number.
  - 2. The failure names the common causes: different networks, a firewall, and a code that expired.
  - 3. A test asserts that a failure shows the causes and the recovery path.
  - 4. The person can retry with a new code in one action.
  - 5. The product does not fall back to sending the key through the server, since that is the thing the design avoids.
  - 6. The failure is recorded on the old device as a failed pairing and not as a device.
  - 7. The limits say that a pairing needs a reachable network, and the recovery path is the fallback.
- **Data:** none new.
- **API and events:** none.
- **UI:** The failure screen.
- **Repo placement:** `packages/core/src/vault/device-move.ts` (new).
- **Dependencies:** ENC-970, ENC-975, ENC-972.
- **Acceptance:**
  - [ ] A thirty second failure appears.
  - [ ] Three causes are named.
  - [ ] The failure test exists.
  - [ ] A retry works.
  - [ ] No server fallback exists.
  - [ ] The failure is recorded.
  - [ ] The network limit is stated.
- **Test plan:** a failure test, a retry test, a copy review.
- **Sources:** our design.
- **Baseline:** `[~]` Verified 2026-12-05 at main 02520e002e: code tagged with this id exists in `packages/core/src/private-vault/device-move.ts`. Not every acceptance box was run, so the boxes are untouched. Earlier note, stale: nothing; pairing needs both sides by construction (`:61`).
- **Arabic and RTL:** The screen is Arabic.

### ENC-977 A pairing that moves two vaults

- **Parent / sub-features:** parent ENC-970
- **What it does:** A person with two vaults pairs them one at a time, and each pairing is its own code and its own record.
- **Rules and edge cases:**
  - 1. The old device offers one vault per pairing, and the screen says which.
  - 2. A second vault needs a second code, since one code carries one key (ENC-971).
  - 3. A test asserts that a pairing carries one vault id.
  - 4. The new device lists both vaults after two pairings, and the switch screen shows them (ENC-880).
  - 5. The pairing record names the vault, so a person can see which vault went where.
  - 6. The person can pair a vault and leave the other on the old device, which stays usable.
  - 7. The limits say that two vaults are two keys, and one pairing cannot carry both.
- **Data:** none new.
- **API and events:** none.
- **UI:** The vault choice on the pairing screen.
- **Repo placement:** `packages/core/src/vault/device-move.ts` (new).
- **Dependencies:** ENC-970, ENC-971, ENC-880.
- **Acceptance:**
  - [ ] One vault per pairing.
  - [ ] A second code is needed.
  - [ ] The one vault test exists.
  - [ ] Both vaults appear after two.
  - [ ] The record names the vault.
  - [ ] The old device stays usable.
  - [ ] The two keys limit is stated.
- **Test plan:** a pairing test, a record test, a copy review.
- **Sources:** our design.
- **Baseline:** `[~]` Verified 2026-12-05 at main 02520e002e: code tagged with this id exists in `packages/core/src/private-vault/device-move.ts`. Not every acceptance box was run, so the boxes are untouched. Earlier note, stale: nothing; there is one storage key per browser (`apps/web/src/lib/private-vault-controller.ts:49`).
- **Arabic and RTL:** The screen is Arabic.

### ENC-978 A pairing while the old device is being wiped

- **Parent / sub-features:** parent ENC-970
- **What it does:** A wipe of the old device during a pairing ends the pairing, and the new device keeps nothing partial.
- **Rules and edge cases:**
  - 1. The old device's wipe cancels an open pairing, per the cancel rule (ENC-972).
  - 2. A pairing that completed before the wipe stands, since the key already reached the new device.
  - 3. A test asserts that a wipe cancels an open pairing.
  - 4. The new device's state after a cancel is empty, so the person uses the recovery path (ENC-975).
  - 5. The wipe's own record names the pairing if one was open.
  - 6. The account's device list shows the new device only after a completed pairing.
  - 7. The limits say that a wipe and a pairing at the same moment is a race, and the product resolves it by cancelling.
- **Data:** none new.
- **API and events:** none.
- **UI:** The device list.
- **Repo placement:** `packages/core/src/vault/device-move.ts` (new).
- **Dependencies:** ENC-970, ENC-972, ENC-975.
- **Acceptance:**
  - [ ] A wipe cancels an open pairing.
  - [ ] A completed pairing stands.
  - [ ] The wipe test exists.
  - [ ] The new device is empty after a cancel.
  - [ ] The wipe record names it.
  - [ ] The device list follows completion.
  - [ ] The race limit is stated.
- **Test plan:** a wipe test, a completed test, a copy review.
- **Sources:** our design.
- **Baseline:** `[~]` shred scopes exist (`shred.ts:13`) and nothing coordinates a pairing with a wipe.
- **Arabic and RTL:** The list is Arabic.

### ENC-979 What moving a vault cannot promise

- **Parent / sub-features:** parent ENC-970
- **What it does:** The limits are stated, because moving a vault feels like copying a file.
- **Rules and edge cases:**
  - 1. It cannot move a vault without the old device or the key, and support has no path.
  - 2. It cannot carry two vaults in one pairing.
  - 3. It cannot keep a pairing from failing on a network that blocks the connection.
  - 4. It cannot remove the copy on the old device, and the wipe is the person's own action.
  - 5. It cannot promise that a paired device is the person's, since a pairing is a key handoff.
  - 6. It cannot recover a partial pairing, and a cancel leaves an empty new device.
  - 7. Nothing here weakens a permission check, and a conflict between an easy move and a security rule resolves for the security rule with a recorded decision.
- **Data:** none.
- **API and events:** none.
- **UI:** The limits text in the move help.
- **Repo placement:** `packages/core/src/vault/device-move.ts` (new).
- **Dependencies:** ENC-970, ENC-975, ENC-978.
- **Acceptance:**
  - [ ] The no old device limit is stated.
  - [ ] The two vaults limit is stated.
  - [ ] The network limit is stated.
  - [ ] The old copy limit is stated.
  - [ ] The pairing is a handoff limit is stated.
  - [ ] The partial pairing limit is stated.
  - [ ] Security wins with a recorded decision.
- **Test plan:** a copy review of the limits text, a help render test.
- **Sources:** our design.
- **Baseline:** `[~]` Verified 2026-12-05 at main 02520e002e: code tagged with this id exists in `packages/core/src/private-vault/device-move.ts`. Not every acceptance box was run, so the boxes are untouched. Earlier note, stale: no limits copy for moving a vault.
- **Arabic and RTL:** Each limit is its own Arabic sentence so the list survives translation in order.
