# 27.74 Pairing a second device

A new device has no key. These entries say how it gets one, what the person confirms on the old device, and what pairing does not give.

### ENC-730 A pairing code that lives for five minutes

- **Parent / sub-features:** children ENC-731 (transfer), ENC-732 (comparison), ENC-739 (limits)
- **What it does:** The new device shows a six digit code for five minutes, and the old device must enter it while the vault is unlocked.
- **Rules and edge cases:**
  - 1. The code is generated on the new device and shown only there, so the old device must read it from the screen.
  - 2. The code expires after five minutes, and an expired code is refused with a message that says to start again.
  - 3. The code is single use, and a second attempt with the same code is refused.
  - 4. A test asserts that a code older than five minutes is refused.
  - 5. The old device must be unlocked, since the vault key is what travels.
  - 6. A wrong code three times ends the pairing attempt on both sides, and the new device must generate a new code.
  - 7. The limits say that a six digit code can be guessed in principle, which is why the attempt count is three and the life is five minutes.
- **Data:** the pairing attempt with its code hash and expiry.
- **API and events:** the pairing started event.
- **UI:** The code on the new device and the entry field on the old one.
- **Repo placement:** `packages/core/src/identity-crypto.ts` (extend).
- **Dependencies:** ENC-010, ENC-556, ENC-731.
- **Acceptance:**
  - [ ] The code is generated on the new device.
  - [ ] It expires after five minutes.
  - [ ] It is single use.
  - [ ] The expiry test exists.
  - [ ] The old device must be unlocked.
  - [ ] Three wrong codes end the attempt.
  - [ ] The guess limit is stated.
- **Test plan:** an expiry test, a single use test, a wrong code test.
- **Sources:** our design.
- **Baseline:** `[~]` built in core: `generatePairingCode` (`packages/core/src/device-discovery/pairing-code.ts:43`) with its checksum (33), `normalizePairingCode` (61), `isWellFormedPairingCode` (71), `verifyPairingCode` (82, compared without leaking where the first difference is) and `formatPairingCode` (94); sessions in `packages/core/src/device-discovery/pairing-session.ts` via `createPairingSession` (49) and `settlePairingSession` (82); the life and attempt rules are `DEFAULT_PAIRING_TTL_MS = 5 * 60_000` (`packages/core/src/device-discovery/types.ts:89`) and `MAX_PAIRING_ATTEMPTS = 5` (90). What is not in these modules is the screen that shows a code.
- **Arabic and RTL:** The code uses Latin digits and the instructions are Arabic.

### ENC-731 What actually moves at pairing

- **Parent / sub-features:** parent ENC-730
- **What it does:** Pairing sends the vault key wrapped to the new device and nothing else, and items arrive by normal sync afterwards.
- **Rules and edge cases:**
  - 1. The old device wraps the vault key to the new device's ephemeral public key, so the key is never sent in the clear.
  - 2. No items, no item keys, and no name index travel during pairing.
  - 3. The new device can read nothing until its first sync, and the screen says so.
  - 4. A test asserts that a paired but unsynced device shows an empty list.
  - 5. The wrapping uses the same curve as the identity keys, so there is one key type in the product.
  - 6. The ephemeral key pair is discarded on both sides after pairing.
  - 7. The limits say that the new device trusts the old device completely, and a compromised old device can pair anything.
- **Data:** the ephemeral key exchange record with no keys stored.
- **API and events:** the device paired event.
- **UI:** The empty list note after pairing.
- **Repo placement:** `packages/core/src/identity-crypto.ts` (extend).
- **Dependencies:** ENC-730, ENC-360, ENC-010.
- **Acceptance:**
  - [ ] The key is wrapped to the new device.
  - [ ] Nothing else travels.
  - [ ] An unsynced device reads nothing.
  - [ ] The empty list test exists.
  - [ ] One curve is used.
  - [ ] Ephemeral keys are discarded.
  - [ ] The trust limit is stated.
- **Test plan:** a wrap test, an empty list test, a discard test.
- **Sources:** our design.
- **Baseline:** `[ ]` nothing exists: no key material moves at pairing. The route stores a descriptor and a fingerprint only (`apps/web/src/server/handlers/devices/pairing/route.ts:67`-73) and says in its own note that a paired device is a sync peer. Searched `keyMaterial|transferKey|wrapFor|vaultKey` over `packages/core/src/device-discovery` and `apps/web/src/server/handlers/devices`: 0 hits, with `wrap` in `packages/core/src/private-vault/key-ring.ts` returning hits on the same tree as the control.
- **Arabic and RTL:** The note is Arabic.

### ENC-732 Two devices that compare words

- **Parent / sub-features:** parent ENC-730
- **What it does:** Both devices show four words derived from the pairing, and the person confirms they match before the key is wrapped.
- **Rules and edge cases:**
  - 1. The words come from a hash of both ephemeral public keys, so a device in the middle produces different words on each side.
  - 2. The old device shows the words and asks for a confirmation before wrapping.
  - 3. A mismatch means the person stops, and the attempt is recorded as refused.
  - 4. A test asserts that two different ephemeral keys produce different word lists.
  - 5. The word list is a fixed table of 2048 words, four words from it, which is enough to make a coincidence unlikely.
  - 6. The words are shown as text and not read aloud by the product, since a spoken code can be overheard.
  - 7. The limits say that a person who confirms without comparing gives away the check, and the product cannot detect that.
- **Data:** the word list inputs on the attempt.
- **API and events:** the comparison refused event.
- **UI:** The four words on both devices.
- **Repo placement:** `packages/core/src/identity-crypto.ts` (extend).
- **Dependencies:** ENC-730, ENC-731, ENC-556.
- **Acceptance:**
  - [ ] Words come from both public keys.
  - [ ] Confirmation precedes the wrap.
  - [ ] A mismatch is recorded as refused.
  - [ ] The different keys test exists.
  - [ ] Four words from 2048.
  - [ ] Words are text only.
  - [ ] The skipped check limit is stated.
- **Test plan:** a word derivation test, a mismatch test, a copy review.
- **Sources:** our design.
- **Baseline:** `[ ]` nothing exists: no two devices derive a phrase to compare. Searched `comparison|wordlist|shortAuth|SAS` over `packages/core/src/device-discovery` and `packages/core/src/private-vault`: 0 hits. The nearest piece is the checksum character in `pairingCodeChecksum` (`packages/core/src/device-discovery/pairing-code.ts:33`), which rejects a typo and is not a comparison between devices.
- **Arabic and RTL:** The words are Arabic words and each is shown on its own line.

### ENC-733 A pairing the person did not start

- **Parent / sub-features:** parent ENC-730
- **What it does:** An unexpected pairing prompt on an unlocked device is a signal, and the product makes denying it one action and records it.
- **Rules and edge cases:**
  - 1. The prompt names the request time and nothing about the other device, since the product has no reliable device name yet.
  - 2. Denying ends the attempt at once and the new device shows a refused message.
  - 3. A denial is recorded with the time, and three denials in an hour show one line in the vault's activity.
  - 4. A test asserts that a denial produces one record and no key wrap.
  - 5. The prompt has a five minute life, after which it disappears, so an unattended device does not sit with an open prompt.
  - 6. The person is told in the help that an unexpected prompt means someone has the code, and the code came from a device they do not control.
  - 7. The limits say that a person who approves an unexpected prompt gives away the vault, and the confirmation is the only guard.
- **Data:** the denial record.
- **API and events:** the pairing denied event.
- **UI:** The prompt with a deny action.
- **Repo placement:** `packages/core/src/identity-crypto.ts` (extend).
- **Dependencies:** ENC-730, ENC-732, ENC-560.
- **Acceptance:**
  - [ ] The prompt shows a time only.
  - [ ] Denial ends the attempt.
  - [ ] Three denials show one line.
  - [ ] The denial test exists.
  - [ ] The prompt expires in five minutes.
  - [ ] The help explains the signal.
  - [ ] The approval limit is stated.
- **Test plan:** a denial test, an expiry test, a copy review.
- **Sources:** our design.
- **Baseline:** `[~]` partly built: `PAIRING_STATES` names `cancelled` and `locked` (`packages/core/src/device-discovery/types.ts:78`) and `settlePairingSession` (`packages/core/src/device-discovery/pairing-session.ts:82`) settles a session against a clock. The entry adds the refusal of a code from a session the person did not start, and that needs the state to be visible where the code is entered.
- **Arabic and RTL:** The prompt is Arabic.

### ENC-734 Pairing when the old device is gone

- **Parent / sub-features:** parent ENC-730
- **What it does:** Pairing needs the old device, and a person without one uses the recovery key instead, with a different screen and a different warning.
- **Rules and edge cases:**
  - 1. The new device offers the recovery path when there is no old device, and the screen names the difference in one line.
  - 2. The recovery path needs the recovery key, per the paste rules (ENC-670).
  - 3. The recovery path does not create a new vault key, since the key is what is being recovered.
  - 4. A test asserts that the recovery path works without any other device.
  - 5. The recovery path records that it was used, and every other device is told once on its next sync.
  - 6. A person who has neither the old device nor the recovery key has no path, and the screen says so plainly.
  - 7. The limits say that the product keeps no copy that could help, and that is deliberate.
- **Data:** the recovery use record.
- **API and events:** the recovery used event.
- **UI:** The two line choice at the start.
- **Repo placement:** `packages/core/src/identity-crypto.ts` (extend).
- **Dependencies:** ENC-730, ENC-670, ENC-010.
- **Acceptance:**
  - [ ] The recovery path is offered.
  - [ ] It uses the paste rules.
  - [ ] It does not make a new key.
  - [ ] The no device test exists.
  - [ ] Other devices are told once.
  - [ ] No path means a plain statement.
  - [ ] The no copy limit is stated.
- **Test plan:** a recovery test, a notice test, a copy review.
- **Sources:** our design.
- **Baseline:** `[ ]` nothing exists: pairing carries no recovery path. `packages/core/src/device-discovery/pairing-session.ts` works from device descriptors and a code, and the recovery module (`packages/core/src/private-vault/recovery-key.ts`) is not imported by anything under `device-discovery`.
- **Arabic and RTL:** Both lines are Arabic.

### ENC-735 The list of paired devices

- **Parent / sub-features:** parent ENC-730
- **What it does:** Every paired device is listed with a name, a first seen date, and a last sync time, and any of them can be removed.
- **Rules and edge cases:**
  - 1. The list shows the device name as the platform reports it, the pairing date, and the last sync to the hour.
  - 2. A removal ends that device's sessions and its sync, and the vault key stays the same, since a rekey is a separate act (ENC-530).
  - 3. The removal is recorded and the removed device shows a plain message on its next sync.
  - 4. A test asserts that a removed device cannot sync.
  - 5. The list is visible on every paired device, so a person can check from any of them.
  - 6. A device that has not synced for 60 days is marked stale, and the mark does not remove it.
  - 7. The limits say that a removed device keeps the items it already had, since a removal is not a wipe (ENC-570).
- **Data:** the device row with its times.
- **API and events:** the device removed event.
- **UI:** The device list.
- **Repo placement:** `packages/core/src/identity-crypto.ts` (extend).
- **Dependencies:** ENC-730, ENC-530, ENC-570.
- **Acceptance:**
  - [ ] Three fields are shown.
  - [ ] Removal ends sessions and sync.
  - [ ] The removal is recorded and the device is told.
  - [ ] The no sync test exists.
  - [ ] The list is visible everywhere.
  - [ ] A 60 day stale mark exists.
  - [ ] The no wipe limit is stated.
- **Test plan:** a list test, a removal test, a stale mark test.
- **Sources:** our design.
- **Baseline:** `[~]` built at three levels: `GET /api/devices/pairing` (`apps/web/src/server/handlers/devices/pairing/route.ts:51`) lists through `pairedDevicesRepo.listPairedDevices` (54) with revoked rows behind `?revoked=1`, revoke is `POST { action: 'revoke' }` (61-65) and answers 404 for an unknown or already-revoked device, and the screen is `apps/web/src/components/PairedDevicesPanel.tsx:32`. The route's note states a paired device is a sync peer and that nothing there grants owner or session authority.
- **Arabic and RTL:** The list is Arabic and device names keep their direction.

### ENC-736 Pairing over a network someone is watching

- **Parent / sub-features:** parent ENC-730
- **What it does:** The code and the words are the defence on an untrusted network, and the product does not treat the network as trusted at any step.
- **Rules and edge cases:**
  - 1. The pairing request carries the ephemeral public key and no key material, so an observer learns nothing usable.
  - 2. The code entry binds the attempt to one new device, so an observer who copies the code still needs the words to match.
  - 3. An observer who replaces the public key produces a word mismatch, which is why the words are shown and not skipped.
  - 4. A test asserts that a replaced public key changes the words on one side.
  - 5. The pairing runs over the same connection rules as sync, so a plain connection is refused (ENC-673).
  - 6. The code is not sent over the network at all, since it is typed from one screen to the other.
  - 7. The limits say that an observer who sees both screens has everything, and the product cannot help that.
- **Data:** none new.
- **API and events:** none.
- **UI:** The words and the code.
- **Repo placement:** `packages/core/src/identity-crypto.ts` (extend).
- **Dependencies:** ENC-730, ENC-732, ENC-673.
- **Acceptance:**
  - [ ] Only the public key travels.
  - [ ] The code binds the attempt.
  - [ ] A replaced key changes the words.
  - [ ] The mismatch test exists.
  - [ ] A plain connection is refused.
  - [ ] The code is never sent.
  - [ ] The both screens limit is stated.
- **Test plan:** a replace test, a connection test, a copy review.
- **Sources:** our design.
- **Baseline:** `[~]` the principal check exists: both methods call `requirePrincipal` with the capability `devices.pair` (`apps/web/src/server/handlers/devices/pairing/route.ts:25`, 52, 59), so no credential is 401 and another principal's session is 403. What the entry adds is the pairing-specific statement that a plain connection is refused, which lives in the sync connection rules (ENC-673) rather than in this route.
- **Arabic and RTL:** The words are Arabic and the code uses Latin digits.

### ENC-737 Pairing a device with no keyboard

- **Parent / sub-features:** parent ENC-730
- **What it does:** A device that cannot type a code shows one instead, and the person enters it on a device that can, which reverses the direction.
- **Rules and edge cases:**
  - 1. A device with no keyboard and a screen shows a code and waits, and a device with a keyboard enters it.
  - 2. The reversal changes who generates the code and not what the code does, so the life and attempt rules are the same (ENC-730).
  - 3. The words still appear on both devices, since the comparison is what proves the pairing.
  - 4. A test asserts that the reversed flow produces the same word list as the forward flow.
  - 5. A device with neither a keyboard nor a screen cannot pair, and the help says so.
  - 6. The code on a screen that others can see carries a warning to pair in private.
  - 7. The limits say that a code shown on a shared screen can be read by anyone in the room, and the words are the remaining check.
- **Data:** none new.
- **API and events:** none.
- **UI:** The code on a screen with the private warning.
- **Repo placement:** `packages/core/src/identity-crypto.ts` (extend).
- **Dependencies:** ENC-730, ENC-732, ENC-736.
- **Acceptance:**
  - [ ] A no keyboard device shows a code.
  - [ ] Life and attempt rules are unchanged.
  - [ ] Words appear on both.
  - [ ] The reversed flow test exists.
  - [ ] A device with neither cannot pair.
  - [ ] The private warning appears.
  - [ ] The shared screen limit is stated.
- **Test plan:** a reversed flow test, a words test, a copy review.
- **Sources:** our design.
- **Baseline:** `[ ]` nothing exists: the device that shows the code is the one that generates it (`generatePairingCode`, `packages/core/src/device-discovery/pairing-code.ts:43`) and no path reverses which side generates. `PAIRING_STATES` has no state for the reversed direction.
- **Arabic and RTL:** The warning is Arabic.

### ENC-738 A paired device that never syncs

- **Parent / sub-features:** parent ENC-730
- **What it does:** A device that pairs and then never syncs is held in a pending state and removed after 30 days, so a stray pairing does not become a permanent device.
- **Rules and edge cases:**
  - 1. The device row starts as pending and becomes active at its first successful sync.
  - 2. A pending device shows in the list with a pending mark and no last sync time.
  - 3. A pending device that does not sync within 30 days is removed, and the person gets one line.
  - 4. A test asserts that a pending device is removed after 30 days without a sync.
  - 5. A pending device cannot read items, since it has the key but no item keys (ENC-731).
  - 6. The removal of a pending device is not a rekey, since the device never had item keys.
  - 7. The limits say that a pending device holding the vault key is still a risk until it is removed, and the 30 days is a bound and not a guarantee.
- **Data:** the pending state and the first sync time.
- **API and events:** the pending device removed event.
- **UI:** The pending mark.
- **Repo placement:** `packages/core/src/identity-crypto.ts` (extend).
- **Dependencies:** ENC-730, ENC-735, ENC-731.
- **Acceptance:**
  - [ ] Devices start pending.
  - [ ] A pending mark is shown.
  - [ ] 30 days without a sync removes it.
  - [ ] The removal test exists.
  - [ ] A pending device reads nothing.
  - [ ] No rekey is needed.
  - [ ] The risk limit is stated.
- **Test plan:** a pending test, a removal test, a copy review.
- **Sources:** our design.
- **Baseline:** `[~]` the pending states exist as names: `awaiting_claim` and `awaiting_confirmation` in `PAIRING_STATES` (`packages/core/src/device-discovery/types.ts:78`), and the route treats a paired device as a sync peer (`apps/web/src/server/handlers/devices/pairing/route.ts:11`). Nothing in the route or in `packages/core/src/device-discovery/pairing-session.ts` withholds item keys from a device that is paired but has never synced.
- **Arabic and RTL:** The pending mark is Arabic.

### ENC-739 What pairing cannot promise

- **Parent / sub-features:** parent ENC-730
- **What it does:** The limits are stated, because pairing looks like proving two devices are both yours.
- **Rules and edge cases:**
  - 1. It cannot prove the person is the vault's owner, only that someone could open the old device and read a screen.
  - 2. It cannot protect against a compromised old device, which can pair anything it likes.
  - 3. It cannot recover a vault when both the old device and the recovery key are gone.
  - 4. It cannot stop a person from confirming the words without comparing them.
  - 5. It cannot keep a paired device from reading everything it syncs, and pairing is all or nothing.
  - 6. It cannot remove what a paired device already synced, and a removal is not a wipe.
  - 7. Nothing here weakens a permission check, and a conflict between a faster pairing and a security rule resolves for the security rule with a recorded decision.
- **Data:** none.
- **API and events:** none.
- **UI:** The limits text in the pairing help.
- **Repo placement:** `packages/core/src/identity-crypto.ts` (extend).
- **Dependencies:** ENC-730, ENC-735, ENC-738.
- **Acceptance:**
  - [ ] The ownership limit is stated.
  - [ ] The compromised device limit is stated.
  - [ ] The no recovery limit is stated.
  - [ ] The skipped comparison limit is stated.
  - [ ] The all or nothing limit is stated.
  - [ ] The removal limit is stated.
  - [ ] Security wins with a recorded decision.
- **Test plan:** a copy review of the limits text, a help render test.
- **Sources:** our design.
- **Baseline:** `[ ]` nothing exists: no limits statement for pairing. The nearest piece is `MAX_PAIRING_ATTEMPTS = 5` (`packages/core/src/device-discovery/types.ts:90`), which bounds one code rather than saying what pairing cannot promise.
- **Arabic and RTL:** Each limit is its own Arabic sentence so the list survives translation in order.
