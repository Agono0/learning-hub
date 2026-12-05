# 27.135 Hiding the vault while travelling

**Status:** reachable - `packages/core/src/private-vault/key-ring.ts` exists and the import graph reaches it; `apps/web/tests/vault-shred-api.test.ts` imports it; not driven in a browser.

A person may need to cross a border or a checkpoint with fewer secrets on the phone. These entries say what hiding can and cannot do.

### ENC-1276 Travel mode removes keys from the device

- **Parent / sub-features:** children ENC-1277, ENC-1278, ENC-1279, ENC-1283
- **What it does:** Travel mode removes the keys of chosen vaults from the device and leaves ciphertext, and the keys return on a sign in later.
- **Rules and edge cases:**
  - 1. The person chooses which vaults to remove.
  - 2. Keys are removed from the device store and memory.
  - 3. A test asserts that a removed vault cannot be opened on the device.
  - 4. The app shows no trace that the vault exists unless the person allows a stub.
  - 5. A restore needs the passphrase and the network or a nearby device.
  - 6. The setting is not announced to anyone else.
  - 7. The limits say that a person may be forced to restore.
- **Data:** a travel flag per vault.
- **API and events:** travel mode set event.
- **UI:** The travel switch.
- **Repo placement:** `packages/core/src/vault/travel-mode.ts` (new).
- **Dependencies:** ENC-560, ENC-1277, ENC-1278, ENC-1279, ENC-1283
- **Acceptance:**
  - [ ] Vaults are chosen.
  - [ ] Keys are removed.
  - [ ] The test exists.
  - [ ] Traces are controlled.
  - [ ] Restore needs a passphrase.
  - [ ] No one else is told.
  - [ ] The force limit is stated.
- **Test plan:** a removal test, a trace test, a copy review.
- **Sources:** our design.
- **Baseline:** `[~]` key removal is a plan nothing in the product runs: `device_wipe` is a scope of `runShred` (`packages/core/src/private-vault/shred.ts:13`, 59) and only the test references it (`packages/core/tests/vault-shred.test.ts:52`). The entry adds travel mode - chosen vaults, ciphertext left behind, keys back on a later sign in. `packages/core/src/vault/travel-mode.ts` is absent.
- **Arabic and RTL:** The screen text is Arabic.

### ENC-1277 What the app still shows

- **Parent / sub-features:** parent ENC-1276
- **What it does:** With travel mode on, the app shows a normal looking state and not a message about hidden vaults.
- **Rules and edge cases:**
  - 1. The vault list shows only vaults still on the device.
  - 2. No lock icon or empty state hints at a hidden vault.
  - 3. A test asserts that the list has no hidden vault marker.
  - 4. Settings do not name a hidden vault.
  - 5. Support text does not describe a hidden vault.
  - 6. The limits say that a person who knows the app may guess.
- **Data:** none.
- **API and events:** none.
- **UI:** The vault list.
- **Repo placement:** `packages/core/src/vault/travel-mode.ts` (new).
- **Dependencies:** ENC-1276
- **Acceptance:**
  - [ ] The list shows present vaults only.
  - [ ] No hint shows.
  - [ ] The marker test exists.
  - [ ] Settings stay quiet.
  - [ ] Support text is neutral.
  - [ ] The guess limit is stated.
- **Test plan:** a list test, a settings test, a copy review.
- **Sources:** our design.
- **Baseline:** `[ ]` nothing exists: no normal-looking state for a hidden vault, so no function, caller or screen.
- **Arabic and RTL:** The screen text is Arabic.

### ENC-1278 What the service sees

- **Parent / sub-features:** parent ENC-1276
- **What it does:** The service sees that keys were removed and later restored and nothing about the content.
- **Rules and edge cases:**
  - 1. A removal is a device event with a time.
  - 2. The service cannot tell which vaults.
  - 3. A test asserts that no vault id is in the event.
  - 4. A restore is a device event.
  - 5. The service log keeps it for 90 days, our number.
  - 6. The limits say that the events show travel patterns.
- **Data:** a device event.
- **API and events:** keys removed event.
- **UI:** none.
- **Repo placement:** `packages/core/src/vault/travel-mode.ts` (new).
- **Dependencies:** ENC-1276
- **Acceptance:**
  - [ ] A removal is an event.
  - [ ] Vault ids are not in it.
  - [ ] The test exists.
  - [ ] A restore is an event.
  - [ ] The log lasts 90 days.
  - [ ] The pattern limit is stated.
- **Test plan:** an event test, a log test, a copy review.
- **Sources:** our design.
- **Baseline:** `[ ]` nothing exists: no service-visible record of a key removal and a later restore.
- **Arabic and RTL:** The screen text is Arabic.

### ENC-1279 Restoring after travel

- **Parent / sub-features:** parent ENC-1276
- **What it does:** A restore asks for the passphrase, checks the device, and rebuilds the wrap, and a wrong try counts as usual.
- **Rules and edge cases:**
  - 1. A restore needs the passphrase or a recovery key.
  - 2. The device is checked against the device list.
  - 3. A test asserts that a restore without the passphrase fails.
  - 4. Tries follow the attempt rules (ENC-1044).
  - 5. A restore on a different device is a new device add.
  - 6. The limits say that restore needs the network or a nearby device.
- **Data:** none.
- **API and events:** vault restored event.
- **UI:** The restore screen.
- **Repo placement:** `packages/core/src/vault/travel-mode.ts` (new).
- **Dependencies:** ENC-1276, ENC-1044
- **Acceptance:**
  - [ ] A passphrase is needed.
  - [ ] The device is checked.
  - [ ] The test exists.
  - [ ] Tries follow rules.
  - [ ] A new device is an add.
  - [ ] The network limit is stated.
- **Test plan:** a restore test, a try test, a copy review.
- **Sources:** our design.
- **Baseline:** `[~]` the passphrase re-ask exists for the vault itself (`createKeyRing`, `packages/core/src/private-vault/key-ring.ts:199`); the entry adds a restore that checks the device and rebuilds the wrap.
- **Arabic and RTL:** The screen text is Arabic.

### ENC-1280 Under pressure

- **Parent / sub-features:** parent ENC-1276
- **What it does:** The app does not claim to protect a person who is forced to unlock or restore.
- **Rules and edge cases:**
  - 1. The screen says that travel mode is not protection against force.
  - 2. No duress password is offered in the first version.
  - 3. A test asserts that the copy has the statement.
  - 4. A person is pointed to advice from trusted sources.
  - 5. The app does not offer legal claims.
  - 6. The limits say that a duress mode can create risk if discovered.
- **Data:** none.
- **API and events:** none.
- **UI:** The note.
- **Repo placement:** `packages/core/src/vault/travel-mode.ts` (new).
- **Dependencies:** ENC-1276
- **Acceptance:**
  - [ ] The statement is on screen.
  - [ ] No duress password exists.
  - [ ] The test exists.
  - [ ] Advice links exist.
  - [ ] No legal claims are made.
  - [ ] The risk limit is stated.
- **Test plan:** a copy test, a link test, a copy review.
- **Sources:** our design.
- **Baseline:** `[ ]` nothing exists: no limits text about pressure.
- **Arabic and RTL:** The note is Arabic.

### ENC-1281 Travel mode and shared vaults

- **Parent / sub-features:** parent ENC-1276
- **What it does:** A shared vault removed from one device stays available to the other members and the removal does not change the vault.
- **Rules and edge cases:**
  - 1. A removal affects only this device.
  - 2. Other members are not told.
  - 3. A test asserts that other members' access is unchanged.
  - 4. The shared key is not rotated.
  - 5. A restore adds the device back with the same wrap.
  - 6. The limits say that a shared vault elsewhere stays open.
- **Data:** none.
- **API and events:** none.
- **UI:** The vault list.
- **Repo placement:** `packages/core/src/vault/travel-mode.ts` (new).
- **Dependencies:** ENC-1276, ENC-1188
- **Acceptance:**
  - [ ] Removal is per device.
  - [ ] Others are not told.
  - [ ] The test exists.
  - [ ] The key is not rotated.
  - [ ] Restore uses the same wrap.
  - [ ] The elsewhere limit is stated.
- **Test plan:** a shared test, a rotation test, a copy review.
- **Sources:** our design.
- **Baseline:** `[ ]` nothing exists: no shared vault, so nothing for a removal to leave unchanged.
- **Arabic and RTL:** The screen text is Arabic.

### ENC-1282 Testing before a trip

- **Parent / sub-features:** parent ENC-1276
- **What it does:** The app offers a test of travel mode that uses a throwaway vault.
- **Rules and edge cases:**
  - 1. The test makes a vault, removes it, and restores it.
  - 2. The test touches no real vault.
  - 3. A test asserts that real vaults are untouched.
  - 4. The result says passed or failed.
  - 5. The test vault is deleted after.
  - 6. The limits say that a pass shows the steps work.
- **Data:** a throwaway vault.
- **API and events:** rehearsal event.
- **UI:** The test screen.
- **Repo placement:** `packages/core/src/vault/travel-mode.ts` (new).
- **Dependencies:** ENC-1276, ENC-1164
- **Acceptance:**
  - [ ] The test cycles a vault.
  - [ ] Real vaults are untouched.
  - [ ] The test exists.
  - [ ] The result is plain.
  - [ ] The vault is deleted.
  - [ ] The pass limit is stated.
- **Test plan:** a cycle test, a real vault test, a copy review.
- **Sources:** our design.
- **Baseline:** `[ ]` nothing exists: no throwaway-vault test path.
- **Arabic and RTL:** The screen text is Arabic.

### ENC-1283 What this cannot promise

- **Parent / sub-features:** parent ENC-1276
- **What it does:** The entries above state their limits plainly in one place.
- **Rules and edge cases:**
  - 1. Travel mode cannot protect against force.
  - 2. Travel mode cannot hide events from the service.
  - 3. Travel mode cannot stop a guess from a person who knows the app.
  - 4. Travel mode cannot work without a way to restore.
  - 5. Travel mode cannot hide a shared vault elsewhere.
  - 6. Travel mode cannot judge the law of a place.
  - 7. The screen shows this list.
- **Data:** none.
- **API and events:** none.
- **UI:** The settings screen.
- **Repo placement:** `packages/core/src/vault/travel-mode.ts` (new).
- **Dependencies:** ENC-1276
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
